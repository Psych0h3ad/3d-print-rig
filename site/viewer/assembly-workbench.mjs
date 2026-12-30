import {createAssemblyProgress,assemblyProgressStorageKey,legacyAssemblyProgressStorageKey,validateAssemblyProgress} from './assembly-workbench-model.mjs?v=818f5a0b4bebe7ba6256';
import {assemblyWorkbenchMessages as messages} from './assembly-workbench-messages.mjs?v=b2977f809b5ffa41e95b';

import {assemblyPartRows} from './assembly-part-review.mjs?v=c2d5e0177d33e1d95d0e';
import {assemblyProgressNeedsMigration,previousAssemblyProgressStorageKeys} from './assembly-progress-migrations.mjs?v=3178d4b6dafb4ce25c77';

// Keep source names, keys and occurrence numbers intact. Only the search text
// folds full-width characters and common metric screw spellings (M3 × 8, M3x8).
const partSearchText=value=>value.normalize('NFKC').toLowerCase()
 .replace(/(\d),(?=\d)/g,'$1.')
 .replace(/(\d)\s*[x×х*]\s*(?=\d)/g,'$1x');
const partPageSize=40;

// UI state describes the reader's checklist, never a mechanical validation.
// Native visibility and camera changes stay with the viewer's stage controller.
export function createAssemblyWorkbench({container,index,legacy,bannerHost,onStage,onFocusPart,onReveal,onEmphasis,format,translate,storage,download}={}){
 const doc=container.ownerDocument,win=doc.defaultView,root=doc.createElement('section');root.className='assembly-workbench';root.setAttribute('data-i18n','off');
 const oldStageLabel=container.querySelector('label[for="assemblyStage"]');if(oldStageLabel)oldStageLabel.hidden=true;
 const listeners=[],listen=(n,event,fn)=>{n.addEventListener(event,fn);listeners.push(()=>n.removeEventListener(event,fn))};
 const element=(tag,cls,parent=root)=>{const n=doc.createElement(tag);if(cls)n.className=cls;parent.append(n);return n};
 const bindings=[],msg=(n,key,values=[])=>{bindings.push({n,key,values});return n},button=(key,fn,parent=root)=>{const n=msg(element('button','',parent),key);n.type='button';listen(n,'click',fn);return n};
 const say=(key,values=[])=>format(messages[key],values),key=assemblyProgressStorageKey(index);let sessionOnly=false,notice='',progress=createAssemblyProgress(index),resumed=false,manualUpdated=false,active=false,state=null,selected=null,undo=null,resultSignature='',hardwareOnly=false,remainingOnly=false;
 try{const saved=[key,legacyAssemblyProgressStorageKey(index),...previousAssemblyProgressStorageKeys(index)].map(k=>storage?.getItem(k)).find(Boolean);if(saved){const value=JSON.parse(saved);progress=createAssemblyProgress(index,value);manualUpdated=assemblyProgressNeedsMigration(index,value.identity);resumed=true}}catch{sessionOnly=true}
 const heading=element('div','assembly-workbench-heading'),number=element('span','assembly-stage-number',heading),title=element('h2','',heading);
 title.tabIndex=-1;
 const meter=element('progress','assembly-progress');meter.max=index.stages.length;
 const summary=element('div','assembly-progress-summary'),progressText=element('span','',summary),checkLabel=element('label','assembly-check'),check=element('input','',checkLabel);check.type='checkbox';const checkText=msg(element('span','',checkLabel),'mark_done');
 const stageReview=element('div','assembly-stage-review');stageReview.append(heading,checkLabel);
 heading.id='assemblyCurrentStage';check.setAttribute('aria-describedby',heading.id);
 let uncheckedStagesOnly=false,nextUncheckedStage=null;
 const nextUnchecked=element('button','assembly-stage-next-unchecked');nextUnchecked.type='button';
 listen(nextUnchecked,'click',()=>{if(nextUncheckedStage)openResult(nextUncheckedStage,nextUnchecked)});
 const stageFilter=element('button','assembly-stage-filter',summary);
 stageFilter.type='button';progressText.id='assemblyStageProgress';
 stageFilter.setAttribute('aria-describedby',progressText.id);
 listen(stageFilter,'click',()=>{
  if(!active)return;
  uncheckedStagesOnly=!uncheckedStagesOnly;
  renderResults();
 });
 const nav=element('div','assembly-stage-nav');nav.append(legacy.previous,legacy.next,legacy.focus);
 let dimEarlier=false;
 const display=element('div','assembly-display-options'),dim=button('dim_earlier',()=>{dimEarlier=!dimEarlier;refreshEmphasis()},display),displayHint=element('p','assembly-display-hint',display);
 display.hidden=typeof onEmphasis!=='function';
 root.append(legacy.note,legacy.manual);
 const sourceCount=element('p','assembly-source-count');
 const searchLabel=msg(element('label','assembly-search-label'),'search'),search=element('input','assembly-search');search.id='assemblyWorkbenchSearch';searchLabel.setAttribute('for',search.id);search.type='search';search.autocomplete='off';
 const results=element('div','assembly-stage-results'),resultCount=element('p','assembly-search-count');
 results.id='assemblyStageResults';results.setAttribute('role','group');
 stageFilter.setAttribute('aria-controls',results.id);resultCount.id='assemblySearchCount';resultCount.setAttribute('aria-live','polite');
 const outline=element('details','assembly-outline'),outlineLabel=msg(element('summary','',outline),'all_steps',[index.stages.length]);outline.append(legacy.select);
 const partTitle=msg(element('h3'),'items'),partSummary=element('p','assembly-part-summary');
 let stageRows=[],filteredParts=[],pendingParts=[],lastReviewed=null,partQuery='',composing=false;
 let partStart=0,partEnd=partPageSize;
 const partSearchRegion=element('div','assembly-part-search');
 const partSearchHeading=element('div','assembly-part-search-heading',partSearchRegion);
 const partLabel=msg(element('label','assembly-search-label',partSearchHeading),'part_search');
 const partCount=element('span','assembly-part-count',partSearchHeading);
 partCount.id='assemblyPartSearchCount';partCount.setAttribute('aria-live','polite');partCount.setAttribute('aria-atomic','true');
 const partSearch=element('input','assembly-search',partSearchRegion);
 partSearch.id='assemblyPartSearch';partSearch.type='search';partSearch.autocomplete='off';partSearch.spellcheck=false;
 partLabel.setAttribute('for',partSearch.id);partSearch.setAttribute('aria-describedby',partCount.id);
 const clearSearch=button('part_search_clear',clearPartSearch,partSearchRegion);
 partSearchRegion.hidden=true;
 clearSearch.setAttribute('aria-controls',partSearch.id);
 const partTools=element('div','assembly-part-tools');
 const hardware=button('hardware_filter',()=>{if(active){hardwareOnly=!hardwareOnly;resetPartList()}},partTools);
 const remaining=button('remaining_filter',()=>{if(active){remainingOnly=!remainingOnly;resetPartList()}},partTools);
 const nextPart=button('next_part',()=>{
  if(!active||!pendingParts.length)return;
  // A just-checked part can have disappeared from the results.
  const start=stageRows.findIndex(r=>r.key===(lastReviewed??selected));
  const pending=new Set(pendingParts);
  const row=stageRows.find((r,i)=>i>start&&pending.has(r))??pendingParts[0];
  select(row.key,{reveal:true});onFocusPart(row.key);
 },partTools);
 const locate=element('button','assembly-part-locate',partTools);locate.type='button';locate.hidden=true;
 listen(locate,'click',()=>{if(active&&!locate.hidden)showSelectedPart(true)});
 const partNote=msg(element('p','assembly-part-note'),'part_note'),list=element('div','assembly-part-list');
 const pages=element('div','assembly-part-pages',list);pages.hidden=true;
 const previousPage=element('button','assembly-part-previous',pages),range=element('select','',pages),nextPage=element('button','assembly-part-next',pages);
 previousPage.type=nextPage.type='button';range.id='assemblyPartRange';
 listen(previousPage,'click',()=>openPartPage(partStart-partPageSize,previousPage));
 listen(nextPage,'click',()=>openPartPage(partEnd,nextPage));
 listen(range,'change',()=>openPartPage(Number(range.value),range));
 const items=element('div','assembly-parts',list);
 items.id='assemblyPartResults';
 const more=button('more',()=>{
  if(!active||more.hidden)return;
  const start=partEnd-partStart,focused=doc.activeElement===more;
  partEnd+=partPageSize;renderParts();
  if(focused)focusPartRow(start);
 },list);
 for(const control of [partSearch,hardware,remaining,nextPart,locate,previousPage,range,nextPage,more])control.setAttribute('aria-controls',items.id);
 const selection=element('section','assembly-selection'),selectionTitle=msg(element('h3','',selection),'selected'),selectedName=element('p','assembly-part-name',selection),selectedPath=element('p','assembly-part-path',selection),jump=button('part_step',()=>{if(selected)openPartStage(index.owner(selected).index)},selection),focus=button('focus_part',()=>{if(selected)onFocusPart(selected)},selection);selection.hidden=true;const partCheck=button('check_part',()=>{if(active&&selected){lastReviewed=selected;progress.togglePart(selected);undo=null;notice='';persist();refresh()}},selection);
 const related=element('label','assembly-related-stage',selection),relatedLabel=msg(element('span','',related),'related_stages'),relatedSelect=element('select','',related);related.hidden=true;listen(relatedSelect,'change',()=>{if(active&&selected)openPartStage(index.stage(relatedSelect.value).index)});
 const hint=msg(element('p','assembly-pick-hint'),'pick_hint');
 const actions=element('details','assembly-progress-actions'),actionsLabel=msg(element('summary','',actions),'progress',[0,index.stages.length]),actionRow=element('div','assembly-action-row',actions);
 const save=button('save',()=>download(`${index.identity.machine}-assembly-progress.json`,JSON.stringify(progress.snapshot(),null,2)+'\n'),actionRow),load=button('load',()=>file.click(),actionRow),file=element('input','',actions);file.type='file';file.accept='.json,application/json';file.hidden=true;
 const clear=button('clear',()=>{const snapshot=progress.snapshot();if(!snapshot.checked_stages.length&&!snapshot.checked_parts.length)return;lastReviewed=null;undo=progress.clearChecks();notice='clear_note';persist();refresh()},actions),undoButton=button('undo',()=>{if(undo){progress.restore({...undo,current_stage:progress.snapshot().current_stage});undo=null;notice='';persist();refresh()}},actions);
 const storageNote=element('p','assembly-storage-note',actions),status=element('p','assembly-progress-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(legacy.finish);container.append(root);
 const searchRegion=element('div','assembly-search-region');searchRegion.append(searchLabel,search);
 root.replaceChildren(searchRegion,meter,summary,resultCount,results,stageReview,nextUnchecked,nav,display,legacy.note,legacy.manual,sourceCount,selection,partTitle,partSummary,partSearchRegion,partTools,partNote,list,hint,outline,actions,status,legacy.finish);
 const banner=doc.createElement('div');banner.className='assembly-active-banner';banner.setAttribute('data-i18n','off');banner.hidden=true;const bannerText=element('span','',banner),reveal=button('view',()=>onReveal?.(),banner),exit=element('button','',banner);exit.type='button';listen(exit,'click',()=>legacy.finish.click());bannerHost?.append(banner);
 function persist(){try{if(!storage)sessionOnly=true;else storage.setItem(key,JSON.stringify(progress.snapshot()))}catch{sessionOnly=true}}
 function refreshEmphasis(){const preview=Boolean(state?.preview);dim.disabled=preview;dim.setAttribute('aria-pressed',String(dimEarlier&&!preview));displayHint.hidden=!dimEarlier||preview;displayHint.textContent=say('dim_hint');if(active&&state)onEmphasis?.({enabled:dimEarlier&&!preview,currentKeys:stageRows.map(r=>r.key)});}
 const stageText=s=>`${String(s.index+1).padStart(2,'0')}  ${translate(s.title)}`;
 function openResult(s,source){
  if(!active)return;
  const focused=doc.activeElement===source;
  if(onStage(s.index)===false||!active||!uncheckedStagesOnly||state?.index!==s.index)return;
  // The shortcut can disappear during update. Tab from the heading to this stage's checkbox.
  if(focused)title.focus?.({preventScroll:true});
  if(source===nextUnchecked)results.querySelector('[aria-current="true"]')?.scrollIntoView?.({block:'nearest',container:'nearest'});
  stageReview.scrollIntoView?.({block:'nearest'});
 }
 function renderResults(saved=progress.snapshot()){
  const query=search.value.trim(),checked=new Set(saved.checked_stages),left=index.stages.length-checked.size;
  // The badge covers the whole guide. Search only narrows the list below it.
  stageFilter.textContent=`${say('remaining_filter')} (${left})`;
  stageFilter.setAttribute('aria-pressed',String(uncheckedStagesOnly));
  stageFilter.disabled=!active||(!uncheckedStagesOnly&&!left);
  const matches=query?index.search(query,translate):uncheckedStagesOnly?index.stages:[];
  const found=uncheckedStagesOnly?matches.filter(s=>!checked.has(s.id)):matches;
  // Follow the filtered sequence, wrapping once without revisiting the current stage.
  const current=index.stage(saved.current_stage).index;
  nextUncheckedStage=uncheckedStagesOnly?(found.find(s=>s.index>current)??found.find(s=>s.index<current)):null;
  nextUnchecked.hidden=!nextUncheckedStage;nextUnchecked.disabled=!active||!nextUncheckedStage;
  nextUnchecked.textContent=nextUncheckedStage?`${translate('Next stage')} (${say('remaining_filter')}) · ${stageText(nextUncheckedStage)}`:'';
  const signature=found.map(s=>s.index).join('|');
  if(signature!==resultSignature){
   results.replaceChildren(...found.map(s=>{
    const n=doc.createElement('button');n.type='button';n.dataset.stage=s.id;
    n.addEventListener('click',()=>{if(results.contains(n))openResult(s,n)});
    return n;
   }));
   resultSignature=signature;
  }
  for(const n of results.children){
   const s=index.stage(n.dataset.stage);
   n.textContent=stageText(s);
   n.setAttribute('aria-current',String(s.id===saved.current_stage));n.dataset.checked=String(checked.has(s.id));
  }
  results.hidden=!found.length;
  resultCount.hidden=!query;
  const countText=query?(found.length?say('results',[found.length]):say('no_results')):'';
  if(resultCount.textContent!==countText)resultCount.textContent=countText;
 }
 // The window is relative to the filtered sequence. Only "more" extends it.
 function setPartPage(position){
  partStart=Math.floor(position/partPageSize)*partPageSize;
  partEnd=partStart+partPageSize;
 }
 function resetPartList(){lastReviewed=null;setPartPage(0);renderParts()}
 function applyPartSearch(){
  if(!active||composing||partQuery===partSearch.value)return;
  partQuery=partSearch.value;resetPartList();
 }
 function clearPartSearch(){
  if(!active||composing)return;
  partSearch.value='';applyPartSearch();partSearch.focus();
 }
 function focusPartRow(position){
  const row=items.children[position],box=row?.querySelector('[data-part-check]');
  if(box)(box.disabled?row.querySelector('[data-part]'):box).focus();
 }
 function openPartPage(position,source){
  if(!active||pages.hidden||source.disabled||!Number.isInteger(position)||position<0||position>=filteredParts.length)return;
  const focused=doc.activeElement===source;
  setPartPage(position);renderParts({restoreFocus:false});
  // Keep the control usable for repeated jumps until it reaches an edge.
  if(focused&&source.disabled)focusPartRow(0);
  items.firstChild?.scrollIntoView?.({block:'nearest'});
 }
 function renderPartPages(){
  const total=filteredParts.length;
  more.hidden=total<=partEnd;more.textContent=say('more',[Math.max(0,total-partEnd)]);
  pages.hidden=total<=partPageSize;
  if(pages.hidden){range.replaceChildren();return}
  const label=translate('Parts list');
  const span=(start,end=start+partPageSize)=>start+1===total?String(total):`${start+1}–${Math.min(end,total)}`;
  for(const [button,start] of [[previousPage,partStart-partPageSize],[nextPage,partEnd]]){
   button.disabled=start<0||start>=total;
   button.title=button.disabled?label:`${label} ${span(start)}`;
   button.setAttribute('aria-label',button.title);
  }
  range.setAttribute('aria-label',label);
  range.replaceChildren();
  function option(value,text){
   const n=element('option','',range);n.value=value;n.textContent=`${text} / ${total}`;
   return n;
  }
  // Still offer every individual page when several have been appended.
  const expanded=Math.min(partEnd,total)>partStart+partPageSize;
  if(expanded)option('expanded',span(partStart,partEnd)).disabled=true;
  for(let start=0;start<total;start+=partPageSize)option(String(start),span(start));
  range.value=expanded?'expanded':String(partStart);
 }
 function renderParts({restoreFocus=true}={}){
  if(!state)return;
  const current=restoreFocus&&items.contains(doc.activeElement)?doc.activeElement.dataset:null;
  const focused=current?.partCheck;
  const position=focused?Array.from(items.querySelectorAll('[data-part-check]')).indexOf(doc.activeElement):-1;
  const visible=new Set(state.visible_keys),checked=new Set(progress.snapshot().checked_parts);
  const shown=stageRows.filter(r=>visible.has(r.key));
  const tokens=partSearchText(partQuery).split(/\s+/).filter(Boolean);
  // Filter the complete source sequence before paging so repeated parts keep
  // their original ordinal, and "next" can reach matches beyond the first page.
  filteredParts=stageRows.filter(r=>(!hardwareOnly||r.fastener)&&(!remainingOnly||!checked.has(r.key))&&tokens.every(t=>r.searchText.includes(t)));
  const lostPage=partStart>0&&partStart>=filteredParts.length;
  if(lostPage)setPartPage(Math.max(0,filteredParts.length-1));
  pendingParts=filteredParts.filter(r=>visible.has(r.key)&&!checked.has(r.key));
  partSummary.textContent=say('part_progress',[shown.filter(r=>checked.has(r.key)).length,shown.length,shown.filter(r=>r.fastener).length]);
  partSearchRegion.hidden=!stageRows.length;
  clearSearch.disabled=!partQuery;
  const countText=tokens.length||hardwareOnly||remainingOnly?say('part_results',[filteredParts.length,stageRows.length]):'';
  if(partCount.textContent!==countText)partCount.textContent=countText;
  hardware.setAttribute('aria-pressed',String(hardwareOnly));remaining.setAttribute('aria-pressed',String(remainingOnly));
  nextPart.disabled=!pendingParts.length;
  items.replaceChildren();
  if(!filteredParts.length){const p=doc.createElement('p');p.textContent=say(stageRows.length?'no_matching_items':'no_items');items.append(p)}
  for(const r of filteredParts.slice(partStart,partEnd)){
   const p=r.part,row=element('div','assembly-part-row',items),review=element('input','',row);
   review.type='checkbox';review.dataset.partCheck=p.key;review.checked=checked.has(p.key);review.disabled=!visible.has(p.key);
   review.setAttribute('aria-label',say('part_check_label',[p.name,p.key]));
   review.addEventListener('change',()=>{
    if(!active||review.disabled||!items.contains(review))return;
    lastReviewed=p.key;progress.togglePart(p.key);undo=null;notice='';persist();refresh();
   });
   const n=element('button','',row);n.type='button';n.dataset.part=p.key;n.setAttribute('data-i18n','off');
   n.setAttribute('aria-pressed',String(selected===p.key));n.textContent=p.name;
   element('span','assembly-part-ordinal',n).textContent=say('source_quantity',[r.ordinal,r.total]);
   const stored=state.stored_keys?.includes(p.key);
   element('small','',n).textContent=visible.has(p.key)?p.key:p.key+' · '+say(stored?'stored':'not_displayed');
   row.dataset.stored=String(Boolean(stored));
   n.addEventListener('click',()=>{
    if(!active||!items.contains(n))return;
    select(p.key);if(visible.has(p.key))onFocusPart(p.key);
   });
   if(state.part_notes?.[p.key])element('p','assembly-part-source-note',row).textContent=translate(state.part_notes[p.key]);
  }
  renderPartPages();
  locate.hidden=!selected||!filteredParts.some(r=>r.key===selected);
  if(position>=0){
   const boxes=Array.from(items.querySelectorAll('[data-part-check]'));
   const target=boxes.find(n=>n.dataset.partCheck===focused&&!n.disabled);
   // A checked row can disappear under "remaining". Keep the next box within reach.
   const next=remainingOnly&&checked.has(focused)&&(lostPage?boxes.reverse():boxes.slice(position)).find(n=>!n.disabled);
   (target||next||remaining).focus();
  }else if(current?.part){
   const target=Array.from(items.querySelectorAll('[data-part]')).find(n=>n.dataset.part===current.part);
   (target||remaining).focus();
  }
 }
 function renderSelection(){selection.hidden=!selected;if(!selected)return;const p=index.part(selected),s=index.owner(selected);selectedName.textContent=p.name;selectedPath.textContent=[p.path.join(' / '),p.key].filter(Boolean).join(' · ');jump.textContent=say('part_step',[s.index+1]);focus.disabled=!state?.visible_keys.includes(selected);const done=progress.snapshot().checked_parts.includes(selected);partCheck.textContent=say(done?'uncheck_part':'check_part');partCheck.setAttribute('aria-pressed',String(done));partCheck.disabled=focus.disabled;
  locate.textContent=translate('Selected');locate.title=[translate('Parts list'),locate.textContent,p.name,p.key].join(' · ');
  locate.setAttribute('aria-label',locate.title);
  const operations=index.operations?.(selected)||[s];related.hidden=operations.length<2;jump.hidden=operations.length>1;relatedSelect.setAttribute('aria-label',say('related_stages'));relatedSelect.disabled=!active;
  relatedSelect.replaceChildren(...operations.map(stage=>{const option=doc.createElement('option');option.value=stage.id;option.textContent=String(stage.index+1).padStart(2,'0')+' '+translate(stage.title);return option}));relatedSelect.value=operations.some(stage=>stage.index===state?.index)?index.stage(state.index).id:s.id;
 }
 function refresh(){
  for(const b of bindings)b.n.textContent=say(b.key,b.values);const saved=progress.snapshot(),s=index.stage(saved.current_stage);
  partTitle.textContent=s.operation_part_keys?translate('Parts used in this step'):say('items');
  number.textContent=say('current_step',[s.index+1,index.stages.length]);title.textContent=translate(s.title);check.checked=saved.checked_stages.includes(s.id);meter.value=saved.checked_stages.length;meter.setAttribute('aria-label',say('progress',[meter.value,index.stages.length]));progressText.textContent=say('progress',[saved.checked_stages.length,index.stages.length]);actionsLabel.textContent=progressText.textContent;
  partSearch.placeholder=say('part_search_hint');
  search.placeholder=say('search_hint');results.setAttribute('aria-label',say('search'));storageNote.textContent=say(sessionOnly?'session_only':'local');status.textContent=notice?say(notice):'';undoButton.hidden=!undo;
  bannerText.textContent=say('active',[s.index+1,index.stages.length]);
  exit.textContent=translate('閉じる');exit.title=translate('Return to previous configuration');
  for(const n of legacy.select.options)n.textContent=translate(index.stage(Number(n.value)).title);
  for(const [n,raw]of [[legacy.previous,'Previous stage'],[legacy.next,'Next stage'],[legacy.focus,'Focus added parts'],[legacy.finish,'Return to previous configuration']])n.textContent=translate(n===legacy.focus&&state?.focus_text?state.focus_text:raw);
  if(state){legacy.note.textContent=[state.manual_note||s.note,...(state.presentation_notes||[state.presentation_note])].filter(Boolean).map(translate).join(' ');legacy.manual.textContent=translate(state.manual_text);sourceCount.textContent=say('counts',[state.added,state.visible_count])}
  renderResults(saved);renderParts();renderSelection();refreshEmphasis();
 }
 function showSelectedPart(focusRow=false){
  const position=filteredParts.findIndex(r=>r.key===selected);
  locate.hidden=position<0;
  if(position<0)return false;
  const changePage=position<partStart||position>=partEnd;
  const oldFocus=changePage&&items.contains(doc.activeElement)?doc.activeElement.dataset:null;
  if(changePage){setPartPage(position);renderParts({restoreFocus:false})}
  const offset=position-partStart;
  const target=items.children[offset].querySelector('[data-part]');
  if(focusRow||oldFocus?.partCheck)focusPartRow(offset);
  else if(oldFocus?.part)target.focus();
  target.scrollIntoView?.({block:'nearest'});
  return true;
 }
 function select(part,{reveal=false}={}){
  if(!active)return;
  index.part(part);lastReviewed=null;selected=part;renderSelection();
  for(const n of items.querySelectorAll('[data-part]'))n.setAttribute('aria-pressed',String(n.dataset.part===part));
  if(reveal)onReveal?.();
  // An earlier stage or an excluded part still has its own selection details.
  if(!showSelectedPart()&&reveal)selection.scrollIntoView?.({block:'nearest'});
 }
 function openPartStage(stage){
  if(!active||!selected)return;
  const part=selected;
  if(onStage(stage)!==false&&state?.index===stage)select(part);
 }
 function importProgress(value){if(!active)throw Error('Inactive assembly view');const checked=validateAssemblyProgress(index,value),updated=assemblyProgressNeedsMigration(index,value.identity);if(onStage(index.stage(checked.current_stage).index)===false){const error=new Error('Assembly stage could not be applied');error.code='ASSEMBLY_STAGE_REJECTED';throw error}if(!active)throw Error('Inactive assembly view');progress.restore(checked);lastReviewed=undo=null;notice=updated?'updated_manual':'loaded';persist();refresh()}
 listen(check,'change',()=>{
  if(!active)return;
  const saved=progress.snapshot();
  if(check.checked===saved.checked_stages.includes(saved.current_stage))return;
  progress.toggle(saved.current_stage);undo=null;notice='';persist();refresh();
  if(uncheckedStagesOnly)stageReview.scrollIntoView?.({block:'nearest'});
 });
 listen(search,'input',()=>{renderResults();if(search.value.trim())(results.hidden?resultCount:results).scrollIntoView?.({block:'nearest'})});
 listen(partSearch,'compositionstart',()=>{composing=true});
 listen(partSearch,'compositionend',()=>{composing=false;applyPartSearch()});
 listen(partSearch,'input',e=>{if(!e?.isComposing)applyPartSearch()});
 listen(partSearch,'keydown',e=>{
  if(!active||(e.key!=='Escape'&&e.key!=='Enter'))return;
  if(composing||e.isComposing||e.keyCode===229){e.stopPropagation();return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.key==='Escape'&&!partSearch.value)return;
  e.preventDefault();e.stopPropagation();
  if(e.key==='Escape')clearPartSearch();
  else focusPartRow(0);
 });
 let fileEpoch=0;listen(file,'change',async()=>{const epoch=++fileEpoch,input=file.files?.[0];file.value='';if(!input||!active)return;try{if(input.size>524288)throw Error('size');const text=await input.text();if(!active||epoch!==fileEpoch)return;importProgress(JSON.parse(text))}catch(e){if(!active||epoch!==fileEpoch)return;notice=e.code==='ASSEMBLY_STAGE_REJECTED'?'stage_failed':String(e.message).includes('another model')?'wrong_version':'invalid';refresh()}});
 if(win)listen(win,'rig-language-change',refresh);
 refresh();
 return Object.freeze({resumeIndex:()=>index.stage(progress.snapshot().current_stage).index,
  update(next){
   const changed=state?.index!==next.index;state={...next,visible_keys:[...next.visible_keys]};
   if(changed){
    setPartPage(0);selected=lastReviewed=null;partSearch.value=partQuery='';composing=false;
    stageRows=assemblyPartRows(index,state.index).map(r=>({
     ...r,searchText:partSearchText([r.part.name,r.key,...r.part.path].join(' '))
    }));
   }
   if(changed){progress.setStage(next.index);persist()}refresh();
  },
  activate(){active=true;banner.hidden=false;notice=manualUpdated?'updated_manual':resumed?'resumed':'';refresh()},deactivate(){onEmphasis?.({enabled:false,currentKeys:[]});active=false;fileEpoch++;banner.hidden=true;selected=lastReviewed=null;composing=false;partSearch.value=partQuery},select,importProgress,
  ownsCommand:n=>banner.contains(n),snapshot:()=>progress.snapshot(),
  dispose(){onEmphasis?.({enabled:false,currentKeys:[]});active=false;fileEpoch++;for(const remove of listeners)remove();root.remove();banner.remove()},
 });
}
