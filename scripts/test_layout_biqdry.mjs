import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {BQDRY_MODELS,getBqDry} from '../site/layout/layout-biqu-bqdry.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator} from '../site/layout/layout-i18n.mjs';
import {applyAction,createDefaultLayout,createDesk,deriveScene,parseLayout,serializeLayout,validatePlacement,worldTransform} from '../site/layout/layout-state.mjs';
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
  const {rows,catalog,getBqDry,applyAction,validatePlacement,worldTransform,proposePlacement}=deps;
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
for(const model of BQDRY_MODELS){
  const {root,dimensions,dispose,source}=await load(model.id);
  assert.equal(root.children.filter(child=>child.material.transparent).length,model.component==='base'?0:1);
  assert.equal(source.category,'filament-dryer');
  for(const axis of ['width','depth','height'])assert(Math.abs(dimensions[axis]*1000-model.dimensionsMm[axis])<.001);
  dispose();
}
ui.dispose();
console.log('BQDry addition, split/cancel/overlap/undo, saved poses, and all six exported model bounds passed.');
