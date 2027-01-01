import {homeMessages} from './locale-data.mjs?v=be9a47d77a55318f433d';
import {chooseLanguage,languageNames} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';
import {setupHeaderThemeToggle} from '../viewer/display-preferences.mjs?v=8f347468def25922153c';
import {startHomeAnalytics} from './usage.mjs?v=47feb21aff53742a57f2';
import {setupHomeConsent} from './consent.mjs?v=588137acfda3572a9d87';

// The root used to be a viewer entry. Keep explicit model/configuration links
// on the same-origin viewer, while ordinary visits now stay on the home page.
export function legacyViewerURL(href){
 const url=new URL(href);
 if(!['machine','configuration'].some(key=>url.searchParams.has(key)))return null;
 const target=new URL('./viewer/',url);target.search=url.search;target.hash=url.hash;return target.href;
}
export function homeDestination(href,current,language){
 const url=new URL(href,current),page=new URL(current);
 if(url.origin!==page.origin||href.startsWith('#'))return url.href;
 url.searchParams.set('lang',language);
 if(page.searchParams.getAll('analytics').includes('off'))url.searchParams.set('analytics','off');
 return url.href;
}
// Use the gallery's available registrations directly. No gallery controller,
// thumbnails or model downloads are needed for a suggestion.
const loadPrinters=()=>import('../viewer/machines.js?v=52194532becddcb79e8a');
const compact=text=>text.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Pd}._\s]+/gu,'');
export function printerIndex({machineChoices,machineFamilies,machineVendors},variants){
 return machineChoices.filter(row=>row.available!==false&&typeof row.id==='string'&&/^[a-z0-9_]{1,64}$/u.test(row.id)
  &&/^\.\/(?:[a-z0-9-]+\.html)?$/u.test(row.page)).map(({id,label,family,vendor,size,page})=>{
  const [name,part]=label.split(/ · | \/ /u);
  let detail=name.includes(String(size))?'':size+' mm';
  if(id.endsWith('_half_z'))detail=variants.half;
  else if(id.endsWith('_custom'))detail=variants.custom;
  else if(id.endsWith('_ldo_cnc'))detail=variants.ldo;
  else if(id==='siboor_v24_350')detail=variants.mods;
  else if(id.startsWith('voron_v24_')&&id.endsWith('_printed'))detail=variants.r2;
  else if(/^voron_trident_\d+$/u.test(id))detail=variants.printed;
  else if(['CNC AWD','CoreXY','Hybrid','IDEX'].includes(part))detail=part;
  const fields=[name,detail,label,id,family,machineFamilies[family],vendor,machineVendors[vendor],size+' mm'];
  return {id,name,detail,href:'./viewer/'+page.slice(2)+'?machine='+id,
   title:compact(name),text:fields.filter(Boolean).map(compact).join(' ')};
 });
}
export function matchPrinters(rows,query){
 const terms=query.split(/\s+/u).map(compact).filter(Boolean);
 if(!terms.length)return [];
 const key=terms.join('');
 const rank=row=>row.id===query?0:row.title===key?1:row.title.startsWith(key)?2:3;
 return rows.filter(row=>terms.every(term=>row.text.includes(term))).sort((a,b)=>rank(a)-rank(b));
}
export function setupPrinterSearch({document,window,form,load=loadPrinters}){
 const input=form.elements.namedItem('q'),list=document.getElementById('printerOptions');
 const status=document.getElementById('printerStatus');
 input.setAttribute('role','combobox');
 input.setAttribute('aria-autocomplete','list');
 input.setAttribute('aria-controls',list.id);
 let copy,registry,rows,loading,requested=false,composing=false,active=-1;
 function reset(){
  active=-1;
  input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-expanded','false');
  list.hidden=true;list.replaceChildren();
 }
 function close(){
  requested=false;reset();status.textContent='';
 }
 function open(row){
  const url=homeDestination(row.href,window.location.href,form.elements.namedItem('lang').value);
  close();window.location.assign(url);
 }
 function show(){
  if(composing||document.activeElement!==input||!input.value.trim())return close();
  if(loading===undefined)prepare();
  requested=true;reset();
  if(!rows){status.textContent=loading?copy.searchLoading:copy.searchError;return;}
  const matches=matchPrinters(rows,input.value.trim());
  if(!matches.length){status.textContent=copy.searchEmpty;return;}
  status.textContent=copy.open3D+' ('+matches.length+')';
  for(const row of matches){
   const option=document.createElement('li'),name=document.createElement('strong');
   option.id='printer-'+row.id;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
   name.textContent=row.name;option.append(name);
   if(row.detail){
    const detail=document.createElement('span');detail.textContent=row.detail;option.append(detail);
   }
   option.addEventListener('click',()=>open(row));
   list.append(option);
  }
  list.hidden=false;list.scrollTop=0;input.setAttribute('aria-expanded','true');
 }
 async function prepare(){
  if(loading||registry)return;
  loading=true;
  try{registry=await load();rows=printerIndex(registry,copy.variants);}
  catch{registry=null;}
  loading=false;
  if(requested)show();
 }
 input.addEventListener('focus',()=>{prepare();show();});
 input.addEventListener('input',event=>event.isComposing?close():show());
 input.addEventListener('compositionstart',()=>{composing=true;close();});
 input.addEventListener('compositionend',()=>{composing=false;show();});
 input.addEventListener('blur',()=>{composing=false;close();});
 form.addEventListener('submit',event=>{if(composing)event.preventDefault();});
 list.addEventListener('pointerdown',event=>event.preventDefault());
 input.addEventListener('keydown',event=>{
  if(composing||event.isComposing||event.keyCode===229)return;
  if(event.key==='Escape'&&requested){event.preventDefault();close();return;}
  if(event.key==='Enter'&&active>=0){
   event.preventDefault();list.children[active].click();return;
  }
  if(!['ArrowDown','ArrowUp'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(list.hidden)show();
  const options=list.children;
  if(!options.length)return;
  event.preventDefault();
  if(active>=0)options[active].setAttribute('aria-selected','false');
  const step=event.key==='ArrowDown'?1:-1;
  active=active===-1?(step>0?0:options.length-1):(active+step+options.length)%options.length;
  const option=options[active];option.setAttribute('aria-selected','true');
  input.setAttribute('aria-activedescendant',option.id);option.scrollIntoView({block:'nearest'});
 });
 window.addEventListener('pagehide',()=>{close();input.value='';});
 return messages=>{
  copy=messages;close();
  if(registry)rows=printerIndex(registry,copy.variants);
 };
}
// Keep below-fold renders off the initial request path, even on fast connections.
function preparePreviews(document,window){
 const grid=document.querySelector('.destination-grid');
 function reveal(){
  for(const template of grid.querySelectorAll('template'))template.replaceWith(template.content);
 }
 if(!window.IntersectionObserver){reveal();return;}
 const observer=new window.IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){
   observer.disconnect();
   reveal();
  }
 },{rootMargin:'180px'});
 observer.observe(grid);
}
export function setupHome({document=globalThis.document,window=globalThis.window}={}){
 if(!document?.querySelector||!window?.location)return;
 const legacy=legacyViewerURL(window.location.href);if(legacy){window.location.replace(legacy);return;}
 let stored;try{stored=window.localStorage.getItem('3d-print-rig-language');}catch{}
 let language=chooseLanguage({query:new URL(window.location.href).searchParams.get('lang'),stored});
 const projectMessages=JSON.parse(document.getElementById('projectNoticeCopy')?.textContent||'{}');
 const pageMessages=JSON.parse(document.getElementById('homePageCopy').textContent);
 const select=document.getElementById('homeLanguage');
 const english=document.getElementById('homeEnglish');
 const search=document.querySelector('form[role=search]');
 const renderSearch=setupPrinterSearch({document,window,form:search});
 if(new URL(window.location.href).searchParams.getAll('analytics').includes('off')){
  const review=document.createElement('input');
  review.type='hidden';review.name='analytics';review.value='off';search.append(review);
 }
 const theme=setupHeaderThemeToggle(document.querySelector('.header-tools'),'Dark mode');
 const links=[...document.querySelectorAll('a[href]')].map(node=>[node,node.getAttribute('href')]);
 let consent;
 function render(){
  const copy={...homeMessages[language],...pageMessages[language]};document.documentElement.lang=language;
  const project=projectMessages[language];if(project)for(const node of document.querySelectorAll('[data-project-copy]'))node.textContent=project[node.dataset.projectCopy];
  document.title='3D Print Rig · '+copy.headline+(language==='ja'||language.startsWith('zh-')?'':' ')+copy.highlight;
  search.elements.namedItem('lang').value=language;
  const query=search.elements.namedItem('q');
  query.placeholder=copy.search;
  query.setAttribute('aria-label',copy.search);
  renderSearch(copy);
  for(const node of document.querySelectorAll('[data-home-copy]'))node.textContent=copy[node.dataset.homeCopy];
  for(const node of document.querySelectorAll('[data-home-label]'))node.setAttribute('aria-label',copy[node.dataset.homeLabel]);
  theme.setAttribute('aria-label',copy.darkMode);theme.title=copy.darkMode;
  select.value=language;select.lang=language;select.setAttribute('aria-label',copy.language);
  english.hidden=language==='en';
  for(const [node,href]of links)if(!href.startsWith('#'))node.href=homeDestination(href,window.location.href,language);
  consent?.render();
 }
 function switchLanguage(value){
  language=chooseLanguage({query:value});
  try{window.localStorage.setItem('3d-print-rig-language',language);}catch{}
  const url=new URL(window.location.href);url.searchParams.set('lang',language);window.history.replaceState(null,'',url);render();
 }
 select.addEventListener('change',()=>switchLanguage(select.value));
 english.addEventListener('click',()=>{
  switchLanguage('en');
  select.focus({preventScroll:true});
 });
 for(const [value,label]of Object.entries(languageNames)){const option=select.querySelector('option[value="'+value+'"]');if(option){option.lang=value;option.textContent=label;}}
 preparePreviews(document,window);
 render();const analytics=startHomeAnalytics({window,document});
 consent=setupHomeConsent({window,document,analytics,copy:()=>homeMessages[language]});
}
if(typeof document!=='undefined')setupHome();
