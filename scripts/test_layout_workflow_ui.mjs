// DOM contracts for the inspector/drawer workflow. No app startup, renderer,
// browser, model assets, geometry audit or native jobs are executed here.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dirname,resolve} from 'node:path';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';

const arg=process.argv.indexOf('--site');
const site=arg<0?resolve(dirname(fileURLToPath(import.meta.url)),'../site'):resolve(process.argv[arg+1]);
const {createLayoutUI}=await import(pathToFileURL(resolve(site,'layout/layout-ui.mjs')));
const {createDefaultLayout,createDesk,createWhalenRack}=await import(pathToFileURL(resolve(site,'layout/layout-state.mjs')));
const {createLayoutTranslator,supportedLanguages}=await import(pathToFileURL(resolve(site,'layout/layout-i18n.mjs')));
const catalog=[{id:'source-printer',label:'Source printer',widthMm:200,depthMm:200,heightMm:300}];
const windowOpening={id:'window',type:'window',wallIndex:0,offsetMm:200.125,widthMm:800.375,heightMm:900.625,sillMm:1000.125};
const slidingOpening={id:'sliding',type:'door',wallIndex:1,offsetMm:600.125,widthMm:900.375,heightMm:2100.625,sillMm:0,motion:'sliding',slideDirection:'left',openPercent:37.125};
function fixture(language='en',selection='desk',machines=catalog,view){
  const document=new TestDocument(),container=document.createElement('aside'),actions=[],openingPicks=[],pickedChanges=[];
  if(view)document.defaultView=view;
  document.body.append(container);document.documentElement={lang:language};
  const state={...createDefaultLayout(),furniture:[createDesk({id:'desk'}),createDesk({id:'other-desk'})],printers:[],groups:[],
    room:{polygonMm:[[-3000,-2000],[3000,-2000],[3000,2000],[-3000,2000]],wallHeightMm:2800,openings:[windowOpening,slidingOpening]}};
  const saved=JSON.stringify(state);let primary=selection,ui;
  ui=createLayoutUI({container,catalog:machines,t:createLayoutTranslator(language),
    onAction:action=>{
      actions.push(action);
      if(action.type==='select'){primary=action.id;ui.update(state,primary);ui.focusSelection();}
      if(action.type==='room-opening-select')ui.setOpeningTool(null);
    },onOpeningSelect:id=>openingPicks.push(id),onPickedChange:ids=>pickedChanges.push(ids)});
  ui.update(state,selection);
  const find=q=>{const n=container.querySelector(q);assert(n,`Missing ${q}`);return n;};
  const command=key=>find(`[data-layout-command="${key}"]`),tab=name=>find(`#layout-tab-${name}`);
  const field=name=>find(`[data-layout-field="${name}"]`),panel=find('#layout-nav-selection').parentNode;
  return {document,container,state,saved,ui,actions,openingPicks,pickedChanges,find,command,tab,field,panel,
    sync:()=>ui.update(state,primary),unchanged:()=>assert.equal(JSON.stringify(state),saved),dispose:()=>ui.dispose()};
}
const results=[];
function test(name,run){let f;try{f=run();results.push({name,pass:true});}catch(error){results.push({name,pass:false,error:error.stack});}finally{f?.dispose();}}

test('Items is an explicitly controlled bottom drawer; startup does not invent an opening selection',()=>{
  const f=fixture(),drawer=f.find('#layout-nav-objects'),body=f.find('#layout-browser-body'),toggle=f.find('#layout-browser-toggle');
  const children=drawer.parentNode.children;assert(children.indexOf(f.panel)<children.indexOf(drawer));
  assert.equal(body.hidden,true);assert.equal(toggle.getAttribute('aria-expanded'),'false');assert.equal(toggle.getAttribute('aria-controls'),body.id);
  assert.equal(f.find('#layout-opening-editor').hidden,true);assert.equal(f.find('[data-layout-opening-id="window"]').getAttribute('aria-pressed'),'false');
  assert.equal(f.field('xMm').parentNode.parentNode.parentNode.hidden,false);
  for(const name of ['room','add','output','selection']){f.tab(name).click();assert.equal(body.hidden,true);}
  toggle.click();assert.equal(body.hidden,false);assert.equal(toggle.getAttribute('aria-expanded'),'true');
  for(const name of ['room','add','output','selection']){f.tab(name).click();assert.equal(body.hidden,false);}
  f.sync();assert.equal(body.hidden,false);assert.equal(f.find('#layout-opening-editor').hidden,true);assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('drawer toggles and all tab roundtrips retain native drafts and independent inspector scroll positions',()=>{
  const f=fixture(),width=f.field('widthMm');width.focus();width.value='1432.125';width.dispatch('input');
  const expected={selection:111,room:222,add:333,output:444};
  // A scroll port clamps against the panel actually visible at assignment time.
  // This catches restoring a tall destination while a shorter panel is still shown.
  let scrollTop=0;Object.defineProperty(f.panel,'scrollTop',{get:()=>scrollTop,set:value=>{
    const active=Object.keys(expected).find(name=>!f.find(`#layout-nav-${name}`).hidden);scrollTop=Math.min(value,expected[active]);
  }});
  for(const [name,scroll]of Object.entries(expected)){f.tab(name).click();f.panel.scrollTop=scroll;}
  f.find('#layout-browser-toggle').click();f.find('#layout-browser-body').scrollTop=75;
  for(const [name,scroll]of Object.entries(expected)){f.tab(name).click();assert.equal(f.panel.scrollTop,scroll);}
  f.find('#layout-browser-toggle').click();f.find('#layout-browser-toggle').click();
  assert.equal(f.panel.scrollTop,444);assert.equal(f.find('#layout-browser-body').scrollTop,75);
  assert.strictEqual(f.field('widthMm'),width);assert.equal(width.value,'1432.125');assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('drawer search, explicit checks and group-name draft survive collapse and workspace switches',()=>{
  const f=fixture();assert.equal(f.ui.focusObjectSearch(),true);const search=f.find('#layout-object-search');
  assert.strictEqual(f.document.activeElement,search);search.value='desk';search.dispatch('input');
  const check=f.find('[data-layout-group-member="desk"]');check.checked=true;check.dispatch('change');
  const name=f.find('#layout-group-name');name.value='My bench';name.dispatch('input');
  f.find('#layout-browser-toggle').click();f.tab('room').click();f.tab('selection').click();f.find('#layout-browser-toggle').click();
  assert.strictEqual(f.find('[data-layout-group-member="desk"]'),check);assert.equal(check.checked,true);
  assert.strictEqual(f.find('#layout-group-name'),name);assert.equal(name.value,'My bench');assert.equal(search.value,'desk');
  assert.deepEqual(f.pickedChanges,[['desk']]);f.command('layout.selection.group').click();
  assert.deepEqual(f.actions,[{type:'group-create',name:'My bench',memberIds:['desk']}]);f.unchanged();return f;
});

test('Each gallery machine exposes exactly one matching Layout result, including shared family names',()=>{
  const rows=JSON.parse(readFileSync(resolve(site,'layout/layout-catalog.json'),'utf8')).machines;
  const f=fixture('ja',null,rows), search=f.find('#layout-catalog-search');
  const original=fixture('en',null,rows);
  const variants={'standard printed assembly':'標準プリント構造','R2 standard printed assembly':'R2標準プリント構造',
    'LDO CNC AWD reference':'LDO CNC AWD参照',Custom:'カスタム','Half Z':'Z高さ半分'};
  const buttons=rows.map(row=>f.find('[data-catalog-id="'+row.id+'"]'));
  for(const row of rows){
    assert.equal(f.ui.openPrinterCatalog(row.id),true);
    assert(original.ui.openPrinterCatalog(row.id));
    assert.equal(original.find('#layout-catalog-search').value,row.label);
    const [model,variant]=row.label.split(' · ');
    assert.equal(search.value,variants[variant]?model+' · '+variants[variant]:row.label);
    assert.deepEqual(buttons.filter(button=>!button.hidden).map(button=>button.dataset.catalogId),[row.id]);
    assert.equal(f.document.activeElement.dataset.catalogId,row.id);
  }
  original.unchanged();original.dispose();
  search.value='VORON';search.dispatch('input');
  assert(buttons.filter(button=>!button.hidden).length>1);
  assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('Re-searching 128 machines and adding limits only changes the affected catalog rows',()=>{
  const rows=Array.from({length:128},(_,i)=>({id:'voron_trial_'+i,label:'VORON Trial '+i,widthMm:300+i,depthMm:400,heightMm:500}));
  const f=fixture('en',null,rows),search=f.find('#layout-catalog-search'),select=f.find('#layout-machine');
  const limits=f.command('layout.catalog.limits'),buttons=f.container.querySelectorAll('[data-catalog-id]');
  const input=(field,value)=>{field.focus();field.value=value;field.dispatch('input');assert.strictEqual(f.document.activeElement,field);};
  f.tab('add').click();limits.click();input(search,'voron');
  const options=select.options,brand=f.find('#layout-voron');
  select.value=rows[57].id;
  // Count writes on the real UI's fixture nodes, including assignments of unchanged values.
  const writes={created:0,appended:0,hidden:0,labels:0};
  const create=f.document.createElement.bind(f.document),append=select.append.bind(select);
  f.document.createElement=tag=>{if(tag==='option')writes.created++;return create(tag);};
  select.append=(...nodes)=>{writes.appended+=nodes.length;append(...nodes);};
  for(const node of [...buttons,...brand.options]){
    let hidden=node.hidden;
    Object.defineProperty(node,'hidden',{get:()=>hidden,set:value=>{writes.hidden++;hidden=value;}});
  }
  for(const node of [...buttons.map(b=>b.querySelector('span')),...brand.options,...options]){
    const {get,set}=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'textContent');
    Object.defineProperty(node,'textContent',{get,set(value){writes.labels++;set.call(this,value);}});
  }
  const check=count=>{
    const ids=rows.slice(0,count).map(r=>r.id);
    assert.equal(buttons[0].parentNode.hidden,false);
    assert.deepEqual(buttons.filter(b=>!b.hidden).map(b=>b.dataset.catalogId),ids);
    assert.deepEqual(select.options.map(o=>o.value),ids);assert.equal(select.value,rows[57].id);
  };
  input(search,'ＶＯＲＯＮ-trial');check(128);
  input(f.find('#layout-max-depth'),'400');check(128);
  assert.deepEqual(writes,{created:0,appended:0,hidden:0,labels:0});
  input(f.find('#layout-max-width'),'426');check(127);
  input(f.find('#layout-max-height'),'５００');check(127);
  assert.deepEqual(writes,{created:0,appended:0,hidden:1,labels:0});
  f.command('layout.catalog.clear').click();assert.strictEqual(f.document.activeElement,limits);
  assert.equal(search.value,'');assert.equal(select.parentNode.parentNode.hidden,false);
  const restored=select.options;
  assert.equal(restored.length,rows.length);assert(restored.every((o,i)=>o===options[i]));
  assert.equal(select.value,rows[57].id);assert.equal(writes.created,0);assert.equal(writes.appended,1);
  assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('Exact catalog ID survives a locale switch until typing the same label restores all matches',()=>{
  const rows=['a','b'].map(id=>({id:'voron_trial_'+id,label:'VORON Trial · standard printed assembly'}));
  const f=fixture('en',null,rows),search=f.find('#layout-catalog-search'),select=f.find('#layout-machine');
  const buttons=f.container.querySelectorAll('[data-catalog-id]'),target=rows[1].id;
  assert.equal(f.ui.openPrinterCatalog(target),true);
  f.ui.setLocale(createLayoutTranslator('ja'));
  assert.strictEqual(f.document.activeElement,buttons[1]);assert.equal(search.value,'VORON Trial · 標準プリント構造');
  assert.deepEqual(buttons.map(b=>b.hidden),[true,false]);assert.equal(select.value,target);
  assert.equal(select.options.length,1);assert.equal(select.options[0].textContent,search.value);
  search.focus();search.dispatch('input');
  assert.strictEqual(f.document.activeElement,search);assert.deepEqual(buttons.map(b=>b.hidden),[false,false]);
  assert.deepEqual(select.options.map(o=>o.value),rows.map(r=>r.id));assert.equal(select.value,target);
  search.value='';search.dispatch('input');
  assert.strictEqual(f.document.activeElement,search);assert.equal(select.parentNode.parentNode.hidden,false);
  assert.equal(select.value,target);assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('shelf filter keeps a stable level through translation and intersects manual limits',()=>{
  const rows=[...catalog,{id:'long',label:'Deep',widthMm:200,depthMm:590,heightMm:220},...[377,377.01,500].map((heightMm,i)=>({...catalog[0],heightMm,id:'unit-'+i,label:'Unit '+i}))];
  const f=fixture('ja','desk',rows);
  const rack=createWhalenRack('whalen-cus48zb-sv',{id:'rack',pose:{xMm:0,zMm:0,yawDeg:45}});
  const state={...f.state,furniture:[rack]};
  f.ui.update(state,rack.id);f.command('layout.catalog.findHere').click();
  const pick=f.find('#layout-catalog-support'),level=rack.levels[0].id;
  assert.equal(pick.value,rack.levels.at(-1).id);
  pick.value=level;pick.dispatch('change');
  const row=id=>f.find('[data-catalog-id="'+id+'"]');
  for(const lang of supportedLanguages){
    const translate=createLayoutTranslator(lang);
    f.ui.setLocale(translate);assert.equal(pick.value,level);
    for(const [i,board] of rack.levels.entries()){
      const option=pick.options.find(o=>o.value===board.id);
      assert.ok(option.textContent.startsWith(translate('layout.level',{number:i+1})+' · '));
    }
    assert.match(f.find('#layout-support-size').textContent,/1156 × 546 × 377 mm/);
    assert.equal(row('unit-0').hidden,false);assert.equal(row('unit-1').hidden,true);
  }
  const height=f.find('#layout-max-height');height.value='350';height.dispatch('input');
  assert.equal(row('unit-0').hidden,true);
  row('source-printer').click();
  assert.deepEqual(f.actions,[{type:'add',kind:'printer',machineId:'source-printer',parentId:'rack',surfaceId:level,yawDeg:45,fromSurface:true}]);
  assert.match(row('long').textContent,/590 × 200 × 220 mm · 90°/);row('long').click();
  assert.equal(f.actions.at(-1).yawDeg,135);
  f.ui.update(f.state,'desk');assert.equal(pick.value,'');
  assert.doesNotMatch(row('long').textContent,/90°/);
  f.command('layout.catalog.findHere').click();assert.equal(pick.value,'top');
  f.command('layout.catalog.clear').click();assert.equal(pick.value,'');
  f.unchanged();return f;
});

test('placed printer and shelf search keep the same level first in narrow support menus',()=>{
  const rack=createWhalenRack('whalen-cus48zb-sv',{id:'rack'});
  const f=fixture('ja',null),parentId=rack.id,surfaceId=rack.levels[1].id;
  const printer={id:'placed',machineId:catalog[0].id,configurationId:null,
    attachment:{parentId,surfaceId,xMm:0,zMm:0,yawDeg:0}};
  const state={...f.state,furniture:[rack],printers:[printer]};
  for(const lang of supportedLanguages){
    const t=createLayoutTranslator(lang);
    f.ui.setLocale(t);f.ui.update(state,rack.id);
    const label=f.find('#layout-catalog-support').options.find(o=>o.value===surfaceId).textContent;
    f.ui.update(state,printer.id);
    const support=f.find('#layout-support');
    assert.equal(support.value,JSON.stringify([parentId,surfaceId]));
    assert.equal(support.options.find(o=>o.selected).textContent,label);
    assert.ok(label.startsWith(t('layout.level',{number:2})+' · '));
  }
  assert.deepEqual(f.actions,[]);return f;
});

test('Maximum size uses unrounded dimensions, selected desk, locale-safe input and bounded results',()=>{
  const rows=JSON.parse(readFileSync(resolve(site,'layout/layout-catalog.json'),'utf8')).machines;
  const f=fixture('ja','desk',rows);
  const width=f.find('#layout-max-width'),depth=f.find('#layout-max-depth'),height=f.find('#layout-max-height');
  const visible=()=>rows.filter(r=>!f.find('[data-catalog-id="'+r.id+'"]').hidden).map(r=>r.id);
  const input=(n,val)=>{n.value=val;n.dispatch('input');};
  f.tab('add').click();f.command('layout.catalog.limits').click();
  assert.equal(f.find('#layout-max-size').hidden,false);
  f.command('layout.catalog.desk').click();
  assert.deepEqual([width.value,depth.value,height.value],['1200','600','']);
  const inside=(w,d,h=Infinity)=>rows.filter(({dimensionsMm:m})=>m.width<=w&&m.depth<=d&&m.height<=h).map(r=>r.id);
  assert.deepEqual(visible(),inside(1200,600));
  input(width,'６５０,５');input(depth,'608.1');input(height,'700');
  assert.deepEqual(visible(),inside(650.5,608.1,700));
  for(const lang of supportedLanguages){
    f.ui.setLocale(createLayoutTranslator(lang));assert.equal(width.value,'６５０,５');
    assert.deepEqual(visible(),inside(650.5,608.1,700));
  }
  for(const bad of ['-1','abc','0','NaN','1e5','3.2.1']){
    input(width,bad);assert.deepEqual(visible(),[]);assert.equal(width.getAttribute('aria-invalid'),'true');
    assert.equal(f.command('layout.addPrinter').disabled,true);
  }
  f.command('layout.catalog.clear').click();assert.equal(width.value,'');assert.equal(depth.value,'');assert.equal(height.value,'');
  assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('Standalone cable space is shared with placement and generic dimensions follow the picker',()=>{
  const f=fixture('en',null,[...catalog,{id:'creality-k3',label:'Creality K3',widthMm:420,depthMm:450,heightMm:505},
    {id:'snapmaker_u1_layout_reference',label:'U1',widthMm:583,depthMm:505,heightMm:555}]);
  f.tab('add').click();f.command('layout.catalog.limits').click();
  const select=f.find('#layout-machine'),dims=f.find('#layout-picker-dimensions');
  select.value='source-printer';select.dispatch('change');assert.equal(dims.textContent,'200 × 200 × 300 mm');
  const input=(id,v)=>{const n=f.find('#layout-max-'+id);n.value=v;n.dispatch('input')};
  const k=f.find('[data-catalog-id="creality-k3"]'),u=f.find('[data-catalog-id="snapmaker_u1_layout_reference"]');
  input('height','729');assert(k.hidden&&u.hidden);input('height','730');assert(k.hidden&&!u.hidden);
  input('height','735');assert(!k.hidden&&!u.hidden);
  assert.equal(k.querySelector('small').textContent,'420 × 515 × 735 mm');
  input('depth','514');assert(k.hidden);f.unchanged();return f;
});

test('One envelope across desks, racks, printers and accessories with real default dimensions',()=>{
  const f=fixture('ja','desk',[
    {id:'sunlu-filadryer-s4',label:'SUNLU FilaDryer S4',category:'filament-dryer',component:'unit',variant:'s4',dimensionsMm:{width:458,depth:218,height:312}},
    {id:'aux',category:'filament-system',label:'Feed unit',widthMm:458.001,depthMm:200,heightMm:300},
    {id:'unrated',category:'air-purifier',label:'Filter',widthMm:210,depthMm:210},
    ...catalog
  ]);
  const width=f.find('#layout-max-width'),depth=f.find('#layout-max-depth'),height=f.find('#layout-max-height');
  const input=(n,v)=>{n.value=v;n.dispatch('input');};
  const category=name=>f.find('[data-catalog-type="'+name+'"]').click();
  const search=f.find('#layout-catalog-search'),toggle=f.command('layout.catalog.limits');
  const desk=f.command('layout.addDesk'),shelf=f.command('layout.addShelf'),station=f.command('layout.station.bambu');
  const vault=f.command('layout.addVaultMain'),dryer=f.command('layout.dryer.s4');
  const aux=f.find('[data-catalog-id="aux"]'),filter=f.find('[data-catalog-id="unrated"]');
  const printer=f.find('[data-catalog-id="source-printer"]');
  f.tab('add').click();category('furniture');toggle.click();
  assert.equal(toggle.parentNode.hidden,false);
  assert.equal(f.find('[data-catalog-type="furniture"]').getAttribute('aria-pressed'),'true');
  assert.equal(desk.querySelector('small').textContent,'1200 × 600 × 750 mm');
  assert.equal(shelf.querySelector('small').textContent,'900 × 450 × 1800 mm');
  assert.equal(station.querySelector('small').textContent,'422 × 477 × 571 mm');
  assert.equal(vault.querySelector('small').textContent,'1061 × 280 × 1420 mm');
  input(width,'１２００');input(depth,'600');input(height,'750');
  assert(!desk.hidden&&shelf.hidden&&vault.hidden&&!station.hidden&&dryer.hidden&&printer.hidden);
  input(width,'1199.999');assert(desk.hidden);
  input(width,'４５８');input(height,'571');category('gear');
  assert(!dryer.hidden&&aux.hidden&&filter.hidden&&station.hidden&&printer.hidden);
  assert.equal(dryer.querySelector('small').textContent,'458 × 218 × 312 mm');
  assert.equal(dryer.getAttribute('aria-describedby'),dryer.querySelector('small').id);
  input(width,'458,001');assert(!aux.hidden);
  assert.equal(aux.querySelector('small').textContent,'458.1 × 200 × 300 mm');
  input(width,'458');category('all');
  assert(!dryer.hidden&&!station.hidden&&!printer.hidden&&aux.hidden&&filter.hidden);
  input(depth,'476.999');assert(station.hidden&&!dryer.hidden);
  input(depth,'477');toggle.click();assert(f.find('#layout-max-size').hidden);
  for(const lang of supportedLanguages){
    f.ui.setLocale(createLayoutTranslator(lang));
    assert(!station.hidden&&!dryer.hidden&&aux.hidden&&desk.hidden);
    assert.equal(width.value,'458');assert.equal(height.value,'571');
    assert.equal(f.command('layout.catalog.clear').parentNode.hidden,false);
  }
  input(search,'SUNLU');assert(!dryer.hidden&&station.hidden&&printer.hidden);
  toggle.click();input(width,'-');assert(dryer.hidden);
  assert.equal(width.getAttribute('aria-invalid'),'true');
  f.command('layout.catalog.clear').click();category('gear');
  assert(!dryer.hidden&&!filter.hidden&&!aux.hidden);
  assert.equal(dryer.querySelector('small').hidden,true);
  assert.equal(width.value,'');assert.equal(search.value,'');
  assert.deepEqual(f.actions,[]);f.unchanged();
  dryer.click();assert.deepEqual(f.actions.pop(),{type:'add',kind:'printer',machineId:'sunlu-filadryer-s4'});
  category('furniture');input(search,'CUS48ZB-SV');
  assert(!f.command('layout.addWhalen48').hidden&&f.command('layout.addWhalen77').hidden);
  input(search,'');station.click();const action=f.actions.pop();
  assert.equal(action.kind,'desk');assert.equal(action.copy.modelId,'station-bambu');
  assert.deepEqual([action.copy.widthMm,action.copy.depthMm,action.copy.heightMm],[422,477,571]);
  return f;
});

test('Localized VORON catalog names still match the original English variant',()=>{
  const rows=JSON.parse(readFileSync(resolve(site,'layout/layout-catalog.json'),'utf8')).machines;
  const f=fixture('ja',null,rows),search=f.find('#layout-catalog-search'),id='voron_trident_350';
  assert.equal(f.ui.openPrinterCatalog(id),true);
  assert.equal(search.value,'VORON Trident 350 · 標準プリント構造');
  for(const query of ['Trident350 標準プリント','Trident350 standard printed']){
    search.value=query;search.dispatch('input');
    assert.equal(f.find('[data-catalog-id="'+id+'"]').hidden,false);
  }
  f.unchanged();return f;
});
test('Gallery favorites compose with size and search, update across tabs and never place automatically',()=>{
  const rows=JSON.parse(readFileSync(resolve(site,'layout/layout-catalog.json'),'utf8')).machines;
  const key='3d-print-rig:favorite-machines:v1',id='voron_trident_350',events=new Map();
  let raw=JSON.stringify([id,id,'unknown','<script>',null,{}]);
  const f=fixture('en',null,rows,{localStorage:{getItem:k=>k===key?raw:null},
    addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:(k,fn)=>{if(events.get(k)===fn)events.delete(k);}});
  const star=f.command('layout.catalog.saved'),search=f.find('#layout-catalog-search');
  const visible=()=>rows.filter(r=>!f.find('[data-catalog-id="'+r.id+'"]').hidden).map(r=>r.id);
  f.tab('add').click();assert.equal(star.hidden,false);star.click();assert.deepEqual(visible(),[id]);
  search.value='Trident350';search.dispatch('input');assert.deepEqual(visible(),[id]);
  f.command('layout.catalog.limits').click();assert.equal(f.command('layout.catalog.desk').hidden,true);
  const width=f.find('#layout-max-width');width.value='10';width.dispatch('input');assert.deepEqual(visible(),[]);
  assert.equal(f.ui.openPrinterCatalog(rows[0].id),true);assert.deepEqual(visible(),[rows[0].id]);
  assert.equal(width.value,'');assert.equal(star.getAttribute('aria-pressed'),'false');
  const select=f.find('#layout-machine'),focused=f.document.activeElement;
  raw='[]';events.get('storage')({key});assert.equal(star.hidden,true);assert.deepEqual(visible(),[rows[0].id]);
  assert.strictEqual(f.document.activeElement,focused);assert.equal(select.value,rows[0].id);
  raw=JSON.stringify([id]);events.get('storage')({key});assert.equal(star.hidden,false);
  star.click();assert.deepEqual(visible(),[id]);assert.equal(select.value,id);assert.equal(search.value,'');
  raw=JSON.stringify([rows[0].id]);events.get('storage')({key});assert.deepEqual(visible(),[rows[0].id]);
  assert.deepEqual(select.options.map(o=>o.value),[rows[0].id]);
  raw='invalid';events.get('pageshow')();assert.deepEqual(visible(),[]);
  assert.equal(select.value,'');assert.equal(f.command('layout.addPrinter').disabled,true);
  star.click();assert.equal(star.hidden,true);
  assert.deepEqual(f.actions,[]);f.unchanged();f.dispose();assert.equal(events.size,0);
});

test('Gallery opens the registered printer choice without placing or changing the room',()=>{
  const f=fixture(), search=f.find('#layout-catalog-search');
  assert.equal(f.ui.openPrinterCatalog('unknown'),false);
  assert.equal(f.ui.openPrinterCatalog('source-printer'),true);
  assert.equal(f.find('#layout-nav-add').hidden,false);
  assert.equal(search.value,'Source printer');
  assert.equal(f.find('[data-catalog-id="source-printer"]').hidden,false);
  assert.deepEqual(f.actions,[]); f.unchanged();
  search.value='no matches';search.dispatch('input');
  assert.equal(f.find('[data-catalog-id="source-printer"]').hidden,true);
  search.value='source';search.dispatch('input');
  assert.equal(f.find('[data-catalog-id="source-printer"]').hidden,false);
  f.unchanged();return f;
});

test('openPrinterCatalog opens Add, scrolls and focuses its search without losing catalog or room drafts',()=>{
  const f=fixture();f.tab('room').click();const roomWidth=f.field('room-width');roomWidth.focus();roomWidth.value='7000.375';roomWidth.dispatch('input');roomWidth.blur();
  const search=f.find('#layout-catalog-search'),scrolls=[];search.scrollIntoView=options=>scrolls.push(options);
  search.value='source';search.dispatch('input');assert.equal(f.ui.openPrinterCatalog(),true);
  assert.equal(f.find('#layout-nav-add').hidden,false);assert.equal(f.tab('add').getAttribute('aria-selected'),'true');
  assert.strictEqual(f.document.activeElement,search);assert.deepEqual(scrolls,[{block:'nearest'}]);assert.equal(search.value,'source');assert.equal(f.find('#layout-machine').value,'source-printer');
  f.tab('room').click();assert.strictEqual(f.field('room-width'),roomWidth);assert.equal(roomWidth.value,'7000.4');
  assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('opening scene/list selections share Selected and leave Room inventory and manual tools in Room',()=>{
  const f=fixture();f.tab('room').click();f.ui.setOpeningSelection('window');
  const card=f.find('#layout-opening-editor'),selected=f.find('#layout-nav-selection'),room=f.find('#layout-nav-room');
  assert.strictEqual(card.parentNode,selected);assert.equal(card.hidden,false);assert.equal(selected.hidden,false);assert.equal(room.hidden,true);
  assert.equal(selected.children[1].hidden,true);assert.equal(room.contains(f.find('#layout-opening-list')),true);assert.equal(room.contains(f.find('#layout-opening-add-wall')),true);
  assert.equal(f.find('[data-layout-entity="desk"]').getAttribute('aria-pressed'),'false');
  f.tab('room').click();f.find('[data-layout-opening-id="sliding"]').click();assert.deepEqual(f.openingPicks,['sliding']);
  assert.equal(selected.hidden,false);assert.equal(f.field('opening-openPercent').value,'37.1');
  f.tab('output').click();assert.equal(f.ui.focusSelection(),true);assert.equal(selected.hidden,false);assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('same-ID furniture list selection clears opening context; detached opening controls cannot edit it',()=>{
  const f=fixture();f.ui.setOpeningSelection('window');const old=f.field('opening-sillMm');
  old.focus();old.value='1150.875';old.dispatch('input');f.find('[data-layout-entity="desk"]').click();
  assert.equal(f.find('#layout-opening-editor').hidden,true);assert.equal(f.find('#layout-nav-selection').children[1].hidden,false);assert(f.field('widthMm'));
  old.dispatch('change');old.blur();assert.deepEqual(f.actions,[{type:'select',id:'desk'}]);
  for(const name of ['room','add','selection']){f.tab(name).click();f.sync();assert.equal(f.find('#layout-opening-editor').hidden,true);}
  f.ui.setLocale(createLayoutTranslator('ja'));assert.equal(f.find('#layout-opening-editor').hidden,true);f.unchanged();return f;
});

test('changed furniture selection and missing/deleted openings never resurrect the first opening on mirrors or undo',()=>{
  const f=fixture('en',null);f.ui.setOpeningSelection('sliding');f.ui.update(f.state,'other-desk');
  assert.equal(f.find('#layout-opening-editor').hidden,true);assert.equal(f.find('[data-layout-entity="other-desk"]').getAttribute('aria-pressed'),'true');
  f.ui.setOpeningSelection('window');f.ui.update({...f.state,room:{...f.state.room,openings:[slidingOpening]}},null);
  assert.equal(f.find('#layout-opening-editor').hidden,true);f.ui.update(f.state,null);assert.equal(f.find('#layout-opening-editor').hidden,true);
  f.tab('room').click();f.ui.setOpeningSelection('missing');assert.equal(f.find('#layout-nav-room').hidden,false);assert.equal(f.ui.focusSelection(),false);
  f.ui.setOpeningSelection('sliding');f.ui.clearOpeningSelection();f.ui.update(f.state,null);assert.equal(f.find('#layout-opening-editor').hidden,true);
  assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

test('placement setup replaces Room contents and cancels once when selecting properties or opening the catalog',()=>{
  const f=fixture();for(const motion of ['hinged','sliding','hinged']){f.ui.setOpeningTool({kind:'door',motion});assert.equal(f.find('#layout-nav-room').hidden,true);assert.equal(f.ui.openingPlacementContainer.hidden,false);assert.equal(f.ui.openingPlacementContainer.parentNode,f.find('#layout-nav-room').parentNode);assert.equal(f.find('#layout-tab-room').getAttribute('aria-selected'),'true');assert.equal(f.find('#layout-opening-editor').hidden,true);}
  assert.deepEqual(f.actions,[]);f.ui.setOpeningSelection('window');assert.equal(f.find('#layout-nav-selection').hidden,false);assert.equal(f.find('#layout-opening-editor').hidden,false);
  assert.deepEqual(f.actions,[{type:'room-opening-select'}]);
  f.ui.setOpeningTool({kind:'window'});assert.equal(f.ui.openPrinterCatalog(),true);assert.equal(f.find('#layout-nav-add').hidden,false);
  assert.deepEqual(f.actions,[{type:'room-opening-select'},{type:'room-opening-select'}]);assert.equal(f.find('#layout-opening-editor').hidden,true);f.unchanged();return f;
});

test('busy and disposed navigation leave focus, selection, drawer and action counts unchanged',()=>{
  const f=fixture('en',null);f.ui.setOpeningSelection('window');const focused=f.field('opening-widthMm');focused.focus();
  f.ui.setStatus({busy:true});const search=f.find('#layout-catalog-search');search.scrollIntoView=()=>assert.fail('Busy catalog must not scroll');
  assert.equal(f.ui.openPrinterCatalog(),false);assert.equal(f.ui.focusSelection(),false);assert.equal(f.ui.focusObjectSearch(),false);
  f.ui.setOpeningSelection('sliding');f.find('#layout-browser-toggle').click();f.tab('room').click();
  assert.strictEqual(f.document.activeElement,focused);assert.equal(f.find('#layout-nav-selection').hidden,false);assert.equal(f.find('#layout-browser-body').hidden,true);assert.equal(f.field('opening-widthMm').value,'800.4');assert.deepEqual(f.actions,[]);
  f.ui.setStatus({busy:false});search.scrollIntoView=()=>{};assert.equal(f.ui.openPrinterCatalog(),true);f.dispose();
  assert.equal(f.ui.openPrinterCatalog(),false);assert.equal(f.ui.focusSelection(),false);assert.equal(f.ui.focusObjectSearch(),false);assert.deepEqual(f.actions,[]);f.unchanged();return f;
});

for(const language of supportedLanguages)test(`${language}: translations preserve opening identity, focused draft and explicitly closed drawer`,()=>{
  const f=fixture(language,null),t=createLayoutTranslator(language);f.ui.setOpeningSelection('sliding');
  const old=f.field('opening-openPercent');old.focus();old.value='61.875';old.dispatch('input');f.ui.setLocale(t);
  const next=f.field('opening-openPercent');assert.notStrictEqual(next,old);assert.strictEqual(f.document.activeElement,next);assert.equal(next.value,'61.875');
  assert.equal(f.tab('selection').getAttribute('aria-label'),t('layout.nav.selection'));assert.equal(f.tab('selection').getAttribute('aria-selected'),'true');
  assert.equal(f.find('#layout-browser-toggle').getAttribute('aria-label'),t('layout.browser.showItems'));assert.equal(f.find('#layout-browser-body').hidden,true);
  assert.equal(f.find('[data-layout-opening-id="sliding"]').getAttribute('aria-pressed'),'true');assert.equal(f.find('#layout-opening-mode').textContent,t('layout.openings.selectHelp'));
  old.dispatch('change');old.blur();assert.deepEqual(f.actions,[]);next.dispatch('change');assert.deepEqual(f.actions,[{type:'UPDATE_ROOM_OPENING',id:'sliding',patch:{openPercent:61.875}}]);
  assert.equal(f.ui.openPrinterCatalog(),true);assert.equal(f.find('#layout-catalog-search').getAttribute('aria-label'),t('layout.catalog.find'));f.unchanged();return f;
});

test('scene-tool ports respect busy state and disposal without changing plan state',()=>{
  const document=new TestDocument(),container=document.createElement('aside');document.body.append(container);let refreshes=0,keys=0;
  const ui=createLayoutUI({container,catalog,t:createLayoutTranslator('en'),onAction:()=>assert.fail('Tool ports must not mutate the plan'),onToolsRefresh:()=>refreshes++,onBuildToolKey:event=>{keys++;return event.key==='3';}});
  ui.refreshBuildTools();assert.equal(refreshes,1);assert.equal(ui.handleBuildToolKey({key:'3'}),true);assert.equal(keys,1);
  ui.setStatus({busy:true});assert.equal(ui.handleBuildToolKey({key:'3'}),false);assert.equal(keys,1);ui.refreshBuildTools();assert.equal(refreshes,2);
  ui.dispose();ui.refreshBuildTools();assert.equal(refreshes,2);assert.equal(ui.handleBuildToolKey({key:'3'}),false);assert.equal(keys,1);
});
const failures=results.filter(r=>!r.pass);console.log(JSON.stringify({status:failures.length?'FAIL':'PASS',cases:results.length,failures,
  scope:'Actual UI/i18n and DOM event fixtures only; no browser layout, model or native-clearance claim.'}));
assert.deepEqual(failures,[],'Inspector/drawer navigation regressions');
