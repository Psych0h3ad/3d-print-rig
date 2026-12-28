import {favoriteKey,favoriteText,readFavorites,bookmark} from './machine-favorites.mjs?v=2ebe689bd4846b3fc5d0';

const searchLabels = {
  en:'Find a printer',ja:'機種名で検索',es:'Buscar impresora',ko:'프린터 검색',
  ru:'Поиск принтера',de:'Drucker suchen','zh-Hans':'搜索打印机','zh-Hant':'搜尋印表機',
};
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
  let savedOnly=false,temporary=false,ids=readFavorites(window,registry)??new Set();
  const language=()=>Object.hasOwn(searchLabels,document.documentElement.lang)?document.documentElement.lang:'en';
  const label=(m,lang)=>translate(m.label,lang)||m.label;
  function render(){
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
        const name=label(m,lang), text=compact([name,m.id,m.label,m.vendor,m.size].join('|'));
        if(!terms.every(term=>text.includes(term)))continue;
        const item=make('button','rig-find-item');item.type='button';item.textContent=name;
        item.addEventListener('click',()=>{
          if(!pick(select,m.id))return;
          input.value='';savedOnly=false;render();
          const show=document.getElementById('showMachine');
          (show&&!show.disabled?show:select).focus();
        });
        results.append(item);
      }
      if(!results.children.length){
        empty=savedOnly?(ids.size?copy.none:copy.empty):searchLabels[lang]+' · 0';
        results.hidden=true;
      }
    }
    note.textContent=[empty,temporary?copy.temporary:''].filter(Boolean).join(' ');note.hidden=!note.textContent;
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
  input.addEventListener('input',render);
  input.addEventListener('keydown',event=>{
    if(event.isComposing||event.keyCode===229)return;
    if(event.key==='Escape'&&(input.value||savedOnly)){
      event.preventDefault();event.stopPropagation();input.value='';savedOnly=false;render();
    }else if(event.key==='ArrowDown'&&!results.hidden){
      event.preventDefault();results.children[0].focus();
    }
  });
  saved.addEventListener('click',()=>{savedOnly=!savedOnly;render();});
  content.addEventListener('change',event=>{if(event.target.tagName==='SELECT')render();});
  listen(window,'storage',event=>{if(event.key===favoriteKey||event.key===null)refresh();});
  listen(window,'pageshow',refresh);listen(window,'rig-language-change',refresh);
  render();
  return {refresh};
}
