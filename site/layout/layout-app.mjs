import {beginLayoutStatistics,setupLayoutStatistics} from './layout-statistics.mjs?v=3e2a76cbb897e3cbd830';
let statistics,layoutAnalytics;
import {getStation} from './layout-stations.mjs?v=335a844135abf6961846';
import {DESKTOP_PRINTERS,CAD_PLACEMENTS} from './layout-desktop-printers.mjs?v=c95fc01e5ed2850c393c';
import {BAMBU,PANDA_PERCH} from './layout-bambu.mjs?v=fdc8e8ef5f7a40a8f1b8';
import {DRYERS} from './layout-dryers.mjs?v=d906ce3c3c16122e0548';
import {getBqDry} from './layout-biqu-bqdry.mjs?v=db9845671582c7d6c326';
import {getBiquVault,getVaultSoloSlot,VAULT_SOLO_MACHINE_ID} from './layout-biqu-vault.mjs?v=81d1f88f5c62c6b9902e';
import {getWhalenRack,whalenLimits} from './layout-whalen-racks.mjs?v=6b81acfba415a2ff19c5';
import {catalogSurface,prepareWhalenSplit,createDefaultLayout,createDesk,createShelf,createPopStation,createBiquPopStation,createCatalog,applyAction,applyWorldMove,resolveWorldMove,resolveWorldRotation,resolveSupportedPrinterRotation,placementViolations,deriveScene,worldTransform,validatePlacement,serializeLayout,parseLayout,getPopStationMigrations} from './layout-state.mjs?v=2e866a959c6a9496e061';
import {equipmentRows as suppliedEquipmentRows} from './layout-equipment.mjs?v=1a44b9490add3138ce6b';
import {prepareLayoutEquipmentPreview,needsEquipmentPreview,isEquipmentPreviewPreparedFor as isLayoutEquipmentPreviewPrepared} from './layout-equipment-preview.mjs?v=de6ed3b47a406e5c653a';
import {createLayoutUI} from './layout-ui.mjs?v=0ac1bdf98cd5c6be6140';
import {setupLayoutLanguage} from './layout-language.mjs?v=a301180e311659471de2';
import {proposePlacement} from './layout-placement.mjs?v=895f4f77274c2827585f';
import {arrangeLayout,alignmentTargets,renameGroup,ungroup,removeGroup,groupInfo,transformGroup,resolveGroupMove,resolveGroupRotation,
  captureGroupTemplate,groupTemplateInfo,proposeGroupPlacement,parseGroupLibrary,GROUP_LIBRARY_LIMIT} from './layout-groups.mjs?v=0a2f13ff80cc207545b0';
import {captureLayoutClipboard,encodeLayoutClipboard,decodeLayoutClipboard,regroupLayoutSelection} from './layout-clipboard.mjs?v=9996a0cad7eb37a6542f';
import {placementStatus} from './layout-placement-feedback.mjs?v=074d87250a2d7345276b';
import {readDisplay,saveDisplay,applyDisplay} from '../viewer/display-preferences.mjs?v=8f347468def25922153c';
import {createLayoutBuildToolbar} from './layout-build-toolbar.mjs?v=61553ffbf4db320c724e';
import {newRoomOpening} from './layout-openings.mjs?v=d9067043b36a340dd901';
import {createOpeningBlueprint} from './layout-opening-blueprint.mjs?v=9f00a849e44af23d5fa3';
import {setupLayoutPanel} from './layout-panel-layout.mjs?v=1f07ecd4dd5c4dcbdad8';

const equipmentRows = [...suppliedEquipmentRows,...DRYERS,...BAMBU,...PANDA_PERCH,...DESKTOP_PRINTERS,...CAD_PLACEMENTS];
const storageKey='3d-print-rig-layout-v2',legacyStorageKey='3d-print-rig-layout-v1',maxFileBytes=2*1024*1024;
const groupLibraryKey='3d-print-rig-layout-sets-v1';let groupLibrary=[],savedGroupLibrary=null;
const $=selector=>document.querySelector(selector);
let state,catalog,rows,ui,view,language,selected=null,busy=false,roomEditing=false,operation=null,disposed=false,renderURL=null;
let interactionGeneration=0;
let startEmpty=false,savedLayout=null;
let placement=null,lastPlacementTarget=null,buildTools=null,activeOpeningTool=null,panelLayout=null,openingBlueprint=null;
let clipboardText='';
const past=[],future=[];let nextId=1;
const id=prefix=>{let value;do value=`${prefix}-${nextId++}`;while([...state.furniture,...state.printers,...(state.groups??[]),...groupLibrary,...state.room.openings??[]].some(e=>e.id===value||e.id.startsWith(value+':')));return value;};
const clone=value=>JSON.parse(JSON.stringify(value));
const t=(key,params)=>language?.t(key,params)||key;
function store(){
  let saved=false,conflict=false;
  try{
    // A different tab may have saved during startup or while this page was cached.
    // Keep edits and undo history local until the stored plan matches again.
    const text=serializeLayout(state,catalog),current=readLayoutRecord();
    if(current?.key===storageKey&&current.text===text)saved=true;
    else if(current?.key===savedLayout?.key&&current?.text===savedLayout?.text){
      localStorage.setItem(storageKey,text);saved=true;
    }else conflict=true;
    if(saved)savedLayout={key:storageKey,text};
  }catch{}
  const warning=typeof document==='undefined'?null:document.body?.querySelector?.('#layout-save-warning');
  if(warning){
    if(!saved){
      const changed=warning.querySelector('#layout-save-conflict'),failed=warning.querySelector('#layout-save-failed');
      if(changed&&failed){changed.hidden=!conflict;failed.hidden=conflict;}
    }
    warning.hidden=saved;
  }
  return saved;
}
function readSavedLayout(){return readLayoutRecord()?.text??null;}
function readLayoutRecord(){
  const text=localStorage.getItem(storageKey);
  if(text!==null)return {key:storageKey,text};
  const legacy=localStorage.getItem(legacyStorageKey);
  return legacy===null?null:{key:legacyStorageKey,text:legacy};
}
function message(value,error=false,details={}){
 const node=$('#layout-status'),format=typeof value==='function'?value:()=>value,text=String(format());
 node._layoutMessage={format,error};node.hidden=false;node.textContent=text;
 ui?.setStatus({canUndo:past.length>0,canRedo:future.length>0,busy,...details,message:text,error});ui?.refreshBuildTools?.();
}
function humanError(error){
  const boundary=error?.errors?.find(e=>e.code==='ROOM_OUT_OF_BOUNDS'||e.code==='SURFACE_OVERHANG');
  if(boundary)return t(`layout.error.${boundary.code}`);
  const code=error?.errors?.[0]?.code||error?.code;
  if(code)try{const key=`layout.error.${code}`,translated=t(key);if(translated!==key)return translated;}catch{}
  return t('layout.error.generic');
}
function sync(){
  if(disposed)return;const issues=validatePlacement(state,catalog).map(issue=>({...issue,message:t(`layout.warning.${issue.code}`,issue.params)}));
  if(![...state.furniture,...state.printers,...state.groups??[]].some(e=>e.id===selected))selected=null;
  if(selected!==null&&ui.getPickedRootIds?.().length)ui.setPickedRootIds([]);
  ui.update(state,selected,issues);view.setState(state,selected,issues);
  ui.setStatus({canUndo:past.length>0,canRedo:future.length>0,busy,detailId:view.detailId?.()??null});ui?.refreshBuildTools?.();
  document.body.dataset.layoutObjects=String(state.furniture.length+state.printers.length);document.body.dataset.layoutPrinters=String(state.printers.length);
}
function commit(next,{history=true,selection=selected}={}){
  if(busy)return;
  if(next===state||serializeLayout(next,catalog)===serializeLayout(state,catalog)){
    if(selected!==selection){selected=selection;sync();}return;
  }
  if(history){past.push(state);if(past.length>80)past.shift();future.length=0;}
  state=next;selected=selection;delete $('#layout-status')._layoutMessage;$('#layout-status').hidden=true;$('#layout-status').textContent='';ui.setStatus({message:'',error:false});sync();store();
}
function select(value){if(busy)return;view?.setOpeningSelection?.(null);ui?.clearOpeningSelection?.();if(placement)cancelPlacement();interactionGeneration++;ui?.setPickedRootIds?.([]);selected=value;sync();ui?.focusSelection?.();}
function pick({ids,mode,seedIds=[]}){
  if(disposed||busy||roomEditing||placement)return;
  interactionGeneration++;
  const checked=ui.getPickedRootIds?.()||[],next=new Set(checked.length?checked:seedIds);
  const remove=mode==='toggle'&&ids.length&&ids.every(id=>next.has(id));
  for(const id of ids)if(remove)next.delete(id);else next.add(id);
  selected=null;ui.setPickedRootIds?.([...next]);sync();
}
function selectOpening(openingId){
  if(busy||roomEditing)return;
  view?.cancelOpening?.();
  select(null);ui.setOpeningSelection(openingId);view.setOpeningSelection(openingId);
}
function changeOpening({type,opening,keepPlacing=false}){
  if(busy||roomEditing)return;
  try{
    const o=type==='add'?{...opening,id:id(opening.type)}:opening;
    commit(applyAction(state,type==='add'?{type:'ADD_ROOM_OPENING',opening:o}:{type:'UPDATE_ROOM_OPENING',id:o.id,patch:{offsetMm:o.offsetMm,...(type==='resize'?{widthMm:o.widthMm}:{})}},catalog),{selection:null});
    if(!keepPlacing)selectOpening(o.id);
  }catch(error){message(()=>humanError(error),true);}
}
async function ensureEquipmentPreview(value){
  if(!needsEquipmentPreview(value)||isLayoutEquipmentPreviewPrepared(value))return true;
  if(disposed||busy||roomEditing)return false;
  const source=state,generation=interactionGeneration,controller=new AbortController();let percent=0;
  busy=true;ui?.refreshBuildTools?.();operation=controller;document.body.dataset.layoutPreview='loading';
  const timer=setTimeout(()=>controller.abort(new DOMException('Preview preparation timed out','TimeoutError')),30000);
  try{
    message(()=>t('layout.preview.loading',{percent}),false,{renderProgress:{loaded:0,total:100}});
    await prepareLayoutEquipmentPreview({value,signal:controller.signal,onProgress:event=>{
      if(disposed||controller.signal.aborted||generation!==interactionGeneration||source!==state)return;
      percent=Math.max(percent,Math.min(100,Math.floor(Number(event.percent)||0)));
      message(()=>t('layout.preview.loading',{percent}),false,{renderProgress:{loaded:percent,total:100}});
    }});
    if(disposed||controller.signal.aborted||generation!==interactionGeneration||source!==state){
      if(!disposed)document.body.dataset.layoutPreview='cancelled';return false;
    }
    document.body.dataset.layoutPreview='ready';return true;
  }catch(error){
    if(!disposed)document.body.dataset.layoutPreview=error.name==='AbortError'?'cancelled':'failed';
    if(error.name==='AbortError')return false;throw error;
  }finally{
    clearTimeout(timer);
    const ownsOperation=operation===controller;
    if(ownsOperation){operation=null;busy=false;ui?.refreshBuildTools?.();}
    if(!disposed&&ownsOperation){
      const node=$('#layout-status');delete node._layoutMessage;node.hidden=true;node.textContent='';
      ui?.setStatus({busy:false,error:false,message:'',renderProgress:null,canUndo:past.length>0,canRedo:future.length>0});
    }
  }
}
function selectionIds(){const picked=ui?.getPickedRootIds?.()||[];return picked.length?picked:selected?[selected]:[];}
function copySelection(ids=selectionIds()){
  if(!ids.length)return null;
  const name=state.groups?.find(g=>ids.length===1&&g.id===ids[0])?.name||t('layout.group.defaultName');
  clipboardText=encodeLayoutClipboard(captureLayoutClipboard(state,ids,catalog,{name}),catalog);
  ui.setStatus({canPaste:true});message(()=>t('layout.clipboard.copied'));return clipboardText;
}
function pasteSelection(text=clipboardText){
  if(!text){message(()=>t('layout.clipboard.empty'));return;}
  let template;
  try{template=decodeLayoutClipboard(text,catalog);}catch(error){
    const code=error.errors?.[0]?.code;
    if(['JSON_SIZE_LIMIT','JSON_PARSE_ERROR','GROUP_TEMPLATE','UNKNOWN_FIELD','EXPECTED_OBJECT'].includes(code))
      throw Object.assign(Error('Invalid copied Layout set'),{code:code==='JSON_SIZE_LIMIT'?'CLIPBOARD_TOO_LARGE':'CLIPBOARD_INVALID'});
    throw error;
  }
  clipboardText=encodeLayoutClipboard(template,catalog);ui.setStatus({canPaste:true});
  if(template.furniture.length===0&&template.printers.length===1){
    const printer=template.printers[0];beginPlacement({kind:'printer',machineId:printer.machineId,copy:printer});
  }else if(template.furniture.length===1&&template.printers.length===0){
    const furniture=template.furniture[0];beginPlacement({kind:furniture.type,copy:furniture});
  }else beginPlacement({kind:'group',template});
}
async function readClipboardSelection(generation){
  const source=state;
  const current=()=>!disposed&&!busy&&!roomEditing&&generation===interactionGeneration&&source===state;
  let text,timer;
  try{
    if(typeof navigator.clipboard?.readText!=='function')throw Error('Clipboard read unavailable');
    text=await Promise.race([navigator.clipboard.readText(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Clipboard read timed out')),5000);
    })]);
  }catch{
    if(current())message(()=>t('layout.clipboard.pasteShortcut'),true);
    return;
  }finally{clearTimeout(timer);}
  if(!current())return;
  if(!text){message(()=>t('layout.clipboard.empty'));return;}
  pasteSelection(text);
}
function editingText(event){return !!event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog');}
function copyEvent(event){
  if(disposed||busy||roomEditing||event.defaultPrevented||editingText(event)||!event.clipboardData)return;
  try{const text=copySelection();if(!text)return;event.clipboardData.setData('text/plain',text);event.preventDefault();}
  catch(error){message(()=>humanError(error),true);}
}
function pasteEvent(event){
  if(disposed||busy||roomEditing||event.defaultPrevented||editingText(event)||!event.clipboardData)return;
  const text=event.clipboardData.getData('text/plain');if(!text)return;
  event.preventDefault();act({type:'paste',text});
}
function loadGroupLibrary(){
  groupLibrary=[];savedGroupLibrary=null;
  try{
    const saved=localStorage.getItem(groupLibraryKey);
    if(saved){groupLibrary=parseGroupLibrary(saved,catalog);savedGroupLibrary=saved;}
  }catch{message(()=>t('layout.group.libraryUnavailable'),true);}
}
function refreshGroupLibrary(){ui?.setGroupLibrary?.(groupLibrary.map(item=>({id:item.id,name:item.template.name,...groupTemplateInfo(item.template,catalog)})));}
function saveGroupLibrary(items){
  const text=JSON.stringify(items);parseGroupLibrary(text,catalog);
  try{
    if(localStorage.getItem(groupLibraryKey)!==savedGroupLibrary)throw Error('Saved sets changed');
    localStorage.setItem(groupLibraryKey,text);
  }catch{throw Object.assign(Error('Saved set storage unavailable'),{code:'GROUP_LIBRARY_STORAGE'});}
  savedGroupLibrary=text;groupLibrary=items;refreshGroupLibrary();
}
function updatePlacementBar(proposal){
  ui?.refreshBuildTools?.();
  const bar=$('#layout-placement-bar');if(!bar)return;
  bar.hidden=!placement;if(!placement)return;
  const printer=placement.kind==='printer'&&!placement.split?ui?.catalogName?.(placement.machineId):null;
  const itemName=printer||(placement.split?.held?t('layout.whalenHeld'):placement.kind==='storage'||(placement.kind==='desk'&&placement.copy?.modelId)?placement.name:['popstation_mini','popstation_mini_biqu_v1'].includes(placement.kind)?'BIQU PopStation Mini':['printer','group'].includes(placement.kind)?placement.name:t(placement.kind==='desk'?'layout.desk':'layout.shelf'));
  const center=$('#layout-place-center');
  if(center)center.hidden=!placement.fromSurface;
  const level=placement.fromSurface&&catalogSurface(state,placement.parentId,placement.surfaceId)?.number;
  const label=level?t('layout.shelfBoard',{name:itemName,number:level}):itemName;
  const name=t('layout.place.active',{name:label}),heading=$('#layout-placement-name');if(heading.textContent!==name)heading.textContent=name;
  bar.dataset.valid=String(proposal?.valid??false);
  const status=$('#layout-placement-status');if(status){const label=proposal?placementStatus(proposal,t):'';if(status.textContent!==label)status.textContent=label;status.dataset.valid=String(!!proposal?.valid);status.hidden=!proposal;}
}
function cancelPlacement(){
  const split=placement?.split;view?.cancelOpening?.();interactionGeneration++;placement=null;lastPlacementTarget=null;view?.setPlacement(null);
  if(split)sync();
  updatePlacementBar();
}
function beginPlacement(spec){
  const {kind,machineId,copy,yawDeg,parentId,surfaceId,template,split}=spec;
  cancelPlacement();
  if(spec.fromSurface&&!catalogSurface(state,parentId,surfaceId))return;
  if(needsEquipmentPreview(spec)&&!isLayoutEquipmentPreviewPrepared(spec)){
    void ensureEquipmentPreview(spec).then(ready=>{if(ready)beginPlacement(spec);})
      .catch(error=>{if(!disposed)message(()=>humanError(error),true);});
    return;
  }
  if(kind==='group'){
    const sizeMm=groupTemplateInfo(template,catalog);
    placement={kind,template:clone(template),id:id('unit'),name:template.name,yawDeg:yawDeg??0,parentId:null,surfaceId:'floor',sizeMm};
    view.setPlacement(placement);updatePlacementBar();view.canvas.focus?.({preventScroll:true});return;
  }
  const machine=kind==='printer'?rows.find(r=>r.id===machineId):null;
  if(kind==='printer'&&!machine)return;
  const entity=kind==='storage'?copy:kind==='desk'?copy||createDesk():kind==='shelf'?copy||createShelf():kind==='popstation_mini'?copy||createPopStation():kind==='popstation_mini_biqu_v1'?copy||createBiquPopStation():null;
  const proposedSupport=parentId!==undefined?state.furniture.find(e=>e.id===parentId):state.furniture.find(e=>e.id===selected)||state.furniture.find(e=>e.id===copy?.attachment?.parentId);
  const preferredFloor = ['storage','popstation_mini_biqu_v1'].includes(proposedSupport?.type)
    || (machine?.category==='filament-dryer' && proposedSupport?.type==='popstation_mini');
  const support=parentId===undefined&&preferredFloor?null:proposedSupport;
  placement={kind,machineId,copy,split,...(spec.fromSurface?{fromSurface:true}:{}),id:id(kind),yawDeg:yawDeg??entity?.pose.yawDeg??copy?.attachment?.yawDeg??0,
    name:machine?.label||(kind==='desk'&&entity?.modelId?getStation(entity.modelId).label:null)||(kind==='storage'?getBiquVault(entity?.modelId)?.label:null)||(['popstation_mini','popstation_mini_biqu_v1'].includes(kind)?'BIQU PopStation Mini':t(kind==='desk'?'layout.desk':'layout.shelf')),
    parentId:kind==='printer'?(support?.id||null):null,surfaceId:kind==='printer'&&support?(surfaceId??copy?.attachment?.surfaceId??(support.type==='shelf'?support.levels.at(-1).id:'top')):'floor',
    sizeMm:{width:entity?.widthMm??machine?.widthMm,depth:entity?.depthMm??machine?.depthMm,height:entity?.heightMm??machine?.heightMm}};
  if(yawDeg===undefined&&copy?.attachment?.parentId){const p=state.furniture.find(f=>f.id===copy.attachment.parentId);placement.yawDeg+=(p?.pose.yawDeg||0);}
  if(split){
    if(!split.held)placement.name=t('layout.bqdry.container',{name:machine.label});
    view.setState(split.withBase,selected,validatePlacement(split.withBase,catalog));
  }
  view.setPlacement(placement);updatePlacementBar();view.canvas.focus?.({preventScroll:true});
}
function previewPlacement(target){
  if(!placement||busy||roomEditing)return null;lastPlacementTarget=target;
  const propose=placement.kind==='group'?proposeGroupPlacement:proposePlacement;
  const split=placement.split;
  if(split&&state!==split.before){cancelPlacement();return null;}
  // A pointer hit on another board must not reparent a targeted placement.
  const locked=placement.fromSurface?{parentId:placement.parentId,surfaceId:placement.surfaceId}:{};
  const proposed=propose(split?.withBase??state,{...placement,...target,...locked,snapMm:target.altKey?0:10},catalog);
  const result=split?.finish?split.finish(proposed):proposed;
  updatePlacementBar(result);return result;
}
function placeProposal(proposal,{repeat=false}={}){
  if(!placement||busy||roomEditing||!lastPlacementTarget)return;
  // Resolve against the current state again; a queued pointer frame must never
  // commit a stale preview after undo, a room edit or another placement.
  const fresh=previewPlacement(lastPlacementTarget);if(!fresh?.valid||!fresh.state)return;
  const template=placement,target=lastPlacementTarget,keepPlacing=!template.split&&(repeat||!!$('#layout-repeat')?.checked);cancelPlacement();commit(fresh.state,{selection:fresh.id});
  if(keepPlacing){
    const attachment=fresh.state.printers.find(p=>p.id===fresh.id)?.attachment;
    beginPlacement({...template,...(attachment?{parentId:attachment.parentId,surfaceId:attachment.surfaceId}:{})});lastPlacementTarget=target;view.refreshPlacement();
  }
}
function placeAtCenter(){
  if(!placement?.fromSurface||busy||roomEditing||disposed)return;
  const parent=state.furniture.find(f=>f.id===placement.parentId);
  if(!parent)return;
  const proposal=previewPlacement({xMm:parent.pose.xMm,zMm:parent.pose.zMm,altKey:true,centerOnSurface:true});
  if(proposal?.valid)placeProposal(proposal);
}
function rotatePlacement(reverse=false){if(!placement)return;placement.yawDeg+=(reverse?-90:90);if(!view.refreshPlacement())updatePlacementBar();}
function download(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function makeDefault(){
  let result=createDefaultLayout();
  result=applyAction(result,{type:'ADD_FURNITURE',furniture:createDesk({id:'desk-1',widthMm:1600,depthMm:850,heightMm:750,pose:{xMm:0,zMm:-650,yawDeg:0}})},catalog);
  const row=rows.find(r=>r.id==='siboor_trident_350')||rows[0];
  if(row){
    const desk=result.furniture[0];
    result=applyAction(result,{type:'UPDATE_FURNITURE',id:desk.id,patch:{depthMm:Math.max(850,row.depthMm+100),widthMm:Math.max(1600,row.widthMm+100)}} ,catalog);
    result=applyAction(result,{type:'ADD_PRINTER',printer:{id:'printer-1',machineId:row.id,configurationId:null,attachment:{parentId:desk.id,surfaceId:'top',xMm:0,zMm:0,yawDeg:0}}},catalog);
  }
  return result;
}
let pendingMove=null;
function constrainMove({id:entityId,x,z},context){
  if(busy||roomEditing||disposed)return false;
  const samePoint=(a,b)=>a&&b&&a.x===b.x&&a.z===b.z;
  const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  let previousState=state,origin=null;
  if(context!==undefined){
    if(!finitePoint(context?.previous)||!finitePoint(context?.origin))return false;
    origin={x:context.origin.x,z:context.origin.z};
    // previous===origin starts/restarts a gesture, including after cancellation.
    // Otherwise accept continuation only from our own last accepted transaction.
    if(!samePoint(context.previous,origin)){
      if(!pendingMove||pendingMove.base!==state||pendingMove.id!==entityId||!samePoint(pendingMove.origin,origin)||!samePoint(pendingMove,context.previous))return false;
      previousState=pendingMove.state;
    }else pendingMove=null;
  }
  const source=state.groups?.find(e=>e.id===entityId)?.pose||state.furniture.find(e=>e.id===entityId)?.pose||state.printers.find(e=>e.id===entityId)?.attachment;
  if(!source)return false;
  const resolve=state.groups?.some(e=>e.id===entityId)?resolveGroupMove:resolveWorldMove;
  const result=resolve(previousState,{id:entityId,x,z},catalog,{...(context?.precision?{snapMm:0}:{}),snapOrigin:{xMm:source.xMm,zMm:source.zMm}});
  // Rejection keeps the last accepted transaction for pointerup; it must not
  // replace the safe dogleg by a new origin-to-end chord.
  if(!result||(context?.precision&&result.boundaryLimited))return false;
  pendingMove={...result,id:entityId,base:state,origin};
  return {x:result.x,z:result.z,...(result.boundaryLimited?{boundaryLimited:true,pointerRemainder:{...result.pointerRemainder}}:{})};
}
function worldMove({id:entityId,x,z}){
  if(busy||roomEditing||disposed)return false;
  try{
    const prepared=pendingMove;
    pendingMove=null;
    const next=prepared&&prepared.base===state&&prepared.id===entityId&&prepared.x===x&&prepared.z===z
      ?prepared.state:state.groups?.some(e=>e.id===entityId)?transformGroup(state,entityId,{xMm:x,zMm:z},catalog):applyWorldMove(state,{id:entityId,xMm:x,zMm:z},catalog);
    commit(next);return true;
  }
  catch(error){message(()=>humanError(error),true);sync();return false;}
}
let pendingRotation=null,discreteRotation=null;
function constrainRotate({id:entityId,yawDeg},context){
  if(busy||roomEditing||disposed)return false;
  const finite=p=>p&&Number.isFinite(p.yawDeg)&&((p.x===undefined&&p.z===undefined)||(Number.isFinite(p.x)&&Number.isFinite(p.z)));
  if(!finite(context?.origin)||!finite(context?.previous)||![1,15].includes(context.snapDeg))return false;
  const origin=context.origin.yawDeg;let previousState=state;
  const same=(a,b)=>a.yawDeg===b.yawDeg&&(a.x===undefined||b.x===undefined||a.x===b.x&&a.z===b.z);
  if(!same(context.previous,context.origin)){
    if(!pendingRotation||pendingRotation.base!==state||pendingRotation.id!==entityId||pendingRotation.origin!==origin||!same(pendingRotation,context.previous))return false;
    previousState=pendingRotation.state;
  }else pendingRotation=null;
  const group=state.groups?.find(e=>e.id===entityId),source=state.furniture.find(e=>e.id===entityId)?.pose||state.printers.find(e=>e.id===entityId)?.attachment;
  if(!group&&!source)return false;
  const world=group?.pose??worldTransform(state,entityId,catalog);
  if(origin!==world.yawDeg||context.origin.x!==undefined&&(context.origin.x!==world.xMm||context.origin.z!==world.zMm))return false;
  const resolve=group?resolveGroupRotation:resolveWorldRotation;
  const snapsToOrigin=origin+Math.round((yawDeg-origin)/context.snapDeg)*context.snapDeg===origin;
  const result=resolve(previousState,{id:entityId,yawDeg},catalog,{snapDeg:context.snapDeg,snapOrigin:origin,
    anchorPointMm:{xMm:context.origin.x??world.xMm,zMm:context.origin.z??world.zMm},
    ...(!group&&source.parentId!==undefined&&source.parentId!==null?{anchorLocalPointMm:{xMm:source.xMm,zMm:source.zMm}}:{}),
    ...(!group&&snapsToOrigin?{targetLocalYawDeg:source.yawDeg}:{})});if(!result)return false;
  pendingRotation={...result,id:entityId,base:state,origin};
  return {yawDeg:result.yawDeg,x:result.x,z:result.z,...(result.boundaryLimited?{boundaryLimited:true,pointerRemainderDeg:result.pointerRemainderDeg??0}:{})};
}
function worldRotate({id:entityId,yawDeg,deltaDeg,x,z,localYawDeg}){
  if(busy||roomEditing||disposed)return false;
  interactionGeneration++;
  try{
    const prepared=pendingRotation;pendingRotation=null;
    if((x!==undefined||z!==undefined)&&(!Number.isFinite(x)||!Number.isFinite(z)))return false;
    if(deltaDeg===undefined&&prepared&&prepared.base===state&&prepared.id===entityId&&prepared.yawDeg===yawDeg&&(x===undefined||prepared.x===x&&prepared.z===z)){discreteRotation=null;commit(prepared.state);return true;}
    const group=state.groups?.find(e=>e.id===entityId),furniture=state.furniture.find(e=>e.id===entityId),printer=state.printers.find(e=>e.id===entityId);
    if(!group&&!furniture&&!printer)return false;
    const parent=printer&&state.furniture.find(e=>e.id===printer.attachment.parentId);
    if(deltaDeg!==undefined&&![-90,-15,-1,1,15,90].includes(deltaDeg))return false;
    // Keep consecutive integer turns relative to their exact source angle.
    // Adding then subtracting 90 from a binary64 fraction can otherwise drift.
    const sourceYaw=group?.pose.yawDeg??furniture?.pose.yawDeg??printer.attachment.yawDeg;
    const world=group?.pose??worldTransform(state,entityId,catalog);
    const chain=deltaDeg===undefined?null:discreteRotation?.last===state&&discreteRotation.id===entityId?discreteRotation:{base:state,id:entityId,originYaw:sourceYaw,anchor:{xMm:world.xMm,zMm:world.zMm},localAnchor:parent?{xMm:printer.attachment.xMm,zMm:printer.attachment.zMm}:null,total:0};
    const total=chain?chain.total+deltaDeg:null,localYaw=chain?(total===0?chain.originYaw:chain.originYaw+total):localYawDeg??yawDeg-(parent?.pose.yawDeg||0);
    const target=localYaw+(parent?.pose.yawDeg||0),resolve=group?resolveGroupRotation:resolveWorldRotation;
    const pickup=printer&&parent&&(deltaDeg!==undefined||localYawDeg!==undefined);
    const result=pickup?resolveSupportedPrinterRotation(state,{id:entityId,yawDeg:localYaw,...(chain?.localAnchor?{anchorLocalPointMm:chain.localAnchor}:{})},catalog):resolve(state,{id:entityId,yawDeg:target},catalog,{snapDeg:0,...(chain?{anchorPointMm:chain.anchor}:{}),...(chain?.localAnchor?{anchorLocalPointMm:chain.localAnchor}:{}),...(!group?{targetLocalYawDeg:localYaw}:{})});
    if(!result)return false;
    let next=result.state;
    if(chain&&total===0&&result.yawDeg===target){
      // Validate the exact native datum after the accepted retreat/turn/return.
      // This also removes binary64 world/local round-trip drift on reversal.
      const original=chain.base.groups?.find(e=>e.id===entityId)?.pose||chain.base.furniture.find(e=>e.id===entityId)?.pose||chain.base.printers.find(e=>e.id===entityId)?.attachment;
      try{
        const restored=group?transformGroup(next,entityId,original,catalog):applyAction(next,furniture?{type:'UPDATE_FURNITURE',id:entityId,patch:{pose:original}}:{type:'UPDATE_PRINTER',id:entityId,patch:{attachment:original}},catalog);
        if(serializeLayout(restored,catalog)===serializeLayout(chain.base,catalog))next=chain.base;
      }catch{/* A changed contact may prevent exact return; retain the proven pose. */}
    }
    discreteRotation=chain&&result.yawDeg===target?{...chain,total,last:next}:null;
    commit(next);return true;
  }catch(error){message(()=>humanError(error),true);sync();return false;}
}
async function toggleDetail(id){
  const item=state.printers.find(p=>p.id===id);
  const row=item&&rows.find(m=>m.id===item.machineId&&m.fullScene?.machineId===m.id);
  if(!row||id!==selected||busy||disposed)return;
  const off=view.detailId()===id;
  view.clearDetail();
  if(off){message(()=>t('layout.previewBadge'),false,{detailId:null});return;}
  const controller=new AbortController(),{signal}=controller;
  operation=controller;busy=true;
  let asset;
  try{
    message(()=>t('layout.details_loading',{name:ui.catalogName(row.id)}),false,{detailId:null,renderProgress:null});
    const loader=await import('./layout-machine-loader.mjs?v=f353487ec48665eea67e');
    signal.throwIfAborted();
    asset=await loader.loadLayoutMachine(row.id,{signal});
    signal.throwIfAborted();
    if(disposed||operation!==controller||id!==selected||!state.printers.includes(item))return;
    if(view.getView().projection==='orthographic-floorplan')view.view('perspective');
    view.showDetail(id,asset);asset=null;
    message(()=>t('layout.detailed_view')+' · '+ui.catalogName(row.id));
  }catch(error){
    if(!disposed)message(()=>signal.aborted?t('layout.previewBadge'):t('layout.details_error',{name:ui.catalogName(row.id)}),!signal.aborted);
  }finally{
    asset?.dispose();
    if(operation===controller){
      operation=null;busy=false;
      if(!disposed){ui.setStatus({busy:false,detailId:view.detailId()});ui.refreshBuildTools?.();}
    }
  }
}
async function render(previewOnly=false){
  if(busy)return;const floorplan=view.getView().projection==='orthographic-floorplan';
  if(!floorplan&&validatePlacement(state,catalog).some(issue=>issue.code==='ROOM_OUT_OF_BOUNDS'||issue.code==='SURFACE_OVERHANG')){message(()=>t('layout.repairBounds'),true);return;}
  busy=true;ui?.refreshBuildTools?.();operation=new AbortController();ui.setStatus({busy:true,canUndo:false,canRedo:false,renderProgress:null});
  document.body.dataset.layoutRendering='loading';message(()=>t(floorplan?'layout.render.planLoading':previewOnly?'layout.quickPNG':'layout.render.loading'));
  try{
    // Export and live inspection share a one-model loader. Release before streaming.
    if(!floorplan){view.clearDetail?.();ui.setStatus({detailId:null});}
    const loadLayoutMachine=floorplan||previewOnly?undefined:(await import('./layout-machine-loader.mjs?v=f353487ec48665eea67e')).loadLayoutMachine;
    let lastPercent=0;
    const result=await view.exportImage({previewOnly,loadMachine:loadLayoutMachine,width:1920,signal:operation.signal,onProgress:p=>{
      if(floorplan){message(()=>t('layout.render.planLoading'),false,{renderProgress:null});return;}
      const complete=p.index||0,total=p.total||state.printers.length;
      const count=complete+(p.phase==='rendering'?0:Math.max(0,Math.min(.95,Number(p.ratio)||0)));
      const percent=lastPercent=Math.max(lastPercent,Math.max(0,Math.min(100,Math.floor(100*count/Math.max(1,total)))));
      const values={current:Math.min(complete+1,total),total,percent};
      message(()=>t('layout.render.progress',values),false,{renderProgress:{phase:p.phase,loaded:percent,total:100}});
    }});
    if(operation.signal.aborted)return;
    if(renderURL)URL.revokeObjectURL(renderURL);renderURL=URL.createObjectURL(result.blob);
    let dialog=$('#layout-render-result');if(!dialog){dialog=document.createElement('dialog');dialog.id='layout-render-result';dialog.className='layout-render-result';document.body.append(dialog);}
    dialog.replaceChildren();
    const heading=document.createElement('h2');heading.textContent=t('layout.render.result');
    const image=document.createElement('img');image.src=renderURL;image.alt=t(floorplan?'layout.render.planAlt':'layout.render.alt');
    const save=document.createElement('a');save.className='layout-button';save.href=renderURL;save.download='3d-print-rig-layout.png';save.textContent=t('layout.render.download');
    const close=document.createElement('button');close.type='button';close.textContent=t('common.close');close.addEventListener('click',()=>dialog.close());
    const note=document.createElement('p');note.textContent=t('layout.render.currentView');dialog.append(heading,image,note,save,close);dialog.showModal();
    document.body.dataset.layoutRendering='complete';message(()=>t('layout.render.complete',{width:result.width,height:result.height}));
  }catch(error){
    document.body.dataset.layoutRendering=error.name==='AbortError'?'cancelled':'failed';message(()=>error.name==='AbortError'?t('layout.render.cancelled'):humanError(error),error.name!=='AbortError');
  }finally{busy=false;ui?.refreshBuildTools?.();operation=null;ui.setStatus({busy:false,canUndo:past.length>0,canRedo:future.length>0});}
}
async function act(action){
  if(action.type==='cancel'){cancelPlacement();operation?.abort();return;}
  if(busy||roomEditing)return;
  if(placement&&!['add','duplicate','group-place','copy','paste'].includes(action.type))cancelPlacement();
  if(!['room-opening-place','room-opening-draft'].includes(action.type))view?.cancelOpening?.();
  const generation=++interactionGeneration;let importCommitted=false;
  try{
    switch(action.type){
      case 'printer-detail':return await toggleDetail(action.id);
      case 'select':select(action.id);return;
      case 'select-tool':cancelPlacement();view.canvas.focus?.({preventScroll:true});return;
      case 'open-printer-catalog':cancelPlacement();ui.openPrinterCatalog?.();return;
      case 'undo':if(past.length){future.push(state);commit(past.pop(),{history:false});}return;
      case 'redo':if(future.length){past.push(state);commit(future.pop(),{history:false});}return;
      case 'reset':commit(createDefaultLayout(),{selection:null});view.view('perspective');view.view('fit');return;
      case 'room-opening-place':{const frameRoom=!activeOpeningTool;cancelPlacement();selected=null;ui.setPickedRootIds?.([]);sync();view.beginOpening(action.kind,{motion:action.motion,frameRoom});return;}
      case 'room-opening-select':view?.cancelOpening?.();view?.canvas.focus?.({preventScroll:true});return;
      case 'room-opening-draft':view?.configureOpening?.({draft:action.draft,repeat:action.repeat});return;
      case 'room-opening-add':{
        const opening=newRoomOpening(state.room,{id:id(action.kind),type:action.kind,wallIndex:action.wallIndex});
        commit(applyAction(state,{type:'ADD_ROOM_OPENING',opening},catalog),{selection:null});
        selectOpening(opening.id);return;
      }
      case 'station-stack':{
        const rack=state.furniture.find(f=>f.id===action.id&&['station-panda','station-naked'].includes(f.modelId));
        const kit=PANDA_PERCH.find(r=>r.id===action.machineId);
        if(!rack||!kit||state.printers.some(p=>p.attachment.parentId===rack.id))return;
        const printer={id:id('printer'),machineId:kit.id,configurationId:null,
          attachment:{parentId:rack.id,surfaceId:'top',xMm:0,zMm:0,yawDeg:0}};
        commit(applyAction(state,{type:'ADD_PRINTER',printer},catalog),{selection:printer.id});
        if(view.getView().projection==='perspective-3d')view.focusSelected(true);
        return;
      }
      case 'add':{
        beginPlacement(action);
        return;
      }
      case 'copy':{
        const text=copySelection(action.selectionIds||selectionIds());
        if(text)try{if(typeof navigator.clipboard?.writeText!=='function')throw Error('Clipboard write unavailable');await navigator.clipboard.writeText(text);}catch{if(!disposed&&generation===interactionGeneration)message(()=>t('layout.clipboard.copyShortcut'),true);}
        return;
      }
      case 'paste':if(Object.hasOwn(action,'text'))pasteSelection(action.text);else await readClipboardSelection(generation);return;
      case 'focus-picked':view.focusSelected();return;
      case 'arrange':{
        const ids=action.ids??alignmentTargets(state,ui.getPickedRootIds());
        commit(arrangeLayout(state,{...action,ids},catalog));return;
      }
      case 'group-create':{
        const groupId=id('group');commit(regroupLayoutSelection(state,{id:groupId,name:action.name||t('layout.group.defaultName'),selectionIds:action.memberIds||selectionIds()},catalog),{selection:groupId});ui.setPickedRootIds?.([]);return;
      }
      case 'group-rename':commit(renameGroup(state,action.id,action.name,catalog));return;
      case 'group-transform':
        if(action.patch&&Object.keys(action.patch).length===1&&Number.isFinite(action.patch.yawDeg)&&Math.abs(action.patch.yawDeg)<=360000){worldRotate({id:action.id,yawDeg:action.patch.yawDeg});sync();return;}
        commit(transformGroup(state,action.id,action.patch,catalog));return;
      case 'group-ungroup':commit(ungroup(state,action.id,catalog),{selection:null});return;
      case 'group-save':{
        if(groupLibrary.length>=GROUP_LIBRARY_LIMIT)throw Object.assign(Error('Saved set limit'),{code:'GROUP_LIBRARY_LIMIT'});
        saveGroupLibrary([...groupLibrary,{id:id('saved'),template:captureGroupTemplate(state,action.id,catalog)}]);message(()=>t('layout.group.saved'));return;
      }
      case 'group-place':{
        const item=groupLibrary.find(e=>e.id===action.templateId);if(!item)throw Object.assign(Error('Saved set missing'),{code:'GROUP_TEMPLATE'});
        beginPlacement({kind:'group',template:item.template});return;
      }
      case 'group-template-remove':saveGroupLibrary(groupLibrary.filter(e=>e.id!==action.templateId));return;
      case 'move-world':commit(state.groups?.some(e=>e.id===action.id)?transformGroup(state,action.id,{xMm:action.xMm,zMm:action.zMm},catalog):applyWorldMove(state,{id:action.id,xMm:action.xMm,zMm:action.zMm},catalog));return;
      case 'UPDATE_PRINTER':
      case 'UPDATE_FURNITURE':{
        const printer=action.type==='UPDATE_PRINTER'?state.printers.find(p=>p.id===action.id):null;
        const furniture=action.type==='UPDATE_FURNITURE'?state.furniture.find(f=>f.id===action.id):null;
        const key=printer?'attachment':'pose',pose=action.patch?.[key];
        // Numeric angles are support-local for printers. Share the same safe
        // retreat/turn/return transaction as scene handles and quarter turns.
        // Mixed edits retain the strict general action contract.
        if((printer||furniture)&&action.patch&&Object.keys(action.patch).length===1&&pose&&Object.keys(pose).length===1&&Number.isFinite(pose.yawDeg)&&Math.abs(pose.yawDeg)<=360000){
          const parent=printer&&state.furniture.find(f=>f.id===printer.attachment.parentId);
          worldRotate({id:action.id,yawDeg:pose.yawDeg+(parent?.pose.yawDeg??0),localYawDeg:pose.yawDeg});sync();return;
        }
        commit(applyAction(state,action,catalog));return;
      }
      case 'rotate-world':worldRotate({id:action.id,deltaDeg:action.deltaDeg});return;
      case 'delete':{
        if(state.groups?.some(e=>e.id===action.id)){commit(removeGroup(state,action.id,catalog),{selection:null});return;}
        const isFurniture=state.furniture.some(e=>e.id===action.id);commit(applyAction(state,isFurniture?{type:'REMOVE_FURNITURE',id:action.id,detachChildren:action.detachChildren===true}:{type:'REMOVE_PRINTER',id:action.id},catalog));return;
      }
      case 'vault-solo':{
        const {parentId,surfaceId,from}=action;
        const rack=state.furniture.find(f=>f.id===parentId);
        if(!getVaultSoloSlot(rack?.modelId,surfaceId))return;
        let next=state;
        if(from!==undefined){
          const item=state.printers.find(p=>p.id===from);
          if(item?.machineId!=='biqu-bqdry-solo')return;
          next=applyAction(state,{type:'UPDATE_PRINTER',id:from,patch:{machineId:item.machineId+'-base'}},catalog);
        }
        // Recheck the selected slot on the current plan. Only commit once,
        // so a failed placement never separates the dryer from its container.
        const result=proposePlacement(next,{kind:'printer',machineId:VAULT_SOLO_MACHINE_ID,
          id:id('solo'),parentId,surfaceId,...rack.pose,snapMm:0},catalog);
        if(!result.valid)throw Object.assign(Error('Vault placement failed'),{errors:result.issues});
        commit(result.state,{selection:parentId});return;
      }
      case 'detach-bqdry':{
        const item=state.printers.find(p=>p.id===action.id);
        const model=getBqDry(item?.machineId);
        if(model?.component!=='assembled')return;
        const pose=worldTransform(state,item.id,catalog);
        const withBase=applyAction(state,{type:'UPDATE_PRINTER',id:item.id,patch:{machineId:`${model.id}-base`}},catalog);
        beginPlacement({kind:'printer',machineId:`${model.id}-container`,...item.attachment,
          yawDeg:pose.yawDeg,split:{before:state,withBase}});
        return;
      }
      case 'array':{
        if(action.id!==selected)return;
        const original=state;
        roomEditing=true;ui.refreshBuildTools?.();
        try{
          const {openArrayDialog}=await import('./layout-array.mjs?v=9a541ad91de71412a15e');
          if(disposed||original!==state||selected!==action.id)return;
          const next=await openArrayDialog({state,catalog,id:selected,title:action.title,t});
          if(next&&!disposed&&original===state&&selected===action.id)commit(next);
        }finally{roomEditing=false;ui.refreshBuildTools?.();}
        return;
      }
      case 'duplicate':{
        if(action.selectionIds?.length||state.groups?.some(e=>e.id===action.id)){beginPlacement({kind:'group',template:captureLayoutClipboard(state,action.selectionIds||[action.id],catalog,{name:state.groups?.find(g=>g.id===action.id)?.name||t('layout.group.defaultName')})});return;}
        const furniture=state.furniture.find(e=>e.id===action.id);
        if(furniture){
          if(state.printers.some(p=>p.attachment.parentId===furniture.id))beginPlacement({kind:'group',template:captureLayoutClipboard(state,[furniture.id],catalog,{name:t('layout.group.defaultName')})});
          else beginPlacement({kind:furniture.type,copy:clone(furniture)});
        }
        else {const printer=state.printers.find(e=>e.id===action.id);if(printer)beginPlacement({kind:'printer',machineId:printer.machineId,copy:clone(printer)});}return;
      }
      case 'export':download(new Blob([serializeLayout(state,catalog)],{type:'application/json'}),'3d-print-rig-layout.json');message(()=>t('layout.saved'));return;
      case 'import':{
        if(!action.file||action.file.size>maxFileBytes)throw Object.assign(Error('Layout file too large'),{code:'FILE_TOO_LARGE'});
        const source=state,text=await action.file.text();
        if(disposed||generation!==interactionGeneration||state!==source||busy||roomEditing)return;
        const next=parseLayout(text,catalog);
        if(!await ensureEquipmentPreview(next)||disposed||generation!==interactionGeneration||state!==source)return;
        importCommitted=true;commit(next,{selection:null});view.view('perspective');view.view('fit');message(()=>t(getPopStationMigrations(next).length?'layout.popStationReplaced':'layout.loaded'));return;
      }
      case 'render':await render();return;
      case 'quick-png':await render(true);return;
      case 'edit-room':case 'import-svg':{
        roomEditing=true;ui?.refreshBuildTools?.();
        try{const {openRoomEditor}=await import('./layout-room-editor.mjs?v=5b89fe2175e1ef9ef2a9'),nextRoom=await openRoomEditor({room:state.room,file:action.type==='import-svg'?action.file:undefined,t:language.t});
          if(nextRoom&&!disposed){commit(applyAction(state,{type:'SET_ROOM',room:nextRoom},catalog));view.view('perspective');view.view('fit');}
        }finally{roomEditing=false;ui?.refreshBuildTools?.();}return;
      }
      case 'whalen-split':{
        const split=prepareWhalenSplit(state,action.id,catalog);
        beginPlacement({kind:'shelf',copy:split.held,split});return;
      }
      case 'add-level':{
        const shelf=state.furniture.find(e=>e.id===action.id&&e.type==='shelf');if(!shelf)return;
        const rack=getWhalenRack(shelf.modelId),thickness=shelf.boardThicknessMm,tops=shelf.levels.map(l=>l.topMm);
        const {min,max,drop,gap}=rack?whalenLimits(rack):{min:thickness,max:shelf.heightMm,drop:thickness,gap:thickness};
        // Feasible board-top intervals include the bay above the highest board.
        // Existing boards and their stable surface IDs remain unchanged.
        const spacing=i=>Math.max(gap,drop+(shelf.levels[i].liner?.thicknessMm??0));
        let ranges=tops.map((top,i)=>[i?tops[i-1]+spacing(i-1):min,top-gap]);
        ranges.push([tops.at(-1)+spacing(tops.length-1),max]);
        ranges=ranges.filter(([low,high])=>low<=high);
        // A new full-width board must not cut through an attached printer's
        // catalog envelope. This is a planning constraint, not a body-fit proof.
        for(const printer of deriveScene(state,catalog).printers.filter(p=>p.parentId===shelf.id)){
          const [bottom,top]=printer.verticalRangeMm,upper=top+drop;
          ranges=ranges.flatMap(([low,high])=>high<=bottom||low>=upper?[[low,high]]:
            [[low,Math.min(high,bottom)],[Math.max(low,upper),high]].filter(([a,b])=>a<=b));
        }
        ranges.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])||a[0]-b[0]);
        if(!ranges.length)throw Object.assign(Error('No free shelf interval'),{code:'SHELF_BOARDS_OVERLAP_OR_UNORDERED'});
        const [low,high]=ranges[0];
        const topMm=rack?.shelfTopsMm.find(y=>ranges.some(([a,b])=>a<=y&&y<=b))??low+(high-low)/2;
        let levelId;let n=1;do levelId=`level-${n++}`;while(shelf.levels.some(l=>l.id===levelId));
        commit(applyAction(state,{type:'UPDATE_FURNITURE',id:shelf.id,patch:{levels:[...shelf.levels,{id:levelId,topMm}].sort((a,b)=>a.topMm-b.topMm)}},catalog));return;
      }
      case 'remove-level':{
        const shelf=state.furniture.find(e=>e.id===action.id);if(!shelf)return;commit(applyAction(state,{type:'UPDATE_FURNITURE',id:shelf.id,patch:{levels:shelf.levels.filter(l=>l.id!==action.levelId)}},catalog));return;
      }
      default:commit(applyAction(state,action,catalog));
    }
  }catch(error){if(disposed||(action.type==='import'&&!importCommitted&&generation!==interactionGeneration))return;message(()=>humanError(error),true);sync();}
}
function updateViewPresentation({mode='perspective',projection='perspective-3d'}={}){
  const hint=$('#layout-scene-hint'),key=projection==='orthographic-floorplan'?'layout.hint.plan':'layout.hint.auto';
  hint.dataset.layoutI18n=key;hint.textContent=t(key);ui?.setProjection(projection);
  const measurements=$('#layout-measurements-control');if(measurements)measurements.hidden=projection!=='orthographic-floorplan';
  for(const element of document.querySelectorAll('[data-layout-view]'))if(element.dataset.layoutView!=='fit')element.setAttribute('aria-pressed',String(element.dataset.layoutView===mode));
}
function updateLanguage(){
  ui?.setLocale(language.t);buildTools?.setLocale(language.t);openingBlueprint?.setLocale(language.t);panelLayout?.refreshLanguage(language.t);if(ui)sync();
  const node=$('#layout-status');if(node?._layoutMessage&&!node.hidden){const text=String(node._layoutMessage.format());node.textContent=text;ui?.setStatus({message:text,error:node._layoutMessage.error});}
  language.refresh();
  if(placement)updatePlacementBar(lastPlacementTarget?previewPlacement(lastPlacementTarget):null);
}
function placementKey(event){
  if(disposed||busy||roomEditing||event.defaultPrevented||event.repeat||event.altKey)return;
  if(event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog')&&!(placement&&event.target?.id==='layout-repeat'))return;
  if(ui?.handleBuildToolKey?.(event))return;
  const key=event.key.toLowerCase();
  if(key==='escape'){if(view?.cancelGesture?.()){event.preventDefault();return;}if(placement)event.preventDefault();cancelPlacement();if(ui.getPickedRootIds?.().length){event.preventDefault();ui.setPickedRootIds([]);}return;}
  if(placement){if(key==='r'&&!event.ctrlKey&&!event.metaKey){event.preventDefault();rotatePlacement(event.shiftKey);}return;}
  if((event.ctrlKey||event.metaKey)&&key==='d'&&selectionIds().length){event.preventDefault();const picked=ui.getPickedRootIds?.()||[];act({type:'duplicate',id:selected,...(picked.length?{selectionIds:picked}:{})});return;}
  if((event.ctrlKey||event.metaKey)&&key==='a'){event.preventDefault();ui.setPickedRootIds?.([...state.furniture,...state.printers.filter(p=>p.attachment.parentId===null)].map(e=>e.id));return;}
  if((event.ctrlKey||event.metaKey)&&key==='g'){
    const group=state.groups?.find(g=>g.id===selected);
    if(event.shiftKey){if(group){event.preventDefault();act({type:'group-ungroup',id:group.id});}}
    else if(selectionIds().length){event.preventDefault();act({type:'group-create',memberIds:selectionIds(),name:group?.name});}
    return;
  }
  if(event.ctrlKey||event.metaKey)return;
  if(ui.getPickedRootIds?.().length){if(key==='f'&&view.focusSelected())event.preventDefault();return;}
  if(key==='/'&&ui.focusObjectSearch?.()){event.preventDefault();}
  else if((key==='delete'||key==='backspace')&&selected){event.preventDefault();act({type:'delete',id:selected});}
  else if(key==='r'&&selected){event.preventDefault();worldRotate({id:selected,deltaDeg:event.shiftKey?-90:90});}
  else if(key==='f'&&selected){if(view.focusSelected())event.preventDefault();}
}
function historyKey(event){
  if(disposed||busy||roomEditing||event.defaultPrevented||event.repeat||event.altKey||!(event.ctrlKey||event.metaKey))return;
  if(event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog'))return;
  const key=event.key.toLowerCase();
  const command=key==='z'?(event.shiftKey?'redo':'undo'):key==='y'&&!event.shiftKey?'redo':null;
  if(!command||!(command==='undo'?past:future).length)return;
  event.preventDefault();act({type:command});
}
// A mobile keyboard shrinks the visual viewport while 100dvh can still
// include the covered area. Leave browser page zoom and desktop sizing alone.
function fitKeyboard(){
  const viewport=window.visualViewport,app=$('#layout-app');
  if(!viewport||!app)return;
  const editing=document.activeElement?.matches?.('input:not([type=checkbox],[type=radio],[type=file]),textarea');
  const resize=editing&&viewport.scale===1&&window.innerHeight-viewport.height>95&&
    window.matchMedia('(pointer: coarse), (max-width: 680px)').matches;
  // Keep the result list still between blur and the keyboard shrinking.
  if(!editing&&app.dataset.keyboard&&viewport.scale===1&&window.innerHeight-viewport.height>95)return;
  if(resize){
    app.style.setProperty('--layout-visible',viewport.height+'px');
    app.style.setProperty('--layout-offset',viewport.offsetTop+'px');
    app.dataset.keyboard='true';
  }else{
    delete app.dataset.keyboard;
    app.style.removeProperty('--layout-visible');app.style.removeProperty('--layout-offset');
  }
}
function trackKeyboard(on){
  const viewport=window.visualViewport;
  if(!viewport)return;
  const method=on?'addEventListener':'removeEventListener';
  for(const type of ['resize','scroll'])viewport[method](type,fitKeyboard);
  for(const type of ['focusin','focusout'])document[method](type,fitKeyboard);
}
async function start(){
  if(!language){
  layoutAnalytics=beginLayoutStatistics({window,document});
  language=setupLayoutLanguage({document,window,onChange:()=>{updateLanguage();statistics?.render()}});
  applyDisplay(readDisplay().dark);
  const dark=()=>document.documentElement.dataset.theme==='dark'||document.documentElement.dataset.theme==='night';
  $('#layout-backup')?.addEventListener('click',()=>act({type:'export'}));
  $('#layout-theme')?.addEventListener('click',()=>{if(busy)return;saveDisplay({dark:!dark()});applyDisplay();view?.setOptions({dark:dark(),walls:$('#layout-walls')?.checked??true,grid:$('#layout-grid')?.checked??true});});
  }
  const dark=()=>document.documentElement.dataset.theme==='dark'||document.documentElement.dataset.theme==='night';
  document.body.dataset.layoutReady='loading';
  const response=await fetch(new URL('./layout-catalog.json?v=462a631a51f4ca585bd3',import.meta.url));if(!response.ok)throw Error('Catalog unavailable');const raw=await response.json();
  if(raw.schema!=='3d-print-rig-layout-catalog'||!Array.isArray(raw.machines)||!raw.machines.length)throw Error('Invalid catalog');
  rows=[...raw.machines,...equipmentRows].map(r=>({...r,widthMm:r.dimensionsMm.width,depthMm:r.dimensionsMm.depth,heightMm:r.dimensionsMm.height}));
  catalog=createCatalog(rows.map(r=>({id:r.id,widthMm:r.widthMm,depthMm:r.depthMm,heightMm:r.heightMm,baseOffsetMm:r.baseOffsetMm||0,...(r.footprintMm?{footprintMm:r.footprintMm}:{}),...(r.supportFootprintMm?{supportFootprintMm:r.supportFootprintMm}:{})})));
  state=startEmpty?createDefaultLayout():makeDefault();
  let migrateSaved=false;savedLayout=null;
  if(!startEmpty)try{
    const saved=readLayoutRecord();
    if(saved?.text&&saved.text.length<=maxFileBytes){
      state=parseLayout(saved.text,catalog);savedLayout=saved;
      migrateSaved=saved.key===legacyStorageKey||serializeLayout(state,catalog)!==saved.text;
    }
  }catch{message(()=>t('layout.error.savedPlan'),true);}
  loadGroupLibrary();
  if(!await ensureEquipmentPreview(state)||disposed)return;
  const {createLayoutRenderer}=await import('./layout-renderer.mjs?v=458d817cca0a292306de');
  ui=createLayoutUI({sceneFor:plan=>deriveScene(plan,catalog),container:$('#layout-sidebar'),onAction:act,t:language.t,catalog:rows,
    onReveal:()=>panelLayout?.reveal(),
    onToolsRefresh:()=>buildTools?.setState({busy,roomEditing,placementKind:placement?.kind,openingTool:activeOpeningTool}),
    onBuildToolKey:event=>buildTools?.handleKey(event)??false,onPickedChange:ids=>{
    interactionGeneration++;
    if(ids.length){view?.setOpeningSelection?.(null);ui?.clearOpeningSelection?.();}
    if(ids.length&&selected!==null){selected=null;sync();}
    view?.setPickedRoots?.(ids);
  },onOpeningSelect:id=>selectOpening(id),onObjectSearchEscape:()=>view?.canvas.focus()});
  ui.setStatus({canPaste:true});
  panelLayout=setupLayoutPanel({document,window,t:language.t});
  refreshGroupLibrary();
  openingBlueprint=createOpeningBlueprint({container:ui.openingPlacementContainer,onAction:act,t:language.t});
  view=createLayoutRenderer({container:$('#layout-scene'),catalog:rows,catalogName:ui.catalogName,t:language.t,onSelect:select,onDuplicate:id=>act({type:'duplicate',id}),onGapEdit:side=>ui.focusGap(side),onPick:pick,onOpeningSelect:id=>selectOpening(id),onOpeningCommit:change=>changeOpening(change),onOpeningToolChange:(tool,settings)=>{activeOpeningTool=tool;openingBlueprint?.setState({tool,...settings});ui?.setOpeningTool?.(tool);ui?.refreshBuildTools?.();},onMove:worldMove,constrainMove,onRotate:worldRotate,constrainRotate,onPlacementMove:previewPlacement,onPlacementCommit:placeProposal,onViewChange:updateViewPresentation,onError:error=>message(()=>humanError(error),true)});
  if($('#layout-build-tools'))buildTools=createLayoutBuildToolbar({container:$('#layout-build-tools'),onAction:act,t:language.t});
  sync();if(getPopStationMigrations(state).length)message(()=>t('layout.popStationReplaced'));view.view('perspective');document.addEventListener('keydown',historyKey);document.addEventListener('keydown',placementKey);document.addEventListener('copy',copyEvent);document.addEventListener('paste',pasteEvent);
  for(const button of document.querySelectorAll('[data-layout-placement]'))button.addEventListener('click',()=>{if(button.dataset.layoutPlacement==='rotate')rotatePlacement();else cancelPlacement();view.canvas.focus?.({preventScroll:true});});
  trackKeyboard(true);
  for(const type of ['undo','redo'])$('#layout-touch-'+type)?.addEventListener('click',()=>act({type}));
  $('#layout-place-center')?.addEventListener('click',placeAtCenter);
  $('#layout-repeat')?.addEventListener('change',()=>view?.canvas.focus?.({preventScroll:true}));
  updateViewPresentation(view.getView());
  // Keep the original saved record if preview/renderer startup fails. A retry
  // must still be able to explain the cabinet replacement before persisting it.
  if(migrateSaved)store();
  for(const e of document.querySelectorAll('[data-layout-view]'))e.addEventListener('click',()=>{if(!busy&&!roomEditing){if(e.dataset.layoutView!=='fit')view.cancelOpening?.();view.view(e.dataset.layoutView);}});
  for(const element of [$('#layout-grid'),$('#layout-walls'),$('#layout-measurements')].filter(Boolean))element.addEventListener('change',()=>view.setOptions({grid:$('#layout-grid')?.checked??true,walls:$('#layout-walls')?.checked??true,measurements:$('#layout-measurements')?.checked??true,dark:dark()}));
  view.canvas.addEventListener('keydown',event=>{
    if(busy||placement||!selected||ui.getPickedRootIds?.().length||event.ctrlKey||event.metaKey||event.altKey)return;
    const e=state.groups?.find(e=>e.id===selected)||state.furniture.find(e=>e.id===selected)||state.printers.find(e=>e.id===selected);if(!e)return;
    const attachment=e.pose||e.attachment;let patch=null;
    const amount=event.shiftKey?100:10,direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(direction){
      const world=state.groups?.some(g=>g.id===e.id)?e.pose:worldTransform(state,e.id,catalog);event.preventDefault();
      act({type:'move-world',id:e.id,xMm:world.xMm+direction[0]*amount,zMm:world.zMm+direction[1]*amount});return;
    }
  });
  view.setOptions({dark:dark(),walls:$('#layout-walls')?.checked??true,grid:$('#layout-grid')?.checked??true,measurements:$('#layout-measurements')?.checked??true});updateLanguage();
  // A gallery link opens a choice. It must never mutate a saved room or start placement.
  const requested=new URLSearchParams(window.location?.search).getAll('catalog');
  if(requested.length===1&&(raw.machines.some(row=>row.id===requested[0])||
    equipmentRows.some(row=>row.family==='cad'&&row.id===requested[0])))ui.openPrinterCatalog(requested[0]);
  document.body.dataset.layoutReady='true';
  statistics=setupLayoutStatistics({window,document,analytics:layoutAnalytics});
  if(Number.isFinite(navigator.deviceMemory)&&navigator.deviceMemory<=4)message(()=>t('layout.memoryHint'));
}
function pageHide(event){
  cancelPlacement();operation?.abort();
  // A back/forward cache entry resumes this same document and its controls.
  if(event.persisted)return;
  disposed=true;trackKeyboard(false);document.removeEventListener('keydown',historyKey);document.removeEventListener('keydown',placementKey);document.removeEventListener('copy',copyEvent);document.removeEventListener('paste',pasteEvent);view?.dispose();ui?.dispose();buildTools?.dispose();panelLayout?.dispose();openingBlueprint?.dispose();language?.disconnect();if(renderURL)URL.revokeObjectURL(renderURL);
}
window.addEventListener('pagehide',pageHide);
window.addEventListener('pageshow',event=>{
  // No editing controls existed if the cached page left during initial setup.
  // Restart that incomplete startup; an initialized editor keeps its state.
  if(event.persisted&&!disposed&&!view)window.location.reload();
});
function startupFailed(error){
  document.body.dataset.layoutReady='failed';message(()=>t('layout.error.start'),true);console.error(error);
  if(disposed||ui||view)return;
  const panel=document.createElement('section');panel.id='layout-startup-recovery';panel.className='layout-section';
  const note=document.createElement('p');note.dataset.layoutI18n='layout.startup.recovery';panel.append(note);
  for(const [command,key]of [['retry','layout.startup.retry'],['save','layout.save'],['empty','layout.startup.empty']]){
    const button=document.createElement('button');button.type='button';button.className='layout-button';
    button.dataset.layoutRecovery=command;button.dataset.layoutI18n=key;
    button.addEventListener('click',()=>{
      if(command==='save'){
        try{const saved=readSavedLayout();if(saved)download(new Blob([saved],{type:'application/json'}),'3d-print-rig-layout.json');}catch{}
        return;
      }
      for(const control of panel.querySelectorAll('button'))control.disabled=true;
      const status=$('#layout-status');delete status._layoutMessage;status.hidden=true;status.textContent='';
      panel.remove();startEmpty=command==='empty';void start().catch(startupFailed);
    });panel.append(button);
  }
  $('#layout-sidebar').replaceChildren(panel);language?.refresh();
}
start().catch(startupFailed);
