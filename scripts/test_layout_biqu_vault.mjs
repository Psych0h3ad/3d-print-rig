import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {BIQU_VAULTS,VAULT_SOLO_SLOTS,VAULT_SOLO_MACHINE_ID,createBiquVaultCache} from '../site/layout/layout-biqu-vault.mjs';
import * as S from '../site/layout/layout-state.mjs';
import {BQDRY_MODELS,createBqDryModel,getBqDry} from '../site/layout/layout-biqu-bqdry.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
const cache=createBiquVaultCache(THREE),catalog=S.createCatalog([{id:'test-printer',widthMm:100,depthMm:100,heightMm:100}]);
for(const [j,row]of BIQU_VAULTS.entries()){
 const f=S.createBiquVault(row.id),a=cache.create(row.id),clone=cache.create(row.id);
 a.updateMatrixWorld(true);let triangles=0;
 assert.equal(a.children.length,j?7:10);
 for(const [i,n]of a.children.entries()){
  assert.equal(n.geometry,clone.children[i].geometry);assert.equal(n.material,clone.children[i].material);
  const p=n.geometry.attributes.position,norm=n.geometry.attributes.normal,ix=n.geometry.index;
  triangles+=ix.count/3;
  for(let i=0;i<p.count;i++){assert(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i))&&Number.isFinite(p.getZ(i)));assert(Math.abs(new THREE.Vector3().fromBufferAttribute(norm,i).length()-1)<1e-6);}
  for(let i=0;i<ix.count;i+=3){const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],v=ids.map(i=>new THREE.Vector3().fromBufferAttribute(p,i)),cross=v[1].sub(v[0]).cross(v[2].sub(v[0]));assert(cross.lengthSq()>0);assert(cross.dot(new THREE.Vector3().fromBufferAttribute(norm,ids[0]))>0);}
 }
 assert.equal(triangles,j?12596:13704);
 const bounds=new THREE.Box3().setFromObject(a),size=bounds.getSize(new THREE.Vector3());
 for(const [x,y]of [[size.x,1.061],[size.y,1.42],[size.z,.28],[bounds.min.y,0]])assert(Math.abs(x-y)<2e-7);
 const state=S.createDefaultLayout({furniture:[f]},catalog),text=S.serializeLayout(state,catalog);
 assert.equal(S.serializeLayout(S.parseLayout(text,catalog),catalog),text);
 assert.equal(S.deriveScene(state,catalog).furniture[0].boards.length,0);
 assert.equal(S.deriveScene(state,catalog).surfaces.length,j?1:7);
 for(const surface of ['top','level-1']){
  assert.throws(()=>S.getSurface(state,f.id,surface));
  assert.throws(()=>S.applyAction(state,{type:'ADD_PRINTER',printer:{id:'p',machineId:'test-printer',configurationId:null,attachment:{parentId:f.id,surfaceId:surface,xMm:0,zMm:0,yawDeg:0}}},catalog));
 }
 for(const patch of [{widthMm:1000},{heightMm:1419},{depthMm:281},{levels:[]},{modelId:'biqu-vault-expansion'}])assert.throws(()=>S.applyAction(state,{type:'UPDATE_FURNITURE',id:f.id,patch},catalog));
 const b=S.applyAction(state,{type:'UPDATE_FURNITURE',id:f.id,patch:{pose:{xMm:100,zMm:200,yawDeg:90}}},catalog);
 const restored=S.applyAction(b,{type:'UPDATE_FURNITURE',id:f.id,patch:{pose:f.pose}},catalog);assert.equal(S.serializeLayout(restored,catalog),text);
 const placement=proposePlacement(S.createDefaultLayout({},catalog),{kind:'storage',copy:f,id:'placed',xMm:300,zMm:400,yawDeg:45,snapMm:0},catalog);
 assert.equal(placement.valid,true,JSON.stringify(placement.issues));assert.equal(placement.state.furniture[0].modelId,row.id);
 const overlap=proposePlacement(state,{kind:'storage',copy:f,id:'duplicate',xMm:0,zMm:0,yawDeg:0,snapMm:0},catalog);assert.equal(overlap.valid,false);assert(overlap.issues.some(e=>e.code==='ENVELOPE_OVERLAP'));
 assert.equal(proposePlacement(state,{kind:'storage',copy:f,id:'outside',xMm:5000,zMm:0,yawDeg:90,snapMm:0},catalog).valid,false);
 assert.throws(()=>S.createDefaultLayout({furniture:[{...f,modelId:'not-registered'}]},catalog));
 assert.throws(()=>S.createDefaultLayout({furniture:[{...f,type:'shelf',boardThicknessMm:20,levels:[{id:'a',topMm:200}]}]},catalog));
}
const legacy=S.createDefaultLayout({furniture:[S.createDesk(),S.createShelf({pose:{xMm:1400,zMm:0,yawDeg:0}})]},catalog);
const text=S.serializeLayout(legacy,catalog);assert.equal(S.serializeLayout(S.parseLayout(text,catalog),catalog),text);
const equipmentCatalog=S.createCatalog([...BQDRY_MODELS.map(model=>({id:model.id,
  widthMm:model.dimensionsMm.width,depthMm:model.dimensionsMm.depth,heightMm:model.dimensionsMm.height})),
  {id:'test-printer',widthMm:100,depthMm:100,heightMm:100}]);
const rack=S.createBiquVault('biqu-vault-main',{id:'rack',pose:{xMm:315,zMm:-325,yawDeg:30}});
const extension=S.createBiquVault('biqu-vault-expansion',{id:'extension',pose:{xMm:800,zMm:840,yawDeg:0}});
let loaded=S.createDefaultLayout({furniture:[rack,extension]},equipmentCatalog);
const probe=(state,slot,overrides={})=>proposePlacement(state,{kind:'printer',machineId:VAULT_SOLO_MACHINE_ID,
  id:'container-'+slot.id,parentId:rack.id,surfaceId:slot.id,xMm:0,zMm:0,yawDeg:179,snapMm:10,...overrides},equipmentCatalog);
for(const slot of VAULT_SOLO_SLOTS){
  const proposal=probe(loaded,slot);
  assert(proposal.valid,JSON.stringify(proposal.issues));
  loaded=proposal.state;
  const item=loaded.printers.at(-1),pose=S.worldTransform(loaded,item.id,equipmentCatalog);
  assert.deepEqual(item.attachment,{parentId:rack.id,surfaceId:slot.id,xMm:slot.xMm,zMm:0,yawDeg:0});
  assert.equal(pose.positionM.y,slot.heightMm/1000);
  assert.equal(pose.yawDeg,30);
  const opposite=probe(loaded,slot,{id:'duplicate'});
  assert.equal(opposite.valid,false);
  assert(opposite.issues.some(issue=>issue.code==='VAULT_SLOT_OCCUPIED'));
}
const slot=VAULT_SOLO_SLOTS[0];
for(const machineId of ['test-printer',...BQDRY_MODELS.map(m=>m.id).filter(id=>id!==VAULT_SOLO_MACHINE_ID)]){
 const wrong=probe(loaded,slot,{id:'wrong-model',machineId});
 assert.equal(wrong.valid,false);
 assert(wrong.issues.some(issue=>issue.code==='VAULT_SOLO_ONLY'));
}
const upstairs=probe(loaded,slot,{id:'above',surfaceId:'top'});
assert(upstairs.issues.some(issue=>issue.code==='UNKNOWN_SURFACE'));
const extensionPlacement=probe(loaded,slot,{id:'extension-solo',parentId:extension.id});
assert(extensionPlacement.issues.some(issue=>issue.code==='UNKNOWN_SURFACE'));
assert.equal(S.validatePlacement(loaded,equipmentCatalog).length,0);
// Test the generated rack triangles against every placed container envelope
// above the contact plane. The two mating tray tops sit at the stored float32
// shelf height. The floor of each box starts at the next representable float.
const reference=createBqDryModel(THREE,getBqDry(VAULT_SOLO_MACHINE_ID));
const envelope=new THREE.Box3().setFromObject(reference);
const rail=cache.create(rack.modelId),triangle=new THREE.Triangle();
function rackIntersects(box){
  for(const mesh of rail.children){
    const position=mesh.geometry.attributes.position,ix=mesh.geometry.index.array;
    for(let i=0;i<ix.length;i+=3){
      triangle.a.fromBufferAttribute(position,ix[i]);
      triangle.b.fromBufferAttribute(position,ix[i+1]);
      triangle.c.fromBufferAttribute(position,ix[i+2]);
      if(box.intersectsTriangle(triangle))return true;
    }
  }
  return false;
}
for(const rackSlot of VAULT_SOLO_SLOTS){
  const above=new Float32Array([rackSlot.heightMm/1000]);
  new Uint32Array(above.buffer)[0]++;
  const box=envelope.clone().translate(new THREE.Vector3(rackSlot.xMm/1000,rackSlot.heightMm/1000,0));
  box.min.y=above[0];
  assert(!rackIntersects(box),`Unexpected rack triangle in ${rackSlot.id}`);
}
const displaced=envelope.clone().translate(new THREE.Vector3(.380,1.049,0));
assert(rackIntersects(displaced),'Scale intrusion should be detected');
reference.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});
const holds=S.serializeLayout(loaded,equipmentCatalog);
assert.equal(S.serializeLayout(S.parseLayout(holds,equipmentCatalog),equipmentCatalog),holds);
assert.throws(()=>S.applyAction(loaded,{type:'UPDATE_PRINTER',id:'container-solo-1',patch:{attachment:{yawDeg:90}}},equipmentCatalog));
const moved=S.applyAction(loaded,{type:'UPDATE_FURNITURE',id:rack.id,patch:{pose:{xMm:-222,zMm:-420,yawDeg:90}}},equipmentCatalog);
for(const slot of VAULT_SOLO_SLOTS){
 const next=S.worldTransform(moved,'container-'+slot.id,equipmentCatalog);
 assert(Math.abs(next.xMm+222)<1e-9);
 assert(Math.abs(next.zMm-(-420-slot.xMm))<1e-9);
}
assert.equal(S.validatePlacement(moved,equipmentCatalog).length,0);
const restored=S.applyAction(moved,{type:'UPDATE_FURNITURE',id:rack.id,patch:{pose:rack.pose}},equipmentCatalog);
assert.equal(S.serializeLayout(restored,equipmentCatalog),holds);
cache.dispose();assert.throws(()=>cache.create(BIQU_VAULTS[0].id));
console.log('Vault exterior buffers, six Solo-only slots, fixed floor storage, placement/overlap/boundary rejection, save/load and A-B-A passed. No load, motion or mounting qualification.');
