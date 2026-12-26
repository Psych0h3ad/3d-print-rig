import {homeMessages} from './locale-data.mjs?v=a524e1d1dbefa56f0cb1';
import {chooseLanguage,languageNames} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';
import {setupHeaderThemeToggle} from '../viewer/display-preferences.mjs?v=8f347468def25922153c';
import {startHomeAnalytics} from './usage.mjs?v=4a22e02d39a61d599a53';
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
 const select=document.getElementById('homeLanguage');
 const search=document.querySelector('form[role=search]');
 if(new URL(window.location.href).searchParams.getAll('analytics').includes('off')){
  const review=document.createElement('input');
  review.type='hidden';review.name='analytics';review.value='off';search.append(review);
 }
 const theme=setupHeaderThemeToggle(document.querySelector('.header-tools'),'Dark mode');
 const links=[...document.querySelectorAll('a[href]')].map(node=>[node,node.getAttribute('href')]);
 let consent;
 function render(){
  const copy=homeMessages[language];document.documentElement.lang=language;
  const project=projectMessages[language];if(project)for(const node of document.querySelectorAll('[data-project-copy]'))node.textContent=project[node.dataset.projectCopy];
  document.title='3D Print Rig · '+copy.headline+(language==='ja'||language.startsWith('zh-')?'':' ')+copy.highlight;
  search.elements.namedItem('lang').value=language;
  const query=search.elements.namedItem('q');
  query.placeholder=copy.search;
  query.setAttribute('aria-label',copy.search);
  for(const node of document.querySelectorAll('[data-home-copy]'))node.textContent=copy[node.dataset.homeCopy];
  for(const node of document.querySelectorAll('[data-home-label]'))node.setAttribute('aria-label',copy[node.dataset.homeLabel]);
  theme.setAttribute('aria-label',copy.darkMode);theme.title=copy.darkMode;
  select.value=language;select.setAttribute('aria-label',copy.language);
  for(const [node,href]of links)if(!href.startsWith('#'))node.href=homeDestination(href,window.location.href,language);
  consent?.render();
 }
 select.addEventListener('change',()=>{
  language=chooseLanguage({query:select.value});
  try{window.localStorage.setItem('3d-print-rig-language',language);}catch{}
  const url=new URL(window.location.href);url.searchParams.set('lang',language);window.history.replaceState(null,'',url);render();
 });
 for(const [value,label]of Object.entries(languageNames)){const option=select.querySelector('option[value="'+value+'"]');if(option)option.textContent=label;}
 preparePreviews(document,window);
 render();const analytics=startHomeAnalytics({window,document});
 consent=setupHomeConsent({window,document,analytics,copy:()=>homeMessages[language]});
}
if(typeof document!=='undefined')setupHome();
