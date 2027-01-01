import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {homeMessages as sharedMessages} from '../site/home/locale-data.mjs';
import {legacyViewerURL,homeDestination,printerIndex,matchPrinters,setupPrinterSearch} from '../site/home/home.mjs';
import {startHomeAnalytics} from '../site/home/usage.mjs';
import {storeStatisticsConsent,statisticsConsentKey} from '../site/viewer/statistics-preference.mjs';
const root=new URL('../site/',import.meta.url),read=name=>fs.readFileSync(new URL(name,root),'utf8');
const html=read('index.html');
const css=read('home/home.css');
const languagePicker=html.match(/<div class="language-tools">([\s\S]*?)<\/select>/u)?.[1];
assert.match(languagePicker,/<button type="button" id="homeEnglish"[^>]*lang="en" hidden>English<\/button>/u);
assert.match(languagePicker,/<svg aria-hidden="true"[^>]+>/u);
assert.deepEqual([...languagePicker.matchAll(/<option value="([^"]+)">/gu)].map(m=>m[1]).sort(),Object.keys(sharedMessages).sort());
const homeSource=read('home/home.mjs');
assert.match(homeSource,/english\.hidden=language==='en'/u);
assert.match(homeSource,/english\.addEventListener\('click',[\s\S]*?switchLanguage\('en'\)/u);
const pageCopy=JSON.parse(html.match(/<script type="application\/json" id="homePageCopy">([\s\S]+?)<\/script>/u)[1]);
assert.deepEqual(Object.keys(pageCopy).sort(),Object.keys(sharedMessages).sort());
const homeMessages=Object.fromEntries(Object.entries(sharedMessages).map(([lang,shared])=>{
 const page=pageCopy[lang];
 assert(!Object.keys(page).some(key=>key in shared),'No shadowing of shared labels');
 assert.deepEqual(Object.keys(page.variants).sort(),Object.keys(pageCopy.en.variants).sort());
 for(const message of [page.open3D,page.searchLoading,page.searchEmpty,page.searchError,...Object.values(page.variants)])assert(message.trim(),lang);
 return [lang,{...shared,...page}];
}));
// The landing page must carry the same scope as the repository, even without JS.
const terms=read('licenses/3d-print-rig.txt');
assert.equal(terms,read('../LICENSE'),'Downloadable project terms differ from LICENSE');
assert.match(terms,/LicenseRef-3D-Print-Rig-1\.1/u);
assert.match(terms,/same permissions apply to all individuals and organizations/u);
assert.match(terms,/any AI tool or service, including\s+for training and evaluation/u);
assert.doesNotMatch(terms,/Anthropic|Claude/u);
assert.match(terms,/Effective 2026-12-22,[\s\S]+License 1\.0 under this version 1\.1/u);
assert(terms.includes('Third-party'));

assert(!/free and open source|オープンソース|免费开源|免費開放原始碼/iu.test(html));
const projectCopy=JSON.parse(html.match(/<script type="application\/json" id="projectNoticeCopy">(.+?)<\/script>/u)[1]);
assert.deepEqual(Object.keys(projectCopy).sort(),Object.keys(homeMessages).sort());
// Keep the estimate consistent across the README, initial HTML and translations.
const readme=read('../README.md');
const estimate=readme.match(/Approximately US\$([\d,]+) in AI development usage/u);
const usage=readme.match(/As of ([A-Za-z]+ \d{1,2}, \d{4}), .*?\*\*([\d,]+) credits\*\*/u);
assert(estimate && usage,'Missing dated AI usage estimate');
assert(html.includes('<strong>'+estimate[1]+'</strong>'));
assert(projectCopy.en.costLabel.includes(usage[1]));
for(const key of ['costLabel','costBasis'])assert(html.includes('data-project-copy="'+key+'">'+projectCopy.en[key]+'<'));
for(const [lang,copy] of Object.entries(projectCopy)){
 assert(copy.costLabel.replace(/[.,\s]/gu,'').includes(usage[2].replaceAll(',','')),lang+' credit count');
 for(const [,name] of html.matchAll(/data-project-copy="([^"]+)"/gu))assert(copy[name]?.trim(),lang+' missing '+name);
 assert(!('restriction' in copy),lang+' obsolete Claude restriction');
 for(const name of ['Claude Code','API'])assert(copy.aiUse.includes(name),lang+' AI terms');
}
assert(html.includes('data-project-copy="aiUse">'+projectCopy.en.aiUse+'<'));
assert(!html.includes('data-project-copy="restriction"'));
assert(readme.includes('The same terms apply to every organization, including Anthropic.'));
assert(!html.includes('Anthropic'));
assert(!readme.includes('Do not use Claude'));
assert(html.includes('rel="license" href="./licenses/3d-print-rig.txt" data-project-copy="terms"'));

const destinations=[
 {art:'machine-art',file:'machine-render.webp',href:'./viewer/machines.html',note:false},
 {art:'plan-art',file:'layout-render.webp',href:'./layout/',note:true},
 {art:'component-art',file:'toolhead-render.webp',href:'./viewer/components.html',note:false},
];
const attributes=tag=>Object.fromEntries([...(tag.match(/^<[^>]+>/u)?.[0]??tag).matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/gu)].map(m=>[m[1],m[3]]));
const hasClass=(tag,name)=>(attributes(tag).class??'').split(/\s+/u).includes(name);
const cards=[...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/giu)].map(m=>m[0]).filter(card=>hasClass(card.match(/^<article\b[^>]*>/iu)[0],'destination'));
assert.equal(cards.length,3,'exactly three destination cards');
for(const [i,{art,file,href,note}]of destinations.entries()){
 const card=cards[i],artwork=[...card.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/giu)].map(m=>m[0]).filter(a=>hasClass(a.match(/^<a\b[^>]*>/iu)[0],'destination-art'));
 assert.equal(artwork.length,1,file+' artwork slot');
 assert(hasClass(artwork[0],art),file+' destination order');
 assert.equal(attributes(artwork[0]).href,href,file+' artwork destination');
 assert(!/<(?:svg|canvas|object|iframe|picture|source)\b/iu.test(card),file+' must use the rendered img, without schematic/replacement artwork');
 const images=[...card.matchAll(/<img\b[^>]*>/giu)].map(m=>attributes(m[0]));
 assert.equal(images.length,1,file+' one actual img');
 assert(artwork[0].includes('<img'),file+' image inside artwork link');
 assert.equal(images[0].src,'./home/'+file);
 assert.equal(images[0].width,'1200');assert.equal(images[0].height,'750');
 assert(images[0].alt?.trim(),file+' accessible image description');
 assert.equal(images[0].loading,'lazy');
 const footers=[...card.matchAll(/<div\b[^>]*>[\s\S]*?<\/div>/giu)].map(m=>m[0]).filter(div=>hasClass(div.match(/^<div\b[^>]*>/iu)[0],'destination-footer'));
 assert.equal(footers.length,1,file+' shared footer slot');
 const links=[...footers[0].matchAll(/<a\b[^>]*>/giu)].map(m=>m[0]).filter(a=>hasClass(a,'destination-link'));
 assert.equal(links.length,1);assert.equal(attributes(links[0]).href,href);
 const notes=[...footers[0].matchAll(/<span\b[^>]*>[\s\S]*?<\/span>/giu)].map(m=>m[0]).filter(span=>hasClass(span.match(/^<span\b[^>]*>/iu)[0],'platform'));
 assert.equal(notes.length,1,file+' reserved note space');
 if(note)assert.equal(attributes(notes[0])['data-home-copy'],'touch');
 else {assert.equal(attributes(notes[0])['aria-hidden'],'true');assert(!attributes(notes[0])['data-home-copy']);assert(/^(?:\s|&nbsp;|&#160;|\u00a0)*$/u.test(notes[0].replace(/<[^>]*>/gu,'')),file+' empty note placeholder');}
}
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map(([,selector,body])=>({selectors:selector.trim().split(',').map(s=>s.trim()),body}));
function declarations(selector){return rules.filter(rule=>rule.selectors.includes(selector)).map(rule=>rule.body).join(';');}
assert(/aspect-ratio\s*:\s*(?:16\s*\/\s*10|8\s*\/\s*5|1200\s*\/\s*750)\s*(?:;|$)/u.test(declarations('.destination-art')),'shared 1200:750 artwork aspect ratio');
assert(/display\s*:\s*flex\s*(?:;|$)/u.test(declarations('.destination'))&&/flex-direction\s*:\s*column\s*(?:;|$)/u.test(declarations('.destination')),'cards stack flexibly');
assert(/margin-top\s*:\s*auto\s*(?:;|$)/u.test(declarations('.destination-footer')),'footer anchors below variable translated copy');
assert(/min-height\s*:\s*(?:[1-9][\d.]*|0\.\d*[1-9]\d*)(?:px|rem|em)\s*(?:;|$)/u.test(declarations('.platform')),'all cards reserve note height');
assert(/object-fit\s*:\s*contain\s*(?:;|$)/u.test(declarations('.destination-art img')),'do not crop rendered printer/toolhead');
assert(css.includes(':root[data-theme=dark]'),'shared dark theme styles');
assert(/setupHeaderThemeToggle\(document\.querySelector\('\.header-tools'\)/u.test(read('home/home.mjs')),'shared theme control setup');
assert(read('viewer/display-preferences.mjs').includes('3d-print-rig-display-v1'),'shared persisted theme preference');
assert(!/http-equiv="refresh"/i.test(html));assert(html.includes('<main id="main">'));
for(const key of [...html.matchAll(/data-home-(?:copy|label)="([^"]+)"/gu)].map(m=>m[1]))for(const lang of ['en','ja','es','ko','ru','de','zh-Hans','zh-Hant'])assert(homeMessages[lang][key],lang+' '+key);
for(const lang of Object.keys(homeMessages))assert.deepEqual(Object.keys(homeMessages[lang]).sort(),Object.keys(homeMessages.en).sort());
const current='https://psych0h3ad.github.io/3d-print-rig/?lang=ja&analytics=off';
for(const href of ['./','./?lang=ja','./?analytics=off#main'])assert.equal(legacyViewerURL(new URL(href,current)),null);
for(const key of ['machine','configuration']){
 const u=new URL('./?'+key+'=a%2Bb&lang=de&analytics=off#bed',current),target=new URL(legacyViewerURL(u.href));
 assert.equal(target.pathname,'/3d-print-rig/viewer/');assert.equal(target.search,u.search);assert.equal(target.hash,u.hash);
}
assert.equal(homeDestination('./layout/',current,'de'),'https://psych0h3ad.github.io/3d-print-rig/layout/?lang=de&analytics=off');
assert.equal(homeDestination('https://example.org/',current,'ja'),'https://example.org/');
for(const href of [...html.matchAll(/(?:href|src)="(\.\/[^"?#]+)(?:[^"\s]*)"/gu)].map(m=>m[1])){
 const name=href.slice(2);assert(fs.existsSync(new URL(name.endsWith('/')?name+'index.html':name,root)),name);
}

assert(html.includes('./home/trident-render.webp'));
assert(!html.includes('03-trident-paper-3840x2160.webp'));
assert.equal(createHash('sha256').update(fs.readFileSync(new URL('home/trident-render.webp',root))).digest('hex'),'f10dab7a570a9b2afc5c0abd47ce0727fcf69ff90eb8a5f27a35d9267c268291');
const gallery=JSON.parse(read('assets/machines/index.json'));
const thumb=gallery.machines.find(r=>r.id==='voron_trident_350');
assert.equal(createHash('sha256').update(fs.readFileSync(new URL('assets/machines/'+thumb.thumbnail,root))).digest('hex'),thumb.thumbnail_sha256);
assert.equal(thumb.page,'./trident.html');
const search=html.match(/<form\b[^>]*role="search"[^>]*>[\s\S]*?<\/form>/u)?.[0];
assert(search && attributes(search).action===destinations[0].href);
assert.match(search,/<input type="search" name="q"/u);
assert.match(search,/<input type="hidden" name="lang"/u);
assert.match(search,/<input type="search"[^>]*autocomplete="off"[^>]*spellcheck="false"/u);
assert.match(search,/id="printerStatus" role="status" aria-atomic="true"/u);
assert.match(search,/id="printerOptions" role="listbox" aria-labelledby="printerStatus" hidden/u);
for(const locale of Object.values(homeMessages))assert(locale.search.trim() && locale.guides.trim() && locale.touch.trim());
assert(html.includes('href="./viewer/machines.html?tool=assembly"><span data-home-copy="guides"'));
assert(!html.includes('Desktop recommended'));
const hero=[...html.matchAll(/<a\b[^>]*>/gu)].map(m=>m[0]);
for(const [name,page,view] of [['model',thumb.page,null],['assembly','./source-map.html','assembly'],['map','./source-map.html',null]]){
 const anchor=hero.find(a=>hasClass(a,name));
 const href=attributes(anchor).href.replaceAll('&amp;','&');
 const target=new URL(homeDestination(href,current,'ko'));
 assert.equal(target.pathname,new URL(page,new URL('./viewer/',current)).pathname);
 assert.equal(target.searchParams.get('machine'),thumb.id);
 assert.equal(target.searchParams.get('view'),view);
 assert.equal(target.searchParams.get('analytics'),'off');
 assert.equal(target.searchParams.get('lang'),'ko');
}
// Read only image headers and source metadata: no model loading or renderer.
function webpDimensions(data){
 assert.equal(data.toString('ascii',0,4),'RIFF','WebP RIFF signature');
 assert.equal(data.toString('ascii',8,12),'WEBP','WebP signature');
 assert.equal(data.readUInt32LE(4)+8,data.length,'complete WebP container');
 let dimensions,canvas;
 for(let offset=12;offset<data.length;){
  assert(offset+8<=data.length,'complete WebP chunk header');
  const kind=data.toString('ascii',offset,offset+4),size=data.readUInt32LE(offset+4),start=offset+8,end=start+size;
  assert(end+(size%2)<=data.length,'complete WebP chunk');
  if(kind==='VP8X'){assert.equal(size,10);assert(!(data[start]&2),'static homepage render');assert(!(data[start]&0x10),'opaque RGB homepage canvas');canvas=[data.readUIntLE(start+4,3)+1,data.readUIntLE(start+7,3)+1];}
  if(kind==='VP8 '){assert(size>=10);assert.deepEqual([...data.subarray(start+3,start+6)],[0x9d,0x01,0x2a]);assert(!dimensions,'one WebP image');dimensions=[data.readUInt16LE(start+6)&0x3fff,data.readUInt16LE(start+8)&0x3fff];}
  if(kind==='VP8L'){assert(size>=5);assert.equal(data[start],0x2f);assert(!dimensions,'one WebP image');const bits=data.readUInt32LE(start+1);assert.equal(bits>>>29,0);assert(!(bits&(1<<28)),'opaque RGB homepage canvas');dimensions=[(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];}
  assert(!['ANIM','ANMF'].includes(kind),'no animated homepage render');
  offset=end+(size%2);
 }
 assert(dimensions,'actual WebP image bitstream');if(canvas)assert.deepEqual(canvas,dimensions,'canvas and bitstream agree');return dimensions;
}
const provenanceFile=new URL('home/render-scenes.json',root);
assert(fs.existsSync(provenanceFile),'asset-wait: home/render-scenes.json is required; missing assets never pass');
assert(fs.statSync(provenanceFile).size<=256*1024,'bounded render provenance');
const provenance=JSON.parse(fs.readFileSync(provenanceFile,'utf8'));
assert.equal(provenance.schema,'3d-print-rig-home-render-scenes-v1');
assert.deepEqual(provenance.dimensions,[1200,750]);assert.equal(provenance.background,'#d5d6d7');
assert(Array.isArray(provenance.scenes));assert.equal(provenance.scenes.length,3,'one provenance scene per destination');
const registeredMachines=new Set(gallery.machines.map(row=>row.id));
const headCatalog=JSON.parse(read('TOOLHEAD_CONFIGURATIONS.json'));
const registeredHeads=new Set(headCatalog.variants.map(row=>row.id));
const renderEvidence=[];
for(const {file}of destinations){
 const url=new URL('home/'+file,root);assert(fs.existsSync(url),'asset-wait: home/'+file+' is required');
 const size=fs.statSync(url).size;assert(size>20&&size<=8*1024*1024,file+' bounded image size');
 const data=fs.readFileSync(url),dimensions=webpDimensions(data),sha256=createHash('sha256').update(data).digest('hex');
 assert.deepEqual(dimensions,[1200,750],file+' actual WebP dimensions');
 const matches=provenance.scenes.filter(row=>row.file===file);
 assert.equal(matches.length,1,file+' unique output provenance row');
 const row=matches[0];assert.equal(row.id,file.replace('-render.webp',''));
 assert.equal(row.sha256,sha256,file+' output SHA256 matches actual bytes');assert.equal(row.bytes,size);
 assert.deepEqual([row.width,row.height],dimensions,file+' metadata and actual dimensions agree');
 assert.match(row.source_revision,/^[a-f\d]{40}$/u,file+' immutable source revision');
 assert.match(row.source_image_sha256,/^[a-f\d]{64}$/u,file+' source image receipt');
 assert.match(row.renderer,/WebGL/u,file+' renderer provenance');
 if(row.id==='toolhead')assert(registeredHeads.has(row.configuration),file+' exact registered head configuration');
 else {assert(Array.isArray(row.machine_ids)&&row.machine_ids.length>0,file+' registered machine identities');for(const id of row.machine_ids)assert(registeredMachines.has(id),file+' unknown machine '+id);}
 if(row.id==='machine'){
  const source=JSON.parse(read('home/trident-render.json'));
  assert.deepEqual(row.machine_ids,[source.machine]);assert.equal(row.configuration,source.configuration);
  assert.equal(row.source_revision,source.sourceRevision);assert.equal(row.source_image_sha256,source.outputSha256);
  assert.deepEqual(row.source_image_dimensions,source.dimensions);
 }
 renderEvidence.push({file:'home/'+file,bytes:size,dimensions,sha256,machines:row.machine_ids??[],configuration:row.configuration??null,source_revision:row.source_revision});
}
// Follow the actual home import graph: no catalog/model/Three.js dependency.
const visited=new Set();let bytes=0;
function graph(url){if(visited.has(url.href))return;visited.add(url.href);const text=fs.readFileSync(url,'utf8');bytes+=Buffer.byteLength(text);assert(!/GLTFLoader|three\.module|PUBLIC_CATALOG|fetch\(/u.test(text),url.href);for(const m of text.matchAll(/from\s+['"]([^'"]+)['"]/gu))graph(new URL(m[1],url));}
graph(new URL('home/home.mjs',root));assert(bytes<50000,bytes+' home JS bytes');
assert(![...visited].some(url=>/\/(?:machines\.js|machine-gallery\.mjs)\b/u.test(url)),'No eager collection');
assert(!/assets\/machines\/|machines\.js\b|machine-gallery\.mjs/u.test(html),'No preloaded collection');
const lazy=read('home/home.mjs').match(/\bimport\('(\.\.\/viewer\/machines\.js\?v=[0-9a-f]{20})'\)/u);
assert(lazy,'Fixed local registry import');
const registryURL=new URL(lazy[1],new URL('home/home.mjs',root)),homeBytes=bytes;
graph(registryURL);
assert(![...visited].some(url=>url.includes('machine-gallery.mjs')),'Do not start the gallery');
// The gallery and the lazy registration list must agree on every viewer.
const registry=await import(registryURL);
const routes=new Map(gallery.machines.map(row=>[row.id,row.page]));
for(const [language,copy] of Object.entries(homeMessages)){
 const rows=printerIndex(registry,copy.variants);
 assert.equal(rows.length,routes.size);
 assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
 assert.equal(new Set(rows.map(row=>row.name+' '+row.detail)).size,rows.length,language+' distinguish variants');
 for(const row of rows){
  assert(routes.has(row.id));
  const target=new URL(homeDestination(row.href,current+'&q=omit&configuration=omit#omit',language));
  assert.equal(target.origin+target.pathname,new URL(routes.get(row.id),new URL('./viewer/',current)).href);
  assert.deepEqual([...target.searchParams],[['machine',row.id],['lang',language],['analytics','off']]);
  assert.equal(target.hash,'');
  assert.equal(matchPrinters(rows,row.id)[0].id,row.id);
 }
}
const printers=printerIndex(registry,homeMessages.en.variants);
for(const query of ['  Ｖ２．４  350 LDO ','v24_350_ldo','ldo 350mm v2-4'])
 assert.equal(matchPrinters(printers,query)[0].id,'voron_v24_350_ldo_cnc');
assert.equal(matchPrinters(printers,'vórontrident350')[0].id,'voron_trident_350');
assert(matchPrinters(printers,'zerog 370').some(row=>row.id==='mercury_one1_370'));
for(const query of ['','  ','...','fysetc_trident_350','no such printer'])assert.deepEqual(matchPrinters(printers,query),[]);
const badRoutes=['../other.html','//example.org/','./trident.html?q=1','./x/y.html','./a#b'];
assert.deepEqual(printerIndex({machineChoices:badRoutes.map(page=>({id:'test',page}))},{}),[]);
class SearchNode extends EventTarget{
 children=[];attrs={};value='';
 constructor(id){super();this.id=id;}
 setAttribute(key,value){this.attrs[key]=value;}
 removeAttribute(key){delete this.attrs[key];}
 append(node){this.children.push(node);}
 replaceChildren(){this.children=[];}
 scrollIntoView(){this.scrolled=true;}
 emit(type,props={}){return !this.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));}
 click(){this.emit('click');}
}
function searchFixture(load){
 const input=new SearchNode(),lang={value:'ja'},window=new SearchNode(),opened=[];
 const list=new SearchNode('printerOptions'),status=new SearchNode('printerStatus');
 const document={getElementById:id=>({printerOptions:list,printerStatus:status})[id],createElement:()=>new SearchNode()};
 const form=new SearchNode();form.elements={namedItem:key=>({q:input,lang})[key]};
 window.location={href:'https://example.test/rig/?analytics=on&analytics=off&noise=123#hidden',assign:url=>opened.push(url)};
 const render=setupPrinterSearch({document,window,form,load});
 render(homeMessages.ja);
 return {input,list,status,opened,window,lang,render,form,
  focus(){document.activeElement=input;input.emit('focus');},
  type(value){input.value=value;input.emit('input');},
  key(key,props){return input.emit('keydown',{key,...props});}};
}
{
 let loads=0,release;
 const pending=new Promise(resolve=>{release=resolve;});
 const f=searchFixture(()=>{loads++;return pending;});
 const {input,list,status,opened}=f;
 assert.equal(loads,0);assert.equal(input.attrs.role,'combobox');assert.equal(input.attrs['aria-controls'],list.id);
 f.focus();assert.equal(status.textContent,'');f.type('neptune');f.type('trident 350');
 assert.equal(status.textContent,homeMessages.ja.searchLoading);
 assert(!f.key('Enter')&&!f.form.emit('submit'),'Native form while loading');
 release(registry);await pending;
 assert(list.children.length>1&&list.children.every(row=>row.id.includes('trident')),'Latest input wins');
 assert.equal(input.attrs['aria-expanded'],'true');assert(!f.key('Enter'),'Native form until an option is selected');
 assert(f.key('ArrowUp'));assert.equal(input.attrs['aria-activedescendant'],list.children.at(-1).id);
 assert(f.key('ArrowDown'));assert.equal(list.children[0].attrs['aria-selected'],'true');assert(list.children[0].scrolled);
 assert(f.key('Escape'));assert(list.hidden);assert.equal(input.value,'trident 350');
 assert(!input.attrs['aria-activedescendant']);assert(!f.key('Enter'));
 f.type('siboor_trident_350');f.key('ArrowDown');
 assert(!f.key('Enter',{isComposing:true}));assert(!f.key('Enter',{keyCode:229}));assert.equal(opened.length,0);
 input.emit('compositionstart');f.type('voron_trident_350');assert(list.hidden);assert(!f.key('ArrowDown'));assert(f.form.emit('submit'));
 input.emit('compositionend');assert.equal(list.children[0].children[1].textContent,homeMessages.ja.variants.printed);
 f.key('ArrowDown');assert(f.key('Enter'));
 assert.deepEqual(opened,['https://example.test/rig/viewer/trident.html?machine=voron_trident_350&lang=ja&analytics=off']);
 f.lang.value='zh-Hant';f.render(homeMessages['zh-Hant']);f.type('siboor_trident_350');
 assert(status.textContent.includes(homeMessages['zh-Hant'].open3D));
 assert(list.emit('pointerdown'),'Keep focus until activation');list.children[0].click();
 assert.equal(opened[1],'https://example.test/rig/viewer/?machine=siboor_trident_350&lang=zh-Hant&analytics=off');
 f.type('missing model');assert.equal(status.textContent,homeMessages['zh-Hant'].searchEmpty);assert(!f.key('Enter'));
 f.type('  ');assert.equal(status.textContent,'');assert(list.hidden);
 f.type('350');f.key('ArrowDown');assert(!f.key('Tab'));input.emit('blur');assert(list.hidden);
 f.focus();f.window.emit('pagehide');assert.equal(input.value,'');assert.equal(loads,1);
}
for(const dismiss of ['Escape','blur','clear']){
 let release;
 const pending=new Promise(resolve=>{release=resolve;}),f=searchFixture(()=>pending);
 f.focus();f.type('voron');
 if(dismiss==='Escape')f.key('Escape');else if(dismiss==='blur')f.input.emit('blur');else f.type('');
 release(registry);await pending;
 assert(f.list.hidden&&!f.status.textContent,'Late load after '+dismiss);
}
{
 let loads=0;
 const f=searchFixture(async()=>{loads++;throw Error('offline');});
 f.focus();f.type('printer');await Promise.resolve();f.type('printer 2');
 assert.equal(f.status.textContent,homeMessages.ja.searchError);assert.equal(loads,1);
 assert(f.list.hidden&&!f.key('Enter'),'Keep gallery fallback on failure');
}
// Consent setup uses the shared versioned record and latches review exclusion.
function fixture(choice,query=''){
 const data=new Map(),session=new Map(),calls=[],cookies=[];const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 if(choice)storeStatisticsConsent(storage,choice);
 const window=new EventTarget();Object.assign(window,{location:{href:current.split('?')[0]+query},navigator:{webdriver:false},localStorage:storage,sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},clearTimeout(){},setTimeout(){return 1;}});
 window.self=window;window.top=window;
 const create=options=>{calls.push(['create',options]);return {allow:()=>calls.push(['allow']),deny:()=>calls.push(['deny']),page:()=>calls.push(['page']),dispose:()=>calls.push(['dispose'])};};
 const document={set cookie(value){cookies.push(value)}};
 startHomeAnalytics({window,document},create);return {calls,window,storage,session,cookies,data};
}
for(const choice of [null,'denied']){const f=fixture(choice);assert(!f.calls.some(c=>c[0]==='allow'));assert(f.calls.some(c=>c[0]==='deny'));}
const granted=fixture('granted');assert(granted.calls.some(c=>c[0]==='allow'));
storeStatisticsConsent(granted.storage,'denied');const ev=new Event('storage');ev.key=statisticsConsentKey;granted.window.dispatchEvent(ev);assert.equal(granted.calls.at(-1)[0],'deny');
for(const invalidation of ['removed','expired','version']){
 const f=fixture('granted');
 if(invalidation==='removed')f.data.delete(statisticsConsentKey);
 else {const record=JSON.parse(f.data.get(statisticsConsentKey));if(invalidation==='expired'){record.createdAt=0;record.expiresAt=180*86400000;}else record.version='old-policy';f.data.set(statisticsConsentKey,JSON.stringify(record));}
 const event=new Event('storage');event.key=statisticsConsentKey;f.window.dispatchEvent(event);
 assert.equal(f.calls.at(-1)[0],'deny');assert.equal(f.cookies.length,2,invalidation+' cookie cleanup');assert(f.cookies.every(s=>s.includes('Max-Age=0; Path=/3d-print-rig/')));
}
assert(read('fun/fun.mjs').includes('a.brand[href="../"]'));
assert(read('layout/index.html').includes('href="../viewer/machines.html" data-layout-link data-layout-i18n="layout.machines"'));
assert(read('viewer/workspace-ui.mjs').includes("credits, $('.brand')].filter(Boolean)"));
const excluded=fixture('granted','?analytics=off');assert.equal(excluded.calls[0][1].excluded,true);assert.equal(excluded.session.get('3d-print-rig-analytics-review'),'off');
console.log(JSON.stringify({passed:true,languages:8,home_module_bytes:homeBytes,search_module_bytes:bytes-homeBytes,printer_routes:printers.length,local_links:true,thumbnail_pin:true,deep_links:true,theme_source:true,destination_cards:3,render_provenance_sha256:createHash('sha256').update(fs.readFileSync(provenanceFile)).digest('hex'),renders:renderEvidence,peak_rss_bytes:process.resourceUsage().maxRSS*1024,consent:'shared record, initial choice, withdrawal and review latch; fake tracker only',scope:'Homepage source, search, routing and consent fixtures, WebP headers and registered scene metadata. No browser, live telemetry, render reproduction or model-fit claim.'}));
