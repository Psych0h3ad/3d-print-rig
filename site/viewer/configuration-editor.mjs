import {configurationLabel} from './configuration-draft.mjs?v=23c8bce89058be78582d';
import {workspaceListen} from './workspace-lifecycle.mjs?v=515fc62bbb4b109d92c0';
import {translate} from './i18n.mjs?v=65c5c470394d4bb213ab';

export function setupConfigurationEditor(catalog,{ids,apply,discard,undo}){
 const $=id=>document.getElementById(id),make=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const status=$('configStatus');
 const root=$('configurationControls')||$('toolheadConfig').closest('fieldset');
 const overview=make('div','','configuration-overview');overview.id='configurationOverview';
 const caption=make('span','現在の構成','configuration-caption'),shown=make('strong');
 const undoButton=make('button','前の構成に戻す','configuration-undo');undoButton.type='button';undoButton.onclick=undo;
 overview.append(caption,shown,undoButton);root.prepend(overview);
 if(root.tagName==='FIELDSET'){root.before(overview);root.classList.add('configuration-head-fields')}
 const tray=make('section','','configuration-draft');tray.id='configurationDraft';tray.hidden=true;tray.setAttribute('aria-label','構成の変更');
 const changes=make('details','','configuration-diff'),summary=make('summary'),title=make('span'),list=make('ul');
 const heading=make('span','','configuration-review-heading'),linked=make('span','','configuration-auto'),preview=make('span','','configuration-preview');
 const locate=make('button','','configuration-locate');locate.type='button';list.id='configurationChanges';
 locate.setAttribute('aria-controls',list.id);locate.onclick=()=>reviewChange(previewKey);
 heading.append(title,linked,preview);summary.append(heading);changes.append(summary,list);
 // Only expand by default where the list fits in the footer alongside the inspector.
 const inlineReview=window.matchMedia?.('(min-width: 681px) and (min-height: 640px)');
 changes.addEventListener('keydown',navigateReview);
 const note=make('p','未反映の変更があります。','foot');note.setAttribute('role','status');
 const actions=make('div','','configuration-actions'),cancel=make('button','取り消す'),submit=make('button','変更を反映','primary');
 submit.id='applyConfiguration';cancel.id='discardConfiguration';submit.type=cancel.type='button';submit.onclick=apply;cancel.onclick=discard;
 actions.append(cancel,submit);tray.append(locate,changes,note,actions);
 // The shared shell can initialize before or after the CAD controller.
 // Put the draft above Save/Load inside the same persistent footer.
 const footer=$('saveConfiguration').parentElement;footer.prepend(tray);
 const helpers=new Map();
 for(const id of ids){
  const select=$(id+'Config'),choice=make('div','','configuration-choice'),helper=make('p','','configuration-choice-help');
  const back=make('button','','configuration-return');back.type='button';back.setAttribute('aria-controls',list.id);
  back.onclick=()=>reviewChange(id);
  helper.id=id+'ChoiceHelp';choice.append(helper,back);select.after(choice);
  select.setAttribute('aria-describedby',[select.getAttribute('aria-describedby'),helper.id].filter(Boolean).join(' '));
  helpers.set(id,{choice,helper,back});
 }
 const groups=[];
 if(root.id==='configurationControls'){
  for(const [label,keys,open] of [['ガントリーと取付',['gantry','mount'],false],['ヘッドと駆動系',['toolhead','extruder','hotend'],true],['プローブ・冷却・基板',['probe','cooling','carriage','board'],false]]){
   const fields=keys.filter(id=>ids.includes(id));if(!fields.length)continue;
   const group=make('details','','configuration-group'),heading=make('summary'),name=make('span',label),value=make('small');
   const text=make('span','','configuration-group-heading');text.append(name,value);heading.append(text);group.append(heading);group.open=open;
   for(const id of fields){const select=$(id+'Config'),caption=document.querySelector('label[for="'+select.id+'"]');if(caption)group.append(caption);group.append(select,helpers.get(id).choice)}
   status.before(group);groups.push({group,value,fields});
  }
  const advanced=$('advancedConfiguration');if(advanced&&!advanced.querySelector('select'))advanced.remove();
 }
 const items=new Map();
 let state,previous=new Map(),previewKey,resumeReview;
 const t=text=>translate(text,document.documentElement.lang);
 function navigateReview(event){
  const {key}=event;
  if(key==='Escape'&&changes.open){event.preventDefault();changes.open=false;summary.focus();return}
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!['ArrowDown','ArrowUp','Home','End'].includes(key))return;
  if(state.busy||!state.draft.pending||changes.hidden)return;
  // The newest choice may have moved to the top. Follow the displayed order.
  const fields=Array.from(list.children,item=>item.firstChild).filter(field=>field.tagName==='BUTTON'&&!field.disabled);
  const active=document.activeElement,index=fields.indexOf(active);
  if(!fields.length||(index<0&&active!==summary))return;
  event.preventDefault();
  if(key==='Home'){focusComparison(fields[0]);return}
  if(key==='End'||(active===summary&&key==='ArrowUp')){focusComparison(fields.at(-1));return}
  if(active===summary){
   const current=items.get(previewKey)?.firstChild;
   focusComparison(fields.includes(current)?current:fields[0]);return;
  }
  const step=key==='ArrowDown'?1:-1;
  // Read the rest of an oversized row before moving past it.
  if(active.offsetHeight>list.clientHeight){
   const top=active.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientTop;
   const remaining=step>0?top+active.offsetHeight-list.clientHeight:-top;
   if(remaining>1){list.scrollTop+=step*Math.min(remaining,list.clientHeight*.8);return}
  }
  if(fields[index+step])focusComparison(fields[index+step]);
 }
 function focusComparison(field){
  changes.open=true;
  const target=field.tagName==='BUTTON'&&!field.disabled?field:summary;
  target.focus({preventScroll:true});
  // For a row taller than the scrollport, show its label and the start of both names.
  field.scrollIntoView({block:field.offsetHeight>list.clientHeight?'start':'nearest',inline:'nearest',container:'nearest'});
 }
 function canReview(key){
  return !state.busy&&state.draft.pending&&state.draft.changes.some(row=>row.key===key);
 }
 function reviewChange(key){
  const item=items.get(key);
  if(item&&canReview(key))focusComparison(item.firstChild);
 }
 function reveal(key){
  const select=$(key+'Config');
  if(!select||select.disabled||select.hidden||!canReview(key))return;
  // Let the workspace own tab selection and its per-tab scroll positions.
  const panel=select.closest('[role="tabpanel"]');
  if(panel?.hidden)$(panel.getAttribute('aria-labelledby'))?.click();
  if(select.closest('[hidden]'))return;
  if(!inlineReview?.matches)changes.open=false;
  for(let parent=select.parentElement;parent;parent=parent.parentElement){
   if(parent.tagName==='DETAILS')parent.open=true;
  }
  select.focus({preventScroll:true});
  select.scrollIntoView({block:'center',inline:'nearest'});
 }
 function comparison(row){
  const arrow=make('span','→','configuration-arrow');
  return [make('span',t(row.from),'configuration-before'),arrow,make('span',t(row.to),'configuration-after')];
 }
 function kind(row){
  const badge=make('span',t(row.automatic?'連動変更':'選択中'),row.automatic?'configuration-auto':'configuration-direct');
  if(row.automatic)badge.title=t('他の選択に合わせて変更されます');
  return badge;
 }
 function reviewRow(row,busy){
  const item=items.get(row.key)||make('li'),select=helpers.has(row.key)&&$(row.key+'Config');
  const field=item.firstChild||make(select?'button':'div','','configuration-comparison'),label=make('strong',t(row.label));
  label.append(kind(row));field.replaceChildren(label,...comparison(row));
  if(!item.firstChild){item.append(field);items.set(row.key,item);list.append(item)}
  field.setAttribute('aria-current',String(row.key===previewKey));
  if(select){
   field.type='button';field.disabled=busy||select.disabled||select.hidden;
   field.setAttribute('aria-controls',select.id);
   field.setAttribute('aria-label',[t('設定を開く'),t(row.label),row.automatic&&t('連動変更'),t('現在'),t(row.from),t('選択中'),t(row.to)].filter(Boolean).join(' · '));
   field.onclick=()=>reveal(row.key);
  }
 }
 function update(next){
  state=next;const {actual,draft,busy,canUndo}=next;
  const rows=draft.changes,byKey=new Map(rows.map(row=>[row.key,row]));
  const automatic=rows.filter(row=>row.automatic).length;
  const active=document.activeElement,editing=ids.find(id=>$(id+'Config')===active);
  const before=previous.get(editing),after=byKey.get(editing),inList=list.contains(active);
  if(resumeReview&&(busy||active!==resumeReview.select||actual!==resumeReview.actual))resumeReview=null;
  const scrollTop=resumeReview?.scrollTop??list.scrollTop;
  shown.textContent=actual?['toolhead','extruder','hotend'].filter(id=>actual[id]).map(id=>t(configurationLabel(catalog,id,actual[id]))).join(' / '):t('読み込み中…');
  undoButton.hidden=!canUndo||draft.pending;undoButton.disabled=busy||undoButton.hidden;
  tray.hidden=!draft.pending;tray.setAttribute('aria-busy',String(busy));
  changes.hidden=!rows.length;
  // Stepping through the installed value can briefly clear the entire draft.
  if(!rows.length){
   if(before&&actual&&!busy)resumeReview={select:active,actual,open:changes.open,scrollTop};
   changes.open=false;
  }else if(!previous.size)changes.open=resumeReview?.open??!!inlineReview?.matches;
  title.textContent=t('変更 {0}項目').replace('{0}',rows.length);
  linked.hidden=!automatic;linked.replaceChildren();
  if(automatic)linked.append(make('span',t('連動変更')),make('span',' '+automatic));
  // Keep the latest direct choice visible across language changes and failed retries.
  const direct=rows.filter(row=>!row.automatic);
  const recent=direct.find(row=>{
   const old=previous.get(row.key);
   return !old||old.automatic||old.to!==row.to;
  });
  const first=recent||direct.find(row=>row.key===previewKey)||direct[0]||rows[0];
  previewKey=first?.key;previous=byKey;
  locate.hidden=rows.length<2;locate.disabled=busy||locate.hidden;
  locate.title=first?[title.textContent,t(first.label),t('選択中'),t(first.to)].join(' · '):'';
  locate.setAttribute('aria-label',locate.title);
  preview.replaceChildren();
  if(first)preview.append(make('strong',t(first.label)),...comparison(first));
  // Keep live buttons attached while tabbing or reading further down the list.
  for(const [key,item] of items)if(!byKey.has(key)){item.remove();items.delete(key)}
  for(const row of rows)reviewRow(row,busy);
  if(first&&!inList&&!scrollTop&&list.firstChild!==items.get(first.key))list.prepend(items.get(first.key));
  if(first&&resumeReview){
   if(changes.open&&scrollTop)list.scrollTop=scrollTop;
   resumeReview=null;
  }
  const lostRow=inList&&changes.open&&(active.disabled||!list.contains(active));
  if(rows.length&&(lostRow||(active===locate&&locate.disabled)))summary.focus({preventScroll:true});
  submit.disabled=busy||!draft.pending;cancel.disabled=submit.disabled||!actual;submit.textContent=t(busy?'反映中…':actual?'変更を反映':'CADを再読み込み');
  note.textContent=busy?t('選択したCADを読み込み中…'):!actual?t('CADを再読み込み'):[t('未反映の変更があります。'),title.textContent,linked.textContent].filter(Boolean).join(' ');
  for(const id of ids){const select=$(id+'Config'),{choice,helper,back}=helpers.get(id),change=byKey.get(id);
   select.classList.toggle('configuration-changed',!!change);
   choice.hidden=helper.hidden=!change;helper.replaceChildren();
   back.disabled=busy||!change;
   if(change){
    helper.append(kind(change),...comparison(change));
    back.textContent=title.textContent;back.setAttribute('aria-label',[title.textContent,t(change.label)].join(' · '));
   }
   if(active===back&&back.disabled&&rows.length)summary.focus({preventScroll:true});
  }
  for(const {group,value,fields} of groups){value.textContent=fields.map(id=>t(configurationLabel(catalog,id,draft.current?.[id]))).join(' / ');group.classList.toggle('has-changes',fields.some(id=>byKey.has(id)))}
  $('saveConfiguration').disabled=busy||!actual||draft.pending;
  $('saveConfiguration').title=draft.pending?t('変更を反映してから保存してください。'):'';
  status.dataset.pending=String(draft.pending);
  // Both adding and removing a comparison can resize the panel around the picker.
  if(editing&&!busy&&(before?.to!==after?.to||before?.automatic!==after?.automatic))active.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 workspaceListen(window,'rig-language-change',()=>{if(state)update(state)});
 return {update};
}
