import {paletteView} from './machine-shared-links.mjs?v=46e4b8ce8e30770ebd0a';
import {loadSource47Data,checkedSource47Data} from './source47/source47-data.mjs';
import {createFullMachineSource47} from './source47/source47-full-machine.mjs?v=4dba57e073613dd6bf47';
import {alphaReference,alphaLimits,alphaBedReferenceDrop} from './trinity-alpha-installation.mjs?v=fae213b2adb9123cda27';
import {assertSiboorNativeModule,siboorAlphaModuleOptions,siboorAlphaPose,siboorAlphaContext} from './trinity-alpha-siboor-r2.mjs?v=d8b3bbd0285c96451f62';
import {contentSHA256} from './mount-validation.mjs';
import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {workspaceListen,workspaceTask,WorkspaceResizeObserver} from './workspace-lifecycle.mjs?v=515fc62bbb4b109d92c0';
import {loadMonolithMachines} from './monolith-machine.js?v=d4c3cc7258124505a453';
import {monolithDisplayLimits} from './monolith-machine-model.mjs?v=bdcd54a8d781572a0a6e';
import {bankBedReferenceDrop} from './changer-bank-model.mjs?v=4e75647d43710dbcb9a6';
import {setResponsiveAspect,frameResponsiveView} from './responsive-camera.mjs?v=149a79a654914b2af652';
import {framePrinterView} from './printer-camera-presets.mjs?v=422e786c99788d7f0ba9';
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {loadModel} from './model-loader.js?v=319442cce47f582793a9';
import {loadExternalComponent} from './component-assets.mjs?v=a912f0a87d5f3993e9ad';
import {loadFrameMods,withFrameMods} from './frame-mods.js?v=491b7e76d5e53e2b98a6';
import {setupGrid} from './grid-control.js?v=33f69caf8a2565bc0806';
import {setupLighting} from './lighting.js?v=862e543a80e7bae14e03';
import {setupFlexible} from './flexible.js?v=37fd0f2d1bdfe5ac356f';
import {createTridentBelts} from './trident-belts.mjs?v=36cbfcd85e770a25e822';
import {createBedChain} from './bed-chain.mjs?v=5c6ddd46ac13e6974c73';
import {createPrinterBelts,printerBeltOwner} from './printer-gantry.mjs';
import {setupConfigurations} from './configurations.js?v=c6079cc7adde9fac041d';
import {setupAccessories} from './accessories.js?v=919b8273c63940f26e92';
import {setupAppearance} from './appearance.js?v=11842ce86df865e652d5';
import {setupRenderExport} from './render-export.js?v=92d6e71ee392361a4f7d';
import {setupPublicInfo} from './public-info.js?v=898d2ee809af7eda7cfd';
import {loadMachineHeadCatalog,createMachineHeads,ensureMachineHeadControls} from './machine-heads.js?v=144ac8e579f672663527';
import {setupChangerBank} from './changer-bank.js?v=17e0414acca67867959e';
import {expandedPrinterCatalog} from './machine-head-model.mjs?v=51f27be04acc253e12cc';
import {setupGcodePanel,displayedMachineLimits} from './gcode-panel.js?v=7816a896fdac2d205378';
import {programPoint,programPathOffset} from './gcode-timeline.mjs?v=a07bc2dcf7216407fe8c';
import {createHeadMarkers} from './head-markers.mjs';
import {siboorMachine,loadSiboorAssembly} from './siboor-machine.mjs?v=5aebceab4f2421c67399';
export async function mount(scope){
const {id:machine,size,gantryId,maxX,maxY}=siboorMachine();
document.querySelector('h1').textContent='Trident / '+size;
const $=s=>document.querySelector(s),scene=scope.scene(new THREE.Scene());
scene.background=new THREE.Color('#edf1f5');
const nativeStockInputSteps=Object.fromEntries(['x','y','z'].map(a=>[a,$('#'+a).step]));
const stage=$('#stage');
const viewWidth=()=>Math.max(1,stage.clientWidth),viewHeight=()=>Math.max(1,stage.clientHeight);
const sidebarWidth=()=>stage.getBoundingClientRect().left;
const renderer=scope.renderer(new THREE.WebGLRenderer({antialias:true}));
renderer.setSize(viewWidth(),viewHeight());renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
stage.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(35,viewWidth()/viewHeight(),.002,100);
camera.position.set(1.05,.78,1.18);
const controls=scope.resource(new OrbitControls(camera,renderer.domElement));controls.target.set(0,.22,0);controls.enableDamping=true;frameResponsiveView(camera,controls);
let renderRequested=true,lastMotionFrame=0,renderedFrames=0;
controls.addEventListener('change',()=>{renderRequested=true});
for(const event of ['click','input','change'])workspaceListen(document,event,()=>{renderRequested=true},true);
setupGrid(scene,()=>{renderRequested=true});
const frameMods=await loadFrameMods(machine);
const lighting=setupLighting(scene,renderer,{registration:frameMods.disco,machine,update:()=>{renderRequested=true}});
$('#focusDisco').onclick=()=>{unfocus();stop();lighting.focus(camera,controls);renderRequested=true};
let model,pivot,mode=null,start=0,ready=false,registration,refX=0,refY=0,current={x:0,y:0,z:0},homeStart,focusAxis=null,flexible,bedChain,r2Belts;
const levers={},plungers={};
const groups={},moving={y:[],xy:[],z:[],reference_flexible:[]},panes=[],parts=new Map();
const allMeshes=[];
let source47;
let installed='stock',stockRegistration,stockRefX,stockLeverX,stockPlungerX,xolMeta,xolScene;
let activeConfig,catalog,r2Registration,appearance,stockRows,accessories,installedHeads,toolBank,program,headMarkers;
const assetRoots=new Map(),assets=new Map(),xolMechanisms={},stockSwitchMeshes=[];
const printerBelts=createPrinterBelts(parts);
const stockHeadGroup='03_Stock_Stealthburner_CW2_Rapido2_UHF';
const cadPoint=p=>new THREE.Vector3(p[0]/1000,p[2]/1000,-p[1]/1000);
function registerModule(root,metadata){
 const lookup=new Map(metadata.parts.map(p=>[p.key,p])),meshes=[];
 root.traverse(o=>{if(!o.isMesh)return;const key=o.userData.part_key||o.name,p=lookup.get(key);
 o.userData.originalKey=key;o.userData.partKey=o.userData.mechanism&&key.startsWith('Xol_X')?'480':key;
 o.material=o.material.clone();o.material.side=THREE.DoubleSide;o.userData.baseOpacity=o.material.opacity;o.userData.baseTransparent=o.material.transparent;
 allMeshes.push(o);meshes.push(o);parts.set(key,o);
 if(key.startsWith('Xol_X'))xolMechanisms[o.userData.mechanism]=o;
 if(!['Lever','Plunger','X_Lever','X_Plunger','Y_Lever','Y_Plunger'].includes(o.userData.mechanism)){
 const motion=p?.motion||o.userData.motion||'xy';if(moving[motion])moving[motion].push(o);
 }
 printerBelts.register(o,p);
 if(o.material.transparent){o.material.depthWrite=false;o.renderOrder=2}
 });if(metadata.id===gantryId)r2Belts=createTridentBelts(root,metadata);appearance?.registerMeshes(meshes);return meshes;
}
async function asset(id){return workspaceTask(async()=>{
 if(assets.has(id))return assets.get(id);
 const spec=id==='xol'?{meta:'XOL_MOD.json',glb:'Xol_SherpaMini_Rapido2UHF_AWD9.glb'}:catalog.assets[id];
 if(!spec)throw Error('Unregistered CAD: '+id);
 const source=spec.external?loadExternalComponent(new GLTFLoader(),spec,import.meta.url).then(({meta,gltf})=>[meta,gltf]):Promise.all([fetch('../'+spec.meta,{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error(spec.meta);const text=await r.text();const meta=JSON.parse(text);meta.alphaNativeSourceHash=await contentSHA256(text);return meta}),loadModel(new GLTFLoader(),'../'+spec.glb,undefined,siboorAlphaModuleOptions(id))]);
 const promise=source.then(([meta,g])=>{model.add(g.scene);g.scene.visible=false;const meshes=registerModule(g.scene,meta);const result={meta,root:g.scene,meshes};assetRoots.set(id,result);if(id==='xol'){xolMeta=meta;xolScene=g.scene}return result}).catch(e=>{assets.delete(id);throw e});assets.set(id,promise);return promise;
});}
function showHead(){
 if(!activeConfig)return;const shown=$('#head').checked,removed=new Set(activeConfig.removed_stock_keys);
 for(const o of allMeshes){if(!o.userData.stock||o.userData.bedChain)continue;const k=o.userData.originalKey||o.userData.partKey;
 o.visible=!removed.has(k)&&!(o.userData.stockGroup===stockHeadGroup&&!shown)&&o.name!=='P480__Switch_Housing'&&o.name!=='P408__Switch_Housing';
 if(k==='480')o.visible=o.visible&&installed==='stock'&&activeConfig.gantry==='siboor_awd'&&shown;
 }
 groups[stockHeadGroup].visible=installed==='stock'&&shown;
 installedHeads?.setVisible(shown);
 if(xolScene)xolScene.visible=installed==='xol'&&shown;
 for(const p of panes)p.visible=$('#panels').checked;
 for(const m of activeConfig.modules){const a=assetRoots.get(m.id);if(a?.root.userData.headModule)a.root.visible=shown}
 if(activeConfig.machine_head){for(const o of moving.reference_flexible)if(!o.userData.bedChain)o.visible=false;for(const key of ['PTFE_tube','CAN_cable'])if(parts.has(key))parts.get(key).visible=false}
 if(source47?.active){const shownRoutes=source47.setVisible($('#cables').checked);Object.assign($('#routing').dataset,{sourceEffectiveChainLinks:shownRoutes.chain_links,ptfe:String(shownRoutes.PTFE),can:String(shownRoutes.CAN)})}
 showBelts();
}
function showBelts(){
 const state=printerBelts.setVisible(activeConfig,$('#cables').checked);
 $('#routing').dataset.beltOwner=state.owner;$('#routing').dataset.visibleBeltMeshes=state.visible_meshes;$('#routing').dataset.registeredBeltMeshes=state.registered_meshes;
 $('#headStatus').dataset.visibleR2Belts=state.owner==='trident_r2'?state.visible_meshes:0;
 $('#headStatus').dataset.visibleStockBelts=state.owner==='siboor_awd'?state.visible_meshes:0;
 return state;
}
async function installConfiguration(v){return workspaceTask(async()=>{
 program?.invalidate();
 headMarkers?.clear();
 source47?.deactivate();for(const key of ['sourceConstructor','sourceHeadAttachmentErrorMm','sourceFixedAttachmentErrorMm','sourceClosureErrorMm','sourceReferenceFallback','sourceEffectiveChainLinks','sourceRouteStateSignature','sourceRoutePending','sourceNativeClearance','sourceResetScope','sourceRequestedXMm','sourceRequestedYMm','sourceRequestedZMm'])delete $('#routing').dataset[key];
 const required=[...new Set(v.modules.map(m=>m.id)),...(!v.machine_head&&v.toolhead==='xol'?['xol']:[])];await Promise.all(required.map(asset));await toolBank.install(v);
 if(v.native_alpha_92)assertSiboorNativeModule(v,assetRoots.get(gantryId)?.meta.alphaNativeSourceHash);
 const headLink=new URL('./toolheads.html',location.href);headLink.searchParams.set('configuration',v.source_head_configuration||v.id);$('#toolheadLink').href=headLink;
 stop();unfocus();activeConfig=v;installed=v.machine_head?'generic':v.toolhead==='xol'?'xol':'stock';
 for(const a of assetRoots.values()){a.root.visible=false;a.root.position.set(0,0,0);for(const o of a.meshes)o.visible=true}
 groups[stockHeadGroup].position.copy(cadPoint(v.head_translation_mm));
 if(installed==='xol'){xolScene.visible=true;xolScene.position.copy(cadPoint(v.head_translation_mm));const hidden=new Set(v.hidden_xol_keys);xolScene.traverse(o=>{if(o.isMesh)o.visible=!hidden.has(o.userData.originalKey)})}
 for(const m of v.modules){const a=assetRoots.get(m.id),hidden=new Set(m.hidden_keys||[]);a.root.visible=true;a.root.position.copy(cadPoint(m.translation_mm));a.root.userData.headModule=m.id!==gantryId;for(const mesh of a.meshes)mesh.visible=!hidden.has(mesh.userData.originalKey)}
 registration=v.gantry==='trident_r2'?{switches:r2Registration.heads[v.machine_head?'stealthburner':v.toolhead==='xol'&&v.hotend!=='rapido2_uhf'?'xol_standard':v.toolhead]}:{...stockRegistration,switches:{...stockRegistration.switches,X:installed==='xol'?xolMeta.X_registration:stockRegistration.switches.X}};
 for(const id of ['home','focusX','focusY','releaseSwitch'])$('#'+id).disabled=!!v.machine_head;
 refX=registration.switches.X.cad_reference_display_coordinate_mm;refY=registration.switches.Y.cad_reference_display_coordinate_mm;if(v.machine_gantry){refX=v.machine_head.nozzle_mm[0]-v.machine_gantry.bed_min_xy_mm[0];refY=v.machine_head.nozzle_mm[1]-v.machine_gantry.bed_min_xy_mm[1];}
 if(v.native_alpha_92){const reference=alphaReference(null,v,[refX,refY,0]);[refX,refY]=reference;}
 if(source47?.matches(v)){[refX,refY]=source47.referencePose;}
 for(const a of ['X','Y']){const r=registration.switches[a];levers[a]=allMeshes.find(o=>o.name===r.lever_mesh_name);plungers[a]=allMeshes.find(o=>o.name===r.plunger_mesh_name);if(!levers[a]||!plungers[a])throw Error('Missing '+a+' mechanism')}
 $('#headStatus').textContent=[catalog.toolheads.find(x=>x.id===v.toolhead).label,catalog.hotends.find(x=>x.id===v.hotend).label,catalog.extruders.find(x=>x.id===v.extruder).label].join(' · ');
 $('#headStatus').dataset.gantryGeometryRevision=v.gantry==='trident_r2'?assetRoots.get(gantryId).meta.geometry_revision:'stock-original';
 $('#headNotes').textContent=v.notes.filter(x=>!x.startsWith('SIBOOR')&&!x.startsWith('ベルト')).join(' ');
 $('#badge').textContent=`${v.machine_gantry?'Monolith':v.gantry==='trident_r2'?'TRIDENT R2':'SIBOOR CNC AWD'} · ${v.xy_motors} XY MOTORS · ${v.belt_width_mm} mm BELTS`;
 $('#machineSubtitle').textContent=`SIBOOR JUNE本体 · ${v.machine_gantry?'Monolith':v.gantry==='trident_r2'?'VORON R2':'CNC AWD'} / ${v.belt_width_mm} mm`;
 accessories?.refresh();showHead();setPose(refX,refY,v.native_alpha_92?0:current.z);
});}
const guideMeshes=[],guideRails=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function stop(){mode=null;$('#demo').textContent='動作デモ';$('#home').textContent='ホーミング（Y→X）'}
function refreshCurrentPose(){if(source47?.active&&source47.matches(activeConfig))source47.refreshRenderedPose();else setPose(current.x,current.y,current.z)}
function leverPose(axis,value,dx,dy){
 const r=registration.switches[axis],curve=r.contact_curve,translation=value-r.cad_reference_display_coordinate_mm;
 let angle=0,plungerTravel=curve[0].plunger_travel_mm;
 for(let i=1;i<curve.length;i++)if(translation>=curve[i-1].translation_mm){const a=curve[i-1],b=curve[i],f=clamp((translation-a.translation_mm)/(b.translation_mm-a.translation_mm),0,1);angle=THREE.MathUtils.lerp(a.angle_deg,b.angle_deg,f);plungerTravel=THREE.MathUtils.lerp(a.plunger_travel_mm,b.plunger_travel_mm,f)}
 const o=levers[axis],h=new THREE.Vector3(r.hinge_point_mm[0],r.hinge_point_mm[2],-r.hinge_point_mm[1]).multiplyScalar(.001);
 const a=new THREE.Vector3(r.hinge_axis[0],r.hinge_axis[2],-r.hinge_axis[1]);
 o.quaternion.setFromAxisAngle(a,THREE.MathUtils.degToRad(angle));o.position.copy(h).sub(h.clone().applyQuaternion(o.quaternion));
 const motion=r.switch_motion||(axis==='X'?'xy':'fixed');if(motion==='xy')o.position.x+=dx/1000;if(motion==='xy'||motion==='y')o.position.z-=dy/1000;
 const button=plungers[axis];button.position.set(r.plunger_axis[0]*plungerTravel/1000,r.plunger_axis[2]*plungerTravel/1000,-r.plunger_axis[1]*plungerTravel/1000);
 if(motion==='xy')button.position.x+=dx/1000;if(motion==='xy'||motion==='y')button.position.z-=dy/1000;
 const pressed=Math.max(0,translation-curve[0].translation_mm);
 o.userData.depressionDeg=-angle;o.userData.depressionMm=pressed;
 $('#status').dataset[axis.toLowerCase()+'PlungerMm']=plungerTravel.toFixed(6);
 return pressed>.0001?`押下 ${pressed.toFixed(2)} mm`:translation>=curve[0].translation_mm-1e-5?'接触':'未接触';
}
function setPose(x,y,z){
 renderRequested=true;
 const bedReferenceDrop=source47?.matches(activeConfig)?0:alphaBedReferenceDrop(activeConfig,bankBedReferenceDrop(catalog,catalog.bank_data,installedHeads?.bankState,activeConfig)),zMax=230-Math.max(0,bedReferenceDrop);
 const limits=alphaLimits(monolithDisplayLimits({X:[0,maxX],Y:[0,maxY],Z:[0,zMax]},[refX,refY,0],activeConfig),activeConfig);
 x=clamp(x,...limits.X);y=clamp(y,...limits.Y);z=clamp(z,...limits.Z);if(source47?.matches(activeConfig)&&!source47.applying){source47.requestPose(x,y,z);return;}current={x,y,z};
 const alphaPose=siboorAlphaPose(activeConfig,[x,y,z]);if(alphaPose){document.body.dataset.alphaPose=JSON.stringify(alphaPose);document.body.dataset.alphaLimits=JSON.stringify(limits);}else{delete document.body.dataset.alphaPose;delete document.body.dataset.alphaLimits;}
 program?.updatePath([x,y,z]);
 for(const a of ['x','y','z']){const range=limits[a.toUpperCase()];$('#'+a).min=range[0];$('#'+a).max=range[1];$('#'+a).step=activeConfig?.native_alpha_92?'any':nativeStockInputSteps[a]}
 const dx=x-refX,dy=y-refY;
 const bedDown=z+bedReferenceDrop;
 for(const o of moving.y)o.position.z=-dy/1000;
 for(const o of moving.xy){o.position.x=dx/1000;o.position.z=-dy/1000}
 for(const o of moving.z)o.position.y=-bedDown/1000;
 const drift=Math.max(0,...guideMeshes.map(o=>Math.abs(o.position.y+bedDown/1000)))*1000,railShift=Math.max(0,...guideRails.map(o=>Math.abs(o.position.y)))*1000;
 $('#zGuideStatus').textContent=`Zガイドブロック3箇所 · ${drift<.001&&railShift<.001?'ベッドに追従':'追従を確認してください'}`;
 $('#zGuideStatus').dataset.maxDriftMm=drift.toFixed(6);$('#zGuideStatus').dataset.bedReferenceDropMm=bedReferenceDrop.toFixed(6);if(Math.abs(bedReferenceDrop)>.001)$('#zGuideStatus').append(Object.assign(document.createElement('span'),{textContent:` · ベッド基準位置の移動 ${(-bedReferenceDrop).toFixed(2)} mm`}));$('#zGuideStatus').dataset.railShiftMm=railShift.toFixed(6);
 const rest=Math.abs(dx)+Math.abs(dy)+Math.abs(bedDown)<.001;
 for(const o of moving.reference_flexible)if(!o.userData.bedChain)o.visible=$('#cables').checked;
 const chainState=bedChain.update(bedDown,$('#cables').checked);$('#routing').dataset.bedChain=String(chainState.visible);$('#routing').dataset.bedChainLinks=chainState.links;$('#routing').dataset.bedChainEndpointErrorMm=chainState.endpoint_error_mm;
 for(const[a,v]of [['x',x],['y',y],['z',z]]){$('#'+a).value=v;$('#'+a+'v').textContent=v.toFixed(1)+' mm'}
 installedHeads?.setDelta([dx,dy,0]);installedHeads?.gantry.setFlexibleVisible($('#cables').checked);installedHeads?.setPalette(appearance?.colors()||{});
 headMarkers?.update();
 printerBelts.update(activeConfig,dx,dy,$('#cables').checked);
 if(activeConfig?.gantry==='trident_r2')r2Belts?.update(dy,$('#cables').checked);
 if(activeConfig?.machine_head){
  let routing=flexible.update(dx,dy,bedDown,$('#cables').checked,{id:activeConfig.id,includeStockBelts:printerBeltOwner(activeConfig)==='siboor_awd',disableToolheadRouting:true});if(source47?.matches(activeConfig)){routing=source47.updatePose({enabled:$('#cables').checked});Object.assign($('#routing').dataset,{sourceConstructor:routing.source_constructor,sourceHeadAttachmentErrorMm:routing.head_attachment_error_mm,sourceFixedAttachmentErrorMm:routing.fixed_attachment_error_mm,sourceClosureErrorMm:routing.closure_error_mm,sourceReferenceFallback:'false',sourceEffectiveChainLinks:routing.chain_effective_visible_count,sourceRouteStateSignature:routing.routing_state_signature,sourceRoutePending:routing.pending,sourceRequestedXMm:routing.requested_xyz[0],sourceRequestedYMm:routing.requested_xyz[1],sourceRequestedZMm:routing.requested_xyz[2],sourceNativeClearance:'false',sourceResetScope:routing.reset_reference});}
  $('#status').textContent='ヘッドの取付・移動を比較中。ホーミング接点は未登録。';$('#status').style.background='#eff5f7';
  $('#routing').textContent=activeConfig.machine_gantry?($('#cables').checked?'MonolithベルトがXY移動に追従。歯・張力・配線は未再現。':'Monolithベルト：非表示'):$('#cables').checked?`${activeConfig.belt_width_mm} mmベルトはXY移動に追従。ヘッドの配線経路は未登録。`:'ベルト・配線：非表示';
  Object.assign($('#routing').dataset,{belts:String($('#cables').checked),ptfe:String(routing.ptfe),chain:String(routing.chain),chainLinks:String(routing.chainLinks||0)});
  if(source47?.matches(activeConfig))$('#routing').textContent='原形47リンクと既存PTFE・CAN表示経路を保持。実配線の長さ・曲げ限界は未検証です。';
  showHead();updateHeadDiagnostics(x,y);return;
 }
 const hitX=x>registration.switches.X.first_contact_display_coordinate_mm,hitY=y>registration.switches.Y.first_contact_display_coordinate_mm;
 $('#status').textContent=`X ${leverPose('X',x,dx,dy)} ／ Y ${leverPose('Y',y,dx,dy)}`;
 $('#status').dataset.xAngle=levers.X.userData.depressionDeg.toFixed(4);$('#status').dataset.yAngle=levers.Y.userData.depressionDeg.toFixed(4);
 $('#status').style.background=hitX||hitY?'#e0f1e9':'#eff5f7';
 const r2=activeConfig?.gantry==='trident_r2';
 let variant=null;
 if(installed==='xol'||r2){const inlet=installed==='xol'?(activeConfig.extruder==='orbiter2'?[-.09999426211,-24.11,427.2598619]:xolMeta.filament_inlet_mm):[-.05,-28.76,414];const off=activeConfig.head_translation_mm;variant={id:activeConfig.id,includeStockBelts:!r2,filament_inlet_mm:inlet.map((n,i)=>n+off[i]),can_inlet_mm:[-.1,18,438].map((n,i)=>n+off[i])}}
 const routing=flexible.update(dx,dy,bedDown,$('#cables').checked,variant);
 showBelts();
 $('#routing').textContent=!$('#cables').checked?'ベルト・配線：非表示':variant?`${activeConfig.belt_width_mm} mmベルト・PTFE経路プレビュー ／ ヘッド用チェーン未取付`:rest?'CAD基準姿勢 · 元の配線形状':routing.chainRouteValid?'経路プレビュー · ベルト・PTFE・47リンク追従':'チェーンは基準形状を表示（この姿勢の配索は未検証） · ベルト・PTFE経路プレビュー';
 $('#routing').dataset.chain=String(routing.chain);$('#routing').dataset.belts=String(routing.belts);$('#routing').dataset.ptfe=String(routing.ptfe);
 $('#routing').dataset.chainLinks=String(routing.chainLinks||0);$('#routing').dataset.chainCulledLinks=String(routing.chainCulledLinks||0);
 updateHeadDiagnostics(x,y);
 if(activeConfig)for(const m of activeConfig.modules){const a=assetRoots.get(m.id);if(a?.root.userData.headModule)a.root.visible=$('#head').checked}
}
function updateHeadDiagnostics(x,y){
 const hd=$('#headStatus');hd.dataset.installed=installed;hd.dataset.stockVisible=String(groups[stockHeadGroup].visible);hd.dataset.xolVisible=String(!!xolScene?.visible);
 hd.dataset.xMm=x;hd.dataset.yMm=y;hd.dataset.referenceXMm=refX;hd.dataset.referenceYMm=refY;
 if(activeConfig){hd.dataset.variant=activeConfig.id;hd.dataset.gantry=activeConfig.gantry;hd.dataset.beltWidthMm=activeConfig.belt_width_mm;hd.dataset.xyMotors=activeConfig.xy_motors;
 const visible=o=>o.visible&&(!o.parent||visible(o.parent));hd.dataset.visibleR2Parts=allMeshes.filter(o=>o.name.startsWith(gantryId+'_')&&visible(o)).length;
 hd.dataset.visibleAwdParts=allMeshes.filter(o=>o.userData.stockGroup==='02_CNC_AWD_Gantry'&&visible(o)).length;
 hd.dataset.visibleXolParts=allMeshes.filter(o=>o.userData.originalKey?.startsWith('xol_')&&visible(o)).length;
 hd.dataset.loadedAssets=assets.size;
 hd.dataset.visibleModules=JSON.stringify(Object.fromEntries([...assetRoots].map(([id,a])=>[id,a.meshes.filter(visible).length])));
 hd.dataset.clip6Visible=allMeshes.filter(o=>o.name.startsWith('xol_clips_6mm_')&&visible(o)).length;
 hd.dataset.clip9Visible=allMeshes.filter(o=>['xol_22','xol_62'].includes(o.userData.originalKey)&&visible(o)).length;
 hd.dataset.visibleHeadSwitchParts=allMeshes.filter(o=>o.userData.originalKey?.startsWith('Xol_X_Switch_')&&visible(o)).length;
 const moduleId=activeConfig.modules.find(m=>m.id===(installed==='stock'?'sb':'xol')+'_'+activeConfig.hotend)?.id;
 const mount=parts.get(moduleId+'_mount')||parts.get('xol_Rapido2UHF_Mount');if(mount){hd.dataset.mountOffsetMm=(mount.position.x*1000).toFixed(6);hd.dataset.mountColor='#'+mount.material.color.getHexString()}
 }
}
const callout=document.createElement('div');callout.style.cssText='display:none;position:absolute;z-index:1;padding:8px 12px;border:1px solid #dc9a37;background:#fff8e8ee;border-radius:7px;color:#825318;pointer-events:none;font-size:12px';document.body.appendChild(callout);
const marker=new THREE.Mesh(new THREE.SphereGeometry(.00065,16,12),new THREE.MeshBasicMaterial({color:0xf4a934,depthTest:false,transparent:true,opacity:.8}));marker.visible=false;marker.renderOrder=10;scene.add(marker);
function focusSwitch(axis){
 program?.invalidate();
 stop();unfocus();setPose(axis==='X'?maxX:refX,maxY,current.z);focusAxis=axis;
 const highlighted=new Set([registration.switches[axis].switch_key,...registration.switches[axis].actuator_keys,...(activeConfig.gantry==='trident_r2'&&installed==='xol'?['xol_probe_module','xol_standard_probe_bracket']:[])]);
 for(const o of allMeshes){if(o.userData.partKey===registration.switches[axis].switch_key||o===levers[axis]||o===plungers[axis])continue;o.material.opacity=Math.min(o.userData.baseOpacity,highlighted.has(o.userData.partKey)?.4:.022);o.material.transparent=true;o.material.depthWrite=false;o.renderOrder=1}
 const cp=registration.switches[axis].contact_point_mm.slice();if(axis==='X'||registration.switches[axis].switch_motion==='y')cp[1]+=maxY-refY;
 const target=new THREE.Vector3(cp[0]/1000,cp[2]/1000,-cp[1]/1000);marker.position.copy(target);marker.visible=true;
 controls.target.copy(target);
 camera.position.copy(target).add(axis==='X'?new THREE.Vector3(.115,-.06,.13):new THREE.Vector3(.10,-.045,.12));
 controls.update();callout.textContent=axis+'スイッチ · レバー'+(registration.switches[axis].homing_angle_deg||6)+'°押下（周辺を透過）';callout.style.display='block';
}
async function loadGLB(url){return workspaceTask(async()=>{
 let last;for(let attempt=0;attempt<3;attempt++){try{return await loadModel(new GLTFLoader(),url+(attempt?(url.includes('?')?'&':'?')+'retry='+attempt:''))}catch(e){last=e}}
 throw last;
});}
setupPublicInfo({machineId:machine});
const assemblyReady=loadSiboorAssembly(machine).then(async([manifest,routes,g,endstops,colorOptions,configs,r2Meta])=>{return workspaceTask(async()=>{
 const headData=await loadMachineHeadCatalog(machine);registration=manifest.motion_preview.endstop_registration;catalog=await loadMonolithMachines(expandedPrinterCatalog(withFrameMods(configs,frameMods),headData.heads,headData.registry,machine),headData);catalog.bank_data=headData.bank;installedHeads=createMachineHeads(scene,{...catalog,base_assets:headData.heads.base_assets},{render:()=>{renderRequested=true}});ensureMachineHeadControls({gantry:true,monolithUnavailable:catalog.monolith_unavailable});r2Registration=r2Meta;stockRows=manifest.parts;
 refX=registration.switches.X.cad_reference_display_coordinate_mm;refY=registration.switches.Y.cad_reference_display_coordinate_mm;
 const lookup=new Map(manifest.parts.map(r=>[r.key,r]));model=g.scene;model.add(endstops.scene);scene.add(model);
 model.traverse(o=>{
 if(o.name.startsWith('0')||o.name.startsWith('1'))groups[o.name]=o;
 if(!o.isMesh)return;const key=o.userData.part_key||o.name.slice(1).split('__')[0],r=lookup.get(key);parts.set(key,o);
 for(const a of ['X','Y']){if(o.name===registration.switches[a].lever_mesh_name)levers[a]=o;if(o.name===registration.switches[a].plunger_mesh_name)plungers[a]=o}
 if(o.name==='P480__Switch_Housing'||o.name==='P408__Switch_Housing')o.visible=false;
 o.material=o.material.clone();o.userData.partKey=key;o.userData.originalKey=key;o.userData.stock=true;o.userData.stockGroup=r?.group;o.userData.baseOpacity=o.material.opacity;o.userData.baseTransparent=o.material.transparent;allMeshes.push(o);
 if(r&&moving[r.motion])moving[r.motion].push(o);
 if(r&&manifest.motion_preview.Z_guide_registration.guide_keys.includes(key))guideMeshes.push(o);
 if(r&&manifest.motion_preview.Z_guide_registration.rail_keys.includes(key))guideRails.push(o);
 if(manifest.appearance.transparent_panels.includes(key))panes.push(o);
 o.material.side=THREE.DoubleSide;if(o.material.transparent){o.material.depthWrite=false;o.renderOrder=2}
 });
 stockRegistration=registration;stockRefX=refX;stockLeverX=levers.X;stockPlungerX=plungers.X;
 bedChain=createBedChain(model,manifest);for(const e of bedChain.entries)e.mesh.userData.bedChain=true;
 if(machine==='siboor_trident_350'){const download=new AbortController();scope.cleanup(()=>download.abort());const {input,reference,serviceInput}=checkedSource47Data(await loadSource47Data({signal:download.signal}));if(scope.disposed)throw Error('Workspace has closed');source47=createFullMachineSource47({model,meshes:allMeshes,manifest,input,reference,serviceInput,getHead:()=>installedHeads?.cache.get('stealthburner')?.loaded,onPose:(x,y,z)=>setPose(x,y,z),onCommit:s=>{Object.assign($("#routing").dataset,{sourceRouteStateSignature:s.routing_state_signature,sourceRoutePending:s.pending,sourceRequestedXMm:s.requested_xyz[0],sourceRequestedYMm:s.requested_xyz[1],sourceRequestedZMm:s.requested_xyz[2]});renderRequested=true}});}
 flexible=setupFlexible(scene,allMeshes,manifest,routes);appearance=setupAppearance(allMeshes,await lighting.whenReady,colorOptions);
 const door=groups['09_ClickyClacky_Door'];if(door){pivot=new THREE.Group();pivot.position.copy(cadPoint(manifest.door_hinge_axis_mm));scene.add(pivot);pivot.attach(door)}
 for(const s of ['#door','#x','#y','#z','#demo','#reset','#home','#focusX','#focusY','#releaseSwitch','#focusZ'])$(s).disabled=false;
 accessories=setupAccessories(catalog,{load:asset,update:()=>refreshCurrentPose(),stockNodes:parts});
 headMarkers=createHeadMarkers(scene,{rig:installedHeads,fixture:key=>parts.get(key),render:()=>{renderRequested=true},setPose:xyz=>{program?.invalidate();stop();unfocus();if(xyz.some((n,i)=>n<Number($('#'+['x','y','z'][i]).min)-1e-7||n>Number($('#'+['x','y','z'][i]).max)+1e-7))return false;$('#head').checked=true;$('#panels').checked=true;showHead();setPose(...xyz);return true}});
 toolBank=setupChangerBank({catalog,rig:installedHeads,data:headData.bank,extras:{...accessories,onSettled:()=>{if(source47?.active&&source47.matches(activeConfig))source47.refreshRenderedPose();else setPose(current.x,current.y,current.z)}}});ready=true;const originalOptions=toolBank.options;toolBank.options={...originalOptions,getExtras:()=>({...originalOptions.getExtras?.(),...(source47?.active?{source47_v15:source47.saveState()}:{})}),validateExtras:data=>{originalOptions.validateExtras?.(data);if(data.source47_v15)source47.validateState(data.source47_v15)},applyExtras:async data=>{await originalOptions.applyExtras?.(data);if(data.source47_v15){if(!source47.matches(activeConfig))throw Error('Source47 state requires exact ACE350 head');source47.restoreState(data.source47_v15)}}};$('#loading').remove();const controller=await setupConfigurations(catalog,installConfiguration,{...toolBank.options,getSharedExtras:originalOptions.getExtras,inspectPose:headMarkers.inspect});
 await toolBank.bind(controller);
 const preset=controller.sharedConfiguration;
 scope.sharedView=paletteView(machine,camera,controls,appearance.colors,(colors,data)=>{appearance.preview(colors,data.cnc_finish);renderRequested=true},{
  busy:preset.busy,
  capture:()=>({...preset.capture(),cnc_finish:appearance.finish()}),
  async restore(data){return ['black','silver'].includes(data.cnc_finish)&&preset.restore(data)}
 },{allowOriginal:false});
 const programFrame=()=>({nozzle_mm:activeConfig.fit.nozzle_mm,reference_xyz_mm:[refX,refY,0],moving_bed_z:true});
 program=setupGcodePanel({container:document.querySelector('aside'),scene,render:()=>{renderRequested=true},getPose:()=>[current.x,current.y,current.z],getPendingPose:()=>source47?.matches(activeConfig)&&source47.pendingCount?source47.requestedPose:null,getLimits:displayedMachineLimits,toNozzle:xyz=>programPoint(programFrame(),xyz),pathOffset:xyz=>programPathOffset(programFrame(),xyz),getContext:()=>siboorAlphaContext({configuration:activeConfig.id,bank:installedHeads.bankState},activeConfig),setPose:xyz=>setPose(...xyz),beforePlayback:()=>{stop();unfocus()}});
 setupRenderExport({renderer,scene,camera,controls,beforeRender:stop,afterRender:()=>{renderRequested=true},name:'SIBOOR_Trident_'+size});
});}).catch(e=>{if($('#loading'))$('#loading').textContent='モデルを読み込めませんでした。'+e.message;console.error(e)});
$('#door').oninput=e=>{$('#angle').textContent=e.target.value+'°';if(pivot)pivot.rotation.y=-THREE.MathUtils.degToRad(+e.target.value)};
function unfocus(){focusAxis=null;marker.visible=false;callout.style.display='none';for(const o of allMeshes){o.material.opacity=o.userData.baseOpacity;o.material.transparent=o.userData.baseTransparent;o.material.depthWrite=!o.userData.baseTransparent;o.renderOrder=o.userData.baseTransparent?2:0}}
for(const a of ['x','y','z'])$('#'+a).oninput=()=>{stop();unfocus();const target=source47?.matches(activeConfig)?source47.requestedPose:['x','y','z'].map(k=>+$('#'+k).value);target[['x','y','z'].indexOf(a)]=+$('#'+a).value;setPose(...target)};
$('#reset').onclick=()=>{stop();unfocus();if(source47?.matches(activeConfig))source47.planReset();else setPose(refX,refY,0);$('#door').value=0;$('#angle').textContent='0°';if(pivot)pivot.rotation.y=0};
$('#demo').onclick=()=>{program?.invalidate();if(mode==='demo'){stop();return}stop();unfocus();mode='demo';start=performance.now();$('#demo').textContent='デモを停止'};
$('#home').onclick=()=>{program?.invalidate();if(mode==='home'){stop();return}stop();unfocus();homeStart={...current};mode='home';start=performance.now();$('#home').textContent='終端へ移動中…'};
$('#focusX').onclick=()=>focusSwitch('X');$('#focusY').onclick=()=>focusSwitch('Y');
$('#focusHead').onclick=()=>{if(!ready)return;stop();unfocus();if(installedHeads?.focus(camera,controls))return;const dx=(current.x-refX)/1000,dy=-(current.y-refY)/1000;controls.target.set(dx,.367,dy+.025);camera.position.copy(controls.target).add(new THREE.Vector3(.16,.10,.29));controls.update()};
$('#focusZ').onclick=()=>{
 program?.invalidate();
 stop();unfocus();setPose(refX,refY,150);focusAxis='Z';
 for(const o of allMeshes){
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  const box=o.geometry.boundingBox,near=box.min.x<-.19&&box.min.z>.15;
  const guide=near&&(guideMeshes.includes(o)||guideRails.includes(o));
  const mount=near&&moving.z.includes(o);
  o.material.opacity=Math.min(o.userData.baseOpacity,guide?.95:mount?.55:.018);
  o.material.transparent=true;o.material.depthWrite=false;
 }
 const target=new THREE.Vector3(-.24486,.14377,.229);
 marker.position.copy(target);controls.target.copy(target);
 camera.position.copy(target).add(new THREE.Vector3(.11,.05,.13));controls.update();
 callout.textContent='Zガイド · ベッド150 mm下降（周辺を透過）';callout.style.display='block';
};
$('#releaseSwitch').onclick=()=>{program?.invalidate();stop();if(focusAxis==='Z')focusSwitch('X');const a=focusAxis==='Y'?'Y':'X',r=registration.switches[a];setPose(a==='X'?r.first_contact_display_coordinate_mm-1:refX,a==='Y'?r.first_contact_display_coordinate_mm-1:maxY,current.z);marker.visible=false;callout.textContent=a+'スイッチ · 押下直前（1 mm手前）';};
$('#panels').onchange=e=>{for(const p of panes)p.visible=e.target.checked};
$('#head').onchange=()=>{showHead();refreshCurrentPose()};
$('#cables').onchange=()=>refreshCurrentPose();
for(const id of ['iso','front','top'])$('#'+id).onclick=()=>{unfocus();framePrinterView(camera,controls,id)};
$('#nightOn').addEventListener('click',()=>{unfocus();camera.position.set(0,.24,1.65);controls.target.set(0,.22,0);controls.update()});
new WorkspaceResizeObserver(()=>{renderRequested=true;setResponsiveAspect(camera,controls,viewWidth(),viewHeight());renderer.setSize(viewWidth(),viewHeight())}).observe(stage);
renderer.setAnimationLoop(t=>{
 if(ready&&source47?.pendingCount){source47.tick();renderRequested=true;}
 if(mode&&t-lastMotionFrame<1000/24)return;if(mode)lastMotionFrame=t;
 if(ready&&mode==='demo'){const phase=((t-start)/18000)%1;setPose(refX+110*Math.sin(phase*Math.PI*2),refY+95*Math.sin(phase*Math.PI*4),50*(1-Math.cos(phase*Math.PI*2)))}
 if(ready&&mode==='home'){
  const seconds=(t-start)/1000;
  const approach=(from,to,sec)=>{const near=Math.max(from,to-3);return sec<3?THREE.MathUtils.lerp(from,near,sec/3):THREE.MathUtils.lerp(near,to,clamp(sec-3,0,1))};
  if(seconds<4)setPose(homeStart.x,approach(homeStart.y,maxY,seconds),homeStart.z);
  else if(seconds<8)setPose(approach(homeStart.x,maxX,seconds-4),maxY,homeStart.z);
  else{setPose(maxX,maxY,homeStart.z);stop()}
 }
 controls.update();
 if(focusAxis){const p=marker.position.clone().project(camera);callout.style.left=(sidebarWidth()+(p.x+1)*viewWidth()/2+12)+'px';callout.style.top=(stage.getBoundingClientRect().top+(1-p.y)*viewHeight()/2-30)+'px'}
 if(renderRequested){installedHeads?.setPalette(appearance?.colors()||{});renderer.render(scene,camera);renderRequested=false;$('#badge').dataset.renderedFrames=++renderedFrames}
});
await assemblyReady;
}
