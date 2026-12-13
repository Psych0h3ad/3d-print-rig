import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {WHALEN_RACKS,createWhalenRackCache} from '../site/layout/layout-whalen-racks.mjs';
import * as S from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
const cache=createWhalenRackCache(THREE),catalog=S.createCatalog([{id:'numerical-test-printer',widthMm:200,depthMm:150,heightMm:200}]);
const counts=[27564,39096];
for(const [index,row]of WHALEN_RACKS.entries()){
 const f=S.createWhalenRack(row.id),root=cache.create(row.id),before=[];let triangles=0;
 root.updateMatrixWorld(true);root.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.attributes.position,norm=n.geometry.attributes.normal;
  assert.equal(p.count%3,0);triangles+=p.count/3;before.push(new Float32Array(p.array));
  for(let i=0;i<p.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),c=new THREE.Vector3().fromBufferAttribute(p,i+2),cross=b.sub(a).cross(c.sub(a));assert(cross.length()>1e-13);const normal=new THREE.Vector3().fromBufferAttribute(norm,i);assert(Math.abs(normal.length()-1)<2e-6);assert(cross.normalize().dot(normal)>.999)}
 });
 assert.equal(triangles,counts[index]);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3());
 for(const [actual,expected]of [[size.x,row.widthMm/1000],[size.y,row.heightMm/1000],[size.z,row.depthMm/1000],[box.min.y,0]])assert(Math.abs(actual-expected)<2e-7);
 let state=S.createDefaultLayout({furniture:[f]},catalog);const serialized=S.serializeLayout(state,catalog);
 assert.deepEqual(S.parseLayout(serialized,catalog),state);
 const added=proposePlacement(S.createDefaultLayout({},catalog),{kind:'shelf',copy:f,id:'placed',xMm:100,zMm:100,yawDeg:90,snapMm:0},catalog);
 assert.equal(added.valid,true,JSON.stringify(added.issues));assert.equal(added.state.furniture[0].modelId,row.id);
 const surface=S.getSurface(state,f.id,'level-1');assert.equal(surface.heightMm,row.shelfTopsMm[0]);assert.equal(surface.polygonMm[1][0],row.widthMm/2-row.insetMm);
 state=S.applyAction(state,{type:'ADD_PRINTER',printer:{id:'p',machineId:'numerical-test-printer',configurationId:null,attachment:{parentId:f.id,surfaceId:'level-1',xMm:40,zMm:20,yawDeg:0}}},catalog);
 assert.equal(S.deriveScene(state,catalog).printers[0].supportYM,row.shelfTopsMm[0]/1000);
 const levels=f.levels.map((l,i)=>({...l,topMm:l.topMm+(i===0?20:0)}));
 const b=S.applyAction(state,{type:'UPDATE_FURNITURE',id:f.id,patch:{pose:{yawDeg:90},levels}},catalog);
 assert.equal(S.deriveScene(b,catalog).printers[0].supportYM,(row.shelfTopsMm[0]+20)/1000);
 const restored=S.applyAction(b,{type:'UPDATE_FURNITURE',id:f.id,patch:{pose:f.pose,levels:f.levels}},catalog);assert.deepEqual(restored,state);
 for(const patch of [{widthMm:f.widthMm+1},{boardThicknessMm:20},{levels:f.levels.slice(1)},{levels:f.levels.map((l,i)=>({...l,topMm:i?60:l.topMm}))}])assert.throws(()=>S.applyAction(state,{type:'UPDATE_FURNITURE',id:f.id,patch},catalog));
 assert.throws(()=>S.createDefaultLayout({furniture:[{...f,modelId:'unknown'}]},catalog));
 const moved=cache.create(row.id,levels.map(l=>l.topMm));assert.equal(moved.children[1].position.y,(row.shelfTopsMm[0]+20)/1000);
 let i=0;root.traverse(n=>{if(n.isMesh)assert.deepEqual(n.geometry.attributes.position.array,before[i++])});
}
const legacy=S.createDefaultLayout({furniture:[S.createShelf()]},catalog);assert.equal(Object.hasOwn(JSON.parse(S.serializeLayout(legacy,catalog)).furniture[0],'modelId'),false);
// A removed level is absent from the mesh, the picking surfaces and storage.
// Removing an occupied support must never drop or silently reparent a device.
for(const row of WHALEN_RACKS){
 const rack=S.createWhalenRack(row.id),initial=S.createDefaultLayout({furniture:[rack]},catalog);
 const edit=levels=>S.applyAction(initial,{type:'UPDATE_FURNITURE',id:rack.id,patch:{levels}},catalog);
 const fewer=rack.levels.filter(l=>l.id!=='level-2'),reduced=edit(fewer);
 const scene=S.deriveScene(reduced,catalog);
 assert.deepEqual(scene.furniture[0].boards.map(b=>b.id),fewer.map(l=>l.id));
 assert(!scene.surfaces.some(s=>s.parentId===rack.id&&s.surfaceId==='level-2'));
 assert.equal(cache.create(row.id,fewer.map(l=>l.topMm)).children.length,fewer.length+1);
 assert.deepEqual(S.parseLayout(S.serializeLayout(reduced,catalog),catalog),reduced);
 assert.deepEqual(S.applyAction(reduced,{type:'UPDATE_FURNITURE',id:rack.id,patch:{levels:rack.levels}},catalog),initial);
 assert.throws(()=>edit([]));
 assert.throws(()=>edit([rack.levels[0],{id:'extra',topMm:315},...rack.levels.slice(1)]));
 if(row.model==='CUS77IR4S-BS')assert.throws(()=>S.prepareWhalenSplit(initial,rack.id,catalog));
}
{
 const rack=S.createWhalenRack(WHALEN_RACKS[0].id,{id:'solid',pose:{xMm:-700,zMm:0,yawDeg:0}});
 const printers=[1,4].map(i=>({id:'test-'+i,machineId:'numerical-test-printer',configurationId:null,
   attachment:{parentId:rack.id,surfaceId:'level-'+i,xMm:85,zMm:25,yawDeg:90}}));
 const full=S.createDefaultLayout({furniture:[rack],printers},catalog),bytes=S.serializeLayout(full,catalog);
 const split=S.prepareWhalenSplit(full,rack.id,catalog);
 const put=xMm=>split.finish(proposePlacement(split.withBase,{kind:'shelf',copy:split.held,id:'second',xMm,zMm:0,yawDeg:90,snapMm:0},catalog));
 assert.equal(put(-700).valid,false);assert.equal(put(1950).state,null);
 const placed=put(680);assert(placed.valid,JSON.stringify(placed.issues));
 const result=placed.state;
 assert.equal(S.serializeLayout(full,catalog),bytes);
 assert.deepEqual(result.furniture.map(f=>f.levels.map(l=>l.id)),[['level-1','level-2','level-3'],['level-4','level-5']]);
 assert.deepEqual(result.printers,[printers[0],{...printers[1],attachment:{...printers[1].attachment,parentId:'second'}}]);
 assert.deepEqual(S.validatePlacement(result,catalog),[]);
 assert.deepEqual(S.parseLayout(S.serializeLayout(result,catalog),catalog),result);
 for(const f of result.furniture){
   assert.throws(()=>S.prepareWhalenSplit(result,f.id,catalog));
   const model=cache.create(f.modelId,f.levels.map(l=>l.topMm));
   const bounds=new THREE.Box3().setFromObject(model);
   assert.equal(model.children.length,f.levels.length+1);
   assert.equal(f.heightMm,916.5);
   assert(Math.abs(bounds.min.y)<1e-7&&Math.abs(bounds.max.y-.9165)<1e-7);
   assert.throws(()=>S.applyAction(result,{type:'UPDATE_FURNITURE',id:f.id,patch:{levels:f.levels.slice(1)}} ,catalog));
 }
 const squeezed=rack.levels.map((l,i)=>i===1?{...l,topMm:300}:l);
 assert.throws(()=>S.applyAction(full,{type:'UPDATE_FURNITURE',id:rack.id,patch:{levels:squeezed}},catalog),
   e=>e.errors.some(v=>v.code==='WHALEN_CLEARANCE'));
}
cache.dispose();console.log('Whalen independent reference geometry, removable levels, two low bays, placement, parented support, roundtrip, A-B-A and rejected edits passed; no native/load/installation fit claim.');
