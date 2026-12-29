import {favoriteKey,favoriteText,readFavorites,bookmark} from './machine-favorites.mjs?v=11cc0eb4bdea9dbc1a3c';

import {searchLabels} from './locales/printer-actions.mjs?v=3cff99212a9a1488ffaf';
const compact = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s_·.-]/gu,'');

export function setupMachineFinder({document,window,content,select,machines,pick,listen,translate}){
  const registry = new Map(machines.filter(m=>m.available!==false).map(m=>[m.id,m]));
  const make = (tag,cls) => {const el=document.createElement(tag);el.className=cls;return el;};
  const root=make('section','rig-finder'),bar=make('div','rig-find-bar');
  root.dataset.i18n='off';
  const input=make('input','rig-find-query'),saved=make('button','rig-find-saved'),pin=make('button','rig-find-pin');
  const count=make('span','rig-find-count'),results=make('div','rig-find-results'),note=make('p','foot');
  const pinned=make('span','rig-find-caption');
  results.id='rig-find-results';input.type='search';input.autocomplete='off';
  input.setAttribute('aria-controls',results.id);
  saved.type=pin.type='button';saved.append(bookmark(document),count);pin.append(bookmark(document),pinned);
  saved.setAttribute('aria-controls',results.id);
  note.setAttribute('role','status');bar.append(input,saved);
  root.append(bar,results,note);content.prepend(root);
  select.after(pin);
  let savedOnly=false,temporary=false,composing=false,ids=readFavorites(window,registry)??new Set();
  const language=()=>Object.hasOwn(searchLabels,document.documentElement.lang)?document.documentElement.lang:'en';
  const label=(m,lang)=>translate(m.label,lang)||m.label;
  function render(focus){
    const active=document.activeElement;
    const focusedId=results.contains(active)?active.dataset.machine:null;
    const lang=language(), copy=favoriteText[lang], current=registry.get(select.value);
    input.placeholder=searchLabels[lang];input.setAttribute('aria-label',input.placeholder);
    saved.title=copy.saved;saved.setAttribute('aria-label',copy.saved+' '+ids.size);
    count.textContent=String(ids.size);saved.setAttribute('aria-pressed',String(savedOnly));
    pin.hidden=!current;
    const action=ids.has(current?.id)?copy.remove:copy.save;
    pinned.textContent=action;
    pin.dataset.saved=String(ids.has(current?.id));
    if(current)pin.setAttribute('aria-label',action+' · '+label(current,lang));
    const terms=input.value.trim().split(/\s+/u).map(compact).filter(Boolean);
    results.replaceChildren();results.hidden=!savedOnly&&!terms.length;
    let empty='';
    if(!results.hidden){
      for(const m of registry.values()){
        if(savedOnly&&!ids.has(m.id))continue;
        const name=label(m,lang), text=compact([name,m.id,m.label,m.vendor,m.size+' mm'].join('|'));
        if(!terms.every(term=>text.includes(term)))continue;
        const item=make('button','rig-find-item');item.type='button';item.textContent=name;
        item.dataset.machine=m.id;
        if(m.id===focusedId)focus=item;
        item.addEventListener('keydown',onKey);
        item.addEventListener('click',()=>{
          if(composing||!results.contains(item)||!pick(select,m.id))return;
          input.value='';savedOnly=false;
          const show=document.getElementById('showMachine');
          render(show&&!show.disabled?show:select);
        });
        results.append(item);
      }
      if(!results.children.length){
        empty=savedOnly?(ids.size?copy.none:copy.empty):searchLabels[lang]+' · 0';
        results.hidden=true;
      }
    }
    note.textContent=[empty,temporary?copy.temporary:''].filter(Boolean).join(' ');note.hidden=!note.textContent;
    if(focus)focus.focus();else if(focusedId)input.focus();
  }
  function refresh(){if(!temporary)ids=readFavorites(window,registry)??ids;render();}
  pin.addEventListener('click',()=>{
    if(!registry.has(select.value))return;
    const remove=ids.has(select.value);
    const latest=temporary?null:readFavorites(window,registry);
    if(latest)ids=latest;
    if(remove)ids.delete(select.value);else ids.add(select.value);
    if(!latest)temporary=true;
    else try{window.localStorage.setItem(favoriteKey,JSON.stringify([...ids]));}catch{temporary=true;}
    render();
  });
  function onKey(event){
    const {key,currentTarget:from}=event;
    const inBar=from===input||from===saved;
    if(event.defaultPrevented||composing||event.isComposing||event.keyCode===229||
      event.ctrlKey||event.metaKey||event.altKey||event.shiftKey){
      if(key==='Enter'&&!inBar)event.preventDefault();
      return;
    }
    if(key==='Escape'&&(input.value||savedOnly||event.repeat)){
      event.preventDefault();event.stopPropagation();
      if(event.repeat)return;
      if(inBar){input.value='';savedOnly=false;render(input);}
      else input.focus();
      return;
    }
    if(results.hidden||(from===saved&&key==='Enter')||!['ArrowDown','ArrowUp','Enter'].includes(key))return;
    event.preventDefault();event.stopPropagation();
    // Enter in the query only moves focus. Picking still requires a result button.
    if(key==='Enter'&&event.repeat)return;
    if(key==='Enter'&&from!==input){from.click();return;}
    const items=[...results.children],up=key==='ArrowUp';
    const index=inBar?(up?items.length-1:0):items.indexOf(from)+(up?-1:1);
    (items[index]??input).focus();
  }
  input.addEventListener('compositionstart',()=>{composing=true;});
  input.addEventListener('compositionend',()=>{composing=false;render();});
  input.addEventListener('input',()=>render());
  input.addEventListener('keydown',onKey);
  saved.addEventListener('keydown',onKey);
  // Holding Enter through a draft pick must not activate the newly focused Show button.
  content.addEventListener('keydown',event=>{
    if(event.target.id==='showMachine'&&event.key==='Enter'&&event.repeat)event.preventDefault();
  });
  saved.addEventListener('click',()=>{savedOnly=!savedOnly;render();});
  content.addEventListener('change',event=>{if(event.target.tagName==='SELECT')render();});
  listen(window,'storage',event=>{if(event.key===favoriteKey||event.key===null)refresh();});
  listen(window,'pageshow',refresh);listen(window,'rig-language-change',refresh);
  render();
  return {refresh};
}
