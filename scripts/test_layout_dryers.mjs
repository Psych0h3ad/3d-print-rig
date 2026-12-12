import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {createDefaultLayout,createDesk,deriveScene,parseLayout,serializeLayout} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {DRYERS,createDryerModel} from '../site/layout/layout-dryers.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';

const expected=new Map([
  ['sunlu-filadryer-s4',[458,218,312,'store.sunlu.com']],
  ['eibos-polyphemus',[205,275,317,'shop.eibos3d.com']],
]);
const rows=DRYERS.filter(m=>m.component==='unit').map(m=>({...m,widthMm:m.dimensionsMm.width,
  depthMm:m.dimensionsMm.depth,heightMm:m.dimensionsMm.height}));
assert.deepEqual(rows.map(m=>m.id),[...expected.keys()]);
const load=createLayoutEquipmentLoader({delegate(){assert.fail('Unexpected printer download');}});
const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
doc.body.append(container);
const ui=createLayoutUI({container,catalog:rows,t:createLayoutTranslator('ja'),onAction:a=>actions.push(a)});
let state=createDefaultLayout({furniture:[createDesk({id:'desk',widthMm:1350,depthMm:600,heightMm:750})]},rows);
ui.update(state,null);
for(const [i,row] of rows.entries()){
  const [width,depth,height,host]=expected.get(row.id);
  assert.equal(new URL(row.sourceURL).host,host);
  assert.deepEqual(row.dimensionsMm,{width,depth,height});
  const id='appliance-'+i;
  container.querySelector('[data-layout-command="layout.dryer.'+row.variant+'"]').click();
  assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:row.id});
  const spec={...actions.at(-1),id,parentId:'desk',surfaceId:'top',xMm:i?280:-280,zMm:0,yawDeg:i?90:0,snapMm:0};
  assert(!proposePlacement(state,{...spec,zMm:290},rows).valid);
  if(i)assert(!proposePlacement(state,{...spec,xMm:-280},rows).valid);
  const result=proposePlacement(state,spec,rows);
  assert(result.valid,JSON.stringify(result.issues));
  state=result.state;
  ui.update(state,id);
  assert.equal(container.querySelector('[data-layout-source-link]').href,row.sourceURL);
  assert(!container.querySelector('[data-layout-command="layout.bqdry.split"]'));
  const placed=deriveScene(state,rows).printers.find(p=>p.id===id);
  assert.equal(placed.positionM.y,.75);
  assert.equal(placed.yawRad,i*Math.PI/2);
  const model=await load(row.id),preview=createDryerModel(THREE,row);
  await assert.rejects(load(row.id),e=>e.code==='LAYOUT_MODEL_STILL_OWNED');
  assert.equal(model.source.manufacturerCAD,false);
  assert.equal(model.root.children.length,4);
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
