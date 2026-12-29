// Actual source-body replay and actual localization module; DOM-interface
// fixtures only. Browser rendering and full model loading are separate gates.
import assert from 'node:assert/strict';
import {needsEquipmentPreview} from '../site/layout/layout-equipment-preview.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const option=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1]};
const site=path.resolve(option('--site')||fileURLToPath(new URL('../site/',import.meta.url)));
const consumed={};
const read=rel=>{const b=fs.readFileSync(path.join(site,rel));consumed[rel]=crypto.createHash('sha256').update(b).digest('hex');return b.toString('utf8').replaceAll('\r\n','\n')};
const app=read('layout/layout-app.mjs'),renderer=read('layout/layout-renderer.mjs');
read('layout/layout-opening-blueprint.mjs');read('layout/layout-language.mjs');read('layout/layout-i18n.mjs');
read('layout/layout-state.mjs');read('layout/layout-constraints.mjs');read('layout/layout-geometry.mjs');
const S=await import(pathToFileURL(path.join(site,'layout/layout-state.mjs')));
const G=await import(pathToFileURL(path.join(site,'layout/layout-groups.mjs')));
const H=await import(pathToFileURL(path.join(site,'layout/layout-clipboard.mjs')));
read('layout/layout-clipboard.mjs');read('layout/layout-collision.mjs');
read('layout/layout-groups.mjs');read('layout/layout-group-data.mjs');
const {proposePlacement}=await import(pathToFileURL(path.join(site,'layout/layout-placement.mjs')));
read('layout/layout-placement-feedback.mjs');
const {placementStatus}=await import(pathToFileURL(path.join(site,'layout/layout-placement-feedback.mjs')));
consumed['layout/layout-placement.mjs']=crypto.createHash('sha256').update(fs.readFileSync(path.join(site,'layout/layout-placement.mjs'))).digest('hex');
const {createDefaultLayout,createRoomRect,createDesk,createCatalog,applyAction,serializeLayout,parseLayout,getPopStationMigrations}=S;
const {setupLayoutLanguage}=await import(pathToFileURL(path.join(site,'layout/layout-language.mjs')));
const {supportedLanguages,t}=await import(pathToFileURL(path.join(site,'layout/layout-i18n.mjs')));
const tests=[];async function test(id,fn){await fn();tests.push({id,status:'PASS'})}
const unique=(s,start,end)=>{assert.equal(s.split(start).length,2,'Source boundary must be unique');const i=s.indexOf(start),j=s.indexOf(end,i);assert.ok(j>i);return s.slice(i,j)};
const camel=k=>k.replace(/^data-/,'').replace(/-([a-z])/g,(_,x)=>x.toUpperCase());
class E{
 constructor(tag='div'){this.tagName=tag;this.dataset={};this.attrs={};this.children=[];this.listeners=new Map();this.textContent='';}
 setAttribute(k,v){if(k.startsWith('data-'))this.dataset[camel(k)]=String(v);else this.attrs[k]=String(v)}
 getAttribute(k){return k.startsWith('data-')?this.dataset[camel(k)]??null:this.attrs[k]??null}
 get href(){return this.attrs.href||''}
 set href(v){this.attrs.href=String(v)}
 hasAttribute(k){return this.getAttribute(k)!==null}
 append(...items){this.children.push(...items)}replaceChildren(...items){this.children=items}
 addEventListener(k,f){const a=this.listeners.get(k)||[];a.push(f);this.listeners.set(k,a)}
 removeEventListener(k,f){this.listeners.set(k,(this.listeners.get(k)||[]).filter(x=>x!==f))}
 emit(k){for(const f of this.listeners.get(k)||[])f({target:this})}
 showModal(){this.open=true;this.modalCalls=(this.modalCalls||0)+1}
 close(){this.open=false;this.emit('close')}
 focus(){this.focused=true}
}
function environment(){
 const canvas=new E('canvas'),hint=new E(),theme=new E('button'),workspace=new E(),appRoot=new E(),views=['perspective','top','front','fit'].map(mode=>{const n=new E('button');n.dataset.layoutView=mode;return n});
 hint.dataset.layoutI18n='layout.hint.auto';
 const all=[canvas,hint,theme,workspace,appRoot,...views],byId={'#layout-theme':theme,'#layout-scene-hint':hint,'#layout-app':appRoot,'.layout-workspace':workspace};
 const descendants=n=>[n,...n.children.flatMap(descendants)];
 const doc={documentElement:{dataset:{theme:'light'}},body:new E('body'),title:'',createElement:tag=>{const n=new E(tag);all.push(n);return n},
  querySelector:q=>byId[q]||null,
  querySelectorAll:q=>q==='[data-layout-view]'?views:q==='[data-layout-link]'?all.filter(n=>Object.hasOwn(n.dataset,'layoutLink')):q.startsWith('[data-layout-i18n]')?[...new Set(all.flatMap(descendants))].filter(n=>Object.keys(n.dataset).some(k=>k.startsWith('layoutI18n'))):[]};
 const documentListeners=new Map();
 doc.addEventListener=(type,listener)=>{const listeners=documentListeners.get(type)||[];listeners.push(listener);documentListeners.set(type,listeners)};
 doc.removeEventListener=(type,listener)=>documentListeners.set(type,(documentListeners.get(type)||[]).filter(value=>value!==listener));
 const store=new Map(),win={location:{href:'https://example.invalid/layout/?lang=en',origin:'https://example.invalid'},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},history:{state:null,replaceState(_s,_x,url){win.location.href=url}},
  addEventListener(){},removeEventListener(){},dispatchEvent(){},CustomEvent:class{constructor(type,value){this.type=type;Object.assign(this,value)}},
  matchMedia:q=>({matches:q==='(hover: none) and (pointer: coarse)'})};
 return {doc,win,canvas,hint,theme,workspace,appRoot,views,documentListeners};
}
await test('canvas-aria-label-refreshes-supported-languages-through-real-language-module',()=>{
 const e=environment(),source=unique(renderer,'const canvas=renderer.domElement;','container.append(canvas);')+'container.append(canvas);';
 const lang=setupLayoutLanguage({document:e.doc,window:e.win});
 new Function('renderer','container','t',source)({domElement:e.canvas},new E(),key=>lang.t('layout.'+key));
 assert.equal(e.canvas.getAttribute('data-layout-i18n-aria-label'),'layout.sceneLabel');
 for(const code of supportedLanguages){lang.setLanguage(code);assert.equal(e.canvas.getAttribute('aria-label'),t('layout.sceneLabel',{},code));}
 lang.disconnect();
});
await test('automatic-3D-and-flat-plan-hints-follow-current-view-in-all-supported-languages',()=>{
 const e=environment();let lang;
 const source=unique(app,'function updateViewPresentation(','\nfunction updateLanguage(){');
 const factory=new Function('document','$','ui','t',`${source}\nreturn updateViewPresentation;`);
 const calls=[],update=factory(e.doc,q=>e.doc.querySelector(q),{setProjection:v=>calls.push(v)},(k,p)=>lang.t(k,p));
 lang=setupLayoutLanguage({document:e.doc,window:e.win});
 for(const value of [{mode:'perspective',projection:'perspective-3d'},{mode:'top',projection:'orthographic-floorplan'},{mode:'front',projection:'perspective-3d'}]){
  update(value);const key=value.mode==='top'?'layout.hint.plan':'layout.hint.auto';assert.equal(e.hint.dataset.layoutI18n,key);
  for(const code of supportedLanguages){lang.setLanguage(code);assert.equal(e.hint.textContent,t(key,{},code));for(const button of e.views)if(button.dataset.layoutView!=='fit')assert.equal(button.getAttribute('aria-pressed'),String(button.dataset.layoutView===value.mode));}
 }
 assert.deepEqual(calls,['perspective-3d','orthographic-floorplan','perspective-3d']);assert.ok(!/data-layout-tool=/.test(read('layout/index.html')));lang.disconnect();
});
await test('touch-and-mouse-reach-catalog-with-live-theme-header',async()=>{
 const e=environment();let dark=false,fetches=0,rendererCalls=0,saves=0;
 const start=unique(app,'async function start(){','  const response=await fetch(');
 assert.ok(app.indexOf('view=createLayoutRenderer(')>app.indexOf("document.body.dataset.layoutReady='loading';"));
 assert.ok(app.indexOf("await import('./layout-renderer.mjs")>app.indexOf("document.body.dataset.layoutReady='loading';"));
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];

  let language,view,layoutAnalytics,busy=false;const statistics=deps.statistics,document=deps.doc,window=deps.win,$=s=>document.querySelector(s),updateLanguage=()=>language?.refresh();
  const beginLayoutStatistics=({window,document})=>{if(window!==deps.win||document!==deps.doc||layoutAnalytics)throw Error('Duplicate or wrong statistics context');return {};};
  const setupLayoutLanguage=deps.setupLayoutLanguage,readDisplay=deps.readDisplay,saveDisplay=deps.saveDisplay,applyDisplay=deps.applyDisplay;
  const fetch=()=>{deps.onFetch();throw Error('Fetch beyond startup fixture')},createLayoutRenderer=()=>deps.onRenderer();
  ${start}\nif(!layoutAnalytics)throw Error('Missing consent check');throw Error('Reached catalog');}\nreturn {start,language:()=>language,busy:v=>busy=v};`);
 const refreshed=[];
 const replay=factory({doc:e.doc,win:e.win,statistics:{render(){refreshed.push(e.doc.documentElement.lang)}},setupLayoutLanguage,readDisplay:()=>({dark}),saveDisplay:value=>{dark=value.dark;saves++},applyDisplay:value=>{if(typeof value==='boolean')dark=value;e.doc.documentElement.dataset.theme=dark?'dark':'light'},onFetch:()=>fetches++,onRenderer:()=>rendererCalls++});
 await assert.rejects(replay.start(),/Reached catalog/);
 assert.equal(e.doc.body.dataset.layoutReady,'loading');assert.equal(e.workspace.hidden,undefined);
 assert.equal(e.appRoot.children.length,0);assert.equal(e.doc.body.children.length,0);
 for(const code of supportedLanguages){
   replay.language().setLanguage(code);e.theme.emit('click');
   assert.equal(refreshed.at(-1),code,'Statistics controls must follow the displayed language');
   assert.equal(e.doc.documentElement.dataset.theme,dark?'dark':'light');
   for(const key of ['layout.touch.hint','layout.touch.place'])assert(t(key,{},code).trim());
 }
 assert.equal(saves,supportedLanguages.length);assert.equal(dark,supportedLanguages.length%2===1);replay.busy(true);e.theme.emit('click');assert.equal(saves,supportedLanguages.length);replay.busy(false);e.theme.emit('click');assert.equal(dark,supportedLanguages.length%2===0);assert.equal(saves,supportedLanguages.length+1);
 assert.equal(fetches,0);assert.equal(rendererCalls,0);replay.language().disconnect();
 for(const scenario of [{coarse:false,fine:true,mobile:false},{coarse:true,fine:true,mobile:false},{coarse:false,fine:true,mobile:true}]){
  const c=environment();c.win.navigator={userAgentData:{mobile:scenario.mobile}};c.win.matchMedia=q=>({matches:q==='(any-pointer: fine)'?scenario.fine:scenario.coarse});
  const attempt=factory({doc:c.doc,win:c.win,setupLayoutLanguage,readDisplay:()=>({dark:false}),saveDisplay(){},applyDisplay(){},onFetch(){throw Error('Unexpected request')},onRenderer(){throw Error('Unexpected renderer')}});
  await assert.rejects(attempt.start(),/Reached catalog/);
  assert.equal(c.doc.body.dataset.layoutReady,'loading');
  assert.equal(c.appRoot.children.length,0);assert.equal(c.doc.body.children.length,0);
  assert.equal(c.workspace.hidden,undefined);attempt.language().disconnect();

 }
});
await test('deferred-layout-import-never-overwrites-newer-commands-or-disposed-page',async()=>{
 const messageSource=unique(app,'function message(','\nfunction humanError(');
 const commitSource=unique(app,'function commit(next','\nfunction select(');
 const selectSource=unique(app,'function select(value)','\nfunction download(');
 const actSource=unique(app,'async function act(action){','\nfunction updateViewPresentation(');
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];

  const {createDefaultLayout,applyAction,serializeLayout,parseLayout,getPopStationMigrations}=deps,catalog=[];
  let state=deps.initial,selected=null,busy=false,roomEditing=false,disposed=false,interactionGeneration=0,placement=null,lastPlacementTarget=null;
  const past=[],future=[],maxFileBytes=2097152,messages=[],views=[];
  const sync=()=>{},store=()=>{},humanError=()=> 'error',t=k=>k;
  const view={view:v=>views.push(v)};
  const uiStatuses=[],statusNode={hidden:false,textContent:''},$=()=>statusNode,ui={setStatus(value){uiStatuses.push(value);if(statusNode._layoutMessage)messages.push([value.message,...(value.error?[true]:[])])}};
  ${messageSource}\n${commitSource}\n${selectSource}\n${actSource}
  return {act,select,get:()=>state,dispose:()=>disposed=true,messages,views,statusNode,uiStatuses};`);
 const room=width=>applyAction(createDefaultLayout(),{type:'SET_ROOM',room:createRoomRect({widthMm:width,depthMm:4000})},[]);
 const make=(initial=room(6000))=>factory({initial,createDefaultLayout,applyAction,serializeLayout,parseLayout,getPopStationMigrations});
 const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {file:{size:100,text:()=>promise},resolve,reject}};
 const text=serializeLayout(room(8000),[]),latestText=serializeLayout(room(9000),[]);
 assert.notEqual(text,latestText,'Newer import fixture must contain a different room');
 const encoded=r=>serializeLayout(r.get(),[]);
 for(const initial of [room(6000),createDefaultLayout()]){
  const r=make(initial),d=deferred(),pending=r.act({type:'import',file:d.file});
  await r.act({type:'reset'});const after=encoded(r);d.resolve(text);await pending;
  assert.equal(encoded(r),after);assert.equal(r.messages.length,0,'Reset must cancel even a no-op load');
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file}),before=encoded(r);
  await r.act({type:'SET_ROOM',room:createRoomRect({widthMm:7000,depthMm:4000})});const after=encoded(r);assert.notEqual(after,before);d.resolve(text);await pending;assert.equal(encoded(r),after);
 }
 {
  const r=make(),a=deferred(),b=deferred(),first=r.act({type:'import',file:a.file}),last=r.act({type:'import',file:b.file});
  b.resolve(latestText);await last;const after=encoded(r);a.resolve(text);await first;
  assert.equal(encoded(r),after);assert.equal(after,latestText);assert.deepEqual(r.messages,[['layout.loaded']]);
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file}),before=encoded(r);r.dispose();d.resolve(text);await pending;
  assert.equal(encoded(r),before);assert.equal(r.messages.length,0);assert.equal(r.views.length,0);
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file});await r.act({type:'reset'});d.reject(Error('stale read'));await pending;assert.equal(r.messages.length,0);
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file}),before=encoded(r);
  await r.act({type:'SET_ROOM',room:createRoomRect({widthMm:7000,depthMm:4000})});assert.notEqual(encoded(r),before);await r.act({type:'undo'});assert.equal(encoded(r),before);
  d.resolve(text);await pending;assert.equal(encoded(r),before,'A-to-B-to-A must invalidate an older load');
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file}),before=encoded(r);r.select(null);d.resolve(text);await pending;assert.equal(encoded(r),before);
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file});d.resolve(text);await pending;
  assert.equal(encoded(r),text);assert.deepEqual(r.messages,[['layout.loaded']]);assert.deepEqual(r.views,['perspective','fit']);
  assert.equal(typeof r.statusNode._layoutMessage.format,'function');assert.equal(r.statusNode._layoutMessage.format(),'layout.loaded');assert.equal(r.statusNode.textContent,'layout.loaded');assert.equal(r.statusNode.hidden,false);assert.equal(r.uiStatuses.at(-1).message,'layout.loaded');assert.equal(r.uiStatuses.at(-1).error,false);
 }
 {
  const r=make(),d=deferred(),pending=r.act({type:'import',file:d.file});d.reject(Error('current read'));await pending;assert.deepEqual(r.messages,[['error',true]]);
 }
});
await test('desktop-bootstrap-reaches-ready-with-automatic-renderer-and-no-removed-tool-binding',async()=>{
 const bootstrap=unique(app,'  const response=await fetch(','\n}\nfunction pageHide(');
 const importPattern=/await import\('\.\/layout-renderer\.mjs(?:\?v=[a-f0-9]+)?'\)/g;
 assert.equal([...bootstrap.matchAll(importPattern)].length,1);
 const source=bootstrap.replace(importPattern,'deps.rendererModule').replaceAll('import.meta.url',"'https://example.invalid/layout/layout-app.mjs'");
 const defaultSource=unique(app,'function makeDefault(){','\nlet pendingMove=');
 const librarySource=unique(app,'function loadGroupLibrary(){','\nfunction updatePlacementBar(');
 const historySource=unique(app,'function historyKey(event){','\nasync function start(){');
 const e=environment(),catalogData=JSON.parse(read('layout/layout-catalog.json'));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const run=new AsyncFunction('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,ensureEquipmentPreview=async v=>{if(needsEquipmentPreview(v))throw Error('Unexpected equipment in native-only bootstrap fixture');return true;};const equipmentRows=[];

  const {createDefaultLayout,createDesk,createCatalog,applyAction,parseLayout,getPopStationMigrations}=deps;
  const {groupTemplateInfo,parseGroupLibrary}=deps.G;
  const document=deps.doc,window=deps.win,$=q=>document.querySelector(q),navigator={deviceMemory:8},localStorage={getItem:()=>null};
  let statistics;const layoutAnalytics=deps.win;
  const setupLayoutStatistics=options=>{calls.statistics=options;return {render(){}}};
  const setupLayoutPanel=deps.setupLayoutPanel;
  const createOpeningBlueprint=options=>({setState(){},setLocale(){},dispose(){}});
  const storageKey='test',legacyStorageKey='legacy-test',groupLibraryKey='sets-test',maxFileBytes=2097152,fetch=async()=>({ok:true,json:async()=>deps.catalogData});
  let groupLibrary=[],savedLayout=null,savedGroupLibrary=null;
  let state,catalog,rows,ui,view,panelLayout=null,openingBlueprint=null,selected=null,busy=false,roomEditing=false,disposed=false,placement=null,startEmpty=false;const past=[],future=[];
  const language={t:key=>key},t=key=>key,act=()=>{},select=()=>{},pick=()=>{},worldMove=()=>{},constrainMove=()=>{},worldRotate=deps.rotationPorts.onRotate,constrainRotate=deps.rotationPorts.constrainRotate,previewPlacement=()=>null,placeProposal=()=>{},placementKey=()=>{},copyEvent=()=>{},pasteEvent=()=>{},message=()=>{},humanError=()=> 'error';
  const calls={sync:0,language:0,views:[],presentations:[],options:[],libraries:[]};
  const sync=()=>calls.sync++,updateLanguage=()=>calls.language++,dark=()=>false;
  const updateViewPresentation=value=>calls.presentations.push(value);
  const createLayoutUI=options=>{calls.uiOptions=options;return {fixture:true,setStatus:value=>calls.status=value,setGroupLibrary:items=>calls.libraries.push(items)};};
  ${unique(app,'function readSavedLayout(){','\nfunction message(')}
  ${librarySource}
  ${defaultSource}
  ${historySource}
  ${source}
  return {ready:document.body.dataset.layoutReady,state,calls,view,panelLayout};`);
 const rotationPorts={onRotate:()=>{},constrainRotate:()=>false};
 const rendererModule={createLayoutRenderer:options=>{
  assert.equal(options.onRotate,rotationPorts.onRotate);assert.equal(options.constrainRotate,rotationPorts.constrainRotate);
  assert.equal(typeof options.onMove,'function');assert.equal(typeof options.constrainMove,'function');assert.equal(typeof options.onViewChange,'function');
  return {canvas:new E('canvas'),view:()=>{},getView:()=>({mode:'perspective',projection:'perspective-3d'}),setOptions:()=>{}};
 }};
 const panelSetups=[],panel={reveals:0,reveal(){this.reveals++;return true;}};
 const result=await run({doc:e.doc,win:e.win,catalogData,createDefaultLayout,createDesk,createCatalog,applyAction,parseLayout,getPopStationMigrations,rendererModule,rotationPorts,G,
  setupLayoutPanel:options=>{panelSetups.push(options);return panel;}});
 assert.equal(result.ready,'true');assert.equal(result.state.furniture.length,1);assert.equal(result.state.printers.length,1);assert.equal(result.calls.sync,1);assert.equal(result.calls.language,1);
 assert.deepEqual(result.calls.presentations,[{mode:'perspective',projection:'perspective-3d'}]);
 assert.equal(result.calls.statistics.window,e.win);assert.equal(result.calls.statistics.document,e.doc);
 assert.equal(result.calls.statistics.analytics,e.win,'Reuse the existing consent check when the Output controls mount');
 assert.deepEqual(result.calls.libraries,[[]],'Actual startup initializes saved-set controls without fetching printer models');
 assert.equal(result.calls.status.canPaste,true,'Fresh tabs can request the system clipboard');
 assert.equal(panelSetups.length,1,'Desktop startup creates one panel controller');assert.strictEqual(result.panelLayout,panel);
 assert.strictEqual(panelSetups[0].document,e.doc);assert.strictEqual(panelSetups[0].window,e.win);assert.strictEqual(panelSetups[0].t,result.calls.uiOptions.t);
 assert.equal(typeof result.calls.uiOptions.onReveal,'function');assert.equal(panel.reveals,0,'Startup must not request an unsolicited reveal');
 assert.equal(result.calls.uiOptions.onReveal(),true);assert.equal(panel.reveals,1,'Actual UI construction delegates reveal to the initialized panel');
 assert.equal(e.documentListeners.get('keydown')?.length,2,'Actual startup binds history and placement shortcuts');
 assert.equal(e.documentListeners.get('copy')?.length,1);assert.equal(e.documentListeners.get('paste')?.length,1);
});

await test('actual-app-failed-noop-and-successful-commit-status-lifecycle',async()=>{
 const lifecycle=unique(app,'function message(','\nfunction select(');
 const selectSource=unique(app,'function select(value)','\nfunction download(');
 const moves=unique(app,'let pendingMove=','\nasync function render(');
 const actions=unique(app,'async function act(action){','\nfunction updateViewPresentation(');
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];

  const {applyAction,applyWorldMove,resolveWorldMove,resolveWorldRotation,worldTransform,serializeLayout,parseLayout,getPopStationMigrations,createDefaultLayout,validatePlacement,resolveSupportedPrinterRotation}=deps.S;
  const catalog=[],past=[],future=[],writes=[],updates=[],maxFileBytes=2097152,document={body:{dataset:{}}};
  let state=deps.initial,selected='status-desk',busy=false,roomEditing=false,disposed=false,interactionGeneration=0,operation=null,placement=null,lastPlacementTarget=null;
  const status={hidden:true,textContent:''},uiState={message:'',error:false},$=selector=>{if(selector!=='#layout-status')throw Error('Unexpected status selector');return status};
  const ui={setStatus(value){Object.assign(uiState,value)},update(){updates.push({dom:{...status},ui:{...uiState}})}};
  const view={setState(){},view(){}},t=(key,params)=>deps.translate(key,params);
  const store=()=>writes.push({state:serializeLayout(state,catalog),dom:{...status},ui:{...uiState}});
  ${lifecycle}
  ${selectSource}
  ${moves}
  ${actions}
  return {worldMove,worldRotate,act,commit,message,read:()=>({state,status:{...status},ui:{...uiState},writes:[...writes],updates:[...updates]})};`);
 for(const language of supportedLanguages){
  const translate=(key,params)=>t(key,params,language);
  const initial=createDefaultLayout({room:createRoomRect({widthMm:4000,depthMm:4000}),furniture:[createDesk({id:'status-desk',widthMm:1000,depthMm:1600,heightMm:750,pose:{xMm:1500,zMm:0,yawDeg:0}})]},[]);
  const assisted=factory({S,initial,translate});
  assert.equal(assisted.worldRotate({id:'status-desk',yawDeg:90,deltaDeg:90}),true,'The flush desk now accepts a wall-assisted quarter turn');
  assert.equal(assisted.read().state.furniture[0].pose.yawDeg,90);
  assert.ok(assisted.read().state.furniture[0].pose.xMm<1500);
  assert.deepEqual(S.placementViolations(assisted.read().state,[]),[]);
  assert.deepEqual(assisted.read().status,{hidden:true,textContent:''});
  const r=factory({S,initial,translate}),encoded=()=>serializeLayout(r.read().state,[]);
  // An outside-room move supplies a genuine failure; flush rotation succeeds.
  const before=encoded();assert.equal(r.worldMove({id:'status-desk',x:3000,z:0}),false);
  assert.equal(encoded(),before);assert.equal(r.read().status.hidden,false);
  assert.equal(r.read().writes.length,0,'Rejected movement must not store a state');
  assert.equal(r.read().status.textContent,translate('layout.error.ROOM_OUT_OF_BOUNDS'));assert.equal(r.read().ui.error,true);
  assert.equal(r.worldMove({id:'status-desk',x:0,z:0}),true);
  assert.equal(r.read().state.furniture[0].pose.xMm,0);assert.equal(r.read().status.hidden,true);
  assert.equal(r.read().status.textContent,'');assert.equal(r.read().ui.message,'');assert.equal(r.read().ui.error,false);
  r.message('preserve-current-error',true);let saved=r.read();
  r.commit(saved.state);r.commit(parseLayout(serializeLayout(saved.state,[]),[]));
  assert.deepEqual(r.read().status,saved.status);assert.deepEqual(r.read().ui,saved.ui);assert.equal(r.read().writes.length,saved.writes.length);
  assert.equal(r.worldMove({id:'status-desk',x:0,z:0}),true);assert.deepEqual(r.read().status,saved.status);
  const count=r.read().writes.length;
  await r.act({type:'UPDATE_FURNITURE',id:'status-desk',patch:{pose:{xMm:5000}}});
  assert.equal(r.read().writes.length,count);assert.equal(r.read().status.hidden,false);assert.equal(r.read().ui.error,true);
  assert.equal(r.read().status.textContent,translate('layout.error.ROOM_OUT_OF_BOUNDS'));
  assert.equal(r.worldRotate({id:'status-desk',yawDeg:90,deltaDeg:90}),true);
  assert.equal(r.read().state.furniture[0].pose.yawDeg,90);assert.deepEqual(r.read().status,{hidden:true,textContent:''});assert.equal(r.read().ui.error,false);
  assert.ok(r.read().writes.every(w=>w.dom.hidden&&w.dom.textContent===''&&w.ui.message===''&&w.ui.error===false),'Clear status before sync/store');
  const next=applyAction(r.read().state,{type:'SET_ROOM',room:createRoomRect({widthMm:6000,depthMm:4000})},[]);
  const text=serializeLayout(next,[]);await r.act({type:'import',file:{size:text.length,text:async()=>text}});
  assert.equal(encoded(),text);assert.equal(r.read().status.hidden,false);
  assert.equal(r.read().status.textContent,translate('layout.loaded'));assert.equal(r.read().ui.message,translate('layout.loaded'));assert.equal(r.read().ui.error,false);
 }
});

await test('planner-history-shortcuts-preserve-text-editing-and-busy-operations',async()=>{
 const source=unique(app,'function historyKey(event){','\nasync function start(){');
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];
let disposed=false,busy=false,roomEditing=false;const past=[1],future=[2],act=deps.act;${source};return {key:historyKey,flags:v=>{disposed=!!v.disposed;busy=!!v.busy;roomEditing=!!v.roomEditing;},past,future};`);
 const commands=[],r=factory({act:a=>commands.push(a.type)});
 const key=(value,extra={})=>{let prevented=false;r.key({key:value,ctrlKey:true,target:{closest:()=>null},preventDefault(){prevented=true;},...extra});return prevented;};
 assert(key('z'));assert(key('z',{shiftKey:true}));assert(key('y'));assert(key('Z',{ctrlKey:false,metaKey:true}));
 assert.deepEqual(commands,['undo','redo','redo','undo']);
 for(const extra of [{repeat:true},{defaultPrevented:true},{altKey:true},{ctrlKey:false},{target:{closest:()=>({tagName:'INPUT'})}},{target:{closest:()=>({tagName:'TEXTAREA'})}},{target:{closest:()=>({tagName:'DIALOG'})}},{target:{closest:()=>({isContentEditable:true})}}])assert.equal(key('z',extra),false);
 for(const flag of ['disposed','busy','roomEditing']){r.flags({[flag]:true});assert.equal(key('z'),false);r.flags({});}
 assert.equal(key('y',{shiftKey:true}),false);assert.equal(key('x'),false);assert.equal(commands.length,4);
 r.past.length=0;r.future.length=0;assert.equal(key('z'),false);assert.equal(key('y'),false);
 assert(app.includes("document.addEventListener('keydown',historyKey)"));assert(app.includes("document.removeEventListener('keydown',historyKey)"));
});
// Replay the real action dispatcher, commit/sync and canvas callback together.
// The catalog row is the shipped default envelope, not a replacement model.
const catalogData=JSON.parse(read('layout/layout-catalog.json'));
const shipped=catalogData.machines.find(row=>row.id==='siboor_trident_350');assert.ok(shipped);
const productionRows=[{...shipped,widthMm:shipped.dimensionsMm.width,depthMm:shipped.dimensionsMm.depth,heightMm:shipped.dimensionsMm.height}];
const productionCatalog=createCatalog(productionRows);
const printer=(id,parentId=null,surfaceId='floor',xMm=0,zMm=0,yawDeg=0)=>({id,machineId:shipped.id,configurationId:null,attachment:{parentId,surfaceId,xMm,zMm,yawDeg}});
const makePlan=(furniture=[],printers=[],size=8000)=>createDefaultLayout({room:createRoomRect({widthMm:size,depthMm:size}),furniture,printers},productionCatalog);
const whalen=await import(pathToFileURL(path.join(site,'layout/layout-whalen-racks.mjs')));
function replayCommands(initial,selection){
 const header=unique(app,'const id=prefix=>','function makeDefault(');
 const moves=unique(app,'let pendingMove=','\nasync function render(');
 const actions=unique(app,'async function act(action){','\nfunction updateViewPresentation(');
 const keyStart="view.canvas.addEventListener('keydown',event=>{";
 const keyboard=unique(app,keyStart,'\n  });').slice(keyStart.length);
 const shortcuts=unique(app,'function placementKey(event){','\nfunction historyKey(');
 const engine=new Function('whalen','S','G','H','initial','selection','rows','catalog','proposePlacement',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];

  const {getWhalenRack,whalenLimits}=whalen;
  const {prepareWhalenSplit,createDefaultLayout,createDesk,createShelf,applyAction,applyWorldMove,resolveWorldMove,resolveWorldRotation,deriveScene,worldTransform,serializeLayout,parseLayout,getPopStationMigrations,validatePlacement,resolveSupportedPrinterRotation}=S;
  const {createGroup,renameGroup,ungroup,removeGroup,groupInfo,transformGroup,resolveGroupMove,resolveGroupRotation,captureGroupTemplate,groupTemplateInfo,proposeGroupPlacement,parseGroupLibrary,GROUP_LIBRARY_LIMIT}=G;
  const {captureLayoutClipboard,encodeLayoutClipboard,decodeLayoutClipboard,regroupLayoutSelection}=H;
  let state=initial,selected=selection,busy=false,roomEditing=false,disposed=false,interactionGeneration=0,operation=null,nextId=1,placement=null,lastPlacementTarget=null,clipboardText='';
  const past=[],future=[],writes=[],updates=[],maxFileBytes=2097152,storageKey='fixture',groupLibraryKey='fixture-sets',document={body:{dataset:{}}};let groupLibrary=[];
  const status={hidden:true,textContent:'',dataset:{}},$=selector=>selector.startsWith('#layout-placement')?null:status,language={t:key=>key},ui={setStatus(){},update(_state,id){updates.push(id)}};
  let savedLayout=null,savedGroupLibrary=null;
  const legacyStorageKey='fixture-legacy',records=new Map();
  const localStorage={getItem:key=>records.get(key)??null,setItem(key,value){records.set(key,value);writes.push(value)}};
  const view={setState(){},view(){},setPlacement(){},refreshPlacement(){},canvas:{focus(){}}};
  ${header}
  ${moves}
  ${actions}
  ${shortcuts}
  function key(event){${keyboard}}
  return {act,key,shortcut:placementKey,constrainMove,worldMove,preview:previewPlacement,place:(target,options={})=>{const result=previewPlacement(target);placeProposal(result,options);return result;},cancel:cancelPlacement,read:()=>({state,selected,past:[...past],future:[...future],writes:[...writes],updates:[...updates],status:{...status},placement})};
 `)(whalen,S,G,H,initial,selection,productionRows,productionCatalog,proposePlacement);
 return engine;
}
const encoded=engine=>serializeLayout(engine.read().state,productionCatalog);
await test('room-finishes-real-dispatch-history-storage-import-reset-and-shape-persistence',async()=>{
 const initial=makePlan([S.createDesk({id:'finish-desk'})],[printer('finish-printer','finish-desk','top')]);
 const r=replayCommands(initial,'finish-printer'),original=encoded(r);
 const edit=async appearance=>r.act({type:'SET_ROOM',room:{...r.read().state.room,appearance}});
 await edit({wall:'linen',floor:'concrete'});const changed=encoded(r);
 assert.notEqual(changed,original);assert.equal(r.read().selected,'finish-printer');assert.equal(r.read().past.length,1);
 assert.equal(r.read().writes.at(-1),changed);assert.deepEqual(r.read().state.printers,initial.printers);
 await edit({wall:'linen',floor:'concrete'});assert.equal(r.read().past.length,1);assert.equal(r.read().writes.length,1);
 await r.act({type:'undo'});assert.equal(encoded(r),original);assert.equal(r.read().writes.at(-1),original);
 await r.act({type:'redo'});assert.equal(encoded(r),changed);assert.equal(r.read().writes.at(-1),changed);
 await edit({wall:'stripe',floor:'tile'});await edit({wall:'linen',floor:'concrete'});assert.equal(encoded(r),changed);
 const beforeInvalid=r.read();await edit({wall:'linen',floor:'unsupported'});
 assert.strictEqual(r.read().state,beforeInvalid.state);assert.deepEqual(r.read().past,beforeInvalid.past);
 assert.deepEqual(r.read().future,beforeInvalid.future);assert.deepEqual(r.read().writes,beforeInvalid.writes);
 await r.act({type:'SET_ROOM',room:createRoomRect({widthMm:10000,depthMm:9000})});
 assert.deepEqual(r.read().state.room.appearance,{wall:'linen',floor:'concrete'});
 await r.act({type:'import',file:{size:changed.length,text:async()=>changed}});assert.equal(encoded(r),changed);
 assert.equal(r.read().selected,null);assert.deepEqual(r.read().state.furniture,initial.furniture);
 const legacy=JSON.parse(original);delete legacy.room.appearance;const legacyText=JSON.stringify(legacy);
 await r.act({type:'import',file:{size:legacyText.length,text:async()=>legacyText}});assert.equal(encoded(r),original);
 await r.act({type:'undo'});assert.equal(encoded(r),changed);
 await r.act({type:'reset'});assert.deepEqual(r.read().state,createDefaultLayout());
 await r.act({type:'undo'});assert.equal(encoded(r),changed);
 await r.act({type:'redo'});assert.deepEqual(r.read().state.room.appearance,{wall:'paint',floor:'oak'});
});
const closeTo=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-9,`${message}: ${actual} versus ${expected}`);
await test('failed-add-and-duplicate-preserve-selection-history-and-storage-atomically',async()=>{
 const rightEdge=2000-productionRows[0].widthMm/2-50;
 const cases=[
  {state:makePlan([],[printer('original',null,'floor',rightEdge)],4000),selected:'original',action:{type:'duplicate',id:'original'}},
  {state:makePlan([S.createDesk({id:'support',widthMm:400,depthMm:400})]),selected:'support',action:{type:'add',kind:'printer',machineId:shipped.id}},
  {state:makePlan([S.createDesk({id:'original',pose:{xMm:1350,zMm:0,yawDeg:0}})],[],4000),selected:'original',action:{type:'duplicate',id:'original'}},
  {state:makePlan([S.createDesk({id:'original',widthMm:100,depthMm:100})],[],200),selected:'original',action:{type:'add',kind:'desk'}},
  {state:makePlan([S.createDesk({id:'original',widthMm:100,depthMm:100})],[],200),selected:'original',action:{type:'add',kind:'shelf'}}
 ];
 for(const item of cases){
  const r=replayCommands(item.state,item.selected),before=encoded(r);
  await r.act(item.action);const result=r.read();
  assert.strictEqual(result.state,item.state);assert.equal(encoded(r),before);assert.equal(result.selected,item.selected);
  assert.equal(result.past.length,0);assert.equal(result.future.length,0);assert.equal(result.writes.length,0);
  assert.ok(result.placement,'Add and duplicate begin a preview without editing history');
  const rejected=r.place({xMm:10000,zMm:10000,parentId:null,surfaceId:'floor'});assert.equal(rejected.valid,false);assert.equal(encoded(r),before);assert.equal(r.read().writes.length,0);r.cancel();assert.equal(r.read().placement,null);
 }
 // Rejection must also leave a real redo entry usable.
 const r=replayCommands(cases[1].state,'support');
 await r.act({type:'UPDATE_FURNITURE',id:'support',patch:{pose:{xMm:100}}});await r.act({type:'undo'});
 const before=r.read();await r.act(cases[1].action);assert.deepEqual(r.read().past,before.past);assert.deepEqual(r.read().future,before.future);assert.equal(r.read().writes.length,before.writes.length);
 await r.act({type:'redo'});assert.equal(r.read().state.furniture[0].pose.xMm,100);
});
await test('successful-add-and-duplicate-select-new-entity-once-with-real-undo-redo',async()=>{
 for(const action of [{type:'add',kind:'desk'},{type:'add',kind:'shelf'},{type:'add',kind:'printer',machineId:shipped.id},{type:'duplicate',id:'support'}]){
  const initial=makePlan([S.createDesk({id:'support',widthMm:1600,depthMm:1600})]),r=replayCommands(initial,'support');
  await r.act(action);assert.strictEqual(r.read().state,initial);assert.equal(r.read().past.length,0);
  const resultPlacement=r.place({xMm:action.kind==='printer'?0:2500,zMm:0,parentId:action.kind==='printer'?'support':null,surfaceId:action.kind==='printer'?'top':'floor'});assert.equal(resultPlacement.valid,true);
  const after=r.read(),parts=[...after.state.furniture,...after.state.printers];
  assert.equal(parts.length,2);assert.notEqual(after.selected,'support');assert.ok(parts.some(p=>p.id===after.selected));
  assert.equal(after.past.length,1);assert.strictEqual(after.past[0],initial);assert.equal(after.writes.length,1);assert.equal(after.updates.at(-1),after.selected);
  const result=encoded(r);await r.act({type:'undo'});assert.equal(encoded(r),serializeLayout(initial,productionCatalog));await r.act({type:'redo'});assert.equal(encoded(r),result);
 }
 const initial=makePlan([],[printer('original')]),r=replayCommands(initial,'original');await r.act({type:'duplicate',id:'original'});
 assert.equal(r.read().state.printers.length,1);assert.equal(r.place({xMm:2000,zMm:0,parentId:null,surfaceId:'floor'}).valid,true);
 assert.equal(r.read().state.printers.length,2);assert.notEqual(r.read().selected,'original');assert.equal(r.read().past.length,1);
});
await test('placement-repeat-cancel-shortcuts-and-undo-are-atomic',async()=>{
 const initial=makePlan(),r=replayCommands(initial,null),original=encoded(r);
 const key=(key,extra={})=>{let prevented=false;r.shortcut({key,target:{closest:()=>null},preventDefault(){prevented=true;},...extra});return prevented;};
 await r.act({type:'add',kind:'desk'});assert.equal(encoded(r),original);
 const firstId=r.read().placement.id;
 assert(key('r'));assert.equal(r.read().placement.yawDeg,90);assert(key('R',{shiftKey:true}));assert.equal(r.read().placement.yawDeg,0);
 const draft=r.place({xMm:-1500,zMm:0,parentId:null,surfaceId:'floor'},{repeat:true});assert(draft.valid);assert.equal(r.read().state.furniture.length,1);assert.equal(r.read().past.length,1);assert.notEqual(r.read().placement.id,firstId);
 const first=encoded(r);assert.equal(r.place({xMm:-1500,zMm:0,parentId:null,surfaceId:'floor'}).valid,false);assert.equal(encoded(r),first);assert.equal(r.read().past.length,1);
 assert(r.place({xMm:1500,zMm:0,parentId:null,surfaceId:'floor'}).valid);assert.equal(r.read().state.furniture.length,2);assert.equal(r.read().past.length,2);assert.equal(r.read().placement,null);
 await r.act({type:'undo'});assert.equal(encoded(r),first);await r.act({type:'redo'});assert.equal(r.read().state.furniture.length,2);
 const selected=r.read().state.furniture[1].id;await r.act({type:'select',id:selected});
 assert(key('d',{ctrlKey:true}));assert(r.read().placement);assert.equal(r.read().past.length,2);
 assert.equal(key('r',{target:{closest:()=>({tagName:'INPUT'})}}),false);assert.equal(r.read().placement.yawDeg,0);
 assert(key('Escape'));assert.equal(r.read().placement,null);assert.equal(r.read().past.length,2);
 const beforeDelete=encoded(r);assert(key('Delete'));assert.equal(r.read().state.furniture.length,1);await r.act({type:'undo'});assert.equal(encoded(r),beforeDelete);
});
await test('shift-repeat-retains-world-angle-for-new-and-copied-furniture-and-printers',async()=>{
 const shortcut=(r,reverse)=>r.shortcut({key:'r',shiftKey:reverse,target:{closest:()=>null},preventDefault(){}});
 const support=S.createDesk({id:'support',widthMm:1600,depthMm:1400,pose:{xMm:-2500,zMm:0,yawDeg:90}});
 for(const reverse of [false,true])for(const [initial,selection,action]of [
  [makePlan(),null,{type:'add',kind:'desk'}],
  [makePlan(),null,{type:'add',kind:'printer',machineId:shipped.id}],
  [makePlan([S.createDesk({id:'original',pose:{xMm:-2500,zMm:0,yawDeg:30}})]),'original',{type:'duplicate',id:'original'}],
  [makePlan([support],[printer('original','support','top',0,0,30)]),'original',{type:'duplicate',id:'original'}]
 ]){
  const r=replayCommands(initial,selection);await r.act(action);const originalYaw=r.read().placement.yawDeg;
  shortcut(r,reverse);const expected=originalYaw+(reverse?-90:90),firstId=r.read().placement.id;
  assert.equal(r.place({xMm:0,zMm:0,parentId:null,surfaceId:'floor'},{repeat:true}).valid,true);
  assert.equal(r.read().placement.yawDeg,expected);assert.notEqual(r.read().placement.id,firstId);
  assert.equal(S.worldTransform(r.read().state,firstId,productionCatalog).yawDeg,expected);
  const nextId=r.read().placement.id;assert.equal(r.place({xMm:2500,zMm:0,parentId:null,surfaceId:'floor'}).valid,true);
  assert.equal(S.worldTransform(r.read().state,nextId,productionCatalog).yawDeg,expected);
 }
});
await test('targeted placement intersects the chosen plane even under another shelf',async()=>{
 const THREE=await import(pathToFileURL(path.join(site,'viewer/vendor-r180/three.module.js')));
 const source=unique(renderer,'  function placementPoint(event){','  function updatePlacement(');
 const pick=new Function('THREE','placing','derived','plan',`const camera={updateMatrixWorld(){}},eventPoint=()=>{},isPlan=()=>plan;
  const raycaster={ray:new THREE.Ray(new THREE.Vector3(-1,2.1,0),new THREE.Vector3(0.5,-1,0).normalize())};${source};return placementPoint({});`);
 const model=S.createShelf({id:'rack',widthMm:2000,depthMm:1200,heightMm:1800,levels:[{id:'low',topMm:100},{id:'high',topMm:1800}]});
 const derived=S.deriveScene(makePlan([model]),productionCatalog),spec={kind:'printer',parentId:'rack',surfaceId:'low'};
 assert.equal(pick(THREE,spec,derived,false).surfaceId,'high');
 const locked={...spec,fromSurface:true},low=pick(THREE,locked,derived,false);
 assert.equal(low.surfaceId,'low');assert(Math.abs(low.point.x)<1e-10);
 assert(Math.abs(pick(THREE,locked,derived,true).point.x-.05)<1e-10);
 assert.equal(pick(THREE,{...locked,surfaceId:'missing'},derived,false),null);
});
await test('shift-repeat-flat-plan-board-picker-retains-confirmed-support-including-support-changes',async()=>{
 const THREE=await import(pathToFileURL(path.join(site,'viewer/vendor-r180/three.module.js')));
 const source=unique(renderer,'  function placementPoint(event){','  function updatePlacement(');
 const pick=new Function('THREE','placing','derived','x',`const scene={updateMatrixWorld(){}},camera={updateMatrixWorld(){}},eventPoint=()=>{},isPlan=()=>true;
  const raycaster={ray:new THREE.Ray(new THREE.Vector3(x,10,0),new THREE.Vector3(0,-1,0))};${source};return placementPoint({});`);
 const shelf=(id,x)=>S.createShelf({id,widthMm:2000,depthMm:1200,heightMm:1800,pose:{xMm:x,zMm:0,yawDeg:0},levels:[{id:'low',topMm:100},{id:'high',topMm:1800}]});
 for(const changedSupport of [false,true]){
  const initial=makePlan([shelf('selected',-2000),shelf('target',2000)]),r=replayCommands(initial,'selected');
  await r.act({type:'add',kind:'printer',machineId:shipped.id});const support=changedSupport?'target':'selected',center=changedSupport?2000:-2000,board=changedSupport?'low':'high';
  const first=pick(THREE,r.read().placement,S.deriveScene(r.read().state,productionCatalog),(center-450)/1000);
  assert.equal(first.parentId,support);assert.equal(first.surfaceId,board);
  assert.equal(r.place({xMm:center-450,zMm:0,parentId:first.parentId,surfaceId:first.surfaceId},{repeat:true}).valid,true);
  assert.equal(r.read().placement.parentId,support);assert.equal(r.read().placement.surfaceId,board);
  const second=pick(THREE,r.read().placement,S.deriveScene(r.read().state,productionCatalog),(center+450)/1000);
  assert.equal(second.parentId,support);assert.equal(second.surfaceId,board);
  assert.equal(r.place({xMm:center+450,zMm:0,parentId:second.parentId,surfaceId:second.surfaceId}).valid,true);
  assert(r.read().state.printers.every(p=>p.attachment.parentId===support&&p.attachment.surfaceId===board));
 }
});
await test('canvas-arrows-move-in-world-axes-with-rotated-support-reversal-and-boundary-guards',async()=>{
 for(const yaw of [0,90,180,37.5]){
  const desk=S.createDesk({id:'support',widthMm:1800,depthMm:1600,pose:{xMm:300,zMm:-500,yawDeg:yaw}});
  const initial=makePlan([desk],[printer('child','support','top',100,-50)]),r=replayCommands(initial,'child');
  const origin=S.worldTransform(initial,'child',productionCatalog);
  for(const [key,shift,dx,dz]of [['ArrowRight',false,10,0],['ArrowLeft',false,-10,0],['ArrowDown',true,0,100],['ArrowUp',true,0,-100]]){
   const before=r.read(),world=S.worldTransform(before.state,'child',productionCatalog);let prevented=0;
   r.key({key,shiftKey:shift,preventDefault(){prevented++}});await Promise.resolve();const after=r.read(),next=S.worldTransform(after.state,'child',productionCatalog);
   assert.equal(prevented,1);closeTo(next.xMm-world.xMm,dx,'World X delta');closeTo(next.zMm-world.zMm,dz,'World Z delta');
   assert.equal(after.past.length,before.past.length+1);assert.deepEqual(after.state.furniture,initial.furniture);assert.equal(S.placementViolations(after.state,productionCatalog).length,0);
  }
  const restored=S.worldTransform(r.read().state,'child',productionCatalog);closeTo(restored.xMm,origin.xMm,'Reverse X');closeTo(restored.zMm,origin.zMm,'Reverse Z');
  // Numeric attachment fields intentionally retain support-local semantics.
  const before=S.worldTransform(r.read().state,'child',productionCatalog),local=r.read().state.printers[0].attachment;
  await r.act({type:'UPDATE_PRINTER',id:'child',patch:{attachment:{xMm:local.xMm+10}}});
  const after=S.worldTransform(r.read().state,'child',productionCatalog),angle=yaw*Math.PI/180;
  closeTo(after.xMm-before.xMm,10*Math.cos(angle),'Numeric local X projected to world X');closeTo(after.zMm-before.zMm,-10*Math.sin(angle),'Numeric local X projected to world Z');
 }
 for(const extra of [{ctrlKey:true},{metaKey:true},{altKey:true}]){
  const r=replayCommands(makePlan([],[printer('p')]),'p');let prevented=false;r.key({key:'ArrowRight',...extra,preventDefault(){prevented=true}});
  assert.equal(prevented,false);assert.equal(r.read().past.length,0);
 }
 // A world arrow at a rotated support edge must reject, not leak past its surface.
 const width=productionRows[0].widthMm,depth=productionRows[0].depthMm;
 const support=S.createDesk({id:'support',widthMm:width+200,depthMm:depth+200,pose:{xMm:0,zMm:0,yawDeg:90}});
 const initial=makePlan([support],[printer('child','support','top',0,100)]),r=replayCommands(initial,'child'),before=encoded(r);
 r.key({key:'ArrowRight',preventDefault(){}});await Promise.resolve();assert.equal(encoded(r),before);assert.equal(r.read().past.length,0);assert.equal(r.read().selected,'child');assert.equal(r.read().status.hidden,false);
 // Keyboard movement of furniture preserves all attached local datums.
 const f=replayCommands(makePlan([S.createDesk({id:'desk',widthMm:1600,depthMm:1400,pose:{xMm:200,zMm:-300,yawDeg:37.5}})],[printer('follower','desk','top',100,-50)]),'desk');
 const child=S.worldTransform(f.read().state,'follower',productionCatalog),attachment=f.read().state.printers[0].attachment;
 f.key({key:'ArrowDown',preventDefault(){}});const moved=S.worldTransform(f.read().state,'follower',productionCatalog);
 closeTo(moved.xMm,child.xMm,'Follower X');closeTo(moved.zMm-child.zMm,10,'Follower Z');assert.deepEqual(f.read().state.printers[0].attachment,attachment);
 // Prepared pointer state is consumed exactly once with no new drop snap.
 const p=replayCommands(makePlan([],[printer('pointer',null,'floor',0.25,-0.5)]),'pointer');
 const preview=p.constrainMove({id:'pointer',x:10.25,z:-0.5},{previous:{x:0.25,z:-0.5},origin:{x:0.25,z:-0.5}});
 assert.ok(preview);assert.equal(p.read().past.length,0);assert.equal(p.worldMove({id:'pointer',x:preview.x,z:preview.z}),true);assert.equal(p.read().past.length,1);assert.equal(S.worldTransform(p.read().state,'pointer',productionCatalog).xMm,preview.x);
});
await test('Whalen edits keep stable surfaces and place a second low rack as one action',async()=>{
 const rack=S.createWhalenRack('whalen-cus48zb-sv',{id:'w'});
 const initial=makePlan([rack]),r=replayCommands(initial,'w');
 await r.act({type:'remove-level',id:'w',levelId:'level-2'});
 assert.deepEqual(r.read().state.furniture[0].levels,rack.levels.filter(l=>l.id!=='level-2'));
 await r.act({type:'add-level',id:'w'});
 assert.deepEqual(r.read().state,initial);
 await r.act({type:'whalen-split',id:'w'});
 assert.equal(r.preview({xMm:0,zMm:0}).valid,false);
 r.cancel();assert.deepEqual(r.read().state,initial);assert.equal(r.read().past.length,2);
 await r.act({type:'whalen-split',id:'w'});
 assert.equal(r.place({xMm:1520,zMm:0},{repeat:true}).valid,true);
 assert.deepEqual(r.read().state.furniture.map(f=>f.levels.length),[3,2]);
 assert.equal(r.read().placement,null);assert.equal(r.read().past.length,3);
 await r.act({type:'undo'});assert.deepEqual(r.read().state,initial);
});
await test('add-board-uses-upper-bay-thickness-and-occupied-envelope-with-stable-surfaces',async()=>{
 const shelf=(options={})=>S.createShelf({id:'shelf',heightMm:1800,widthMm:1600,depthMm:1400,boardThicknessMm:20,levels:[{id:'level-1',topMm:20}],...options});
 {
  const initial=makePlan([shelf()]),r=replayCommands(initial,'shelf');await r.act({type:'add-level',id:'shelf'});
  const result=r.read(),levels=result.state.furniture[0].levels;assert.equal(levels.length,2);assert.deepEqual(levels[0],initial.furniture[0].levels[0]);assert.deepEqual(levels[1],{id:'level-2',topMm:920});
  assert.equal(result.selected,'shelf');assert.equal(result.past.length,1);assert.equal(result.writes.length,1);
  const next=encoded(r);await r.act({type:'undo'});assert.equal(encoded(r),serializeLayout(initial,productionCatalog));await r.act({type:'redo'});assert.equal(encoded(r),next);
 }
 {
  const initial=makePlan([shelf({heightMm:1000,levels:[{id:'level-1',topMm:20}]})],[printer('occupant','shelf','level-1')]);
  const r=replayCommands(initial,'shelf');await r.act({type:'add-level',id:'shelf'});const next=r.read().state;
  assert.equal(next.furniture[0].levels.length,2);const top=next.furniture[0].levels[1].topMm;
  assert.ok(top-20>=20+productionRows[0].heightMm,'Board underside clears the existing catalog envelope');
  assert.deepEqual(next.printers,initial.printers);assert.equal(S.validatePlacement(next,productionCatalog).filter(i=>i.code==='SHELF_BOARD_INTERSECTION').length,0);
 }
 {
  const initial=makePlan([shelf({heightMm:60,levels:[{id:'level-1',topMm:20},{id:'level-3',topMm:60}]})]);
  const r=replayCommands(initial,'shelf');await r.act({type:'add-level',id:'shelf'});
  assert.deepEqual(r.read().state.furniture[0].levels,[{id:'level-1',topMm:20},{id:'level-2',topMm:40},{id:'level-3',topMm:60}]);
 }
 const blocked=[
  makePlan([shelf({heightMm:30})]),
  makePlan([shelf({heightMm:500})],[printer('occupant','shelf','level-1')]),
  makePlan([shelf({heightMm:1000,levels:Array.from({length:32},(_,i)=>({id:`level-${i+1}`,topMm:20+i*20}))})])
 ];
 for(const initial of blocked){
  const r=replayCommands(initial,'shelf'),before=encoded(r);await r.act({type:'add-level',id:'shelf'});
  assert.equal(encoded(r),before);assert.strictEqual(r.read().state,initial);assert.equal(r.read().past.length,0);assert.equal(r.read().writes.length,0);assert.equal(r.read().selected,'shelf');assert.equal(r.read().status.hidden,false);
 }
});

await test('translated-room-load-reset-and-applied-outline-refit-only-after-accepted-state',async()=>{
 const header=unique(app,'const id=prefix=>','function makeDefault(');
 const original=unique(app,'async function act(action){','\nfunction updateViewPresentation(');
 const editorImport=/await import\('\.\/layout-room-editor\.mjs(?:\?v=[a-f0-9]+)?'\)/g;
 assert.equal([...original.matchAll(editorImport)].length,1);
 const actions=original.replace(editorImport,'await deps.editorModule()');
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];

  const {createDefaultLayout,createDesk,createShelf,applyAction,applyWorldMove,deriveScene,serializeLayout,parseLayout,getPopStationMigrations,validatePlacement}=deps.S;
  const rows=deps.rows,catalog=deps.catalog,past=[],future=[],writes=[],views=[],document={body:{dataset:{}}};
  let state=deps.initial,selected=null,busy=false,roomEditing=false,disposed=false,interactionGeneration=0,operation=null,nextId=1,placement=null,lastPlacementTarget=null;
  const maxFileBytes=2097152,storageKey='fixture',status={hidden:true,textContent:''},$=()=>status;
  let savedLayout=null;
  const legacyStorageKey='fixture-legacy',records=new Map();
  const language={t:key=>key},ui={setStatus(){},update(){}},localStorage={getItem:key=>records.get(key)??null,setItem(key,value){records.set(key,value);writes.push(value)}};
  const view={setState(){},view(mode){views.push({mode,state,stored:writes.at(-1)})}};
  ${header}
  ${actions}
  return {act,read:()=>({state,selected,past:[...past],views:[...views],writes:[...writes],status:{...status}})};
 `);
 const translated={polygonMm:[[8000,9000],[18000,9000],[18000,17000],[8000,17000]],wallHeightMm:2400,appearance:{wall:'stripe',floor:'tile'}};
 const saved=createDefaultLayout({room:translated,furniture:[S.createDesk({id:'translated-desk',pose:{xMm:13000,zMm:12000,yawDeg:0}})],printers:[printer('translated-printer',null,'floor',13000,14500)]},productionCatalog);
 const text=serializeLayout(saved,productionCatalog);let draft=null;
 const r=factory({S,rows:productionRows,catalog:productionCatalog,initial:makePlan(),editorModule:async()=>({openRoomEditor:async()=>draft})});
 await r.act({type:'import',file:{size:text.length,text:async()=>text}});
 let result=r.read();assert.equal(serializeLayout(result.state,productionCatalog),text);
 assert.deepEqual(result.views.map(v=>v.mode),['perspective','fit']);
 for(const event of result.views){assert.strictEqual(event.state,result.state);assert.equal(event.stored,text,'Sync/store the imported scene before requesting its fit');}
 assert.equal(result.past.length,1);
 await r.act({type:'select',id:'translated-desk'});assert.equal(r.read().views.length,2,'Mere selection must preserve the camera');
 await r.act({type:'import',file:{size:1,text:async()=>'{'}});assert.equal(r.read().views.length,2,'Rejected load must preserve the camera');
 for(const type of ['edit-room','import-svg']){
  draft={polygonMm:[[7000,8000],[20000,8000],[20000,19000],[7000,19000]],wallHeightMm:2600};
  const before=r.read().views.length;await r.act({type,file:type==='import-svg'?{name:'room.svg'}:undefined});
  result=r.read();assert.deepEqual(result.state.room,{...draft,appearance:translated.appearance});assert.deepEqual(result.views.slice(before).map(v=>v.mode),['perspective','fit']);
  assert.ok(result.views.slice(before).every(event=>event.state===result.state));
 }
 const before=r.read();draft=null;await r.act({type:'edit-room'});assert.equal(r.read().views.length,before.views.length);assert.strictEqual(r.read().state,before.state);
 draft={polygonMm:[[-100,-100],[100,-100],[100,100],[-100,100]],wallHeightMm:2400};
 await r.act({type:'edit-room'});assert.equal(r.read().views.length,before.views.length);assert.strictEqual(r.read().state,before.state,'Rejected outline must preserve the plan and camera');
 await r.act({type:'reset'});result=r.read();assert.deepEqual(result.state,createDefaultLayout());assert.deepEqual(result.views.slice(-2).map(v=>v.mode),['perspective','fit']);
 // Replay the actual view-button callback: perspective/native-view switches
 // remain explicit switches, with no automatic fit added to their lifecycle.
 const toggle=unique(app,"for(const e of document.querySelectorAll('[data-layout-view]'))",'\n  for(const element of ');
 const buttons=environment().views,calls=[];
 new Function('document','view','busy','roomEditing',toggle)({querySelectorAll:()=>buttons},{view:mode=>calls.push(mode)},false,false);
 buttons.find(button=>button.dataset.layoutView==='perspective').emit('click');
 buttons.find(button=>button.dataset.layoutView==='top').emit('click');
 assert.deepEqual(calls,['perspective','top']);
});

await test('identical-plan-import-keeps-selection-UI-and-controller-in-sync-without-history-or-storage-writes',async()=>{
 const initial=makePlan([S.createDesk({id:'same-desk'})]),r=replayCommands(initial,'same-desk'),text=encoded(r);
 await r.act({type:'import',file:{size:text.length,text:async()=>text}});
 const loaded=r.read();assert.strictEqual(loaded.state,initial);assert.equal(loaded.selected,null);
 assert.equal(loaded.updates.at(-1),null,'Even a byte-identical import must update the visible selection');
 assert.equal(loaded.past.length,0);assert.equal(loaded.future.length,0);assert.equal(loaded.writes.length,0);assert.equal(encoded(r),text);
 let prevented=false;r.key({key:'ArrowRight',preventDefault(){prevented=true;}});assert.equal(prevented,false);assert.equal(encoded(r),text);
 await r.act({type:'select',id:'same-desk'});r.key({key:'ArrowRight',preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.equal(r.read().state.furniture[0].pose.xMm,10);assert.equal(r.read().updates.at(-1),'same-desk');
});
await test('active-placement-name-and-status-switch-supported-languages-without-repeated-announcements',()=>{
 const source=unique(app,'function updatePlacementBar(proposal){','\nfunction cancelPlacement(');
 const rotation=unique(app,'function rotatePlacement(reverse=false){','\nfunction download(');
 const factory=new Function('deps',`
 const needsEquipmentPreview=${needsEquipmentPreview.toString()},isLayoutEquipmentPreviewPrepared=()=>false,prepareLayoutEquipmentPreview=()=>{throw Error('Unexpected equipment request in native-only fixture');};const equipmentRows=[];
const ui=null,{placementStatus}=deps;let placement={kind:'desk',name:'Desk',yawDeg:0};const $=s=>deps.nodes[s],t=(k,v)=>deps.translate(k,v),view={refreshPlacement(){const result={valid:true};updatePlacementBar(result);return result;}};${source}${rotation};return {update:updatePlacementBar,rotate:rotatePlacement,kind:value=>placement.kind=value};`);
 const bar={dataset:{}},name={textContent:''};let writes=0,text='';const status={dataset:{},get textContent(){return text},set textContent(v){text=v;writes++}};
 let language='en';const nodes={'#layout-placement-bar':bar,'#layout-placement-name':name,'#layout-placement-status':status};
 const r=factory({nodes,placementStatus,translate:(k,v)=>t(k,v,language)});
 for(const code of supportedLanguages){language=code;r.update({valid:true});assert.equal(name.textContent,t('layout.place.active',{name:t('layout.desk',{},code)},code));assert.equal(status.textContent,t('layout.place.ready',{},code));const before=writes;r.update({valid:true});assert.equal(writes,before,'Identical status must not repeat aria-live writes');r.rotate();assert.equal(status.hidden,false,'Rotation must retain the refreshed placement status');assert.equal(bar.dataset.valid,'true');r.kind('shelf');r.update({valid:false});assert.equal(name.textContent,t('layout.place.active',{name:t('layout.shelf',{},code)},code));assert.equal(status.textContent,t('layout.place.blocked',{},code));r.kind('desk');}
});
await test('phone-inputs-fit-visible-viewport-and-release-on-dismiss-or-page-zoom',()=>{
 const viewport={scale:1,height:844,offsetTop:0},props=new Map();
 const appNode={dataset:{},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
 const win={visualViewport:viewport,innerHeight:844,matchMedia:()=>({matches:true})};
 const doc={activeElement:{matches:()=>true}};
 const fit=new Function('window','document','$',unique(app,'function fitKeyboard(){','async function start(){')+';return fitKeyboard;')(win,doc,()=>appNode);
 fit();assert.equal(props.size,0);
 viewport.height=497;viewport.offsetTop=14;fit();
 assert.equal(appNode.dataset.keyboard,'true');
 assert.equal(props.get('--layout-visible'),'497px');assert.equal(props.get('--layout-offset'),'14px');
 doc.activeElement=null;fit();assert.equal(props.size,2,'keep tap target steady until keyboard closes');
 viewport.height=844;fit();assert.equal(props.size,0);assert.equal(appNode.dataset.keyboard,undefined);
 doc.activeElement={matches:()=>true};viewport.height=497;viewport.scale=2;fit();assert.equal(props.size,0);
 viewport.scale=1;win.matchMedia=()=>({matches:false});fit();assert.equal(props.size,0);
});
await test('back-forward-cache-preserves-live-controls-and-real-unload-disposes',()=>{
 const source=unique(app,'function pageHide(event){',"\nwindow.addEventListener('pagehide'");
 const keyboardSource=unique(app,'function fitKeyboard(){','async function start(){');
 const effects=[],factory=new Function('effects','panelLayout','openingBlueprint',`const window={visualViewport:{removeEventListener:()=>effects.push('viewport')}};${keyboardSource}
 let disposed=false,renderURL='blob:fixture';const cancelPlacement=()=>effects.push('cancel'),operation={abort:()=>effects.push('abort')},historyKey=()=>{},placementKey=()=>{},copyEvent=()=>{},pasteEvent=()=>{},document={removeEventListener:()=>effects.push('remove')},view={dispose:()=>effects.push('view')},ui={dispose:()=>effects.push('ui')},buildTools={dispose:()=>effects.push('build-tools')},language={disconnect:()=>effects.push('language')},URL={revokeObjectURL:()=>effects.push('url')};${source};return {pageHide,isDisposed:()=>disposed};`);
 const r=factory(effects,{dispose:()=>effects.push('panel-layout')});r.pageHide({persisted:true});r.pageHide({persisted:true});assert.equal(r.isDisposed(),false);assert.deepEqual(effects,['cancel','abort','cancel','abort']);
 r.pageHide({persisted:false});assert.equal(r.isDisposed(),true);assert.deepEqual(effects.slice(4),['cancel','abort','viewport','viewport','remove','remove','remove','remove','remove','remove','view','ui','build-tools','panel-layout','language','url']);
 const earlyEffects=[],early=factory(earlyEffects,null);early.pageHide({persisted:false});assert.equal(early.isDisposed(),true);
 assert.deepEqual(earlyEffects,['cancel','abort','viewport','viewport','remove','remove','remove','remove','remove','remove','view','ui','build-tools','language','url'],'Unload also tolerates a panel not yet initialized');
 assert(app.includes("window.addEventListener('pagehide',pageHide)"));
});
for(const [rel,h]of Object.entries(consumed))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(site,rel))).digest('hex'),h,'Source changed: '+rel);
const report={schema:'layout-frontend-consistency-source-v1',passed:true,tests,sourceInputs:consumed,languages:supportedLanguages,actualSourceBodies:true,actualLanguageModule:true,DOMInterfaceFixture:true,WebGL:false,modelsLoaded:0,native:false};
if(option('--report'))fs.writeFileSync(option('--report'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
await test('Selected Vault storage never becomes the automatic printer support',async()=>{
 const initial=makePlan([S.createBiquVault('biqu-vault-main',{id:'vault'})]),r=replayCommands(initial,'vault');
 await r.act({type:'add',kind:'printer',machineId:productionRows[0].id});
 assert.equal(r.read().placement.parentId,null);assert.equal(r.read().placement.surfaceId,'floor');
});
console.log(JSON.stringify({passed:true,tests:tests.length,languages:supportedLanguages.length,modelsLoaded:0,scope:'Actual source replay with DOM-interface fixtures; no browser/full-model claim'}));

