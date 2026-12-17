import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {checkPrinterInterior} from './fixtures/layout_printer_interior.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {applyAction,createWhalenRack,validatePlacement,createShelf,lidClearance,createDefaultLayout,createDesk,deriveScene,parseLayout,serializeLayout} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {openLid} from '../site/layout/layout-model-parts.mjs';
import {getDryer} from '../site/layout/layout-dryers.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';

import {BAMBU,createBambuModel} from '../site/layout/layout-bambu.mjs';

const expected={
  'a1-mini':[347,315,365],a1:[465,410,430],a2l:[544,529,505],
  p1p:[386,389,458],p1s:[389,389,458],p2s:[392,406,478],p3c:[413,538,540],
  x1:[389,389,457],x1c:[389,389,457],x1e:[389,389,457],x2d:[392,406,478],
  h2s:[492,514,626],h2d:[492,514,626],'h2d-pro':[492,514,626],h2c:[492,514,626],h3c:[493,571,587],
  'p3c-combo':[413,538,935],'h3c-combo':[493,571,1016],
  ams:[368,283,224],'ams-lite':[397,208,342],'ams-2-pro':[372,280,226],
  'ams-3p':[405,505,425],'ams-3h':[480,562,460],e1:[182,261,345.5],
};
assert.deepEqual(BAMBU.map(m=>m.variant),Object.keys(expected));
const rows=[...BAMBU,getDryer('bambu-ams-ht')].map(m=>({...m,widthMm:m.dimensionsMm.width,
  depthMm:m.dimensionsMm.depth,heightMm:m.dimensionsMm.height}));
const load=createLayoutEquipmentLoader({delegate(){assert.fail('Unexpected printer download');}});
const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
doc.body.append(container);
const ui=createLayoutUI({container,catalog:rows,t:createLayoutTranslator('ja'),onAction:a=>actions.push(a)});
let state=createDefaultLayout({furniture:[createDesk({id:'desk',widthMm:1600,depthMm:600,heightMm:750})]},rows);
ui.update(state,null);
const chooser=container.querySelector('#layout-bambu');
assert.deepEqual([...chooser.options].map(o=>o.value),rows.map(m=>m.id));
for(const row of BAMBU){
  const [width,depth,height]=expected[row.variant];
  assert.deepEqual(row.dimensionsMm,{width,depth,height});
  assert.equal(new URL(row.sourceURL).protocol,'https:');
  chooser.value=row.id;
  container.querySelector('[data-layout-command="layout.bambu.add"]').click();
  assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:row.id});
  const spec={...actions.at(-1),id:'sample',parentId:'desk',surfaceId:'top',xMm:0,zMm:0,yawDeg:90,snapMm:0};
  const result=proposePlacement(state,spec,rows);
  assert(result.valid,JSON.stringify(result.issues));
  assert(!proposePlacement(state,{...spec,zMm:301-width/2},rows).valid,'1 mm overhang');
  assert(!proposePlacement(result.state,{...spec,id:'clone',xMm:depth-1},rows).valid,'1 mm overlap');
  const saved=serializeLayout(result.state,rows);
  const loaded=parseLayout(saved,rows);
  assert.equal(serializeLayout(loaded,rows),saved);
  const placed=deriveScene(loaded,rows).printers[0];
  assert.equal(placed.positionM.y,.75);assert.equal(placed.yawRad,Math.PI/2);
  ui.update(loaded,spec.id);
  assert.equal(container.querySelector('[data-layout-source-link]').href,row.sourceURL);
  assert.match(container.textContent,/チューブ/);
  const model=await load(row.id),preview=createBambuModel(THREE,row);
  checkPrinterInterior(model.root,row);
  await assert.rejects(load(row.id),e=>e.code==='LAYOUT_MODEL_STILL_OWNED');
  assert.equal(model.source.manufacturerCAD,false);
  assert.equal(model.source.category,row.category);
  const {frontPane,toolCenter,panelCenter,rollCenter}=model.root.userData;
  assert.equal(!!frontPane,/^bambu-(p[23]|p1s|x|h)/.test(row.id));
  assert.equal(!!toolCenter,row.category==='printer');
  assert.equal(!!panelCenter,row.category==='printer');
  assert.equal(!!rollCenter,row.category==='filament-system'||row.id.endsWith('-combo'));
  if(frontPane){
    assert(frontPane.pivot.every(Number.isFinite));
    for(const [k,[start,end]] of Object.entries(frontPane.spans)){
      const g=model.root.getObjectByName(k).geometry;
      assert(start>=0&&start<end&&end<=g.attributes.position.count);
      for(let j=0;j<g.index.count;j+=3){
        const moving=Array.from(g.index.array.subarray(j,j+3)).filter(i=>i>=start&&i<end);
        assert(moving.length===0||moving.length===3,'A moving face cannot straddle the door frame');
      }
    }
  }
  // Read back the rendered surfaces. Envelope checks alone cannot distinguish
  // a separate upright screen or two disjoint half-cylinder covers.
  if(row.variant==='a1-mini'){
    const {position:p,normal:n,uv}=model.root.getObjectByName('Display').geometry.attributes;
    let pixels=0;
    for(let j=0;j<p.count;j++){
      if(uv.getY(j)<.5||uv.getX(j)>.8)continue;
      assert(Math.abs(n.getY(j)-Math.SQRT1_2)<1e-6 && Math.abs(n.getZ(j)-Math.SQRT1_2)<1e-6);
      assert(Math.abs(Math.abs(p.getX(j)-.0795)-.0305)<1e-6&&p.getY(j)<.047);
      assert(Math.abs((p.getZ(j)+p.getY(j))*1000-(depth/2+6+2.02))<.001);
      pixels++;
    }
    assert.equal(pixels,4);
    assert.equal(panelCenter[0],.0795);
    assert(Math.abs(toolCenter[0]+.056)<1e-8);
    const housing=model.root.getObjectByName('Housing').geometry;
    for(const x of [.051,.108]){
      const u=new THREE.Vector3(0,1,1).normalize();
      const ray=new THREE.Raycaster(new THREE.Vector3(x,.026,.1375).addScaledVector(u,.03),u.negate());
      model.root.updateMatrixWorld(true);
      const hit=ray.intersectObject(model.root.getObjectByName('Housing'),false)[0];
      assert(hit&&hit.distance>.028&&hit.distance<.03);
      assert.equal(hit.object.geometry,housing);
    }
  }
  model.root.updateMatrixWorld(true);
  const rayHit=(from,towards,part='Housing')=>{
    const ray=new THREE.Raycaster(new THREE.Vector3(...from),new THREE.Vector3(...towards));
    return ray.intersectObject(model.root.getObjectByName(part),false)[0];
  };
  if(row.variant==='a1-mini'){
    const rear=(x,y)=>rayHit([x,y,-.18],[0,0,1]).point.z;
    // The lead sits in a recess between the feet and ends at a rear socket.
    assert(rear(.008,.024)<-.154 && rear(.019,.024)>-.145);
    assert(rear(.026,.010)<rear(.026,.024)-.002);
    assert(rear(-.040,.017)<rear(-.05,.017)-.002);
    assert(rayHit([-.056,.201,-.10],[0,0,1],'Hardware').point.z<0);
  }
  if(row.variant.startsWith('h2')){
    // Check both returns independently. The tall aperture is on the right;
    // the H2S uses sheet metal all the way across both sides.
    for(const s of [-1,1])for(const y of [.455,.337]){
      const from=[s*.32,y,.087],towards=[-s,0,0];
      const pane=rayHit(from,towards,'Glazing');
      const sheet=rayHit(from,towards,['h2s','h2d'].includes(row.variant)?'Hardware':'Housing');
      if(row.variant!=='h2s'&&(s===1||y>.40)){
        assert(pane&&Math.abs(pane.point.x*s-.2415)<1e-6);
        assert(!sheet||sheet.distance>pane.distance);
      }else{
        assert(sheet&&Math.abs(sheet.point.x*s-.24519)<1e-6);
        assert(!pane||sheet.distance<pane.distance);
      }
    }
    const front=(x,y,part)=>rayHit([x,y,.32],[0,0,-1],part);
    const panel=front(-.135,.576,'Display');
    assert(panel&&Math.abs(panel.point.z-.257)<1e-6);
    assert(panel.distance<front(-.135,.576).distance);
    const [start,end]=frontPane.spans.Housing;
    for(const y of [.22,.29]){
      const grip=front(.196,y);
      assert(grip.point.z>.246&&grip.face.a>=start&&grip.face.a<end);
    }
    const fascia=front(.075,.564,row.variant==='h2d-pro'?'Hardware':'Housing');
    assert(Math.abs(fascia.point.z-.233)<1e-6);
    const rear=(x,y,part)=>rayHit([x,y,-.30],[0,0,1],part);
    for(const y of [.551,.594])assert(Math.abs(rear(-.186,y,'Hardware').point.z+.257)<1e-6);
    assert(rear(-.082,.35).point.z>-.215,'chute should be recessed');
    const port=rear(-.128,.408,'Hardware');
    assert.equal(!!port&&port.point.z<-.242,row.variant==='h2d-pro');
    const down=[0,-1,0];
    const lid=rayHit([0,.70,.10],down,'Glazing');
    assert(lid&&Math.abs(lid.point.y-.6141)<1e-6);
    assert(Math.abs(rayHit([0,.7,.192],down).point.y-.626)<1e-6);
    assert(rayHit([.213,.7,.12],down).point.y>.6149);
  }
  if(['x1','x1c','x1e','p1s','p3c','p3c-combo'].includes(row.variant)){
    const bank=row.variant.startsWith('p3c'),legacy=row.variant==='p1s';
    const center=(bank?540:height-(legacy?5:21))*.00056;
    const z=-(bank?42:legacy?23:30)/2000;
    for(const s of [-1,1]){
      const towards=[-s,0,0];
      const panel=rayHit([s*.3,center,z],towards,legacy||bank||row.variant==='x1e'?'Housing':'Hardware');
      const badge=rayHit([s*.3,center,z-.009*s],towards);
      assert(badge&&panel&&badge.distance<panel.distance&&panel.distance-badge.distance<.0004);
    }
  }
  if(row.variant.startsWith('ams-3')||row.variant.endsWith('-combo')){
    const large=row.variant.includes('3h')||row.variant==='h3c-combo';
    const front=large?.145:.1255,rear=large?-.123:-.1035;
    const roof=model.root.getObjectByName('Glazing');
    model.root.updateMatrixWorld(true);
    const samples=[];
    for(let i=0;i<=16;i++){
      const z=rear+(front-rear)*i/16;
      const ray=new THREE.Raycaster(new THREE.Vector3(.017,height/1000+.01,z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObject(roof,false)[0];
      assert(hit&&hit.point.y>height/1000-.074);
      samples.push(hit.point.y);
    }
    assert(samples[0]-samples.at(-1)>.04);
    for(let i=1;i<samples.length;i++)assert(samples[i-1]>samples[i]);
    const normals=roof.geometry.attributes.normal;
    const arc=new Set();
    for(let j=0;j<normals.count;j++)
      if(normals.getY(j)>.15&&normals.getZ(j)>.1&&Math.abs(normals.getX(j))<1e-5)
        arc.add(normals.getZ(j).toFixed(4));
    assert(arc.size>=20);
    // Below the dual bank the side panel should be a transparent opening.
    const y=(height-(large?460:425)+(row.variant.endsWith('-combo')?(large?31:30):0)+90)/1000;
    const sideRay=new THREE.Raycaster(new THREE.Vector3(width/2000+.05,y,0),new THREE.Vector3(-1,0,0));
    const window=sideRay.intersectObject(roof,false)[0];
    assert(window&&window.distance<.07);
    const panel=sideRay.intersectObject(model.root.getObjectByName('Housing'),false)[0];
    assert(!panel||panel.distance>window.distance+.015);
    // The two hinge barrels sit outside the rear arc but within its footprint.
    for(const s of [-1,1]){
      const r=large?128:119,slope=large?.217:.205;
      const y=(height-r+r*Math.sin(Math.atan(slope)))/1000;
      const hit=rayHit([s*(large?480:405)*.000305,y,-.36],[0,0,1]);
      assert(hit&&hit.point.z<rear-r/1000);
    }
    const spool=model.root.getObjectByName('Housing').geometry.attributes.spool;
    assert(spool.array.every(Number.isFinite));
    assert(spool.array.some(q=>q>2)&&spool.array.some(q=>q<-.9));
  }

  if(row.variant==='e1'){
    assert.equal(row.category,'air-purifier');
    const ray=(x,y,z,d)=>new THREE.Raycaster(new THREE.Vector3(x,y,z).multiplyScalar(.001),new THREE.Vector3(0,0,d));
    model.root.updateMatrixWorld(true);
    const probe=(x,y,z,d)=>ray(x,y,z,d).intersectObject(model.root,true)[0].point.z*1000;
    assert(Math.abs(probe(-49,303,160,-1)-130.5)<.001);
    assert(Math.abs(probe(0,179,160,-1)-127)<.001);
    assert(Math.abs(probe(33,227,-160,1)+130.5)<.001);
    assert(probe(0,227,-160,1)>-115);
    assert(Math.abs(probe(0,54,-160,1)+120.5)<.001);
  }
  const parts=model.root.children.length;
  assert(parts>=2&&parts<=4);
  const bounds=new THREE.Box3().setFromObject(model.root);
  for(const [key,value] of [['min',[-width/2,0,-depth/2]],['max',[width/2,height,depth/2]]])
    bounds[key].toArray().forEach((x,k)=>assert(Math.abs(x*1000-value[k])<.001,key+' axis '+k));
  let count=0,retired=0;
  for(const [j,part] of model.root.children.entries()){
    const g=part.geometry,other=preview.children[j].geometry;
    const {position:p,normal:n,color:c}=g.attributes;
    for(const a of [p,n,c]){
      assert(a.array.every(Number.isFinite));assert.equal(a.count,p.count);
    }
    if(g.attributes.uv){
      assert.equal(g.attributes.uv.count,p.count);
      assert(g.attributes.uv.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    }
    for(const k of Object.keys(g.attributes))assert.deepEqual(g.attributes[k].array,other.attributes[k].array);
    assert.deepEqual(g.index.array,other.index.array);
    const a=new THREE.Vector3(),b=a.clone(),d=a.clone(),normal=a.clone();
    for(let k=0;k<g.index.count;k+=3){
      const [x,y,z]=g.index.array.subarray(k,k+3);
      a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y);d.fromBufferAttribute(p,z);
      const cross=b.sub(a).cross(d.sub(a));
      assert(cross.lengthSq()>0,row.id+' degenerate face '+k);
      assert(cross.dot(normal.fromBufferAttribute(n,x).add(a.fromBufferAttribute(n,y)).add(a.fromBufferAttribute(n,z)))>0,row.id+' inconsistent normal '+k);
      count++;
    }
    other.dispose();preview.children[j].material.dispose();
    g.addEventListener('dispose',()=>retired++);
  }
  model.dispose();model.dispose();assert.equal(retired,parts);
  assert(count>1000&&count<35000);
  console.log(row.id,count,'triangles');
}

// Apply the production rotation to the actual merged buffers and compare with
// an independent Three.js rotation. Whole faces must belong to a single side.
const ids=[
  "bambu-ams",
  "bambu-ams-2-pro",
  "bambu-ams-ht",
  "bambu-ams-3p",
  "bambu-ams-3h",
  "bambu-p3c-combo",
  "bambu-h3c-combo",
  "creality-cfs",
  "creality-k2-cfs",
  "creality-k2-pro-cfs",
  "creality-k2-plus-cfs",
  "qidi-box",
  "qidi-q2-box",
  "qidi-q2c-box",
  "qidi-plus5-box",
  "qidi-max4-box"
];
for(const id of ids){
  const asset=await load(id);
  const {height,depth}=asset.manifest.dimensionsMm;
  let found=0;
  asset.root.traverse(node=>{
    const lid=node.userData.lid;
    if(!lid)return;
    found++;
    const pivot=new THREE.Vector3(0,lid.y/1000,lid.z/1000);
    const buffers=node.children.map(({geometry:g,name})=>{
      const {position,normal}=g.attributes;
      const moving=new Uint8Array(position.count);
      for(const [batch,lo,hi] of lid.ranges)if(batch===name){
        assert(lo>=0&&hi<=position.count&&hi>lo);
        for(let i=lo;i<hi;i++)assert.equal(++moving[i],1);
      }
      const index=g.index.array;
      for(let i=0;i<index.length;i+=3){
        assert.equal(moving[index[i]],moving[index[i+1]]);
        assert.equal(moving[index[i]],moving[index[i+2]]);
      }
      return {g,moving,original:[position.clone(),normal.clone()]};
    });
    assert(buffers.some(b=>b.moving.includes(1))&&buffers.some(b=>b.moving.includes(0)));
    const v=new THREE.Vector3(),axis=new THREE.Vector3(1,0,0);
    for(const angle of [30,60,90]){
      const [rise,rear,front]=lidClearance(id,angle);
      for(const {g,original} of buffers){
        g.attributes.position.copyArray(original[0].array);
        g.attributes.normal.copyArray(original[1].array);
      }
      openLid(node,angle);
      const end=-angle*Math.PI/180;
      let up=height,back=depth/2,nose=depth/2;
      for(const {g,moving,original} of buffers){
        for(const [k,out] of [g.attributes.position,g.attributes.normal].entries()){
          for(let i=0;i<moving.length;i++){
            v.fromBufferAttribute(original[k],i);
            if(moving[i]){
              if(!k)v.sub(pivot);
              v.applyAxisAngle(axis,end);
              if(!k)v.add(pivot);
            }
            assert.equal(out.getX(i),original[k].getX(i));
            if(!moving[i]){
              assert.equal(out.getY(i),original[k].getY(i));
              assert.equal(out.getZ(i),original[k].getZ(i));
            }
            assert(Math.abs(out.getY(i)-v.y)<1e-7&&Math.abs(out.getZ(i)-v.z)<1e-7);
            if(k||!moving[i])continue;
            // Each coordinate is a sinusoid. Include stationary points,
            // even if the maximum is reached before the selected stop.
            const a=original[0].getY(i)-pivot.y,b=original[0].getZ(i)-pivot.z;
            const t=Math.atan2(b,a);
            for(const u of [0,-end,t,t+Math.PI/2,t-Math.PI/2]){
              if(u<0||u> -end)continue;
              v.set(0,a,b).applyAxisAngle(axis,-u).add(pivot).add(node.position);
              up=Math.max(up,v.y*1000);
              back=Math.max(back,-v.z*1000);nose=Math.max(nose,v.z*1000);
            }
          }
        }
      }
      assert.deepEqual([up-height,back-depth/2,nose-depth/2].map(Math.ceil),[rise,rear,front],id+' '+angle);
    }
  });
  assert.equal(found,1);
  asset.dispose();
}
assert.equal(lidClearance('bambu-ams-lite',0),undefined);
const attachment={xMm:0,zMm:0,yawDeg:0,parentId:'rack',surfaceId:'bottom'};
const unit={id:'system',machineId:'bambu-ams',configurationId:null,attachment};
const rack=createShelf({id:'rack',heightMm:485,levels:[{id:'bottom',topMm:100},{id:'upper',topMm:485}]});
const closed=createDefaultLayout({furniture:[rack],printers:[unit]},rows);
const change=(plan,patch)=>applyAction(plan,{type:'UPDATE_PRINTER',id:unit.id,patch},rows);
ui.update(closed,unit.id);
container.querySelector('[data-lid-angle="60"]').click();
const opened=applyAction(closed,actions.at(-1),rows);
ui.update(opened,unit.id);
assert.equal(container.querySelector('[data-lid-angle="60"]').getAttribute('aria-pressed'),'true');
assert.match(container.textContent,/365 mm/);
assert.deepEqual(deriveScene(opened,rows).printers[0].verticalRangeMm,[100,465]);
assert.deepEqual(parseLayout(serializeLayout(opened,rows),rows),opened);
assert.deepEqual(change(opened,{lidAngle:0}),closed);
assert.throws(()=>change(opened,{lidAngle:90}),e=>e.errors[0].code==='SHELF_BOARD_INTERSECTION');
for(const lidAngle of [15,120,'60',null,-30])assert.throws(()=>change(closed,{lidAngle}));
assert.throws(()=>change(closed,{machineId:'bambu-ams-lite',lidAngle:30}));
assert(!Object.hasOwn(change(opened,{machineId:'bambu-ams-2-pro'}).printers[0],'lidAngle'));
assert.equal(closed.printers[0].lidAngle,undefined);
const copy=proposePlacement(state,{kind:'printer',machineId:unit.machineId,id:'copy',copy:opened.printers[0],
  xMm:0,zMm:0,yawDeg:90,parentId:'desk',surfaceId:'top',snapMm:0},rows);
assert(copy.valid);assert.equal(copy.state.printers[0].lidAngle,60);
const whalen=createWhalenRack('whalen-cus48zb-sv',{id:'rack'});
const shelved={...unit,attachment:{...attachment,surfaceId:'level-1'}};
const onRack=createDefaultLayout({furniture:[whalen],printers:[shelved]},rows);
const blocked=change(onRack,{lidAngle:60});
assert.throws(()=>change(blocked,{lidAngle:90}),e=>e.errors[0].code==='SHELF_BOARD_INTERSECTION');
const imported=createDefaultLayout({furniture:[whalen],printers:[{...shelved,lidAngle:90}]},rows);
assert(validatePlacement(imported,rows).some(i=>i.code==='SHELF_BOARD_INTERSECTION'));
const floor=(xMm=0,yawDeg=0,id=unit.id)=>({...unit,id,attachment:{parentId:null,surfaceId:'floor',xMm,zMm:0,yawDeg}});
const nearWall=createDefaultLayout({printers:[floor(-1790,90)]},rows);
assert.throws(()=>change(nearWall,{lidAngle:90}),e=>e.errors[0].code==='ROOM_OUT_OF_BOUNDS');
const low=createDefaultLayout({room:{...closed.room,wallHeightMm:360},printers:[floor()]},rows);
assert.throws(()=>change(low,{lidAngle:60}),e=>e.errors[0].code==='ROOM_HEIGHT_EXCEEDED');
const neighbors=createDefaultLayout({printers:[floor(0,90),floor(-315,90,'peer')]},rows);
const oneOpen=change(neighbors,{lidAngle:30});
assert(!Object.hasOwn(oneOpen.printers[1],'lidAngle'));
assert.throws(()=>change(oneOpen,{lidAngle:60}),e=>e.errors[0].code==='ENVELOPE_OVERLAP');
console.log('Lid clearance and rigid motion:',ids.length,'models at three angles');
ui.dispose();
