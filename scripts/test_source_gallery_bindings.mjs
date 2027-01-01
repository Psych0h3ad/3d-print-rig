// Actual thumbnail bytes and source bindings; separate from release coverage.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {machineChoices} from '../site/viewer/machines.js';
import {validateGallery} from '../site/viewer/machine-gallery.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','site');
const read=relative=>JSON.parse(fs.readFileSync(path.join(root,relative),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const index=read('assets/machines/index.json'), rows=validateGallery(index), source=read('SOURCE_ASSEMBLIES.json');
assert.deepEqual(rows.map(r=>r.id).sort(),machineChoices.filter(r=>r.available!==false).map(r=>r.id).sort());
const renders=JSON.parse(fs.readFileSync(new URL('./machine-studio-renders.json',import.meta.url)));
assert.deepEqual(Object.keys(renders).sort(),rows.map(r=>r.id).sort());
function checkRender(row){
 const info=renders[row.id];
 assert.equal(row.render_method,'registered-geometry-studio-v2');
 assert.equal(row.thumbnail_sha256,info.thumbnail);
 assert.deepEqual([row.width,row.height],[640,480]);
 // Samples per delivered pixel. The same 1280×960 frame produces four
 // samples at 640×480 and sixteen for the small reference export.
 assert.equal(info.samples,({snakeoil_xy_180:16,snakeoil_xy_idex:16,snakeoil_3s_kp3s_180:16,ratrig_vminion_180:9})[row.id]??4);
 const expected={
  rook_mk2_120:[399,563653],siboor_trident_300:[1512,5788112],siboor_trident_350:[1520,5567924],
  voron_v02_120:[1652,2540216],voron_v02r1_120:[1667,2589945],ratrig_vcore31_300:[1089,8017776],
 };
 if(expected[row.id])assert.deepEqual([info.primitives,info.triangles],expected[row.id]);
 const files=(catalog)=>read(catalog).machines[row.id].files;
 if(row.id==='rook_mk2_120')assert.deepEqual(info.inputs,[info.model,files('COMMUNITY_MACHINES_ASSETS.json')['g2sa.glb'].decoded_sha256]);
 if(row.id==='siboor_trident_300')assert.deepEqual(info.inputs,[info.model,files('SIBOOR_TRIDENT_ASSETS.json')['endstops.glb'].decoded_sha256]);
 if(row.id==='siboor_trident_350'){
  const asset=read('APPROVED_DELIVERY.json').files.find(f=>f.path==='Endstop_Mechanisms.glb.gz');
  assert.equal(asset.sha256,'f5535cd424fd543e94fa73f0d696604910e1c6f768c0a53c46e47071bf01de23');
  assert.deepEqual(info.inputs,[info.model,'7af9a113b9f39e4ef84e0778bfd8b58d9cc08faf0c9ba022e6ba343efd64489f']);
 }
 if(['voron_v02_120','voron_v02r1_120'].includes(row.id)){
  const dependencies=read('V0_INSTALLATIONS.json').machines.voron_v02r1_120.options
   .map(o=>o.runtime_gate?.source_dependencies?.v0_carriage_display).filter(Boolean);
  assert(dependencies.length);
  for(const d of dependencies)assert.deepEqual(info.inputs,[info.model,d.model.decoded_sha256,read('modules/v0_hinge_source_tessellation.json').model.decoded_sha256]);
  assert.equal(info.configuration,'stock');
 }
 if(row.id==='ratrig_vcore31_300'){
  assert.deepEqual(info.inputs,[info.model,read('EVA_FRONT_SURFACES.json').asset.files['model.glb'].decoded_sha256]);
  assert.equal(info.configuration,'eva125__3__vcore_lgx_rapido');
  assert.deepEqual(info.poseMm,{x:0,y:0,z:-120});
 }
 assert.equal(info.camera.length,2);assert(info.camera.every(Number.isFinite));
 assert(Number.isFinite(info.lens)&&info.lens>0);
 assert(Number.isSafeInteger(info.primitives)&&info.primitives>0);
 if(info.referenceParts!==undefined){
  assert(Number.isSafeInteger(info.referenceParts)&&info.referenceParts>0);
  assert(Number.isSafeInteger(info.referenceTriangles)&&info.referenceTriangles>0);
 }
 if(row.id==='snakeoil_xy_idex'){
  assert.equal(info.referenceParts,96);assert.equal(info.primitives,2290);
  assert.equal(info.triangles+info.referenceTriangles,4721348);
 }
 if(row.id==='ratrig_vminion_180'){
  assert.equal(info.primitives,1171);
  assert.equal(info.inputs[1],read('EVA_FRONT_SURFACES.json').asset.files['model.glb'].decoded_sha256);
  assert.equal(info.configuration,'eva125__2__vminion_lgx_bmo');
 }
 assert(Number.isSafeInteger(info.triangles)&&info.triangles>0);
 assert(info.inputs.length&&info.inputs.every(x=>/^[a-f0-9]{64}$/.test(x)));
 for(const pin of row.model_pins){
  assert.equal(pin.model_sha256,info.model);
  assert.equal(pin.transport_manifest_sha256??pin.model_sha256,info.inputs[0]);
 }
 return info;
}
for(const row of rows){
 checkRender(row);
 const image=fs.readFileSync(path.join(root,'assets/machines',row.thumbnail));
 assert.equal(image.length,row.thumbnail_bytes,row.id+' thumbnail bytes');
 assert.equal(sha(image),row.thumbnail_sha256,row.id+' thumbnail hash');
 assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');
 assert.equal(image.readUInt32LE(4)+8,image.length,row.id+' complete WebP');
}
function checkSourceRow(row,registration){
 const render=checkRender(row);
 const packetBytes=fs.readFileSync(path.resolve(root,'viewer',registration.packet.url));
 assert.equal(sha(packetBytes),registration.packet.sha256);const packet=JSON.parse(packetBytes);
 const projectionBytes=fs.readFileSync(path.join(root,'assets/machines',row.source_projection));
 assert.equal(sha(projectionBytes),row.source_projection_sha256);const projection=JSON.parse(projectionBytes);
 assert.equal(projection.machine_id,row.id);assert.equal(projection.model_sha256,registration.model_sha256);
 assert.equal(projection.packet.sha256,registration.packet.sha256);assert.equal(projection.physical_roots,packet.parts.length);
 assert.equal(projection.visible_roots,projection.rendered_roots);assert(projection.counts.source_triangles_submitted>0);
 assert.equal(projection.browser_review,false);assert.equal(projection.whole_machine_fit_verified,false);
 // Original CPU reference receipts remain immutable. The new GPU render has
 // an independent byte pin and must retain the same source triangle count.
 assert.equal(projection.thumbnail.sha256,row.reference_thumbnail_sha256);
 assert.notEqual(row.thumbnail_sha256,row.reference_thumbnail_sha256);
 assert.equal(projection.counts.source_triangles_submitted,render.triangles);
 assert(row.model_pins.every(p=>p.model_sha256===registration.model_sha256&&p.transport_manifest_sha256===packet.chunk_delivery.manifest.sha256));
 return projection;
}
for(const registration of source.models){
 const row=rows.find(r=>r.id===registration.id);assert(row);checkSourceRow(row,registration);
 assert.throws(()=>checkSourceRow({...row,thumbnail_sha256:'0'.repeat(64)},registration));
 assert.throws(()=>checkSourceRow({...row,source_projection_sha256:'0'.repeat(64)},registration));
 assert.throws(()=>checkSourceRow({...row,reference_thumbnail_sha256:'0'.repeat(64)},registration));
 const bad=structuredClone(row);bad.model_pins[0].model_sha256='0'.repeat(64);assert.throws(()=>checkSourceRow(bad,registration));
}
const missing=structuredClone(index);missing.machines.pop();assert.throws(()=>validateGallery(missing));
console.log(JSON.stringify({passed:true,available_registrations:rows.length,actual_thumbnail_hashes:rows.length,
 source_model_bindings:source.models.map(r=>r.id),negative_missing_and_stale_bindings:true,
 scope:'Source gallery completeness, exact actual image bytes with two archived CPU geometry references. Actual machine/component/motion/material/browser coverage is separate.',
 actual_machine_release_pass:false,all_hotend_patterns_audited:false,browser_review:false,publication_ready:false}));
