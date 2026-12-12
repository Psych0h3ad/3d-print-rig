import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {createDefaultLayout,createDesk,createShelf,deriveScene,parseLayout,serializeLayout} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {DRYERS,createDryerModel} from '../site/layout/layout-dryers.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';

const expected=new Map([
  ['sunlu-filadryer-s4',[458,218,312,'store.sunlu.com']],
  ['eibos-polyphemus',[205,275,317,'shop.eibos3d.com']],
  ['drywise-v15',[145,590,540,'drywise.co']],
]);
const rows=DRYERS.filter(m=>m.component==='unit').map(m=>({...m,widthMm:m.dimensionsMm.width,
  depthMm:m.dimensionsMm.depth,heightMm:m.dimensionsMm.height}));
// Test the emitted geometry, including the transparent lid. Only probe the
// corresponding panel thickness, not the reels or the filament path.
function checkPolyphemusPorts(root){
  root.updateMatrixWorld(true);
  const hit=(origin,dir,limit)=>new THREE.Raycaster(
    new THREE.Vector3(...origin).multiplyScalar(.001),new THREE.Vector3(...dir),0,limit*.001
  ).intersectObject(root,true)[0]?.object.name;
  const top=(x,z)=>hit([x,320,z],[0,-1,0],48);
  const seam=(x,side)=>hit([x,67.8,side*141],[0,0,-side],22);
  const body='Housing and spools';
  for(const x of [-48,0,48]){
    assert.equal(top(x,-112),undefined,'Rear lid bore must pierce the clear panel');
    assert.equal(top(x+4,-112),body,'Outlet collar');
    assert.equal(top(x,-104),'Cover');
    assert.equal(top(x,112),'Cover','No front row on the lid');
    assert.equal(seam(x,1),undefined,'Front outlet over the display');
    assert.equal(seam(x,-1),x===0?body:undefined,'Two rear outlets');
    for(const s of [-1,1])assert.equal(seam(x+4,s),body,'Material beside base outlet');
  }
  for(const x of [-43,43])for(const z of [-109,-42,42,109])
    assert.equal(top(x,z),'Cover','Old two-column outlet layout');
  assert.equal(top(0,-73),'Cover','No exhaust behind the handle');
  assert.equal(top(0,60),'Metal trim','Exhaust in front of the handle');
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3;
    assert.equal(top(12*Math.cos(a),60-12*Math.sin(a)),undefined,'Open exhaust slot');
  }
}
assert.deepEqual(rows.map(m=>m.id),[...expected.keys()]);
const load=createLayoutEquipmentLoader({delegate(){assert.fail('Unexpected printer download');}});
const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
doc.body.append(container);
const ui=createLayoutUI({container,catalog:rows,t:createLayoutTranslator('ja'),onAction:a=>actions.push(a)});
let state=createDefaultLayout({furniture:[createDesk({id:'desk',widthMm:1600,depthMm:600,heightMm:750})]},rows);
ui.update(state,null);
for(const [i,row] of rows.entries()){
  const [width,depth,height,host]=expected.get(row.id);
  assert.equal(new URL(row.sourceURL).host,host);
  assert.deepEqual(row.dimensionsMm,{width,depth,height});
  const id='appliance-'+i;
  container.querySelector('[data-layout-command="layout.dryer.'+row.variant+'"]').click();
  assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:row.id});
  const spec={...actions.at(-1),id,parentId:'desk',surfaceId:'top',xMm:[-480,0,470][i],zMm:0,yawDeg:i===1?90:0,snapMm:0};
  assert(!proposePlacement(state,{...spec,zMm:290},rows).valid);
  if(i)assert(!proposePlacement(state,{...spec,xMm:-480},rows).valid);
  const result=proposePlacement(state,spec,rows);
  assert(result.valid,JSON.stringify(result.issues));
  state=result.state;
  ui.update(state,id);
  assert.equal(container.querySelector('[data-layout-source-link]').href,row.sourceURL);
  assert(!container.querySelector('[data-layout-command="layout.bqdry.split"]'));
  const placed=deriveScene(state,rows).printers.find(p=>p.id===id);
  assert.equal(placed.positionM.y,.75);
  assert.equal(placed.yawRad,spec.yawDeg*Math.PI/180);
  const model=await load(row.id),preview=createDryerModel(THREE,row);
  await assert.rejects(load(row.id),e=>e.code==='LAYOUT_MODEL_STILL_OWNED');
  assert.equal(model.source.manufacturerCAD,false);
  assert.equal(model.root.children.length,4);
  if(row.id==='eibos-polyphemus')checkPolyphemusPorts(model.root);
  if(row.id==='drywise-v15'){
    assert.match(container.textContent,/右側に100 mm/);
    assert.doesNotMatch(container.textContent,/ふたを開ける/);
    const shelf=createShelf({id:'rack'});
    ui.update(createDefaultLayout({furniture:[...state.furniture,{...shelf,pose:{xMm:0,zMm:970,yawDeg:0}}],
      printers:state.printers},rows),id);
    const menu=container.querySelector('#layout-support');
    menu.value=JSON.stringify(['rack','level-2']);menu.dispatch('change');
    assert.deepEqual(actions.at(-1),{type:'SET_ATTACHMENT',id,attachment:{
      parentId:'rack',surfaceId:'level-2',xMm:0,zMm:0,yawDeg:90}});
    ui.update(state,id);
    const place=(rack,yawDeg,surfaceId='level-2')=>proposePlacement(
      createDefaultLayout({furniture:[rack]},rows),{...spec,parentId:rack.id,surfaceId,xMm:0,yawDeg},rows);
    assert(!place(shelf,0).valid,'Too deep for a 450 mm shelf');
    for(const level of ['level-1','level-2','level-3','level-4']){
      const turned=place(shelf,90,level);
      assert(turned.valid,JSON.stringify(turned.issues));
      const saved=serializeLayout(turned.state,rows);
      assert.equal(serializeLayout(parseLayout(saved,rows),rows),saved);
    }
    assert(!place(createShelf({id:'low',heightMm:1640}),90).valid,'Allow for controller above case');
    assert(proposePlacement(createDefaultLayout({},rows),{...spec,parentId:null,surfaceId:'floor'},rows).valid);
    model.root.updateMatrixWorld(true);
    const ray=(x,y,z,dy,dz)=>new THREE.Raycaster(new THREE.Vector3(x,y,z).multiplyScalar(.001),
      new THREE.Vector3(0,dy,dz)).intersectObject(model.root,true)[0];
    assert.equal(ray(0,392,330,0,-1).object.name,'Display');
    assert.equal(ray(38,320,-330,0,1).object.name,'Cover');
    assert.equal(ray(-22,470,-330,0,1).object.name,'Metal trim','Rear input fitting');
    const a=.65;
    assert.equal(ray(11,128+120*Math.sin(a),-225-120*Math.cos(a),-Math.sin(a),Math.cos(a)).object.name,'Metal trim','Rear output fitting');
    assert(Math.abs(ray(0,600,238,-1,0).point.y-.54)<1e-6);
  }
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
  model.dispose();model.dispose();assert.equal(retired,4);
  assert(count>1000&&count<35000);
  console.log(row.id,count,'triangles');
}
const text=serializeLayout(state,rows);
assert.equal(serializeLayout(parseLayout(text,rows),rows),text);
ui.dispose();
