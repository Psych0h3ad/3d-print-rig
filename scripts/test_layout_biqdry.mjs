import assert from 'node:assert/strict';
import {Raycaster,Vector3} from '../site/viewer/vendor-r180/three.module.js';
import {readFileSync} from 'node:fs';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {BQDRY_MODELS,getBqDry} from '../site/layout/layout-biqu-bqdry.mjs';
import {getVaultSoloSlot,VAULT_SOLO_MACHINE_ID,VAULT_SOLO_SLOTS} from '../site/layout/layout-biqu-vault.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {applyAction,createBiquVault,createDefaultLayout,createDesk,deriveScene,parseLayout,serializeLayout,validatePlacement,worldTransform} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';

const catalog=[...BQDRY_MODELS.map(row=>({...row,widthMm:row.dimensionsMm.width,
  heightMm:row.dimensionsMm.height,depthMm:row.dimensionsMm.depth})),
  {id:'test-printer',label:'Test printer',widthMm:200,depthMm:180,heightMm:350}];
const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
doc.body.append(container);
const ui=createLayoutUI({container,catalog,t:createLayoutTranslator('en'),onAction:action=>actions.push(action)});
const desk=createDesk({id:'desk',widthMm:1400,depthMm:500,heightMm:750});
let state=createDefaultLayout({furniture:[desk]},catalog);
ui.update(state,null);
assert.deepEqual(Array.from(container.querySelector('#layout-machine').options).map(option=>option.value),['test-printer']);
const load=createLayoutEquipmentLoader({delegate(){throw Error('A local dryer should not request a printer asset');}});
for(const [i,model]of BQDRY_MODELS.filter(row=>row.component==='assembled').entries()){
  container.querySelector(`[data-layout-command="layout.bqdry.${model.variant}"]`).click();
  assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:model.id});
  const id=`dryer-${i}`,input={...actions.at(-1),id,parentId:'desk',surfaceId:'top',xMm:(i-.5)*440,zMm:0,yawDeg:90,snapMm:0};
  const placed=proposePlacement(state,input,catalog);
  assert(placed.valid,JSON.stringify(placed.issues));
  const overhang=proposePlacement(state,{...input,zMm:235},catalog);
  assert(overhang.issues.some(issue=>issue.code==='SURFACE_OVERHANG'));
  state=placed.state;
  const object=deriveScene(state,catalog).printers.find(row=>row.id===id);
  assert.equal(object.positionM.y,.75);
  assert.equal(object.yawRad,Math.PI/2);
  ui.update(state,id);
  assert.equal(container.querySelector('[data-layout-source-link]').href,model.sourceURL);
  container.querySelector('[data-layout-command="layout.bqdry.split"]').click();
  assert.deepEqual(actions.at(-1),{type:'detach-bqdry',id});
}
const text=serializeLayout(state,catalog);
assert.equal(serializeLayout(parseLayout(text,catalog),catalog),text);
// Replay the actual action and placement functions. Renderer and browser events
// are fixtures here. Both variants pass through the real layout state model.
const app=readFileSync(new URL('../site/layout/layout-app.mjs',import.meta.url),'utf8');
function section(begin,end){
  const start=app.indexOf(begin),stop=app.indexOf(end,start);
  assert(start>=0&&stop>start);
  return app.slice(start,stop);
}
const replay=new Function('deps',`
  const {rows,catalog,getVaultSoloSlot,VAULT_SOLO_MACHINE_ID,getBqDry,applyAction,validatePlacement,worldTransform,proposePlacement}=deps;
  let state=deps.initial,selected=deps.id,placement=null,lastPlacementTarget=null,interactionGeneration=0,operation=null;
  const past=[],future=[],busy=false,roomEditing=false,disposed=false;
  const statusNode={},ustatus={};let shown=state;
  const $=()=>statusNode,view={setState(s){shown=s;},setPlacement(){},canvas:{}};
  const ui={setStatus(s){Object.assign(ustatus,s);}},sync=()=>{shown=state;},store=()=>{};
  const id=()=> 'detached', t=deps.translate,clone=s=>structuredClone(s),message=(_,error)=>{if(error)throw Error('Unexpected layout failure');};
  const needsEquipmentPreview=()=>false,updatePlacementBar=()=>{},serializeLayout=deps.serializeLayout;
  ${section('function commit(next','function select(value)')}
  ${section('function cancelPlacement()','function rotatePlacement(')}
  ${section('async function act(action){','function updateViewPresentation(')}
  return {act,previewPlacement,placeProposal,get:()=>state,view:()=>shown};
`);
for(const item of state.printers){
  const r=replay({initial:state,id:item.id,rows:catalog,catalog,translate:createLayoutTranslator('en'),
    getBqDry,applyAction,validatePlacement,worldTransform,proposePlacement,serializeLayout});
  const {xMm,zMm,yawDeg}=worldTransform(state,item.id,catalog);
  const input={xMm,zMm,yawDeg,parentId:'desk',surfaceId:'top',altKey:true};
  await r.act({type:'detach-bqdry',id:item.id});
  assert.equal(r.get(),state);
  assert.equal(r.view().printers.find(p=>p.id===item.id).machineId,item.machineId+'-base');
  const overlap=r.previewPlacement(input);
  assert.equal(overlap.valid,false,'Cannot place a detached container through the base');
  r.placeProposal(overlap);
  assert.equal(r.get(),state);
  await r.act({type:'cancel'});
  assert.equal(r.view(),state);
  await r.act({type:'detach-bqdry',id:item.id});
  const placed=r.previewPlacement({...input,zMm:520,parentId:null,surfaceId:'floor'});
  assert(placed.valid,JSON.stringify(placed.issues));
  r.placeProposal(placed,{repeat:true});
  const separated=r.get();
  assert.deepEqual(separated.printers.find(p=>p.id===item.id),{...item,machineId:item.machineId+'-base'});
  assert.equal(separated.printers.find(p=>p.id==='detached').machineId,item.machineId+'-container');
  assert.equal(separated.printers.find(p=>p.id==='detached').attachment.parentId,null);
  assert.equal(r.previewPlacement(input),null);
  const payload=serializeLayout(separated,catalog);
  assert.equal(serializeLayout(parseLayout(payload,catalog),catalog),payload);
  await r.act({type:'undo'});
  assert.equal(serializeLayout(r.get(),catalog),text);
}
const vault=createBiquVault('biqu-vault-main',{id:'vault',pose:{xMm:510,zMm:900,yawDeg:90}});
const withVault=applyAction(state,{type:'ADD_FURNITURE',furniture:vault},catalog);
const solo=withVault.printers.find(row=>row.machineId==='biqu-bqdry-solo');
// Direct rack placement and moving an existing Solo each create one history entry.
const direct=(initial,id)=>replay({initial,id,rows:catalog,catalog,translate:createLayoutTranslator('en'),
  getVaultSoloSlot,VAULT_SOLO_MACHINE_ID,getBqDry,applyAction,validatePlacement,worldTransform,proposePlacement,serializeLayout});
const first='[data-vault-slot="solo-1"]';
ui.update(withVault,vault.id);
assert.equal(container.querySelectorAll('[data-vault-slot]').length,6);
container.querySelector(first).click();
const add=actions.at(-1);
assert.deepEqual(add,{type:'vault-solo',parentId:vault.id,surfaceId:'solo-1',from:undefined});
const rackAction=direct(withVault,vault.id);
await rackAction.act(add);
const attached=rackAction.get();
assert.equal(attached.printers.length,withVault.printers.length+1);
assert.equal(attached.printers.at(-1).machineId,VAULT_SOLO_MACHINE_ID);
assert.equal(attached.printers.at(-1).attachment.surfaceId,'solo-1');
assert.equal(worldTransform(attached,'detached',catalog).yawDeg,90);
ui.update(attached,vault.id);container.querySelector(first).click();
assert.deepEqual(actions.at(-1),{type:'select',id:'detached'});
container.querySelector('[data-layout-command="layout.vaultDuo"]').click();
assert.deepEqual(actions.at(-1),{type:'add',kind:'printer',machineId:'biqu-bqdry-duo'});
await rackAction.act({type:'undo'});assert.deepEqual(rackAction.get(),withVault);
ui.update(withVault,solo.id);container.querySelector(first).click();
const put=actions.at(-1),transfer=direct(withVault,solo.id);
assert.equal(put.from,solo.id);await transfer.act(put);
assert.deepEqual(transfer.get().printers.find(p=>p.id===solo.id),{...solo,machineId:solo.machineId+'-base'});
assert.deepEqual(transfer.get().printers.at(-1),attached.printers.at(-1));
await transfer.act({type:'undo'});assert.deepEqual(transfer.get(),withVault);
await transfer.act({type:'redo'});assert.equal(transfer.get().printers.at(-1).attachment.parentId,vault.id);
const stale=direct({...attached,printers:attached.printers.map(p=>p.id==='detached'?{...p,id:'occupied'}:p)},solo.id);
const old=stale.get();
await assert.rejects(stale.act(put),/Unexpected layout failure/);assert.equal(stale.get(),old);
ui.update(old,solo.id);assert.equal(container.querySelector(first).disabled,true);
const duo=withVault.printers.find(p=>p.machineId==='biqu-bqdry-duo');
ui.update(withVault,duo.id);assert.equal(container.querySelector(first),null);
await rackAction.act({...put,from:duo.id});assert.deepEqual(rackAction.get(),withVault);
const expansion=createBiquVault('biqu-vault-expansion',{id:'extension'});
ui.update(createDefaultLayout({furniture:[expansion]},catalog),expansion.id);
assert.equal(container.querySelector(first),null);
// Transfer a loose container without duplicating it or moving another dryer.
const loose=applyAction(attached,{type:'ADD_PRINTER',printer:{id:'loose',machineId:VAULT_SOLO_MACHINE_ID,
  configurationId:null,attachment:{parentId:null,surfaceId:'floor',xMm:-350,zMm:530,yawDeg:90}}},catalog);
ui.update(loose,'loose');
assert.equal(container.querySelector(first).disabled,true);
container.querySelector('[data-vault-slot="solo-2"]').click();
const moveLoose=actions.at(-1),move=direct(loose,'loose');
assert.deepEqual(moveLoose,{type:'SET_ATTACHMENT',id:'loose',attachment:{
  parentId:vault.id,surfaceId:'solo-2',xMm:VAULT_SOLO_SLOTS[1].xMm,zMm:0,yawDeg:0}});
await move.act(moveLoose);
const relocated=move.get();
assert.deepEqual(relocated.printers,[...attached.printers,{...loose.printers.at(-1),attachment:moveLoose.attachment}]);
assert.deepEqual(parseLayout(serializeLayout(relocated,catalog),catalog),relocated);
await move.act({type:'undo'});assert.deepEqual(move.get(),loose);
await move.act({type:'redo'});assert.deepEqual(move.get(),relocated);
const staleLoose=direct(loose,'loose');
await assert.rejects(staleLoose.act({...moveLoose,attachment:{...attached.printers.at(-1).attachment}}),/Unexpected layout failure/);
assert.equal(staleLoose.get(),loose);
const local=replay({initial:withVault,id:solo.id,rows:catalog,catalog,translate:createLayoutTranslator('en'),
  getBqDry,applyAction,validatePlacement,worldTransform,proposePlacement,serializeLayout});
await local.act({type:'detach-bqdry',id:solo.id});
const slot=VAULT_SOLO_SLOTS.at(-1);
const stored=local.previewPlacement({xMm:510,zMm:900-slot.xMm,parentId:vault.id,surfaceId:slot.id,altKey:true});
assert(stored.valid,JSON.stringify(stored.issues));
local.placeProposal(stored);
const containerItem=local.get().printers.find(item=>item.id==='detached');
assert.equal(containerItem.attachment.parentId,vault.id);
assert.equal(containerItem.attachment.surfaceId,slot.id);
assert.equal(local.get().printers.find(item=>item.id===solo.id).attachment.parentId,'desk');
assert.deepEqual(local.get(),parseLayout(serializeLayout(local.get(),catalog),catalog));
ui.update(local.get(),'detached');
const menu=container.querySelector('#layout-support');
const firstSlot=VAULT_SOLO_SLOTS[0];
const slotValue=slot=>JSON.stringify([vault.id,slot.id]);
const atSlot=slot=>({parentId:vault.id,surfaceId:slot.id,xMm:slot.xMm,zMm:slot.zMm,yawDeg:0});
assert(menu.options.some(o=>o.value===slotValue(firstSlot)));
const movedContainer=applyAction(local.get(),{type:'SET_ATTACHMENT',id:containerItem.id,attachment:atSlot(firstSlot)},catalog);
ui.update(movedContainer,containerItem.id);
assert(container.querySelector('#layout-support')===menu,'Changing a slot on the same rack preserves the support menu');
assert.equal(menu.value,slotValue(firstSlot));
const other=applyAction(movedContainer,{type:'ADD_PRINTER',printer:{id:'other-solo',machineId:containerItem.machineId,
  configurationId:null,attachment:atSlot(slot)}},catalog);
ui.update(other,containerItem.id);
assert(!container.querySelector('#layout-support').options.some(o=>o.value===slotValue(slot)));
const newPeerSlot=VAULT_SOLO_SLOTS[1];
const movedPeer=applyAction(other,{type:'SET_ATTACHMENT',id:'other-solo',attachment:atSlot(newPeerSlot)},catalog);
ui.update(movedPeer,containerItem.id);
const updatedMenu=container.querySelector('#layout-support');
assert(updatedMenu.options.some(o=>o.value===slotValue(slot)));
assert(!updatedMenu.options.some(o=>o.value===slotValue(newPeerSlot)));
ui.update(local.get(),solo.id);
assert(!container.querySelector('#layout-support').options.some(o=>o.value.includes(vault.id)));
for(const model of BQDRY_MODELS){
  const {root,dimensions,dispose,source}=await load(model.id);
  assert.equal(root.children.filter(child=>child.material.transparent).length,model.component==='base'?0:2);
  for(const mesh of root.children){
    const {position,normal}=mesh.geometry.attributes,index=mesh.geometry.index.array;
    assert([...position.array,...normal.array].every(Number.isFinite));
    for(let i=0;i<index.length;i+=3){
      const [a,b,c]=Array.from(index.subarray(i,i+3),vertex=>vertex*3);
      const u=[0,1,2].map(k=>position.array[b+k]-position.array[a+k]);
      const v=[0,1,2].map(k=>position.array[c+k]-position.array[a+k]);
      const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      assert(cross.reduce((sum,value,k)=>sum+value*normal.array[a+k],0)>0,`${model.id}/${mesh.name} face ${i/3}`);
    }
  }
  if(model.id==='biqu-bqdry-solo-base'){
    const guard=root.children.find(child=>child.name==='heater housing').geometry.attributes.position;
    const containerHalf=getBqDry('biqu-bqdry-solo-container').dimensionsMm.width/2000;
    let crownVertices=0;
    for(let i=0;i<guard.count;i++)if(guard.getY(i)>.125){
      assert(guard.getX(i)>containerHalf&&guard.getZ(i)<0,'Solo base shield must sit behind and outside the container side');
      crownVertices++;
    }
    assert(crownVertices>0,'The Solo base must retain its raised side shield after separation');
  }
  if(model.id==='biqu-bqdry-duo'){
    const cover=root.children.find(child=>child.name==='smoked cover').geometry.attributes.position;
    let rim=0,roof=0;
    for(let i=0;i<cover.count;i++){
      const y=cover.getY(i),x=Math.abs(cover.getX(i));
      if(y>.326)roof=Math.max(roof,x);
      if(y>.254&&y<.256)rim=Math.max(rim,x);
    }
    assert(roof>0&&rim-roof>.019,'Duo lid’s upper corners must narrow toward the roof');
  }
  if(model.component!=='base'){
    const solo=model.variant==='solo', roofY=dimensions.height-.005;
    const center=solo?263:310;
    const offset=model.component==='container'?model.base:0;
    const faceZ=model.depth/2-(solo?5.5+18*11.5/27:17+31*13.5/(model.height-5-279));
    for(const x of [-18,18]){
      const hit=new Raycaster(new Vector3(x/1000,(center-offset)/1000,.15),new Vector3(0,0,-1))
        .intersectObjects(root.children,false)[0];
      assert.equal(hit.object.name,'humidity display');
      assert(Math.abs(hit.point.z*1000-faceZ-2.46)<.001,'Readout follows the lid on both sides');
    }
    const topAt=(x,z)=>new Raycaster(new Vector3(x,roofY+.02,z),new Vector3(0,-1,0))
      .intersectObjects(root.children,false)[0]?.point.y;
    for(const x of solo?[0]:[-.29*model.width/1000,.29*model.width/1000]){
      for(const z of solo?[-.073,0,.067]:[-.04,.04]){
        assert(Math.abs(topAt(x+.0085,z)-(roofY-.005))<1e-6,'Outlet pocket has an exposed floor');
        assert(Math.abs(topAt(x+.019,z)-roofY)<1e-6,'Lid continues on either side of the pocket');
      }
    }
  }
  assert.equal(source.category,'filament-dryer');
  for(const axis of ['width','depth','height'])assert(Math.abs(dimensions[axis]*1000-model.dimensionsMm[axis])<.001);
  dispose();
}
ui.dispose();
console.log('BQDry addition, split/cancel/overlap/undo, saved poses, and all six exported model bounds passed.');
