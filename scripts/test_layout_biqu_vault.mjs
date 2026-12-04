import assert from 'node:assert/strict';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {BIQU_VAULTS,createBiquVaultCache} from '../site/layout/layout-biqu-vault.mjs';
import * as S from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
const cache=createBiquVaultCache(THREE),catalog=S.createCatalog([{id:'test-printer',widthMm:100,depthMm:100,heightMm:100}]);
for(const [j,row]of BIQU_VAULTS.entries()){
 const f=S.createBiquVault(row.id),a=cache.create(row.id),clone=cache.create(row.id);
 a.updateMatrixWorld(true);let triangles=0;
 assert.equal(a.children.length,j?6:8);
 for(const [i,n]of a.children.entries()){
  assert.equal(n.geometry,clone.children[i].geometry);assert.equal(n.material,clone.children[i].material);
  const p=n.geometry.attributes.position,norm=n.geometry.attributes.normal,ix=n.geometry.index;
  triangles+=ix.count/3;
  for(let i=0;i<p.count;i++){assert(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i))&&Number.isFinite(p.getZ(i)));assert(Math.abs(new THREE.Vector3().fromBufferAttribute(norm,i).length()-1)<1e-6);}
  for(let i=0;i<ix.count;i+=3){const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],v=ids.map(i=>new THREE.Vector3().fromBufferAttribute(p,i)),cross=v[1].sub(v[0]).cross(v[2].sub(v[0]));assert(cross.lengthSq()>0);assert(cross.dot(new THREE.Vector3().fromBufferAttribute(norm,ids[0]))>0);}
 }
 assert.equal(triangles,j?8072:8024);
 const bounds=new THREE.Box3().setFromObject(a),size=bounds.getSize(new THREE.Vector3());
 for(const [x,y]of [[size.x,1.061],[size.y,1.42],[size.z,.28],[bounds.min.y,0]])assert(Math.abs(x-y)<2e-7);
 const state=S.createDefaultLayout({furniture:[f]},catalog),text=S.serializeLayout(state,catalog);
 assert.equal(S.serializeLayout(S.parseLayout(text,catalog),catalog),text);
 assert.equal(S.deriveScene(state,catalog).furniture[0].boards.length,0);
 assert.equal(S.deriveScene(state,catalog).surfaces.length,1);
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
cache.dispose();assert.throws(()=>cache.create(BIQU_VAULTS[0].id));
console.log('Vault exterior buffers, fixed floor storage, no printer supports, placement/overlap/boundary rejection, save/load and A-B-A passed. No load, motion or mounting qualification.');
