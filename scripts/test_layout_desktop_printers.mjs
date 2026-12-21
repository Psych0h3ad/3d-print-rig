import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {checkPrinterInterior} from './fixtures/layout_printer_interior.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {createDefaultLayout,createDesk,deriveScene,parseLayout,serializeLayout,applyAction} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';

import {STATIONS,createStation,createStationCache} from '../site/layout/layout-stations.mjs';
import {DESKTOP_PRINTERS,createDesktopPrinter,createToolheadLeads} from '../site/layout/layout-desktop-printers.mjs';

const expected={
  q3d:[405,475,441],smart5:[322,344,410],plus5:[500,488,558],max4:[558,578,612],q2:[402,438,494],q2c:[402,438,494],
  plus4:[505,487,550],'q1-pro':[477,467,489],'x-max-3':[553,553,601],'x-plus-3':[511,527,529],
  'x-smart-3':[370,362,397],box:[357,300,234],'polar-cooler':[234,92,214],
  k2:[404,436,545],'k2-pro':[445,477,573],'k2-plus':[495,515,640],
  'k2-se':[355,355,482],'k2-se-4c':[355,355,715],'k3-4':[600,482,536],k3:[420,482,536],cfs:[379,314,276],
  ad5x:[462,402,542],'creator-5':[520,443,710],'creator-5-pro':[520,425,722],
  'centauri-carbon':[496,442,490],'centauri-carbon-2-combo':[500,480,743],
  mc8:[635,635,868],'mc8-pro':[635,647,871],
};
assert.deepEqual(DESKTOP_PRINTERS.filter(m=>!m.boxBase).map(m=>m.variant),Object.keys(expected));
const rows=DESKTOP_PRINTERS.map(m=>({...m,widthMm:m.dimensionsMm.width,
  depthMm:m.dimensionsMm.depth,heightMm:m.dimensionsMm.height}));
const load=createLayoutEquipmentLoader({delegate(){assert.fail('Unexpected printer download');}});
const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
doc.body.append(container);
const ui=createLayoutUI({container,catalog:rows,t:createLayoutTranslator('ja'),onAction:a=>actions.push(a)});
let state=createDefaultLayout({furniture:[createDesk({id:'desk',widthMm:1600,depthMm:600,heightMm:750})]},rows);
ui.update(state,null);
assert.deepEqual(rows.filter(m=>m.boxBase).map(m=>m.boxBase),['qidi-plus5','qidi-max4','qidi-q2','qidi-q2c','creality-k2','creality-k2-pro','creality-k2-plus']);
for(const row of DESKTOP_PRINTERS.filter(m=>!m.boxBase)){
  const chooser=container.querySelector('#layout-'+row.family);
  assert.deepEqual([...chooser.options].map(o=>o.value),rows.filter(m=>!m.boxBase&&m.family===row.family).map(m=>m.id));
  assert.equal(row.id,row.family+'-'+row.variant);
  const flash=['ad5x','creator-5','creator-5-pro'].includes(row.variant),elegoo=row.variant.startsWith('centauri-');
  const axiloop=['mc8','mc8-pro'].includes(row.variant);
  assert.equal(row.family,axiloop?'axiloop':flash?'flashforge':elegoo?'elegoo':row.variant.startsWith('k')||row.variant==='cfs'?'creality':'qidi');
  const [width,depth,height]=expected[row.variant];
  assert.deepEqual(row.dimensionsMm,{width,depth,height});
  assert.equal(new URL(row.sourceURL).protocol,'https:');
  chooser.value=row.id;
  container.querySelector('[data-layout-command="layout.'+row.family+'.add"]').click();
  assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:row.id});
  const spec={...actions.at(-1),id:'sample',parentId:'desk',surfaceId:'top',xMm:0,zMm:0,yawDeg:90,snapMm:0};
  const result=proposePlacement(state,spec,rows);
  assert(result.valid,JSON.stringify(result.issues));
  const baseWidth=axiloop?466:row.variant==='k3-4'?420:width;
  assert(!proposePlacement(state,{...spec,zMm:301-baseWidth/2},rows).valid,'1 mm overhang');
  assert(!proposePlacement(result.state,{...spec,id:'clone',xMm:depth-1},rows).valid,'1 mm overlap');
  const saved=serializeLayout(result.state,rows);
  const loaded=parseLayout(saved,rows);
  assert.equal(serializeLayout(loaded,rows),saved);
  const placed=deriveScene(loaded,rows).printers[0];
  assert.equal(placed.positionM.y,.75);assert.equal(placed.yawRad,Math.PI/2);
  ui.update(loaded,spec.id);
  assert.equal(container.querySelector('[data-layout-source-link]').href,row.sourceURL);
  assert.match(container.textContent,row.variant==='polar-cooler'?/ホース/:/チューブ/);
  const model=await load(row.id),preview=createDesktopPrinter(THREE,row);
  checkPrinterInterior(model.root,row);
  await assert.rejects(load(row.id),e=>e.code==='LAYOUT_MODEL_STILL_OWNED');
  assert.equal(model.source.manufacturerCAD,false);
  assert.equal(model.source.category,row.category);
  const {frontPane,toolCenter,panelCenter,rollCenter}=model.root.userData;
  assert.equal(!!frontPane,row.category==='printer'&&!row.variant.startsWith('k2-se')&&!['ad5x','creator-5','mc8'].includes(row.variant));
  assert.equal(!!toolCenter,row.category==='printer');
  assert.equal(!!panelCenter,row.category==='printer');
  assert.equal(!!rollCenter,row.category==='filament-system');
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
  model.root.updateMatrixWorld(true);
  // Check visible exterior landmarks from outside the housing, in millimetres.
  const surface=(batch,origin,direction)=>{
    const ray=new THREE.Raycaster(new THREE.Vector3(...origin).multiplyScalar(.001),new THREE.Vector3(...direction));
    const [hit]=ray.intersectObject(model.root.getObjectByName(batch));
    assert(hit,row.id+' missing '+batch+' at '+origin);
    return hit.point.multiplyScalar(1000);
  };
  if(row.variant==='q3d'){
    const front=(batch,x,y)=>surface(batch,[x,y,265],[0,0,-1]).z;
    assert(Math.abs(panelCenter[0]*1000-92)<.001,'Q3D display on the right');
    assert(front('Hardware',0,367)>front('Hardware',0,422),'Upper fascia slopes toward the door');
    assert(front('Hardware',-175,200)>front('Hardware',-198,200),'Left stile');
    assert(front('Hardware',175,200)>front('Hardware',198,200),'Right stile');
    for(const s of [-1,1]){
      const side=(batch,y)=>s*surface(batch,[s*226,y,0],[-s,0,0]).x;
      assert(Math.abs(side('Glazing',338)-195)<.001,'High side window');
      const across=new THREE.Raycaster(new THREE.Vector3(s*.226,.338,0),new THREE.Vector3(-s,0,0),0,.036);
      assert.equal(across.intersectObject(model.root.getObjectByName('Housing')).length,0,'Clear window opening');
      for(const y of [270,397])assert(Math.abs(side('Housing',y)-202.5)<.001,'Continuous side panel');
    }
    const center=new THREE.Vector3(.001,.299,.205);
    const intake=new THREE.Raycaster(center,new THREE.Vector3(0,0,-1),0,.07);
    assert(Math.abs(intake.intersectObject(model.root.getObjectByName('Housing'))[0].point.z-.164)<1e-6,'Intake hub');
    intake.ray.origin.x=.015;
    assert(Math.abs(intake.intersectObject(model.root.getObjectByName('Hardware'))[0].point.z-.162)<1e-6,'Intake ring');
    assert(Math.abs(front('Display',0,70.7)-137)<.001,'Bed status bar');
  }
  if(['k2','k2-pro','k2-plus'].includes(row.variant)){
    const plus=row.variant==='k2-plus',radius=plus?14:row.variant==='k2-pro'?34:31;
    const base=plus?18:10,top=height-14,front=depth/2-32,rear=-depth/2+13;
    const pane=model.root.getObjectByName('Glazing').material,copy=pane.clone();
    assert.notEqual(copy,pane);
    assert.equal(copy.onBeforeCompile,pane.onBeforeCompile,'Export keeps the side panel tint');
    assert.equal(copy.customProgramCacheKey(),pane.customProgramCacheKey());
    copy.dispose();
    // Probe the shoulders on each side of the fascia joint and down both
    // rails. The outside is a twelve-facet quarter arc at every section.
    for(const s of [-1,1])for(const t of [-1,1]){
      const x=s*(width/2-radius),y=t>0?top-radius:base+radius;
      const footX=x-20*s,footZ=t>0?front-38:rear+38;
      for(const dx of [-15,15]){
        const foot=surface('Housing',[footX+dx,-5,footZ],[0,1,0]);
        assert(Math.abs(foot.y)<.001,row.id+' foot under flat base');
      }
      for(const j of [1,5,10]){
        const angle=(j+.5)*Math.PI/24,u=s*Math.cos(angle),v=t*Math.sin(angle);
        for(const z of [front-13,front-21,0,rear+9]){
          const hit=surface('Hardware',[x+u*(radius+20),y+v*(radius+20),z],[-u,-v,0]);
          assert(Math.abs(Math.hypot(hit.x-x,hit.y-y)-radius*Math.cos(Math.PI/48))<.001,
            row.id+' continuous rounded frame '+[s,t,j,z]);
        }
      }
    }
    for(const sign of [-1,1]){
      const side=surface(plus?'Hardware':'Glazing',[sign*(width/2+20),height/2,64],[-sign,0,0]);
      assert(Math.abs(sign*side.x-(width/2-(plus?2.6:1.6)))<.001,row.id+' panel inset');
    }
    assert(Math.abs(surface('Glazing',[0,height/2,depth/2+20],[0,0,-1]).z-front+1.5)<.001,'Door reveal');
  }
  if(axiloop){
    const enclosed=row.variant==='mc8-pro',body=enclosed?595:553;
    assert.deepEqual(row.supportFootprintMm,[[-233,depth/2-body],[233,depth/2-body],[233,depth/2],[-233,depth/2]]);
    // At 90 degrees the support test above uses the housing. At zero, the
    // rear connections must clear the wall even when the housing fits.
    const aligned={...spec,yawDeg:0,zMm:300-depth/2};
    assert(proposePlacement(state,aligned,rows).valid);
    assert(!proposePlacement(state,{...aligned,zMm:aligned.zMm+1},rows).valid);
    assert(!proposePlacement(state,{...aligned,zMm:aligned.zMm+body-601},rows).valid);
    for(const sign of [-1,1])for(const y of [112,430])for(const z of [depth/2-130,depth/2-390]){
      const spindle=surface('Hardware',[sign*360,y+.7,z],[-sign,0,0]);
      assert(Math.abs(sign*spindle.x-317.5)<.001,row.id+' spindle');
      const rim=surface('Housing',[sign*360,y+66,z+34],[-sign,0,0]);
      assert(Math.abs(sign*rim.x-308)<.001,row.id+' flange');
    }
    const crown=enclosed?832:868,tail=enclosed?depth/2-body-27:-depth/2+4;
    for(let i=0;i<8;i++){
      const x=(i-3.5)*42,z=i===2?depth/2-152:depth/2-body+83;
      const crest=surface('Housing',[x,900,(z+tail)/2],[0,-1,0]);
      assert(Math.abs(crest.y-crown)<.001,row.id+' tube '+i);
      const nozzle=surface('Hardware',[x+.3,200,z+.3],[0,1,0]);
      assert(Math.abs(nozzle.y-372)<.001,row.id+' tool '+i);
    }
    if(enclosed)assert(Math.abs(surface('Glazing',[0,900,11],[0,-1,0]).y-871)<.001);
    else assert(!model.root.getObjectByName('Glazing'));
  }
  if(flash||elegoo){
    const cc1=row.variant==='centauri-carbon',ad=row.variant==='ad5x';
    const offsets=cc1?[0]:[ad?-101:-108,ad?101:108];
    for(const y of cc1?[169]:ad?[137,346]:elegoo?[137,353]:[129,345])for(const z of offsets){
      const center=surface('Housing',[width/2+10,y+.2,z],[-1,0,0]);
      assert(center.x>=width/2-.001,row.id+' reel hub');
    }
    if(!cc1){
      const cap=row.variant==='creator-5-pro'||elegoo;
      const top=new THREE.Raycaster(new THREE.Vector3(-.03,height*.001+.01,.01),new THREE.Vector3(0,-1,0),0,.03);
      assert.equal(top.intersectObject(model.root,true).some(hit=>hit.object.name==='Glazing'),cap);
    }
  }
  if(['max4','plus5'].includes(row.variant)){
    const edge=(x,y)=>surface('Hardware',[x,y,350],[0,0,-1]).z;
    const max=row.variant==='max4',top=height-(max?3:15),bottom=6;
    const stile=width*(max?.092:.105),sill=top*.078,bar=top*(max?.15:.134);
    for(const sign of [-1,1]){
      const at=t=>sign*(width/2-stile*t);
      assert(edge(at(.82),220)>edge(at(.14),220)+8,'side slopes towards the door');
    }
    const x=max?0:width*.23;
    assert(edge(x,top-bar*.82)>edge(x,top-bar*.14)+8,'top slope');
    assert(edge(0,bottom+sill*.82)>edge(0,bottom+sill*.14)+8,'lower slope');
    assert(Math.abs(surface('Glazing',[0,210,350],[0,0,-1]).z-(depth/2-10.5))<.001);
  }
  if(row.variant==='smart5'){
    assert(Math.abs(surface('Glazing',[45,180,240],[0,0,-1]).z-161)<.001);
    assert(Math.abs(surface('Glazing',[240,286,0],[-1,0,0]).x-161)<.001);
  }
  if(row.variant==='q2'){
    // Read the actual metal mitres from the front. The inner lip projects
    // towards the viewer on both uprights and the cross rails.
    const edge=(x,y)=>surface('Hardware',[x,y,300],[0,0,-1]).z;
    for(const side of [-1,1])assert(edge(side*173,200)>edge(side*191,200)+7);
    assert(edge(0,35)>edge(0,18)+7);
    assert(edge(-113,421)>edge(-113,469)+7);
    assert(Math.abs(surface('Glazing',[0,210,300],[0,0,-1]).z-208.5)<.001);
    assert.equal(createToolheadLeads(THREE,row.id),null);
  }
  if(row.variant==='k3'){
    assert.match(container.textContent,/735 mm/);
    assert.equal(placed.verticalRangeMm[1],1485);
    const x=placed.worldEnvelopeMm.map(p=>p[0]);
    assert.equal(Math.max(...x)-Math.min(...x),547);
    // A desktop close to the rear edge still supports the unmodified feet.
    assert(proposePlacement(state,{...spec,yawDeg:0,zMm:-59},rows).valid);
    const u1='snapmaker_u1_layout_reference';
    const leads=(id,variant,low,high)=>{
      const mesh=createToolheadLeads(THREE,id,variant);
      const g=mesh.geometry,{position:p,normal:n,color}=g.attributes;
      assert(mesh.material.vertexColors&&p.count===n.count&&color.count===p.count);
      for(const attr of [p,n,color])assert(attr.array.every(Number.isFinite));
      assert(g.index.array.every(i=>i<p.count));
      const [a,b,c,v]=Array.from({length:4},()=>new THREE.Vector3());
      let crossings=0;
      for(let i=0;i<g.index.count;i+=3){
        a.fromBufferAttribute(p,g.index.getX(i));b.fromBufferAttribute(p,g.index.getX(i+1));c.fromBufferAttribute(p,g.index.getX(i+2));
        if(Math.min(a.y,b.y,c.y)<.6&&Math.max(a.y,b.y,c.y)>.6)crossings++;
        assert(b.sub(a).cross(c.sub(a)).dot(v.fromBufferAttribute(n,g.index.getX(i)))>0);
      }
      assert(crossings>=256,'four cable and tube pairs above the housing');
      const box=new THREE.Box3().setFromObject(mesh);
      assert(box.min.z>=low&&box.max.y>.715&&box.max.y<=high);
      g.dispose();mesh.material.dispose();
      return box;
    };
    assert(leads(row.id,'standalone',-.306,.735).min.z<-.302);
    const standalone=leads(u1,'standalone',-.285,.730);
    assert(standalone.min.y<.14&&standalone.min.z<-.28);
    assert(leads(u1,'docked',-.273,.730).min.y>.37,'no feed lines to removed side feeders');
  }
  const fans={
    'k2-plus':[[-105,322],[0,322],[105,322]],
    'k2-pro':[[0,506]],k2:[[0,478]],q2:[[98.49,311.35],[61.506,107]],
  };
  for(const [x,y] of fans[row.variant]??[]){
    // Probe within opposing cap triangles, away from their shared center.
    for(const dx of [-2,2]){
      const z=surface('Housing',[x+dx,y+.7,-depth/2-10],[0,0,1]).z;
      assert(Math.abs(z+depth/2)<.001,row.id+' rear fan hub '+x+' '+z);
    }
  }
  if(['q2','q2c'].includes(row.variant)){
    // The outlet and the small label above the inlet are distinct surfaces.
    const rearDepth=(x,y)=>surface('Housing',[x,y,-depth/2-10],[0,0,1]).z+depth/2;
    assert(Math.abs(rearDepth(60.3,49))<.001);
    assert(Math.abs(rearDepth(123,100)-4.2)<.001);
    assert(rearDepth(83,49)>4.8);
  }
  if(row.variant==='k2-se-4c'){
    for(const y of [268,415])for(const z of [-88,64])
      assert(Math.abs(surface('Hardware',[200,y+1,z+.4],[-1,0,0]).x-width/2)<.001,'4C spindle cap');
  }
  if(row.variant==='k3'){
    // Official K3 overview, holder installation and rear loader (1.1, 2.2, 2.3).
    const seats=model.root.userData.k3Holders;
    // Check the glass inset separately from the fascia, touchscreen and low-profile grip.
    const pane=model.root.getObjectByName('Glazing').geometry.attributes.position;
    const p=new THREE.Box3().setFromBufferAttribute(pane);
    for(const [value,mm] of [[p.min.x,-171],[p.max.x,171],[p.min.y,33],[p.max.y,439]])
      assert(Math.abs(value*1000-mm)<.001,'K3 glazing outline');
    assert(Math.abs(panelCenter[0]*1000-109)<.001);
    assert(Math.abs(panelCenter[1]*1000-487)<.001);
    assert(Math.abs(surface('Housing',[160,236,270],[0,0,-1]).z-241)<.001);
    assert.deepEqual(seats.map(p=>p.id),[1,2,3,4]);
    for(const sign of [-1,1]){
      const [top,bottom]=seats.filter(p=>Math.sign(p.x)===sign);
      assert.equal(top.z,bottom.z);
      assert(top.y-bottom.y>202);
      assert(Math.abs(top.z)<12);
      for(const {x,y,z} of [top,bottom]){
        const sideAt=dz=>surface('Housing',[sign*260,y+1,z+dz],[-sign,0,0]).x;
        assert(Math.abs(sideAt(.5)-x)<.001);
        for(const offset of [-97,97])assert(Math.abs(sideAt(offset))<width/2-1,'no offset spindle');
      }
    }
    for(const x of [-90,-30,30,90]){
      const head=surface('Hardware',[x+.5,560,-147],[0,-1,0]);
      assert(Math.abs(head.y-474.5)<.001,'rear dock '+x);
    }
  }
  if(row.variant==='cfs'){
    assert.equal(row.label,'Creality CFS');
    assert.equal(row.category,'filament-system');
    assert.equal(model.root.children.length,4);
    const topAt=z=>surface('Glazing',[4,300,z],[0,-1,0]).y;
    assert(Math.abs(topAt(-61)-276)<.001);
    assert(topAt(35)>topAt(70)&&topAt(70)>topAt(109),'Curved hood');
    for(const x of [-121.5,-40.5,40.5,121.5]){
      assert(Math.abs(surface('Hardware',[x+.2,71,-175],[0,0,1]).z+157)<.001);
      const c=surface('Housing',[x,300,-7],[0,-1,0]);
      assert(c.y>238&&c.y<241,'Wound reel');
    }
    const front=x=>surface('Housing',[x,62,185],[0,0,-1]).z;
    assert(front(175)>front(0)+12,'Recessed display');
    assert(Math.abs(surface('Display',[0,62,185],[0,0,-1]).z-140.15)<.001);
  }
  if(row.variant==='box'){
    const crown=z=>surface('Glazing',[20,260,z],[0,-1,0]).y;
    for(const z of [-108,-67,0,20,64,108]){
      const y=234-51*Math.max(0,z+42)/183;
      assert(Math.abs(crown(z)-y)<.001,'flat crown and folded clear lid');
    }
    for(const x of [-114,-41,49,111])
      assert(Math.abs(surface('Hardware',[x+.3,18,-170],[0,0,1]).z+150)<.001,'individual outlet');
    assert.equal(row.label,'QIDI BOX');
  }
  if(row.variant==='polar-cooler'){
    assert.equal(row.category,'extruder-cooler');
    const guard=(x,y)=>surface('Hardware',[x,y,86],[0,0,-1]).z;
    assert(Math.abs(guard(-61,163)-45.85)<.001,'solid cross brace');
    for(const side of [-1,1])for(const dy of [-1,1]){
      const ray=new THREE.Raycaster(new THREE.Vector3(-.061+side*.015,.147+dy*.015,.086),new THREE.Vector3(0,0,-1));
      const [hit]=ray.intersectObject(model.root,true);
      assert(hit&&hit.point.z<.042&&hit.point.z>.036,'open quarter grille with impeller behind');
    }
    assert(Math.abs(surface('Housing',[99.1,240,3.2],[0,-1,0]).y-214)<.001,'air outlet');
    const gap=new THREE.Raycaster(new THREE.Vector3(-.15,.147,0),new THREE.Vector3(1,0,0));
    assert(Math.abs(gap.intersectObject(model.root,true)[0].point.x+.110)<1e-6,'perforated side');
    assert(Math.abs(surface('Hardware',[-150,147,3.3],[1,0,0]).x+117)<.001,'ligament');
  }
  if(frontPane){
    const v=new THREE.Vector3(...frontPane.pivot);
    // The MC8 Pro canopy starts above the door. Sample the door centre.
    const origin=new THREE.Vector3(0,row.variant==='mc8-pro'?.233:height*.0005,1);
    const hits=new THREE.Raycaster(origin,new THREE.Vector3(0,0,-1)).intersectObject(model.root.getObjectByName('Glazing'));
    assert(hits.length&&hits[0].point.z>v.z&&hits[0].point.z<v.z+.002,row.id);
  }
  if(panelCenter){
    const origin=new THREE.Vector3(...panelCenter);origin.z+=.1;
    const hits=new THREE.Raycaster(origin,new THREE.Vector3(0,0,-1)).intersectObject(model.root.getObjectByName('Display'));
    assert(hits.length&&hits[0].uv.y>.5,row.id+' panel');
    // Sample inside the LCD from its own normal, including the tilted consoles.
    // Test the first hit against every batch so a bezel or bracket cannot cover it.
    const screen=hits[0].object,{position,normal,uv}=screen.geometry.attributes;
    const corners=[];
    for(let i=0;i<position.count;i++)if(uv.getY(i)>.51&&uv.getX(i)<.955)corners.push(i);
    assert.equal(corners.length,4,row.id+' LCD quad');
    const [a,b,c,d]=corners.map(i=>new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(screen.matrixWorld));
    const n=new THREE.Vector3().fromBufferAttribute(normal,corners[0]).transformDirection(screen.matrixWorld);
    const ray=new THREE.Raycaster(),p=new THREE.Vector3(),q=new THREE.Vector3();
    ray.ray.direction.copy(n).negate();
    for(let x=0;x<15;x++)for(let y=0;y<9;y++){
      const u=(x+.5)/15;
      p.lerpVectors(a,b,u).lerp(q.lerpVectors(c,d,u),(y+.5)/9);
      ray.ray.origin.copy(p).addScaledVector(n,.12);
      const [hit]=ray.intersectObject(model.root,true);
      assert(hit?.object===screen&&Math.abs(hit.distance-.12)<1e-6,row.id+' panel occluded at '+x+','+y);
    }
  }
  if(row.variant==='k3-4'){
    assert.deepEqual(model.root.userData.k3Holders.map(m=>m.id),[1,2,3,4]);
    for(const {x,y,z} of model.root.userData.k3Holders){
      const s=Math.sign(x),side=(dy,dz)=>s*surface('Housing',[s*310,y+dy,z+dz],[-s,0,0]).x;
      for(const [radius,extent]of [[1,300],[30,288],[66,285],[98,288]])
        assert(Math.abs(side(radius,.1)-extent)<.01,'holder, core, filament, rim '+radius);
      assert(side(105,0)<211);
    }
    assert.equal(placed.verticalRangeMm[1]-placed.verticalRangeMm[0],735);
    const span=i=>Math.round(Math.max(...placed.worldEnvelopeMm.map(p=>p[i]))-Math.min(...placed.worldEnvelopeMm.map(p=>p[i])));
    assert.deepEqual([span(0),span(1)],[547,600]);
    const leads=createToolheadLeads(THREE,row.id),box=new THREE.Box3().setFromObject(leads);
    assert(box.min.x<-.226&&box.max.x>.226&&box.min.z>=-.306&&box.max.y<=.735);
    assert(box.min.x>=-.3&&box.max.x<=.3);leads.geometry.dispose();leads.material.dispose();
    container.querySelector('[data-layout-command="layout.k3.remove"]').click();
    const bare=applyAction(loaded,actions.at(-1),rows);
    assert.equal(bare.printers[0].machineId,'creality-k3');
    ui.update(bare,spec.id);
    container.querySelector('[data-layout-command="layout.k3.add"]').click();
    assert.equal(serializeLayout(applyAction(bare,actions.at(-1),rows),rows),saved);
    const floor={...spec,parentId:null,surfaceId:'floor',yawDeg:0,xMm:0,zMm:1100};
    const trial=proposePlacement(state,{...floor,machineId:'creality-k3'},rows);
    assert(trial.valid,JSON.stringify(trial.issues));
    const neighbor=proposePlacement(trial.state,{...floor,id:'other',machineId:'creality-k3',xMm:509},rows);
    assert(neighbor.valid,JSON.stringify(neighbor.issues));
    assert.throws(()=>applyAction(neighbor.state,actions.at(-1),rows),e=>e.errors[0].code==='ENVELOPE_OVERLAP');
    const flush=proposePlacement(trial.state,{...floor,id:'other',machineId:'creality-k3',xMm:510},rows);
    assert(flush.valid);assert.equal(applyAction(flush.state,actions.at(-1),rows).printers[0].machineId,row.id);
  }
  if(row.variant==='k3'||row.variant==='k3-4'||row.variant==='k2-pro'){
    const down=new THREE.Raycaster(new THREE.Vector3(.003,height*.001+.01,.006),new THREE.Vector3(0,-1,0),0,.06);
    const glazed=down.intersectObject(model.root.getObjectByName('Glazing')).length>0;
    assert.equal(glazed,row.variant==='k2-pro',row.id+' roof glazing');
  }
  const parts=model.root.children.length;
  assert(parts>=2&&parts<=4);
  const bounds=new THREE.Box3().setFromObject(model.root);
  for(const [key,value] of [['min',[-width/2,0,-depth/2]],['max',[width/2,height,depth/2]]])
    bounds[key].toArray().forEach((x,k)=>assert(Math.abs(x*1000-value[k])<.001,row.id+' '+key+' axis '+k+' '+x*1000));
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
for(const row of rows.filter(m=>m.boxBase)){
  const base=rows.find(m=>m.id===row.boxBase);
  const start=proposePlacement(state,{kind:'printer',machineId:base.id,id:'combo',parentId:'desk',surfaceId:'top',xMm:0,zMm:0,yawDeg:90},rows);
  assert(start.valid,base.id);
  ui.update(start.state,'combo');
  const cfs=base.family==='creality',key=cfs?'layout.cfs.':'layout.box.';
  const action=s=>container.querySelector('[data-layout-command="'+key+s+'"]');
  if(cfs){
    action('side').click();
    assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:'creality-cfs'});
    assert.equal(row.heightMm,base.heightMm-14+276);
  }
  action('onTop').click();
  const mounted=applyAction(start.state,actions.at(-1),rows);
  assert.equal(mounted.printers[0].machineId,row.id);
  const saved=serializeLayout(mounted,rows);
  ui.update(parseLayout(saved,rows),'combo');
  if(cfs)assert(container.textContent.includes('CFS')&&!container.textContent.includes('天面のQIDI BOXを外す'));
  action('takeOff').click();
  assert.deepEqual(applyAction(mounted,actions.at(-1),rows),start.state);
  const model=await load(row.id);
  checkPrinterInterior(model.root,row);
  const box=model.root.getObjectByName(cfs?'Creality CFS':'QIDI BOX');
  const b=new THREE.Box3().setFromObject(box),p=new THREE.Box3().setFromObject(model.root);
  assert(Math.abs(b.min.y*1000-row.roofMm)<.001&&Math.abs(b.max.y-p.max.y)<1e-6);
  assert(b.max.z*1000<base.depthMm/2-(cfs?49:95)&&b.min.z*1000>-base.depthMm/2+13);
  if(cfs){
    assert(Math.abs(p.max.y*1000-row.heightMm)<.001);
    assert.equal(b.min.y,Math.fround(row.roofMm*.001));
    const local=new THREE.Vector3();
    for(const child of box.children){
      const pos=child.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        local.fromBufferAttribute(pos,i).multiplyScalar(1000);
        if(local.y<16.99)assert(Math.abs(local.x)>=95.99&&Math.abs(local.x)<=150.01&&
          Math.abs(Math.abs(local.z)-101)<17.01,'Only the four feet extend below the tray');
      }
    }
    const handle=base.depthMm/2-49-72,front=b.max.z*1000;
    const origin=new THREE.Vector3(.001,base.heightMm*.001+.0001,
      (front>handle-12.5?Math.min(handle,front-4.5):handle)*.001);
    const [tray]=new THREE.Raycaster(origin,new THREE.Vector3(0,1,0)).intersectObject(box,true);
    const [grip]=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObject(model.root,true);
    assert(Math.abs(grip.point.y*1000-base.heightMm)<.001);
    // On Plus the handle faces the 45-degree bevel 1.5 mm above the tray.
    const gap=base.variant==='k2-plus'?4.5:3;
    assert(front>handle-12.5&&Math.abs((tray.point.y-grip.point.y)*1000-gap)<.001,'Clearance above the lid handle');
  }
  const glass=model.root.getObjectByName('Glazing');
  const down=new THREE.Vector3(0,-1,0);
  for(const x of (cfs?[-123,123]:[-142,142]))for(const z of (cfs?[-101,101]:[-117,117])){
    const origin=new THREE.Vector3(x*.001,b.min.y+.001,(z+row.boxZMm)*.001);
    const [hit]=new THREE.Raycaster(origin,down).intersectObject(glass);
    assert(hit&&Math.abs(hit.point.y-b.min.y)<.000001,row.id+' glass below foot');
    if(cfs)for(const dx of [-24,24])for(const dz of [-14,14]){
      const corner=origin.clone().add(new THREE.Vector3(dx*.001,0,dz*.001));
      const [pane]=new THREE.Raycaster(corner,down).intersectObject(glass);
      assert(pane&&Math.abs(pane.point.y-b.min.y)<.000001,row.id+' pane beneath pad corner');
    }
  }
  model.dispose();
}
const search=container.querySelector('#layout-catalog-search');
const query=text=>{search.value=text;search.dispatch('input');};
const item=id=>container.querySelector('[data-catalog-id="'+id+'"]');
for(const lang of ['ja','en','es','ko','ru','de']){
  ui.setLocale(createLayoutTranslator(lang));
  query('K3');
  assert(!item('creality-k3-4').hidden&&!item('creality-k3').hidden);
  item('creality-k3-4').click();assert.equal(actions.at(-1).machineId,'creality-k3-4');
  query('cc2');assert(!item('elegoo-centauri-carbon-2-combo').hidden);
  query('cooler qidi');assert(!item('qidi-polar-cooler').hidden);
  container.querySelector('[data-catalog-type="printers"]').click();
  assert(item('qidi-polar-cooler').hidden);
  container.querySelector('[data-catalog-type="gear"]').click();
  assert(!item('qidi-polar-cooler').hidden);
  query('CFS');assert(!item('creality-cfs').hidden);
  item('creality-cfs').click();assert.equal(actions.at(-1).machineId,'creality-cfs');
  query('Whalen');
  const shelf=container.querySelector('[data-layout-command="layout.addWhalen48"]');
  assert(shelf.hidden);
  container.querySelector('[data-catalog-type="furniture"]').click();assert(!shelf.hidden);
  container.querySelector('[data-catalog-type="all"]').click();
  query('');assert(item('creality-k3-4').hidden);
}
assert.deepEqual(STATIONS.map(s=>s.key),['panda','naked','bambu','enclosed','frame']);
const cache=createStationCache(THREE);
for(const row of STATIONS){
  const desk=createStation(row.id);
  const layout=createDefaultLayout({furniture:[desk]},rows);
  ui.update(layout,desk.id);
  assert(container.textContent.includes(row.label));
  const group=cache.create(row.id),size=new THREE.Box3().setFromObject(group);
  for(const [axis,mm]of [['x',row.widthMm],['y',row.heightMm],['z',row.depthMm]]){
    assert(Math.abs((size.max[axis]-size.min[axis])*1000-mm)<.001,row.id+' '+axis);
    assert(Math.abs(size.min[axis]*1000+(axis==='y'?0:mm/2))<.001);
  }
  for(const mesh of group.children){
    const g=mesh.geometry;
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
    assert(g.index.array.every(i=>i<g.attributes.position.count));
  }
  const spec={type:'add',kind:'printer',machineId:'qidi-smart5',id:'device',parentId:desk.id,surfaceId:'top',xMm:0,zMm:0,yawDeg:0,snapMm:0};
  const placed=proposePlacement(layout,spec,rows);
  assert(placed.valid,JSON.stringify(placed.issues));
  const plan=parseLayout(serializeLayout(placed.state,rows),rows);
  const before=deriveScene(plan,rows).printers[0];
  assert(Math.abs(before.positionM.y*1000-row.heightMm)<1e-6);
  assert(!proposePlacement(layout,{...spec,xMm:row.widthMm/2-160},rows).valid);
  for(const patch of [{modelId:'unknown'},{widthMm:row.widthMm+1},{depthMm:row.depthMm-1},{heightMm:row.heightMm+1}])
    assert.throws(()=>parseLayout(JSON.stringify({...plan,furniture:[{...desk,...patch}]}),rows));
}
cache.dispose();ui.dispose();
