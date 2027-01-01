// One real binary STL per process. Arguments are the published component ID
// and its original file. This is source geometry evidence only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from '../site/viewer/vendor/three.module.js';
import {withPrintedMods,readPrintedMod,releasePrintedMod} from '../site/viewer/printed-mods.mjs';
const [id,path]=process.argv.slice(2);
const item=withPrintedMods({items:[],assets:{}}).items.find(x=>x.id===id);
assert(item&&path);
const raw=fs.readFileSync(path);
assert.equal(raw.length,item.bytes);
assert.equal(createHash('sha256').update(raw).digest('hex'),item.source_sha256);
const root=await readPrintedMod(THREE,item,raw);
assert.equal(root.children.length,1);
const mesh=root.children[0],g=mesh.geometry;
assert.equal(mesh.userData.part_key,id);
assert.equal(mesh.userData.sourceSHA256,item.source_sha256);
const p=g.getAttribute('position'),n=g.getAttribute('normal');
const count=raw.readUInt32LE(80);
assert.equal(g.getIndex(),null);assert.equal(p.count,3*count);assert.equal(n.count,p.count);
const pp=new Uint32Array(p.array.buffer),nn=new Uint32Array(n.array.buffer);
const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone();
for(let i=0;i<count;i++){
 const offset=84+i*50;
 assert.equal(g.userData.facetAttributes[i],raw.readUInt16LE(offset+48));
 for(let j=0;j<9;j++){
  const k=i*9+j;
  assert.equal(pp[k],raw.readUInt32LE(offset+12+j*4));
  assert.equal(nn[k],raw.readUInt32LE(offset+(j%3)*4));
 }
 a.fromBufferAttribute(p,3*i);b.fromBufferAttribute(p,3*i+1);c.fromBufferAttribute(p,3*i+2);
 normal.fromBufferAttribute(n,3*i);
 assert(Math.abs(normal.length()-1)<=1e-4&&b.sub(a).cross(c.sub(a)).dot(normal)>0);
}
const scene=new THREE.Scene();scene.add(root);scene.updateMatrixWorld(true);
const matrix=new THREE.Matrix4().makeRotationX(-Math.PI/2).scale(new THREE.Vector3(.001,.001,.001));
assert(mesh.matrixWorld.elements.every((v,i)=>Math.abs(v-matrix.elements[i])<1e-17));
const box=new THREE.Box3().setFromObject(root,true),size=box.getSize(a).multiplyScalar(1000);
const [x,y,z]=item.source_extents_mm;
assert(size.distanceTo(new THREE.Vector3(x,z,y))<.00001);
let released=0;
for(const target of [g,mesh.material])target.addEventListener('dispose',()=>released++);
const cache=new Map([[item.module,{root}]]);
releasePrintedMod(scene,cache,item,item);assert.equal(released,0);
releasePrintedMod(scene,cache,item,{module:'next'});
assert.equal(released,2);assert.equal(scene.children.length,0);assert.equal(cache.size,0);
console.log(JSON.stringify({id,sha256:item.source_sha256,count,size:size.toArray(),released}));
