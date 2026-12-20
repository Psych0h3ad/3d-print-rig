// Test source identity and all fixed visual-reference combinations. The Pages
// build also exercises this against the actual delivered GLB and host inputs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createReadStream} from 'node:fs';
import {createGunzip,gunzipSync} from 'node:zlib';
import {register} from 'node:module';
import {afterburnerHosts,afterburnerId,registerAfterburner,referenceCatalog,isReferenceHost,referenceParts} from '../site/viewer/afterburner-cw1.mjs';
import {importedVariant} from '../site/viewer/configuration-model.js';
import {bankStateForVariant} from '../site/viewer/changer-bank-model.mjs';
import {alphaNativeHostModelOptions} from '../site/viewer/trinity-alpha-host-extensions.mjs';

const original=fileURLToPath(new URL('../site/',import.meta.url));
const index=process.argv.indexOf('--site');
const built=index>0,site=built?process.argv[index+1]:original;
const bytes=name=>readFileSync(path.join(site,name)),read=name=>JSON.parse(bytes(name));
const hash=b=>createHash('sha256').update(b).digest('hex');
const files=read('APPROVED_DELIVERY.json').files;
const item=key=>files.find(r=>r.path===key);
const decodedModelHash='c1c8c429ba0dba1d4607b7e7ac5e36bee2557422961761313d28717b715b7674';
const base='modules/ab24/';
const model=base+'Afterburner-CW1.glb.gz',pin=item(model);
assert.equal(pin.sha256,'ddefb504f27c09fb4c706f2b8d2c760854a63edd48d50e4d3bcd789a18e7818c');
assert.equal(pin.url,'https://github.com/Psych0h3ad/3d-print-rig/releases/download/viewer-afterburner-cw1-v1/Afterburner-CW1.glb.gz');
assert.equal(pin.approval_receipt_sha256,hash(bytes('viewer/afterburner-cw1.mjs')));
assert.equal(pin.source_approval_receipt_sha256,hash(bytes(base+'CREDITS.txt')));
const meta=read(base+'parts.json'),single=bytes(base+'Afterburner.html').toString();
assert.equal(meta.license,'GPL-3.0');
assert.equal(meta.source,pin.origin);
assert.equal(meta.parts.length,102);
assert.equal(new Set(meta.parts.map(p=>p.key)).size,102);
for(const [group,n] of Object.entries({carriage:20,extruder:50,hotend:16,cooling:13,probe:3}))
 assert.equal(meta.parts.filter(p=>p.component===group).length,n);
for(const name of ['E3D V6 Body Front','E3D V6 Body Rear','Nozzle','4020 Blower Fan','40x40x10 DC Fan','Omron TL_Q5MC2',...[33,34,35,36].map(n=>`M3x8 SHCS (${n})`)])
 assert(meta.parts.some(p=>p.name===name));
assert(bytes(base+'LICENSE').toString().includes('GNU GENERAL PUBLIC LICENSE'));
assert(bytes(base+'THREE_LICENSE.txt').length>900);
async function decodedHash(file){
 const dig=createHash('sha256');
 for await(const chunk of createReadStream(path.join(site,file)).pipe(createGunzip()))dig.update(chunk);
 return dig.digest('hex');
}
const ids=files.filter(f=>/^machines\/[^/]*v24_[^/]+\/machine_profile.json$/.test(f.path)).map(f=>f.path.split('/')[1]);
const custom=read('CUSTOM_VORON_ASSETS.json').machines.filter(r=>r.family==='v24');
assert.deepEqual([...afterburnerHosts].sort(),[...ids,...custom.map(r=>r.id)].sort());
for(const host of afterburnerHosts){
const dir='machines/'+host+'/',id=afterburnerId(host);
if(isReferenceHost(host)){
 const row=custom.find(r=>r.id===host),kit=!row;
 const motion=kit?read('viewer/motion-profiles/'+host+'.json'):null;
 const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const inputs=kit?{'machine_profile.json':item(dir+'machine_profile.json').sha256,'assembly_manifest.json':item(dir+'assembly_manifest.json').sha256,
  'model.glb':motion.model_sha256,motion:hash(JSON.stringify(canonical(motion)))}:Object.fromEntries(Object.entries(row.files).map(([k,f])=>[k,f.decoded_sha256||f.sha256]));
 const candidate=referenceCatalog(host,inputs);
 assert.equal(candidate.assets.afterburner_cw1.decoded_model_sha256,decodedModelHash);
 for(const k of Object.keys(inputs))assert.throws(()=>referenceCatalog(host,{...inputs,[k]:'stale'}));
 const [v]=candidate.variants;
 assert.equal(v.id,id);assert.equal(v.machine_head.base,'afterburner_cw1');
 assert.deepEqual(v.machine_head.nozzle_mm,meta.nozzle_relative_mm.map((x,i)=>x+v.machine_head.translation[i]));
 assert.equal(candidate.variants.length,1);
 const keys=kit?motion.groups.head:read('MACHINE_HEAD_REGISTRATIONS.json').machines.voron_v24_350_printed;
 const members=kit?keys:[...keys.stock_head_keys,...keys.stock_carriage_keys];
 const records=new Map(members.map(k=>[k,{group:kit?'head':'V24_Toolhead',motion:'xyz'}]));
 const {keep,replace}=referenceParts(host,records,new Set(members));
 assert.equal(keep.length,9);assert.equal(replace.length,kit?141:117);
 assert.deepEqual(new Set([...keep,...replace]),new Set(members));
 assert.throws(()=>referenceParts(host,records,new Set(members.slice(1))));
 if(built&&kit){
  for(const k of ['assembly_manifest.json','machine_profile.json'])assert.equal(hash(bytes(dir+k)),inputs[k]);
  assert.equal(await decodedHash(dir+'model.glb.gz'),inputs['model.glb']);
 }
 continue;
}
const binding=read('MACHINE_HEAD_REGISTRATIONS.json').machines[host];
const hashes=Object.fromEntries(['machine_profile.json','assembly_manifest.json'].map(k=>[k,item(dir+k).sha256]));
hashes['model.glb']=alphaNativeHostModelOptions(host).verifySha256;
const cnc=host.endsWith('_ldo_cnc'),siboor=host==='siboor_v24_350';
const profile=built?read(dir+'machine_profile.json'):{machine_id:host,size_mm:Number(host.split('_')[2]),structure:cnc?'ldo_cnc_awd':'printed',...(cnc?{cnc:{xy_drive_count:4}}:{}),build_surface_mm:[350,350],xy_belt_width_mm:6};
const nodes=new Set(built?read(dir+'assembly_manifest.json').parts.map(p=>p.key):[binding.part_key,...binding.stock_head_keys,...binding.stock_carriage_keys]);
const catalog={machine_id:host,assets:{},variants:[],toolheads:[],extruders:[],carriages:[],probes:[],cooling_options:[],
 dimensions:['gantry','mount','toolhead','extruder','hotend','carriage','probe','board','cooling']};
const registered=registerAfterburner(catalog,profile,binding,hashes,nodes);
assert.equal(catalog.variants.length,0);
assert.equal(registered.variants.length,1);
const [v]=registered.variants;
assert.equal(v.id,id);assert.equal(v.xy_motors,cnc?4:2);
assert.deepEqual(registered.dimensions.map(k=>v[k]),['machine_gantry','fixed','afterburner','cw1','v6','ab_mgn12','ab_omron','none','ab_4020']);
const spec=registered.assets[v.machine_head.base];
assert.equal(spec.glb+'.gz',model);
assert.equal(spec.metadata_sha256,hash(bytes(spec.meta)));
assert.equal(spec.decoded_model_sha256,decodedModelHash);
for(const d of [spec.metadata_sha256,spec.decoded_model_sha256,pin.sha256])assert(single.includes(d));
assert.deepEqual(v.machine_head.hidden,[]);
assert.deepEqual(v.machine_head.modules,[]);
assert.equal(v.machine_head.nozzle_mm.length,3);
for(let i=0;i<3;i++)assert.equal(v.machine_head.nozzle_mm[i],v.machine_head.translation[i]+meta.nozzle_relative_mm[i]);
const saved={machine:host,configuration:id,selection:Object.fromEntries(catalog.dimensions.map(k=>[k,v[k]])),tool_bank:{enabled:false}};
assert.equal(importedVariant(registered,saved),v);
for(const field of catalog.dimensions)
 assert.throws(()=>importedVariant(registered,{...saved,selection:{...saved.selection,[field]:'unknown'}}));
assert.throws(()=>importedVariant(registered,{...saved,tool_bank:{enabled:true}}));
assert.throws(()=>bankStateForVariant({enabled:true},v));
for(const machine_id of read('APPROVED_DELIVERY.json').machine_ids){
 if(machine_id===host)continue;
 if(afterburnerHosts.includes(machine_id)&&!isReferenceHost(machine_id)){assert.throws(()=>registerAfterburner({...catalog,machine_id},profile,binding,hashes,nodes));continue;}
 const other={...catalog,machine_id};
 assert.equal(registerAfterburner(other,profile,binding,hashes,nodes),other);
 assert.throws(()=>importedVariant(other,saved));
}
for(const patch of [{machine_id:'other'},{xy_belt_width_mm:9},...(siboor?[{build_surface_mm:[300,300]}]:[{size_mm:0},{structure:'other'}]),...(cnc?[{cnc:{xy_drive_count:2}}]:[])])
 assert.throws(()=>registerAfterburner(catalog,{...profile,...patch},binding,hashes,nodes));
for(const k of Object.keys(hashes))assert.throws(()=>registerAfterburner(catalog,profile,binding,{...hashes,[k]:'stale'},nodes));
assert.throws(()=>registerAfterburner(catalog,profile,{...binding,stock_head_keys:[]},hashes,nodes));
const missing=new Set(nodes);missing.delete(binding.part_key);
assert.throws(()=>registerAfterburner(catalog,profile,binding,hashes,missing));
if(built){
 for(const [k,h] of Object.entries(hashes))if(k!=='model.glb')assert.equal(hash(bytes(dir+k)),h);
 assert.equal(await decodedHash(dir+'model.glb.gz'),alphaNativeHostModelOptions(host).verifySha256);
 }
}
if(built){
 const wire=bytes(model);assert.equal(wire.length,pin.bytes);assert.equal(hash(wire),pin.sha256);
 const glb=gunzipSync(wire);assert.equal(hash(glb),decodedModelHash);
 register('./three-test-loader.mjs',import.meta.url);
 const {GLTFLoader}=await import('../site/viewer/vendor/GLTFLoader.js');
 const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
 const parts=new Map(meta.parts.map(p=>[p.key,p]));let triangles=0;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{
  if(!o.isMesh)return;
  const key=o.userData.part_key,p=parts.get(key);assert(p&&o.visible&&o.matrixWorld.elements.every(Number.isFinite));
  const g=o.geometry,positions=g.getAttribute('position');
  assert(g.index&&g.index.count===p.facets*3);
  assert(positions.array.every(Number.isFinite)&&g.getAttribute('normal').array.every(Number.isFinite));
  assert(g.index.array.every(i=>i<positions.count));triangles+=p.facets;parts.delete(key);
 });
 assert.equal(parts.size,0);assert.equal(triangles,538137);
}
console.log('Afterburner CW1 visual reference verified',afterburnerHosts.length,built?'delivered assets':'registration');
