import {afterburnerHosts,registerAfterburner,showAfterburnerReference} from './afterburner-cw1.mjs?v=f4d46af5bba0eb0da9f3';
import {messageSource} from './i18n.mjs?v=64a80c51f1942d31d4f1';
import {captureAssemblyState} from './assembly-transaction.mjs';
import {createInactiveHeadCache,canRestoreInactiveHeadIndices} from './inactive-head-cache.mjs';
import {bindLedSource} from './led-source-binding.mjs';
import {cloneNativeLedTree} from './led-emission-surface.mjs?v=af40a3200e128a08c940';
import {validateEvaMetadata,bindEvaSourceMachines,bindEvaMeshIdentities} from './eva-heads.mjs?v=b53ce6925a6fec3b5b10';
import {loadEvaFrontSurfaces,applyEvaFrontSurfaces} from './eva-front-surfaces.mjs?v=1fa86c2370423eacafe2';
import {evaCommunityIndex} from './eva-installations.mjs?v=4dfad49e1f98d4b5b9f2';
import {validateEvaOptionsRegistry} from './eva-options.mjs?v=6bc7bfbdf9a9949767ac';
import {madmaxJointAssetSpec,madmaxJointApplies,captureMadmaxJoint,setMadmaxJointPose} from './madmax-native-joint.mjs?v=d39e974d7b782135b52a';
import {madmaxPtfeAssetSpec} from './madmax-ptfe.mjs?v=5c6deded33e560c6e7b6';
import {withRapidoXUhfCover,setRapidoXUhfSurface} from './rapido-x-uhf-cover.mjs?v=8b458475dac84cfcd8c7';
import {v24NativeDriveMetadata} from './v24-drive-metadata.mjs?v=dbdf9f37cb0849ffc262';
import {alphaNativeHostModelOptions,augmentTrinityAlphaHosts,TRINITY_ALPHA_HOST_SOURCE,alphaResetPose,alphaRangeNotice,alphaResetLabel} from './trinity-alpha-host-extensions.mjs?v=321e46b3a4d2ab1abb14';
import {alphaReference,alphaLimits} from './trinity-alpha-installation.mjs?v=fae213b2adb9123cda27';
import {augmentTrinitySiboorR2,TRINITY_SIBOOR_SOURCE} from './trinity-alpha-siboor-r2.mjs?v=d8b3bbd0285c96451f62';
import {augmentTrinityAlpha,TRINITY_ALPHA_SOURCE} from './trinity-alpha-installation.mjs?v=fae213b2adb9123cda27';
import {workspaceTask} from './workspace-lifecycle.mjs?v=515fc62bbb4b109d92c0';
import {createCatalogRequests} from './catalog-requests.mjs?v=67d5846941c853a21981';
import {monolithDisplayLimits} from './monolith-machine-model.mjs?v=bdcd54a8d781572a0a6e';
import {loadMonolithMachines,createMonolithGantry,stockGantryVisibility} from './monolith-machine.js?v=d4c3cc7258124505a453';
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {loadModel} from './model-loader.js?v=319442cce47f582793a9';
import {appearanceRole} from './appearance-role.mjs?v=cec2fd2240d0ce2ccfe3';
import {partKey} from './head-assembly.js';
import {v24HeadCatalog} from './machine-head-model.mjs?v=51f27be04acc253e12cc';
import {setupConfigurations} from './configurations.js?v=c6079cc7adde9fac041d';

import {loadSiboorRegistration} from './siboor-catalog.mjs?v=ac2617da5f3bbec35cc5';
import {stockProbeFit} from './probe-mounts.js?v=517d139912b21c017b1b';

import {xolEmbeddedBoard,sbEmbeddedBoard,withEmbeddedBoards} from './embedded-boards.mjs';
import {bankPlan} from './changer-bank-model.mjs?v=4e75647d43710dbcb9a6';
import {setupChangerBank} from './changer-bank.js?v=17e0414acca67867959e';
import {contentSHA256,acceptedMountValidation} from './mount-validation.mjs';
import {acceptedHeadValidation}from './head-validation.mjs';
import {withHeadAdditions} from './head-additions.mjs?v=3a485a7182e65e3277d5';
import {nativeDeckEvidenceSource,nativeCatalogEvidenceSource,nativeWitnessInputs} from './native-evidence-bridge.mjs?v=5bf756b0b363fe86538c';
import {loadExternalComponent} from './component-assets.mjs?v=a912f0a87d5f3993e9ad';

const point=p=>new THREE.Vector3(p[0],p[2],-p[1]).multiplyScalar(.001);
export async function loadMachineHeadCatalog(machine){return workspaceTask(async()=>{
 const {get,pin,hashes}=createCatalogRequests();
 const [rawHeads,additions,registry,bank]=await Promise.all([get('TOOLHEAD_CONFIGURATIONS.json'),get('HEAD_ADDITIONS.json'),get('MACHINE_HEAD_REGISTRATIONS.json'),get('TOOLCHANGER_BANK.json')]);
 const heads=withRapidoXUhfCover(withHeadAdditions(rawHeads,additions));
 if(heads.variants.some(v=>v.eva?.source_machine)){const [community,eva,options]=await Promise.all([get('COMMUNITY_MACHINES_ASSETS.json'),get('EVA_INSTALLATIONS.json'),get('EVA_OPTIONS.json')]);validateEvaOptionsRegistry(options,heads);bindEvaSourceMachines(heads,registry,evaCommunityIndex(community,eva),options);}
 if(['siboor_trident_300','siboor_trident_350'].includes(machine)){const patch=(await loadSiboorRegistration()).registrations;registry.machines.siboor_trident_300=patch.head;bank.machines.siboor_trident_300=patch.bank;bank.indx.machines.siboor_trident_300=patch.indx_bank;}
 if(machine){
  try{
   const evidence=await get('MOUNT_VALIDATION.json'),target=evidence.machines?.[machine];
   if(target){registry.probe_travel_validation=null;const [bundle]=await Promise.all([get('ASSET_BUNDLE.json'),...Object.keys({...evidence.input_sha256,...target.input_sha256}).map(pin)]);const proof=evidence.model_bundle_sha256===bundle.sha256?null:await get(nativeDeckEvidenceSource.file),catalogProof=hashes[nativeCatalogEvidenceSource.catalog]===evidence.input_sha256?.[nativeCatalogEvidenceSource.catalog]?null:await get(nativeCatalogEvidenceSource.file),inputs=nativeWitnessInputs(evidence,hashes,bundle,machine,'MOUNT_VALIDATION.json',proof,catalogProof);if(inputs)registry.probe_travel_validation=acceptedMountValidation(evidence,inputs.hashes,inputs.bundle,machine)}
  }catch{/* Missing or stale evidence leaves the original unverified state. */}
  try{
   const evidence=await get('HEAD_VALIDATION.json'),target=evidence.machines?.[machine];
   if(target){registry.head_witness_validation=null;const[bundle]=await Promise.all([get('ASSET_BUNDLE.json'),...Object.keys({...evidence.input_sha256,...target.input_sha256}).map(pin)]);const proof=evidence.model_bundle_sha256===bundle.sha256?null:await get(nativeDeckEvidenceSource.file),catalogProof=hashes[nativeCatalogEvidenceSource.catalog]===evidence.input_sha256?.[nativeCatalogEvidenceSource.catalog]?null:await get(nativeCatalogEvidenceSource.file),inputs=nativeWitnessInputs(evidence,hashes,bundle,machine,'HEAD_VALIDATION.json',proof,catalogProof);if(inputs)registry.head_witness_validation=acceptedHeadValidation(evidence,inputs.hashes,inputs.bundle,machine)}
  }catch{/* Missing or stale body findings do not prevent loading the catalog. */}
 }
 heads.assets={...heads.assets,...bank.assets};const board=[xolEmbeddedBoard(await get(heads.base_assets.xol.meta)),sbEmbeddedBoard(await get(heads.base_assets.stealthburner.meta))];
 const data={heads:withEmbeddedBoards(heads,board),registry,bank};
 if(["voron_trident_250","voron_trident_300","voron_trident_350","voron_v24_250_printed","voron_v24_250_ldo_cnc","voron_v24_300_printed","voron_v24_300_ldo_cnc","voron_v24_350_printed","voron_v24_350_ldo_cnc","siboor_v24_350","siboor_trident_300","siboor_trident_350"].includes(machine)){
  const alpha=await get(TRINITY_ALPHA_SOURCE.file);if(hashes[TRINITY_ALPHA_SOURCE.file]!==TRINITY_ALPHA_SOURCE.sha256)throw Error('Trinity alpha sidecar hash mismatch');
  augmentTrinityAlpha(data,machine,alpha,hashes['MACHINE_HEAD_REGISTRATIONS.json']);
  const extension=await get(TRINITY_ALPHA_HOST_SOURCE.file);if(hashes[TRINITY_ALPHA_HOST_SOURCE.file]!==TRINITY_ALPHA_HOST_SOURCE.sha256)throw Error('Trinity alpha host sidecar hash mismatch');
  augmentTrinityAlphaHosts(data,extension,hashes['MACHINE_HEAD_REGISTRATIONS.json']);
  if(['siboor_trident_300','siboor_trident_350'].includes(machine)){
   const siboor=await get(TRINITY_SIBOOR_SOURCE.file);if(hashes[TRINITY_SIBOOR_SOURCE.file]!==TRINITY_SIBOOR_SOURCE.sha256)throw Error('Trinity SIBOOR sidecar checksum mismatch');
   augmentTrinitySiboorR2(data,siboor,hashes['MACHINE_HEAD_REGISTRATIONS.json']);
  }
 }
 return data;
});}
export function createMachineHeads(scene,catalog,{render=()=>{}}={}){
 const gantry=createMonolithGantry(scene,catalog);
 const frontLoader=new GLTFLoader(),cache=new Map(),rig=new THREE.Group(),bankRig=new THREE.Group();rig.name='Installed_Machine_Head';bankRig.name='Frame_Tool_Bank';scene.add(rig,bankRig);let current=null,palette={base:'#24272c',accent:'#e32636'},delta=[0,0,0],bankState=null,bankEntries=[],requestEpoch=0,pendingPreparations=0;const cleanupErrors=[];
 const headCache=createInactiveHeadCache(cache,{
  protectedRoots:()=>[bankRig],
  beforeEvict:(asset,{protectedResources})=>{
   if(!canRestoreInactiveHeadIndices(asset,protectedResources))return false;
   setRapidoXUhfSurface(asset.entries,false);setMadmaxJointPose(asset.nativeJoint,false);
  },
  afterDetach:()=>scene.userData.toolheadLedController?.discover()
 });
 const activeHeadIds=()=>current?.machine_head?[current.machine_head.base,...current.machine_head.modules.map(m=>m.id)]:[];
 async function asset(id){return workspaceTask(async()=>{
  if(cache.has(id))return cache.get(id);const spec=madmaxPtfeAssetSpec(catalog.machine_id,id,madmaxJointAssetSpec(catalog.machine_id,id,catalog.base_assets?.[id]||catalog.assets[id]));if(!spec)throw Error('未登録のヘッド部品：'+id);
  const loading=spec.external?loadExternalComponent(new GLTFLoader(),spec,location.href).then(({meta,gltf,ledModelReceipt})=>[meta,gltf,ledModelReceipt]):Promise.all([fetch('../'+spec.meta,{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error('ヘッドの部品表');if(spec.metadata_sha256){const text=await r.text();if(await contentSHA256(text)!==spec.metadata_sha256)throw Error('Native head metadata hash mismatch');return JSON.parse(text)}return r.json()}),loadModel(new GLTFLoader(),'../'+spec.glb,undefined,{ledSourceSpec:spec,ledCatalogId:id,...(spec.decoded_model_sha256?{verifySha256:spec.decoded_model_sha256}:{})})]);
  const promise=loading.then(async([meta,g,ledModelReceipt])=>{
  bindLedSource(g.scene,meta,spec,{catalogId:id,receipt:ledModelReceipt||g.ledModelReceipt});
   if(meta.eva_generation)applyEvaFrontSurfaces(g.scene,meta,spec.files['model.glb'].decoded_sha256,{...await loadEvaFrontSurfaces(frontLoader,location.href),metadataSha256:spec.files['parts.json'].sha256});
   if(meta.coordinate_frame==='original_native_CAD_mm_XY_Zup'){const native=new THREE.Group();native.rotation.x=-Math.PI/2;native.scale.setScalar(.001);native.add(g.scene);g.scene=native;}
   bindEvaMeshIdentities(meta,g.scene);const lookup=new Map(meta.parts.map(p=>[String(p.key),p])),entries=[];g.scene.visible=false;
   g.scene.traverse(mesh=>{if(!mesh.isMesh)return;const key=partKey(mesh),row=lookup.get(String(key));if(!row)throw Error('ヘッドの部品対応が不正です');mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const m of materials){m.side=meta.native_single_sided?THREE.FrontSide:THREE.DoubleSide;if(m.transparent)m.depthWrite=false}entries.push({mesh,key,component:row.component,role:appearanceRole(row)||mesh.userData.appearance_role,materials,colors:materials.map(m=>m.color.clone())})});rig.add(g.scene);return {root:g.scene,entries,meta,nativeJoint:captureMadmaxJoint(catalog.machine_id,id,meta,entries)};
  }).catch(e=>{cache.delete(id);throw e});cache.set(id,promise);headCache.track(id,promise);return promise;
 });}
 function setPalette(value){gantry.setPalette(value);palette={...palette,...value};const rows=[...bankEntries,...[...cache.values()].flatMap(p=>p.loaded?.entries||[])];for(const row of rows)for(let i=0;i<row.materials.length;i++){const m=row.materials[i],color=palette[row.role];if(color)m.color.set(color);else m.color.copy(row.colors[i]);if(['base','accent'].includes(row.role)){m.metalness=0;m.roughness=.58}}}
 async function stagedBank(state,variant){return workspaceTask(async()=>{
  if(variant?.toolhead==='afterburner' && state?.enabled)throw Error('Afterburner requires a fixed mount');
  if(!state?.enabled)return {state,roots:[],entries:[]};const plan=bankPlan(state,catalog,catalog.bank_data,variant);
  const ids=[...new Set(plan.instances.map(p=>p.id))],loaded=await Promise.allSettled(ids.map(async id=>{return workspaceTask(async()=>{const a=await asset(id);cache.get(id).loaded=a});}));
  const failure=loaded.find(r=>r.status==='rejected');if(failure)throw failure.reason;
  const roots=[],entries=[];
  try{for(const entry of plan.instances){const a=cache.get(entry.id).loaded,root=cloneNativeLedTree(a.root),lookup=new Map(a.entries.map(e=>[String(e.key),e])),hidden=new Set(entry.hidden_keys||[]);root.visible=true;root.name='Dock_'+entry.slot+'_'+entry.id;root.userData.tool_bank={slot:entry.slot,kind:entry.kind,asset:entry.id};roots.push(root);root.position.copy(point(entry.translation_mm));
   root.traverse(mesh=>{if(!mesh.isMesh)return;const row=lookup.get(String(partKey(mesh)));if(!row)throw Error('ドックの部品対応が不正です');mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];mesh.visible=!hidden.has(row.key)&&!['rail_reference','dock','shuttle_reference'].includes(row.component);const offset=entry.part_offsets_mm?.[row.key];if(offset)mesh.position.add(point(offset));entries.push({...row,mesh,materials,colors:row.colors.map(c=>c.clone())})});
  }
  }catch(error){cleanup(()=>headCache.release(roots));throw error}
  return {state:plan.state,roots,entries};
 });}
 function cleanup(task){try{task()}catch(error){cleanupErrors.push(String(error?.message||error));if(cleanupErrors.length>16)cleanupErrors.shift()}}
 function commitBank(staged){bankRig.clear();if(staged.roots.length)bankRig.add(...staged.roots);bankEntries=staged.entries;bankState=staged.state;setPalette(palette)}
 async function setBank(state){return workspaceTask(async()=>{
  pendingPreparations++;try{
  const epoch=++requestEpoch,staged=await stagedBank(state,current);
  if(epoch!==requestEpoch){cleanup(()=>headCache.release(staged.roots));throw Error('Superseded bank preparation')}
  const previous={roots:[...bankRig.children],entries:bankEntries,state:bankState},restore=captureAssemblyState([rig,bankRig,gantry.root]);
  try{commitBank(staged)}catch(error){restore();bankEntries=previous.entries;bankState=previous.state;cleanup(()=>headCache.release(staged.roots));throw error}
  cleanup(()=>headCache.release(previous.roots));cleanup(()=>render());
  }finally{if(--pendingPreparations===0)cleanup(()=>headCache.commit(activeHeadIds(),{purge:!current}))}
 });}
 async function install(variant,state=bankState){return workspaceTask(async()=>{
  pendingPreparations++;try{
  const epoch=++requestEpoch,signature=JSON.stringify([variant,state]),plan=variant?.machine_head;
  const ensureCurrent=()=>{if(epoch!==requestEpoch||signature!==JSON.stringify([variant,state]))throw Error('Superseded or changed configuration preparation')};
  let prepared=null,staged=null,restore=null,surfaces=[],previous=null;
  const required=plan?[...new Set([plan.base,...plan.modules.map(m=>m.id)])]:[];
  try{
   const loaded=await Promise.allSettled(required.map(async id=>{const a=await asset(id);cache.get(id).loaded=a}));
   const failed=loaded.find(r=>r.status==='rejected');if(failed)throw failed.reason;ensureCurrent();
   if(plan){
    validateEvaMetadata(variant,cache.get(plan.base).loaded.meta);
    staged=await stagedBank(state,variant);
   }else staged={state:state?{...state,enabled:false}:null,roots:[],entries:[]};
   ensureCurrent();prepared=await gantry.prepare(variant);ensureCurrent();
   ensureCurrent();prepared.canCommit();
   previous={current,bankState,bankEntries,bankRoots:[...bankRig.children],delta:[...delta]};
   const mutableIndices=new Set();
   for(const p of cache.values())if(p.loaded){for(const e of p.loaded.entries){if(e.key==='423')mutableIndices.add(e.mesh.geometry);surfaces.push([e,Object.hasOwn(e,'uhfSurface'),e.uhfSurface])}}
   restore=captureAssemblyState([rig,bankRig],{mutableIndices});
   prepared.commit();
   const uhfBase=cache.get('stealthburner')?.loaded;if(uhfBase)setRapidoXUhfSurface(uhfBase.entries,false);
   for(const p of cache.values())if(p.loaded){setMadmaxJointPose(p.loaded.nativeJoint,false);p.loaded.root.visible=false;p.loaded.root.position.set(0,0,0)}
   if(plan){
    const place=(id,translation,hidden=[])=>{const a=cache.get(id).loaded,omit=new Set(hidden);a.root.visible=true;a.root.position.copy(point(translation));for(const e of a.entries)e.mesh.visible=!omit.has(e.key)&&!['rail_reference','dock','shuttle_reference'].includes(e.component)};
    place(plan.base,plan.translation,plan.hidden);for(const m of plan.modules)place(m.id,m.translation_mm,m.hidden_keys);
    if(plan.base==='stealthburner')setRapidoXUhfSurface(cache.get(plan.base).loaded.entries,variant.cover_source?.kind==='original_uhf');
   }
   current=plan?variant:null;
   for(const p of cache.values())if(p.loaded)setMadmaxJointPose(p.loaded.nativeJoint,madmaxJointApplies(catalog.machine_id,variant));
   commitBank(staged);setPalette(palette);setDelta(delta);
  }catch(error){
   const failures=[];
   try{if(restore){restore();for(const[e,had,value]of surfaces){if(had)e.uhfSurface=value;else delete e.uhfSurface}current=previous.current;bankState=previous.bankState;bankEntries=previous.bankEntries;delta=previous.delta}}catch(e){failures.push(e)}
   try{prepared?.rollback()}catch(e){failures.push(e)}
   if(staged)cleanup(()=>headCache.release(staged.roots));
   if(failures.length)throw new AggregateError([error,...failures],'Configuration recovery failed');
   throw error;
  }
  // From here the new selection is coherent. Cleanup cannot reject it after
  // irreversibly disposing old resources and make the UI restore stale fields.
  cleanup(()=>prepared.finish());cleanup(()=>headCache.release(previous.bankRoots));cleanup(()=>render());
  }finally{if(--pendingPreparations===0)cleanup(()=>headCache.commit(activeHeadIds(),{purge:!current}))}
 });}

 function setDelta(value){gantry.setDelta(value);delta=[...value];rig.position.copy(point(delta));rig.updateMatrixWorld(true)}
 function setVisible(value){rig.visible=Boolean(value)}
 function focus(camera,controls){if(!current)return false;rig.updateMatrixWorld(true);const box=new THREE.Box3(),visible=o=>o.visible&&(!o.parent||visible(o.parent));rig.traverse(o=>{if(o.isMesh&&visible(o))box.expandByObject(o)});if(box.isEmpty())return false;camera.up.set(0,1,0);box.getCenter(controls.target);camera.position.copy(controls.target).add(new THREE.Vector3(.13,.07,.25));controls.update();render();return true}
 return {install,setBank,setDelta,setPalette,setVisible,focus,get active(){return current},get bankState(){return bankState},gantry,rig,bankRig,cache,cachePolicy:headCache,get cleanupErrors(){return [...cleanupErrors]}};
}
export function ensureMachineHeadControls({gantry=false,monolithUnavailable}={}){
 let panel=document.querySelector('#configurationControls');
 if(!panel){panel=document.createElement('details');panel.id='configurationControls';panel.open=true;panel.innerHTML='<summary>ヘッド構成</summary><p id="configStatus" class="status" aria-live="polite"></p><p id="configSummary"></p><details><summary>取付条件・確認範囲</summary><ul id="mountInfo" class="foot"></ul><ul id="configRequirements" class="foot"></ul><p id="modSources" class="foot"></p><div class="buttons"><button id="saveConfiguration">構成を保存</button><button id="loadConfiguration">構成を読み込む</button></div><input id="configurationFile" type="file" accept=".json,application/json" hidden></details>';document.querySelector('aside h1').nextElementSibling.after(panel)}
 const status=panel.querySelector('#configStatus');
 for(const [key,label] of [...(gantry?[['gantry','ガントリー']]:[]),['toolhead','ツールヘッド'],['mount','取付 / 交換方式'],['extruder','押出機'],['hotend','ホットエンド'],['carriage','キャリッジ'],['probe','ベッドプローブ'],['board','ツールヘッド基板'],['cooling','冷却']]){
  if(document.querySelector('#'+key+'Config'))continue;const caption=document.createElement('label'),select=document.createElement('select');select.id=key+'Config';caption.htmlFor=select.id;caption.textContent=label;select.disabled=true;status.before(caption,select);
 }
 if(monolithUnavailable){const message=document.createElement('p');message.className='foot notice';message.textContent=monolithUnavailable+'。標準ガントリーは引き続き選択できます。';panel.append(message)}
 if(gantry){panel.querySelector('summary').textContent='ガントリー・ヘッド構成';const head=document.querySelector('#toolheadConfig'),mount=document.querySelector('#mountConfig');head.previousElementSibling.before(mount.previousElementSibling,mount)}
 return panel;
}
export async function setupV24MachineHeads({machine,profile,adapter,scene,render,applyPose,nativeInputHashes=null,beforeInstall=async()=>{},stockProbes=[],onChange=()=>{},allowInitialFailure=false,onSettled=()=>{}}){return workspaceTask(async()=>{
 const data=await loadMachineHeadCatalog(machine),{heads,registry,bank}=data;let catalog=v24HeadCatalog(heads,registry,machine,profile);const binding=registry.machines[machine];catalog.bank_data=bank;if(!binding)throw Error('機種のヘッド取付データがありません');
 const stock={reference:[...profile.display_reference_xyz_mm],tip:[...profile.nozzle_tip_mm],limits:JSON.parse(JSON.stringify(profile.display_limits_mm)),clearance:document.querySelector('#clearanceStatus')?.textContent};
 const probes=stockProbes.length?stockProbes:[{id:'stock_panasonic',label:'標準Panasonic'},{id:'none',label:'プローブなし',hidden_stock_keys:binding.stock_probe_keys||[]}];
 for(const p of probes)if(!catalog.probes.some(v=>v.id===p.id))catalog.probes.push({id:p.id,label:p.label});
 const baseline=probes.map(p=>({id:(profile.available_configurations?.[0]?.id||'stock')+'__'+p.id,toolhead:'stealthburner',mount:'fixed',extruder:'cw2',hotend:'revo_voron',gantry:'machine_gantry',carriage:'standard',probe:p.id,board:'none',cooling:'source',belt_width_mm:6,xy_motors:v24NativeDriveMetadata(machine,profile)?.xy_drive_count??binding.xy_motors,modules:[],baseline_probe:p.id,notes:['元の機体CADの標準ヘッド。'],fit:{nozzle_mm:stock.tip,...(stockProbeFit(p)?{probe:stockProbeFit(p)}:{})}}));catalog.variants.unshift(...baseline);
 catalog=await loadMonolithMachines(catalog,data);catalog.dimensions=['gantry','mount','toolhead','extruder','hotend','carriage','probe','board','cooling'];catalog.bank_data=bank;
 if(nativeInputHashes && afterburnerHosts.includes(machine))
  catalog=registerAfterburner(catalog,profile,binding,{...nativeInputHashes,'model.glb':alphaNativeHostModelOptions(machine).verifySha256},adapter.nodes);
 const rig=createMachineHeads(scene,catalog,{render}),gantryVisibility=stockGantryVisibility(adapter.nodes);
 const markers=new THREE.Group();markers.name='Native_Intersection_Part_Bounds';scene.add(markers);
 const clearMarkers=()=>{for(const h of markers.children){h.geometry.dispose();h.material.dispose()}markers.clear()};
 const inspectPose=(xyz,hit)=>{
  for(const[i,a]of ['x','y','z'].entries()){const input=document.querySelector('#'+a);input.value=xyz[i];input.dispatchEvent(new window.Event('input',{bubbles:true}))}const enclosure=document.querySelector('#enclosure');if(enclosure&&!enclosure.checked){enclosure.checked=true;enclosure.onchange?.()}applyPose();clearMarkers();
  if(hit){let head;if(Number.isInteger(hit.slot)){rig.bankRig.traverse(o=>{if(o.isMesh&&String(partKey(o))===hit.head_part&&o.parent?.userData.tool_bank?.slot===hit.slot)head=o});if(!head)for(const root of rig.bankRig.children)if(root.userData.tool_bank?.slot===hit.slot&&root.userData.tool_bank.asset===hit.head_module)root.traverse(o=>{if(o.isMesh&&String(partKey(o))===hit.head_part)head=o})}else head=rig.cache.get(hit.head_module)?.loaded?.entries.find(e=>e.key===hit.head_part)?.mesh;
   for(const node of [head,adapter.nodes.get(hit.fixture_part)])if(node){const marker=new THREE.BoxHelper(node,'#e98425');marker.userData.intersection_part_bounds=true;markers.add(marker)}
  }render();
 };
 const panel=ensureMachineHeadControls({gantry:true,monolithUnavailable:catalog.monolith_unavailable}),toolBank=setupChangerBank({catalog,rig,data:bank,inspectPose});let custom=false,baselineHidden=new Set(),installed=false;
 function visibility(){for(const key of binding.stock_head_keys){const node=adapter.nodes.get(key);if(node)node.visible=!custom&&!baselineHidden.has(key)}if(custom)for(const [key,node] of adapter.nodes)if(adapter.records.get(key).motion==='reference_flexible'&&!/^(?:[AB]|Z) Belt(?: \(\d+\))?$/.test(adapter.records.get(key).name||''))node.visible=false}
 async function install(v){return workspaceTask(async()=>{
  clearMarkers();
  if(v.native_alpha_92?.reset_xyz_mm&&(!nativeInputHashes||nativeInputHashes['machine_profile.json']!==v.native_alpha_92.source_profile_sha256||nativeInputHashes['assembly_manifest.json']!==v.native_alpha_92.source_manifest_sha256))throw Error('Trinity alpha actual native host profile/manifest hash mismatch');
  await beforeInstall(v);await toolBank.install(v);gantryVisibility.install(v);custom=!!v.machine_head;baselineHidden=new Set(probes.find(p=>p.id===v.baseline_probe)?.hidden_stock_keys||[]);
  if(custom){profile.nozzle_tip_mm=[...v.machine_head.nozzle_mm];profile.display_reference_xyz_mm=[profile.nozzle_tip_mm[0]-profile.bed_surface_min_xy_mm[0],profile.nozzle_tip_mm[1]-profile.bed_surface_min_xy_mm[1],profile.nozzle_tip_mm[2]-profile.bed_top_world_z_mm]}
  else{profile.nozzle_tip_mm=[...stock.tip];profile.display_reference_xyz_mm=[...stock.reference]}
  profile.display_reference_xyz_mm=alphaReference(profile,v,profile.display_reference_xyz_mm);
  profile.display_limits_mm=alphaLimits(monolithDisplayLimits(stock.limits,profile.display_reference_xyz_mm,v),v);
  const reset=alphaResetPose(v,profile.display_reference_xyz_mm);
  for(const axis of ['x','y','z']){const input=document.querySelector('#'+axis),[min,max]=profile.display_limits_mm[axis.toUpperCase()];input.step='any';input.min=min;input.max=max;input.value=v.native_alpha_92?reset[['x','y','z'].indexOf(axis)]:Math.max(min,Math.min(max,Number(input.value)))}
  const clearance=document.querySelector('#clearanceStatus');if(clearance)clearance.textContent=v.native_alpha_92?alphaRangeNotice(v):v.machine_gantry?.z_delta_limits_mm?'Monolith · '+['X','Y','Z'].map(a=>a+' '+profile.display_limits_mm[a].map(n=>n.toFixed(1)).join('–')).join(' / ')+' mm':stock.clearance;
  const resetButton=document.querySelector('#reset');if(resetButton){resetButton.dataset.i18nId=v.native_alpha_92?'text.0843':'text.0745';resetButton.textContent=alphaResetLabel(v);}
  onChange(v);applyPose();visibility();gantryVisibility.update();installed=true;const link=document.querySelector('#toolheadLink');if(link){const url=new URL('./toolheads.html',location.href);url.searchParams.set('configuration',v.source_head_configuration||'trident_r2__stealthburner__revo_voron__cw2');link.href=url.href}
  if(nativeInputHashes && afterburnerHosts.includes(machine)) {
   const preview=v.registration_source==='voron_afterburner_cw1';
   showAfterburnerReference(preview,messageSource('ui.afterburner_preview'));
   if(preview && link)link.href='../modules/ab24/Afterburner.html?analytics=off';
   if(preview && clearance)clearance.textContent=messageSource('ui.afterburner_preview');
  }
 });}
 const query=new URLSearchParams(location.search),requestedProbe=query.get('probe');
 if(!catalog.variants.some(v=>v.id===query.get('configuration'))&&requestedProbe){const preferred=baseline.find(v=>v.probe===requestedProbe);if(preferred){catalog.variants=catalog.variants.filter(v=>v!==preferred);catalog.variants.unshift(preferred)}}
 const controls=await setupConfigurations(catalog,install,{...toolBank.options,inspectPose,onSettled:v=>{toolBank.options.onSettled?.(v);onSettled(v)}});
 await toolBank.bind(controls);
 if(!installed&&!allowInitialFailure)throw Error('ヘッド構成を表示できませんでした');
 return {rig,panel,catalog,sharedConfiguration:controls.sharedConfiguration,get ready(){return !!controls.current},update:pose=>{rig.setDelta(pose.cad_delta_xyz_mm);rig.gantry.setFlexibleVisible(document.querySelector('#belts')?.checked??true);visibility();gantryVisibility.update();for(const marker of markers.children)marker.update()},setPalette:value=>rig.setPalette(value),focus:(camera,controls)=>rig.focus(camera,controls),get custom(){return custom},get monolith(){return !!rig.gantry.active},get variant(){return rig.active}};
});}
