// Custom V2.4 and the FYSETC kit have their own pose and save controllers.
// Load the same verified head lazily and keep the source model as the default.
import {isReferenceHost,referenceCatalog,referenceParts,showAfterburnerReference} from './afterburner-cw1.mjs?v=f4d46af5bba0eb0da9f3';
import {formatMessage} from './i18n.mjs?v=9e74d1b06271f3bd03c6';
import {workspaceTask} from './workspace-lifecycle.mjs?v=515fc62bbb4b109d92c0';

export async function setupReferenceHead({machine,profile,records,nodes,files,scene,scope,render,onChange,anchor}) {
 if(!isReferenceHost(machine))return null;
 const catalog=referenceCatalog(machine,files),variant=catalog.variants[0];
 const {replace}=referenceParts(machine,records,nodes);
 const stock=replace.map(k=>({node:nodes.get(k),visible:nodes.get(k).visible}));
 const oldTip=profile.nozzle_tip_mm,oldRef=profile.display_reference_xyz_mm;
 const tip=variant.machine_head.nozzle_mm;
 const headRef=oldRef?.map((n,i)=>n+tip[i]-oldTip[i]);
 const input=document.createElement('input'),label=document.createElement('label');
 input.type='checkbox';input.id='afterburnerConfig';
 label.append(input,' Afterburner · CW1 · E3D V6');
 anchor.after(label);
 let enabled=false,loading=null,rig,delta=[0,0,0],palette={base:null,accent:null,frame:null};
 const head=id=>id===variant.id;
 const routes=machine==='fysetc_v24_250_pro'?[1385,1387].map(n=>nodes.get(machine+'_'+n)):[];
 if(routes.some(n=>!n))throw Error('Stock route identity mismatch');
 const overlay=document.createElement('label'),toggle=document.createElement('input');
 toggle.type='checkbox';toggle.id='showStockRoutes';overlay.hidden=true;
 const translated=(tag,id)=>{
  const el=document.createElement(tag);el.dataset.i18nId=id;el.textContent=formatMessage(id,{},document.documentElement.lang);return el;
 };
 if(routes.length){
  overlay.append(toggle,translated('span','ui.afterburner_routes'));
  label.after(overlay);toggle.onchange=()=>{sync();render()};
 }
 function validate(id,show){
  if(show!==undefined&&(!routes.length||!head(id)||typeof show!=='boolean'))throw Error('Invalid stock routing option');
  if(id!==undefined&&!head(id))throw Error('Unknown head configuration for '+machine);
 }
 function ensure(id){
  validate(id);
  if(!head(id)||rig)return;
  if(!loading)loading=workspaceTask(async()=>{
   const {createMachineHeads}=await import('./machine-heads.js?v=3c997c8c3b5be16397c1');
   if(scope.disposed)throw Error('Viewer closed');
   const next=createMachineHeads(scene,catalog,{render});
   next.setVisible(false);
   try{
    await next.install(variant);
    if(scope.disposed)throw Error('Viewer closed');
    next.setDelta(delta);next.setPalette(palette);rig=next;
   }catch(e){next.rig.removeFromParent();next.bankRig.removeFromParent();next.gantry.root.removeFromParent();throw e}
  }).finally(()=>{loading=null});
  return loading;
 }
 function sync(){
  for(const {node,visible} of stock)node.visible=!enabled&&visible;
  for(const route of routes)route.visible=!enabled||toggle.checked;
  rig?.setVisible(enabled);
 }
 function apply(id,show){
  validate(id,show);
  if(head(id)&&!rig)throw Error('Head model unavailable');
  enabled=head(id);input.checked=enabled;
  toggle.checked=show??false;overlay.hidden=!enabled;
  for(const key of ['customStockHead','customStockScope']){
   const el=document.getElementById(key);if(el)el.hidden=enabled;
  }
  if(oldRef){
   profile.nozzle_tip_mm=enabled?tip:oldTip;
   profile.display_reference_xyz_mm=enabled?headRef:oldRef;
  }
  sync();
  showAfterburnerReference(enabled,formatMessage('ui.afterburner_preview',{},document.documentElement.lang),label);
  const notice=document.getElementById('afterburnerPreview');
  if(notice&&!notice.querySelector('[data-i18n-id="ui.afterburner_route_note"]'))
   notice.append(translated('p','ui.afterburner_route_note'));
 }
 async function select(id){
  const controls=[input,...['loadConfiguration','saveConfiguration'].map(k=>document.getElementById(k)).filter(Boolean)];
  const disabled=controls.map(el=>el.disabled);
  controls.forEach(el=>{el.disabled=true});
  try{await ensure(id);apply(id);onChange()}
  finally{controls.forEach((el,i)=>{el.disabled=disabled[i]});input.checked=enabled}
 }
 input.onchange=()=>workspaceTask(async()=>{
  try{await select(input.checked?variant.id:undefined)}
  catch(e){document.getElementById('configurationStatus').textContent=e.message}
 });
 const requested=new URL(location.href).searchParams.get('configuration');
 if(requested)await select(requested);
 return {
  validate,ensure,apply,
  state:()=>enabled?{configuration:variant.id,...(routes.length?{stock_routes:toggle.checked}:{})}:{},
  update(next){delta=next;rig?.setDelta(next);if(enabled)sync()},
  colors(value){palette={base:null,accent:null,frame:null,...value};rig?.setPalette(palette)},
  focus:(camera,controls)=>enabled&&rig.focus(camera,controls)
 };
}
