// U1 removable cover. Exercise both real catalog profiles and the mesh used by export.
import assert from 'node:assert/strict';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {createToolheadLeads} from '../site/layout/layout-desktop-printers.mjs';
import {getLayoutEquipment} from '../site/layout/layout-equipment.mjs';
import {applyAction,createDefaultLayout,createPopStation,createShelf,deriveScene,parseLayout,
  serializeLayout,resolvePrinterEquipment,U1_LAYOUT_MACHINE_ID as id} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';

const base=getLayoutEquipment(id,'standalone').dimensionsMm;
const rows=[{id,widthMm:base.width,depthMm:base.depth,heightMm:base.height},
  {id:'control',widthMm:300,depthMm:300,heightMm:300}];
const p=parentId=>({id:'unit',machineId:id,configurationId:null,attachment:{
  parentId,surfaceId:parentId?'top':'floor',xMm:0,zMm:0,yawDeg:0}});
const update=(s,patch)=>applyAction(s,{type:'UPDATE_PRINTER',id:'unit',patch},rows);
const reject=(fn,code)=>assert.throws(fn,e=>e.errors?.some(x=>x.code===code));
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' vs '+b);
for(const variant of ['standalone','docked']){
  const dock=variant==='docked',printer=p(dock?'host':null);
  const initial=createDefaultLayout({furniture:dock?[createPopStation({id:'host'})]:[],printers:[printer]},rows);
  const on=update(initial,{topCover:true}),item=deriveScene(on,rows).printers[0];
  assert.equal(item.equipmentVariant,variant);
  assert.equal(item.topCover,true);
  assert.equal(item.widthMm,dock?424:584);
  close(item.heightMm,753);close(item.verticalRangeMm[1]-item.verticalRangeMm[0],753);
  const profile=resolvePrinterEquipment(on,on.printers[0],rows);
  assert.deepEqual(profile.supportFootprintMm,resolvePrinterEquipment(initial,printer,rows).supportFootprintMm);
  assert.deepEqual(parseLayout(serializeLayout(on,rows),rows),on);
  assert.equal(serializeLayout(update(on,{topCover:false}),rows),serializeLayout(initial,rows));
  const copy=proposePlacement(createDefaultLayout(),{type:'add',kind:'printer',copy:on.printers[0],
    id:'copy',xMm:0,zMm:0,yawDeg:90},rows);
  assert.ok(copy.valid);assert.equal(copy.state.printers[0].topCover,true);assert.equal(copy.sizeMm.height,753);
  const naked=createToolheadLeads(T,id,variant),covered=createToolheadLeads(T,id,variant,true);
  assert.equal(naked.children.length,0);
  assert.equal(covered.children.length,1);
  const shell=covered.children[0],mesh=new T.Box3().setFromObject(covered,true);
  assert.ok(shell.material.transparent&&shell.material.opacity>0&&shell.material.opacity<1);
  close(mesh.max.y*1000,753);close(mesh.min.x*1000,dock?-212:-241);close(mesh.max.x*1000,dock?212:241);
  const hood=new T.Box3();
  for(let i=naked.geometry.attributes.position.count;i<covered.geometry.attributes.position.count;i++)
    hood.expandByPoint(new T.Vector3().fromBufferAttribute(covered.geometry.attributes.position,i));
  close(hood.min.x*1000,-212);close(hood.max.x*1000,212);
  close(hood.min.z*1000,-269);close(hood.max.z*1000,241);
  assert.ok(mesh.min.z*1000>=Math.min(...profile.footprintMm.map(a=>a[1]))-.001);
  assert.ok(mesh.max.z*1000<=Math.max(...profile.footprintMm.map(a=>a[1]))+.001);
  const a=naked.geometry,b=covered.geometry;
  for(const k of ['position','normal','color'])
    assert.deepEqual(a.attributes[k].array,b.attributes[k].array.subarray(0,a.attributes[k].array.length));
  assert.deepEqual(a.index.array,b.index.array.subarray(0,a.index.array.length));
  for(const m of [naked,covered,shell]){
    const g=m.geometry;
    for(const k of ['position','normal'])assert.ok(g.attributes[k].array.every(Number.isFinite));
    assert.equal(g.attributes.position.count,g.attributes.normal.count);
    assert.equal(g.index.count%3,0);assert(g.index.array.every(i=>i<g.attributes.position.count));
    m.material.dispose();g.dispose();
  }
  console.log(variant,'total triangles',(b.index.count+shell.geometry.index.count)/3);
}
const initial=createDefaultLayout({printers:[p(null)]},rows);
reject(()=>update(initial,{topCover:1}),'INVALID_TOP_COVER');
reject(()=>update(initial,{machineId:'control',topCover:true}),'INVALID_TOP_COVER');
const other=update(update(initial,{topCover:true}),{machineId:'control'});
assert(!Object.hasOwn(other.printers[0],'topCover'));
assert.equal(createToolheadLeads(T,'creality-k3',null,true).children.length,0);
const shelf=topMm=>createDefaultLayout({printers:[p('host')],furniture:[createShelf({id:'host',
  depthMm:650,heightMm:topMm,levels:[{id:'top',topMm:100},{id:'above',topMm}]})]},rows);
reject(()=>update(shelf(872),{topCover:true}),'SHELF_BOARD_INTERSECTION');
assert.ok(update(shelf(873),{topCover:true}).printers[0].topCover);
console.log('U1 cover, removal, ownership, duplication, shelf clearance and save/load checks passed');
