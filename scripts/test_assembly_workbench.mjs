import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {createAssemblyIndex,createAssemblyProgress,validateAssemblyProgress,readAssemblyStageDocument,assemblyProgressStorageKey} from '../site/viewer/assembly-workbench-model.mjs';
import {createAssemblyWorkbench} from '../site/viewer/assembly-workbench.mjs';
import {assemblyPartRows,isNamedFastener} from '../site/viewer/assembly-part-review.mjs';
import {legacyAssemblyProgressStorageKey} from '../site/viewer/assembly-workbench-model.mjs';
const hash=c=>c.repeat(64),clone=v=>structuredClone(v),receipts={'model.glb':hash('a'),'assembly_manifest.json':hash('b'),'assembly_stages.json':hash('c')};
const manifest={machine_id:'test',parts:[{key:'p1',name:'M3 × 8 screw',source:{assembly_path:['Frame','Fasteners']}},{key:'p2',name:'Idler',group:'Drive'}]};
const machine={model_sha256:hash('a'),manifest_sha256:hash('b'),parts:2,manual:{sha256:hash('d'),revision:'pinned',pages:50,url:'https://example.test/manual.pdf'},stages:[{id:'prep',title:'Preparation',page_start:1,page_end:2,part_keys:[]},{id:'frame',title:'Frame',note:'Read the manual.',page_start:3,page_end:4,part_keys:['p1']},{id:'drive',title:'Drive',page_start:5,page_end:7,part_keys:['p2']}]};
const build=(m=manifest,s=machine,r=receipts)=>createAssemblyIndex({manifest:m,machine:s,receipts:r});const index=build();
assert.equal(index.owner('p2').id,'drive');assert.deepEqual(index.search('m3 screw').map(s=>s.id),['frame']);assert.deepEqual(index.search('cadre',x=>x==='Frame'?'Cadre':x).map(s=>s.id),['frame']);assert.deepEqual(index.search('unknown'),[]);
assert.throws(()=>index.stage(-1));assert.throws(()=>index.part('fake'));assert.throws(()=>index.stage('toString'));assert(Object.isFrozen(index.part('p1').path));
const bads=[s=>s.stages.push(clone(s.stages[1])),s=>s.stages[1].part_keys.push('p2'),s=>s.stages[1].part_keys=[],s=>s.stages[1].page_end=51,s=>delete s.stages[0],s=>delete s.stages[1].part_keys[0],s=>s.model_sha256=hash('e'),s=>s.parts=3];
for(const mutate of bads){const s=clone(machine);mutate(s);assert.throws(()=>build(manifest,s))}
for(const mutate of [m=>delete m.parts[0],m=>m.parts[0].name='',m=>m.parts[1].key='p1']){const m=clone(manifest);mutate(m);assert.throws(()=>build(m))}
const progress=createAssemblyProgress(index);progress.setStage('frame');progress.toggle('drive');const saved=progress.snapshot();saved.identity.machine='other';assert.equal(progress.snapshot().identity.machine,'test');
for(const mutate of [p=>p.identity.machine='other',p=>p.identity.model_sha256=hash('f'),p=>p.identity.manual_revision='new',p=>p.current_stage='unknown',p=>p.checked_stages.push('drive'),p=>delete p.checked_stages[0],p=>p.unknown=true,p=>p.identity.extra=true]){const v=progress.snapshot();mutate(v);assert.throws(()=>progress.restore(v));assert.equal(progress.snapshot().current_stage,'frame')}
assert.notEqual(assemblyProgressStorageKey(index),assemblyProgressStorageKey(build(manifest,machine,{...receipts,'assembly_stages.json':hash('e')})));
const bytes=new TextEncoder().encode(JSON.stringify({machines:{test:machine}})),receipt=await readAssemblyStageDocument({ok:true,arrayBuffer:async()=>bytes.buffer},async b=>createHash('sha256').update(Buffer.from(b)).digest('hex'));assert.equal(receipt.sha256,createHash('sha256').update(bytes).digest('hex'));assert.deepEqual(receipt.data.machines.test,machine);await assert.rejects(readAssemblyStageDocument({ok:false},()=>hash('a')));await assert.rejects(readAssemblyStageDocument({ok:true,arrayBuffer:async()=>new ArrayBuffer(2097153)},()=>hash('a')));

const doc=new TestDocument(),container=doc.createElement('div');doc.body.append(container);const legacy={};for(const key of ['select','previous','next','focus','note','manual','finish'])legacy[key]=doc.createElement(key==='select'?'select':key==='manual'?'a':'button');for(const s of index.stages){const n=doc.createElement('option');n.value=String(s.index);legacy.select.append(n)}
const memory=new Map([[assemblyProgressStorageKey(index),JSON.stringify(progress.snapshot())]]),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},downloads=[],focused=[];let ui;
const state=i=>({index:i,added:index.stage(i).part_keys.length,visible_count:i,visible_keys:index.stages.slice(0,i+1).flatMap(s=>s.part_keys),manual_text:'Manual'});
ui=createAssemblyWorkbench({container,index,legacy,storage,format:(key,values)=>key.split('.').at(-1)+' '+values.join('/'),translate:x=>x,onStage:i=>ui.update(state(i)),onFocusPart:k=>focused.push(k),download:(...args)=>downloads.push(args)});
assert.equal(ui.resumeIndex(),1);ui.activate();ui.update(state(1));const search=container.querySelector('#assemblyWorkbenchSearch');search.focus();search.value='Idler';search.dispatch('input');assert.equal(doc.activeElement,search);const result=container.querySelector('[data-stage="drive"]');assert(result);assert(!search.parentNode.contains(result),'The sticky search field must not pin its result list over later controls');result.click();assert.equal(ui.snapshot().current_stage,'drive');assert.equal(doc.activeElement,search);
const item=container.querySelector('[data-part="p2"]');item.focus();item.click();assert.equal(doc.activeElement,item,'Selecting a source item preserves the focused DOM node');assert.equal(item.getAttribute('aria-pressed'),'true');assert.deepEqual(focused,['p2']);assert.equal(ui.snapshot().current_stage,'drive');
const checkbox=container.querySelector('input');assert(checkbox);const original=ui.snapshot();const mismatch=clone(original);mismatch.identity.manual_sha256=hash('e');assert.throws(()=>ui.importProgress(mismatch));assert.deepEqual(ui.snapshot(),original);
ui.importProgress({...original,current_stage:'frame',checked_stages:['frame']});assert.equal(ui.snapshot().current_stage,'frame');assert.deepEqual(ui.snapshot().checked_stages,['frame']);assert(memory.size===1);ui.deactivate();ui.dispose();assert.equal(container.children.length,0);
console.log(JSON.stringify({passed:true,scope:'Index/checklist/DOM component fixtures, not CAD fit or browser rendering',negativeCases:bads.length+11}));

// A stage mark must never fabricate individual fastener checks. Old source-bound
// progress migrates without changing its stage or inventing checked parts.
{
 const p=createAssemblyProgress(index);p.setStage('frame');p.toggle('frame');assert.deepEqual(p.snapshot().checked_parts,[]);p.togglePart('p1');assert.deepEqual(p.snapshot().checked_parts,['p1']);p.setStage('drive');assert.deepEqual(p.snapshot().checked_parts,['p1']);
 const before=p.snapshot();for(const change of [v=>v.checked_parts.push('unknown'),v=>v.checked_parts.push('p1'),v=>delete v.checked_parts[0],v=>v.checked_parts=null,v=>v.identity.machine='other']){const v=clone(before);change(v);assert.throws(()=>p.restore(v));assert.deepEqual(p.snapshot(),before)}
 const old={schema:'assembly-workbench-progress-v1',identity:before.identity,current_stage:'frame',checked_stages:['frame']};const migrated=validateAssemblyProgress(index,old);assert.equal(migrated.schema,'assembly-workbench-progress-v2');assert.deepEqual(migrated.checked_stages,['frame']);assert.deepEqual(migrated.checked_parts,[]);assert.equal(old.schema,'assembly-workbench-progress-v1');assert.throws(()=>validateAssemblyProgress(index,{...old,checked_parts:['p1']}));
 const undo=p.clearChecks();assert.deepEqual(p.snapshot().checked_parts,[]);assert.deepEqual(p.snapshot().checked_stages,[]);p.restore(undo);assert.deepEqual(p.snapshot(),before);assert.throws(()=>p.togglePart('toString'));
 assert(isNamedFastener({name:'M3x8 BHCS (4)',role:''}));assert(isNamedFastener({name:'M2 Hex Nut',role:''}));assert(isNamedFastener({name:'M3_Washer',role:''}));assert(!isNamedFastener({name:'Nut adapter M3 screw mount',role:'base'}));assert(!isNamedFastener({name:'Anonymous purchased part',role:''}));
 const rows=assemblyPartRows({parts:()=>[{key:'a',name:'M3x8 BHCS',role:''},{key:'b',name:'M3x8 BHCS (1)',role:''},{key:'c',name:'M3 washer bracket',role:'accent'}]},0);assert.deepEqual(rows.map(r=>[r.ordinal,r.total,r.fastener]),[[1,2,true],[2,2,true],[1,1,false]]);assert.equal(rows[1].part.name,'M3x8 BHCS (1)','Exact original source label retained');
 const doc2=new TestDocument(),c=doc2.createElement('div');doc2.body.append(c);const l={};for(const k of ['select','previous','next','focus','note','manual','finish'])l[k]=doc2.createElement(k==='select'?'select':'button');for(const s of index.stages){const n=doc2.createElement('option');n.value=String(s.index);l.select.append(n)}
 const store=new Map([[legacyAssemblyProgressStorageKey(index),JSON.stringify(old)]]),focusParts=[];let u;u=createAssemblyWorkbench({container:c,index,legacy:l,storage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},format:(key,values)=>key.split('.').at(-1)+' '+values.join('/'),translate:x=>x,onStage:i=>u.update(state(i)),onFocusPart:k=>focusParts.push(k),download:()=>{}});u.activate();u.update(state(u.resumeIndex()));assert.equal(u.snapshot().current_stage,'frame');assert.equal(JSON.parse(store.get(legacyAssemblyProgressStorageKey(index))).schema,'assembly-workbench-progress-v1');assert.equal(store.size,2,'Legacy storage preserved while new v2 records use their own key');
 let review=c.querySelector('[data-part-check="p1"]');assert(review&&!review.checked);review.focus();review.checked=true;review.dispatch('change');assert.deepEqual(u.snapshot().checked_parts,['p1']);assert.equal(doc2.activeElement.dataset.partCheck,'p1');
 const find=label=>Array.from(c.querySelectorAll('button')).find(n=>n.textContent.trim()===label);find('next_part').click();assert.equal(focusParts.length,0,'Already checked part is not auto-rechecked or selected');c.querySelector('[data-part="p1"]').click();assert.equal(focusParts.at(-1),'p1');find('uncheck_part').click();assert.deepEqual(u.snapshot().checked_parts,[]);find('next_part').click();assert.equal(focusParts.at(-1),'p1');assert.deepEqual(u.snapshot().checked_parts,[],'Focus alone is not completion');
 find('remaining_filter').click();review=c.querySelector('[data-part-check="p1"]');review.focus();review.checked=true;review.dispatch('change');assert.equal(doc2.activeElement.textContent.trim(),'remaining_filter','Filtered-out checkbox keeps a useful keyboard target');assert.equal(c.querySelector('[data-part-check="p1"]'),null);
 u.update({...state(2),visible_keys:[]});assert.equal(c.querySelector('[data-part-check="p2"]').disabled,true,'Hidden source alternative cannot be checked as displayed');u.deactivate();u.dispose();assert.equal(c.children.length,0);
 console.log(JSON.stringify({passed:true,scope:'Individual source fastener records, exact-name occurrence counts, source/unknown/duplicate/sparse controls, v1 migration with preserved old storage, independent stage checks, checkbox/3D-selection focus and hidden-source UI controls.'}));
}

// Current-index search must rerender source items even without matchParts.
{
const h=n=>n.repeat(64),manifest={machine_id:'search-control',parts:[{key:'source-m2',name:'M2x6 FHCS',source:{assembly_path:['XY joint']}},{key:'source-block',name:'MGN7H carriage',source:{assembly_path:['Y rail']}}]},spec={model_sha256:h('a'),manifest_sha256:h('b'),parts:2,manual:{sha256:h('d'),revision:'pinned',pages:50,url:'https://example.test/manual.pdf'},stages:[{id:'prep',title:'Preparation',page_start:1,page_end:2,part_keys:[]},{id:'install',title:'Fit gantry',page_start:3,page_end:4,part_keys:['source-m2','source-block']}]};
const index=createAssemblyIndex({manifest,machine:spec,receipts:{'model.glb':h('a'),'assembly_manifest.json':h('b'),'assembly_stages.json':h('c')}});assert.equal(index.matchParts,undefined,'Use the current actual index API that exposed the defect');
const doc=new TestDocument(),container=doc.createElement('div');doc.body.append(container);const legacy={};for(const k of ['select','previous','next','focus','note','manual','finish'])legacy[k]=doc.createElement(k==='select'?'select':'button');for(const s of index.stages){const opt=doc.createElement('option');opt.value=String(s.index);legacy.select.append(opt)}
const state=i=>({index:i,visible_keys:i?['source-m2','source-block']:[],added:i?2:0,visible_count:i?2:0,manual_text:'Official manual'}),memory=new Map();let ui;ui=createAssemblyWorkbench({container,index,legacy,storage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},format:(key,values)=>key.split('.').at(-1),translate:x=>x,onStage:i=>ui.update(state(i)),onFocusPart:()=>{},download:()=>{}});ui.activate();ui.update(state(0));
const partsNode=()=>Array.from(container.querySelectorAll('div')).find(n=>n.className==='assembly-parts');
assert.equal(partsNode().textContent,'no_items');
const search=container.querySelector('#assemblyWorkbenchSearch');search.focus();search.value='gantry';search.dispatch('input');container.querySelector('[data-stage="install"]').click();
assert.equal(container.querySelectorAll('[data-part]').length,0);assert.equal(partsNode().textContent,'no_matching_items');assert.equal(doc.activeElement,search);const initial=ui.snapshot();
search.value='';search.dispatch('input');assert.equal(container.querySelectorAll('[data-part]').length,2);assert.equal(doc.activeElement,search);assert.deepEqual(ui.snapshot(),initial,'Filtering never fabricates progress or changes stage');
search.value='M2x6';search.dispatch('input');assert.deepEqual(Array.from(container.querySelectorAll('[data-part]')).map(n=>n.dataset.part),['source-m2']);assert.equal(doc.activeElement,search);
search.value='unmatched';search.dispatch('input');assert.equal(partsNode().textContent,'no_matching_items');search.value='';search.dispatch('input');
const find=key=>Array.from(container.querySelectorAll('button')).find(n=>n.textContent===key);find('hardware_filter').click();assert.deepEqual(Array.from(container.querySelectorAll('[data-part]')).map(n=>n.dataset.part),['source-m2']);find('hardware_filter').click();assert.equal(container.querySelectorAll('[data-part]').length,2);
find('remaining_filter').click();const screw=container.querySelector('[data-part-check="source-m2"]');screw.checked=true;screw.dispatch('change');search.focus();search.value='M2x6';search.dispatch('input');assert.equal(partsNode().textContent,'no_matching_items');search.value='';search.dispatch('input');assert.deepEqual(Array.from(container.querySelectorAll('[data-part]')).map(n=>n.dataset.part),['source-block']);assert.deepEqual(ui.snapshot().checked_parts,['source-m2']);assert.deepEqual(ui.snapshot().checked_stages,[]);
ui.update(state(0));assert.equal(partsNode().textContent,'no_items');ui.deactivate();ui.dispose();
}

// Stage review is a view of the official sequence, independent of part review.
{
 const d=new TestDocument(),c=d.createElement('div'),controls={};
 d.body.append(c);d.defaultView=d.createElement('div');
 for(const k of ['select','previous','next','focus','note','manual','finish'])controls[k]=d.createElement(k==='select'?'select':k==='manual'?'a':'button');
 for(const s of index.stages){const o=d.createElement('option');o.value=String(s.index);controls.select.append(o)}
 const initial={...progress.snapshot(),current_stage:'frame',checked_stages:['frame'],checked_parts:['p1']};
 const writes=[],requests=[];let reject=false,translated=false;
 const view=createAssemblyWorkbench({container:c,index,legacy:controls,
  storage:{getItem:k=>k===assemblyProgressStorageKey(index)?JSON.stringify(initial):null,setItem:(k,v)=>writes.push(JSON.parse(v))},
  format:(id,values)=>[id.split('.').at(-1),...values].join(' '),
  translate:t=>translated&&t==='Drive'?'Antrieb':t,
  onStage:i=>{requests.push(i);if(reject)return false;view.update(state(i))}
 });
 view.activate();view.update(state(view.resumeIndex()));
 const filter=c.querySelector('#assemblyStageProgress').parentNode.querySelector('button');
 const list=c.querySelector('#assemblyStageResults'),ids=()=>Array.from(list.children,n=>n.dataset.stage);
 const matches=c.querySelector('#assemblySearchCount');
 const shortcut=c.querySelectorAll('button').find(n=>n.className==='assembly-stage-next-unchecked');
 assert(shortcut.hidden&&shortcut.disabled);
 const search=c.querySelector('#assemblyWorkbenchSearch'),query=q=>{search.value=q;search.dispatch('input')};
 const mark=c.querySelectorAll('input').find(n=>n.type==='checkbox'&&!n.dataset.partCheck);
 const button=label=>c.querySelectorAll('button').find(n=>n.textContent===label);
 assert.equal(filter.getAttribute('aria-pressed'),'false');assert.equal(filter.textContent,'remaining_filter (2)');
 assert.equal(c.querySelector('#assemblyStageProgress').textContent,'progress 1 3');
 assert(list.hidden);assert(!search.parentNode.contains(list));
 const heading=c.querySelector('#'+mark.getAttribute('aria-describedby'));
 assert(heading.contains(c.querySelector('h2')));assert(heading.parentNode.contains(mark));
 filter.focus();filter.click();assert.equal(d.activeElement,filter);assert.equal(filter.getAttribute('aria-pressed'),'true');
 assert.deepEqual(ids(),['prep','drive']);assert.equal(list.children[1].textContent,'03  Drive');
 assert.equal(c.querySelector('h2').textContent,'Frame');assert(mark.checked);
 assert.equal(controls.note.textContent,'Read the manual.');assert.equal(controls.manual.textContent,'Manual');
 assert.deepEqual(controls.select.options.map(o=>o.value),['0','1','2']);
 assert(c.querySelector('[data-part-check="p1"]').checked);
 button('remaining_filter').click();assert.equal(c.querySelector('[data-part-check="p1"]'),null);
 assert.deepEqual(ids(),['prep','drive']);assert.deepEqual(view.snapshot(),initial);
 const oldResult=list.firstChild;
 search.focus();query('M3');assert(list.hidden);assert.equal(matches.textContent,'no_results');
 assert(shortcut.hidden&&shortcut.disabled);oldResult.click();shortcut.click();
 filter.click();assert.deepEqual(ids(),['frame']);assert.equal(list.firstChild.dataset.checked,'true');
 assert(shortcut.hidden&&shortcut.disabled);
 filter.click();translated=true;d.defaultView.dispatch('rig-language-change');query('Antrieb');
 assert.deepEqual(ids(),['drive']);assert.equal(matches.textContent,'results 1');
 assert.equal(shortcut.textContent,'Next stage (remaining_filter) · 03  Antrieb');
 assert.equal(filter.textContent,'remaining_filter (2)');assert.equal(d.activeElement,search);
 assert.deepEqual(requests,[]);assert.deepEqual(writes,[initial],'Search and both filters must not write progress');
 list.firstChild.focus();reject=true;list.firstChild.click();assert.deepEqual(view.snapshot(),initial);assert.deepEqual(writes,[initial]);
 assert.equal(d.activeElement,list.firstChild);
 reject=false;list.firstChild.click();assert.deepEqual(requests,[2,2]);assert.equal(search.value,'Antrieb');
 assert.equal(d.activeElement,c.querySelector('h2'));
 assert(shortcut.hidden&&shortcut.disabled,'Do not offer the current stage as its own next match');
 assert.equal(list.firstChild.getAttribute('aria-current'),'true');assert.equal(c.querySelector('h2').textContent,'Antrieb');
 assert.deepEqual(writes.at(-1),{...initial,current_stage:'drive'});
 query('');mark.focus();mark.checked=true;mark.dispatch('change');
 assert.equal(d.activeElement,mark);assert.deepEqual(ids(),['prep']);assert.equal(filter.textContent,'remaining_filter (1)');
 assert.deepEqual(view.snapshot().checked_parts,['p1']);assert.equal(c.querySelector('h2').textContent,'Antrieb');
 assert.match(shortcut.textContent,/01  Preparation$/);
 list.firstChild.click();assert.equal(requests.at(-1),0);assert.equal(mark.checked,false);
 mark.checked=true;mark.dispatch('change');assert(list.hidden);assert.equal(filter.textContent,'remaining_filter (0)');
 assert.equal(c.querySelector('#assemblyStageProgress').textContent,'progress 3 3');
 assert.equal(filter.disabled,false,'The active filter can still be turned off when every stage is checked');
 assert(shortcut.hidden&&shortcut.disabled);
 button('clear').click();assert.deepEqual(ids(),['prep','frame','drive']);
 button('undo').click();assert(list.hidden);assert.deepEqual(view.snapshot().checked_parts,['p1']);
 filter.click();assert(filter.disabled);view.importProgress(initial);assert(!filter.disabled);
 filter.click();assert.deepEqual(ids(),['prep','drive']);assert.deepEqual(view.snapshot(),initial);

 // Resuming at Frame, the only match precedes it. Drive must not win just because it comes next.
 const start=requests.length,before=writes.length,shown=[];
 heading.parentNode.scrollIntoView=()=>shown.push(view.snapshot().current_stage);
 query('prep');assert.deepEqual(ids(),['prep']);assert.match(shortcut.textContent,/01  Preparation$/);
 assert(!shortcut.hidden&&!shortcut.disabled);
 reject=true;shortcut.focus();shortcut.click();
 assert.equal(d.activeElement,shortcut);assert.deepEqual(shown,[]);assert.deepEqual(view.snapshot(),initial);assert.equal(writes.length,before);
 reject=false;shortcut.click();
 assert.equal(d.activeElement,c.querySelector('h2'));assert.deepEqual(shown,['prep']);assert.equal(search.value,'prep');
 assert.deepEqual(writes.at(-1),{...initial,current_stage:'prep'});assert(shortcut.hidden&&shortcut.disabled);
 mark.focus();mark.checked=true;mark.dispatch('change');
 assert.equal(d.activeElement,mark);assert.deepEqual(shown,['prep','prep']);assert.equal(heading.querySelector('h2').textContent,'Preparation');
 assert(list.hidden&&shortcut.hidden&&shortcut.disabled);assert.equal(matches.textContent,'no_results');assert.equal(filter.textContent,'remaining_filter (1)');
 mark.dispatch('change');shortcut.click();
 assert.deepEqual(requests.slice(start),[0,0]);assert.equal(writes.length,before+2);
 assert.deepEqual(view.snapshot(),{...initial,current_stage:'prep',checked_stages:['prep','frame']});
 mark.checked=false;mark.dispatch('change');assert.deepEqual(ids(),['prep']);assert(shortcut.hidden);
 query('i');assert.deepEqual(ids(),['prep','drive']);assert.match(shortcut.textContent,/03  Antrieb$/);
 shortcut.focus();shortcut.click();assert.deepEqual(view.snapshot(),{...initial,current_stage:'drive'});assert.equal(mark.checked,false);
 const revealed=[];list.firstChild.scrollIntoView=()=>revealed.push(list.firstChild.dataset.stage);
 assert.match(shortcut.textContent,/01  Preparation$/);shortcut.focus();shortcut.click();
 assert.deepEqual(revealed,['prep']);assert.equal(search.value,'i');
 assert.deepEqual(requests.slice(start),[0,0,2,0]);assert.equal(list.firstChild.getAttribute('aria-current'),'true');
 assert.deepEqual(view.snapshot(),{...initial,current_stage:'prep'});assert.equal(d.activeElement,c.querySelector('h2'));
 view.deactivate();const count=requests.length;list.firstChild.click();assert.equal(requests.length,count);
 const savedCount=writes.length;shortcut.click();mark.checked=true;mark.dispatch('change');
 assert.equal(requests.length,count);assert.equal(writes.length,savedCount);assert.deepEqual(view.snapshot(),{...initial,current_stage:'prep'});view.dispose();
}

// The optional display mode is independent of assembly progress and filters.
{
 const d=new TestDocument(),c=d.createElement('div');d.body.append(c);const l={};for(const k of ['select','previous','next','focus','note','manual','finish'])l[k]=d.createElement(k==='select'?'select':'button');for(const s of index.stages){const o=d.createElement('option');o.value=String(s.index);l.select.append(o)}
 const calls=[];let u;u=createAssemblyWorkbench({container:c,index,legacy:l,format:k=>k.split('.').at(-1),translate:x=>x,onStage:i=>u.update(state(i)),onFocusPart:()=>{},onEmphasis:v=>calls.push(v),download:()=>{}});u.activate();u.update(state(1));const before=u.snapshot(),toggle=Array.from(c.querySelectorAll('button')).find(n=>n.textContent==='dim_earlier');assert(toggle);assert.equal(toggle.getAttribute('aria-pressed'),'false');toggle.click();assert.deepEqual(calls.at(-1),{enabled:true,currentKeys:['p1']});assert.equal(toggle.getAttribute('aria-pressed'),'true');assert.deepEqual(u.snapshot(),before);
 u.update(state(2));assert.deepEqual(calls.at(-1),{enabled:true,currentKeys:['p2']});u.update({...state(2),preview:true});assert.equal(calls.at(-1).enabled,false,'Complete comparison retains full source colors');assert.equal(toggle.disabled,true);assert.equal(toggle.getAttribute('aria-pressed'),'false');u.update(state(2));assert.equal(calls.at(-1).enabled,true);assert.equal(toggle.disabled,false);assert.equal(toggle.getAttribute('aria-pressed'),'true');u.deactivate();assert.deepEqual(calls.at(-1),{enabled:false,currentKeys:[]});u.dispose();
}

// V0 source PTFE liner names must stay selectable without appearing in the
// hardware-only filter. Filtering must not discard their individual checks.
{
 const parts=[{key:'liner-upper',name:'PTFE Tube Insert',source:{assembly_path:['1515 Spool Holder','Hardware']}},{key:'liner-lower',name:'PTFE_Tube_Insert (2)',source:{assembly_path:['1515 Spool Holder','Hardware']}},{key:'mount-screw',name:'M3x12 BHCS (2)',source:{assembly_path:['1515 Spool Holder','Screws']}}];
 const source={...manifest,machine_id:'liner-source',parts},spec={...machine,parts:3,stages:[{id:'spool',title:'Spool holder',page_start:20,page_end:20,part_keys:parts.map(p=>p.key)}]},ix=build(source,spec),r=assemblyPartRows(ix,0);
 assert.deepEqual(r.map(x=>[x.key,x.fastener]),[['liner-upper',false],['liner-lower',false],['mount-screw',true]]);assert.equal(r[1].part.name,'PTFE_Tube_Insert (2)');
 for(const name of ['Heatset Insert','M2 Hex Nut','M3_Washer'])assert(isNamedFastener({name,role:''}));for(const role of ['base','accent'])assert(!isNamedFastener({name:'Nut Adapter M3 screw mount',role}));
 const doc=new TestDocument(),c=doc.createElement('div');doc.body.append(c);const legacy={};for(const k of ['select','previous','next','focus','note','manual','finish'])legacy[k]=doc.createElement(k==='select'?'select':'button');const opt=doc.createElement('option');opt.value='0';legacy.select.append(opt);
 let ui;ui=createAssemblyWorkbench({container:c,index:ix,legacy,format:k=>k.split('.').at(-1),translate:x=>x,onStage:()=>{},onFocusPart:()=>{},download:()=>{}});ui.activate();ui.update({index:0,added:3,visible_count:3,visible_keys:parts.map(p=>p.key),manual_text:'Official manual'});
 const box=c.querySelector('[data-part-check="liner-upper"]');box.checked=true;box.dispatch('change');const saved=ui.snapshot();assert.deepEqual(saved.checked_parts,['liner-upper']);
 const filter=Array.from(c.querySelectorAll('button')).find(n=>n.textContent==='hardware_filter');filter.click();assert.deepEqual(Array.from(c.querySelectorAll('[data-part]')).map(n=>n.dataset.part),['mount-screw']);assert.deepEqual(ui.snapshot(),saved);
 filter.click();assert.equal(c.querySelector('[data-part-check="liner-upper"]').checked,true);assert.equal(c.querySelectorAll('[data-part]').length,3);assert.deepEqual(ui.snapshot(),saved);ui.deactivate();ui.dispose();
}
