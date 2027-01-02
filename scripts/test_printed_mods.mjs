import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {componentCategory,resolveComponentItem} from '../site/viewer/v0-mod-library.mjs';
import {printedGroups,printedTopics,withPrintedMods,readPrintedMod,searchPrintedMods} from '../site/viewer/printed-mods.mjs';
const read=name=>fs.readFileSync(new URL('../site/'+name,import.meta.url),'utf8');
const catalog=JSON.parse(read('COMPONENT_LIBRARY.json')),before=JSON.stringify(catalog);
const merged=withPrintedMods(catalog),rows=merged.items.slice(catalog.items.length);
assert.equal(JSON.stringify(catalog),before);
assert.equal(merged.assets,catalog.assets);
assert.equal(rows.length,683);
assert.equal(printedGroups.length,112);
const previews=new Set();
for(const group of printedGroups){
 const part=rows.find(r=>r.id===group.preview);
 assert.equal(part.kind,group.id);
 const image=fs.readFileSync(new URL('../site/viewer/mod-previews/'+part.id+'.webp',import.meta.url));
 assert.equal(image.toString('ascii',8,12),'WEBP');
 previews.add(createHash('sha256').update(image).digest('hex'));
}
assert.equal(previews.size,printedGroups.length);
assert.equal(new Set(rows.map(r=>r.source_sha256)).size,rows.length);
assert.equal(new Set(rows.map(r=>r.raw)).size,rows.length);
assert.deepEqual(printedGroups.slice(0,4).map(g=>rows.filter(r=>componentCategory(r)===g.id).length),[44,15,11,6]);
const origins=new Set();
const independent=new Map([
 ['mod-tap_r8',['VoronDesign/Voron-Tap','29e900094a0f094aad88493c76ec5a6d39f94812','LICENSE']],
 ['mod-boxturtle',['ArmoredTurtle/BoxTurtle','1fc4b19c7b252addc492e818803caa12c3cd38c0','LICENSE.md']]
]);
for(const group of printedGroups.slice(4)){
 const members=rows.filter(r=>componentCategory(r)===group.id);
 assert(members.length);
 if(group.id==='mod-piro_air02'){
  const base='https://github.com/VcikeyTheCoder/PIRO-AIR02/blob/69efcd0ef65a26cd0f54bbc2fc14dd6a6d581903/';
  assert.equal(group.topic,'head');
  assert.equal(members.length,12);
  assert.equal(members[0].id,group.preview);
  assert.equal(members[0].source_url,base+'STL/Toolhead/Main_Body.stl');
  for(const r of members){
   assert.equal(r.sourceLabels,true);
   const path=r.source_url.slice(base.length),mono=path.startsWith('STL/Monolith/'),proto=path.startsWith('STL/ProtoXtruder/');
   assert(r.source_url.startsWith(base+'STL/'));
   assert.equal(r.id,'piro_air02_'+r.source_sha256.slice(0,16));
   assert.equal(r.guide_url,base+'README.md');
   const clip=path.startsWith('STL/Monolith/Clip_');
   assert.equal(r.license_url,clip?'https://creativecommons.org/licenses/by-sa/4.0/':base+'LICENSE');
   assert.equal(r.license,clip?'CC BY-SA 4.0':'GPL-3.0');
   assert(!/\/(Duct|Belt_Clip_x2)\.stl$/.test(path));
   assert.equal(r.source_cad_url,base+(mono?'STL/Monolith/Main_Body_Monolith_with_Clips.step':'CAD/PIRO-AIR02.step'));
   assert.equal(!!r.printTopDown,path.includes('/Main_Body'));
   const docs=r.references.map(ref=>ref.url);
   assert(docs.includes(base+'Assembly/PIRO-AIR_BOM.xlsx'));
   assert.equal(docs.includes(base+'Assembly/ProtoXtruder_Assembly_Guide.pdf'),proto);
   assert.equal(docs.includes(base+'Assembly/PIRO-AIR_Assembly_Guide.pdf'),!mono);
   assert.equal(docs.includes(base+'STL/Monolith/README.md'),mono||/\/(Duct|Fan_Plate)\.stl$/.test(path));
   if(clip)assert(docs.some(url=>url.startsWith('https://www.printables.com/model/1639728-')));
   if(!proto)assert(docs.includes(base+'STL/Toolhead/Duct.stl'));
   assert.equal(docs.includes(base+'STL/Toolhead/Belt_Clip_x2.stl'),!mono&&!proto);
   if(proto)assert.match(r.manufacturer,/nhchiu/);
   if(mono&&path.includes('Clip_'))assert.match(r.manufacturer,/WaschBaer/);
  }
  continue;
 }
 if(group.id==='mod-lineux_hotswap'){
  const root='https://github.com/3dfiyMyLife/Lineux-Hotswap/blob/f39bc28c4a563cfc3b396459e01b48810812492f/';
  assert.equal(members.length,133);
  assert.equal(new Set(members.map(m=>m.section)).size,12);
  const paths=new Set();
  for(const part of members){
   assert.equal(part.guide_url,root+'STLs/README.md');
   assert.equal(part.license_url,root+'LICENSE');
   assert.equal(part.sectioned,true);
   assert(Object.isFrozen(part.source_variants));
   for(const url of [part.source_url,...part.source_variants]){
    assert(url.startsWith(root+'STLs/'));
    assert(!paths.has(url));paths.add(url);
    assert.equal(new URL(url).href,url);
   }
  }
  assert.equal(paths.size,177);
  for(const path of ['Carriage/Voron/Carriage/[a]_carriage_base.stl','Carriage/Voron/Part Cooling/duct.stl',
   'Carriage/Voron Cnc Tap/Part Cooling/[a]_carriage_duct.stl','Carriage/Voron Cnc Tap/Toolboard/pug_front.stl',
   'Carriage/Voron Cnc Tap/Toolboard/pug_back.stl','Carriage/Vzbot330/Part Cooling/5015_adapter.stl',
   'Carriage/Vzbot330/Probe/btt_eddy_mount.stl'])assert(!paths.has(root+'STLs/'+path.split('/').map(encodeURIComponent).join('/')));
  continue;
 }
 const guide=members[0].guide_url,folder=guide.slice(0,guide.lastIndexOf('/')+1);
 if(independent.has(group.id)){
  const [repo,commit,license]=independent.get(group.id),base='https://github.com/'+repo+'/blob/'+commit+'/';
  for(const part of members){
   assert.equal(part.guide_url,base+'README.md');
   assert(part.source_url.startsWith(base+(group.id==='mod-boxturtle'?'STLs/Modules/':'STLs/')));
   assert.equal(part.license_url,base+license);
  }
  continue;
 }
 assert.match(guide,/^https:\/\/github\.com\/VoronDesign\/VoronUsers\/blob\/8e5067f4f6457da8a552983dd210ec48c40be2ca\/printer_mods\/[^/]+\/[^/]+\/readme\.md$/i);
 assert(!origins.has(folder));origins.add(folder);
 for(const part of members){
  assert.equal(part.guide_url,guide);
  assert(part.source_url.startsWith(folder));
  assert.equal(part.license_url,guide.split('printer_mods/')[0]+'LICENSE.md');
 }
}
assert.equal(origins.size,104);
const topics=printedTopics(),sections=topics.slice(1);
assert.equal(topics.length,9);
assert.equal(new Set(topics.map(t=>t.label)).size,9);
for(const t of topics)assert.equal(searchPrintedMods('',t.id).length,t.count);
assert.deepEqual(new Set(sections.flatMap(t=>searchPrintedMods('',t.id).map(r=>r.group))),new Set(printedGroups));
assert.equal(searchPrintedMods('Mantis 1.041','feed').length,0);
assert.deepEqual(searchPrintedMods('Mantis 1.041','head')[0].items.map(r=>r.option),['duct dragon v1.041 Left','duct dragon v1.041 Right']);
assert.equal(searchPrintedMods('BoxTurtle spacer')[0].items.length,1);
assert.equal(searchPrintedMods('Tap R8','probe')[0].items.length,10);
assert.equal(searchPrintedMods('KlickyProbe Longer').length,0);
assert.equal(searchPrintedMods('Mantis Rapido UHF').length,0);
assert.deepEqual(searchPrintedMods().flatMap(g=>g.items),rows);
const matches=q=>searchPrintedMods(q).flatMap(g=>g.items.map(r=>r.id));
assert.deepEqual(matches('  Ｓｈｅｒｐａ mini fan LEFT '),['sherpa_dd_dragon_fan_shroud_left']);
assert.deepEqual(matches('ender-3 standard cw2'),['sb_ender_standard_rear_cw2']);
assert.deepEqual(matches('Nashuar duct'),['dragon_v0_blower_duct_left','dragon_v0_blower_duct_right']);
assert.deepEqual(matches('unknownpart01234'),[]);
assert.deepEqual(matches('AB-BN 4020 rapido'),[]);
const piro=q=>searchPrintedMods('PIRO AIR02 '+q,'head').flatMap(g=>g.items);
assert.equal(piro('').length,12);
assert.equal(piro('standard').length,2);
assert.equal(piro('Monolith').length,8);
assert.equal(piro('Monolith 9mm clip').length,6);
assert.equal(piro('ProtoXtruder').length,3);
assert.equal(piro('standard clip').length,0);
assert.equal(piro('left front').length,1);
assert.equal(piro('right front').length,1);
assert.deepEqual(piro('Standard 4028'),piro('Monolith 4028'));
assert.equal(piro('4028').length,1);
assert.notEqual(piro('Standard main')[0].id,piro('Monolith main')[0].id);
const lineux=q=>searchPrintedMods('Lineux Hotswap '+q,'head').flatMap(g=>g.items);
assert.equal(lineux('Toolhead').length,1);
assert.equal(lineux('Dockslide Trident').length,0);
assert.equal(lineux('Dockslide 350').length,10);
assert.equal(lineux('Dockslide VzBot').length,11);
assert.equal(lineux('CNC Tap PUG back').length,0);
assert.equal(lineux('Rapido HF mount').length,1);
assert.equal(lineux('Rapido UHF mount').length,1);
assert.equal(lineux('Rapido X mount').length,1);
assert.equal(new Set(['HF','UHF','X'].map(v=>lineux('Rapido '+v+' mount')[0].id)).size,3);
for(const v of ['HF','UHF','X'])assert.equal(lineux('Rapido '+v+' wire cover').length,1);
assert.equal(lineux('Rapido HF UHF').length,0);
assert.equal(lineux('Rapido X wire cover')[0].id,lineux('Rapido UHF wire cover')[0].id);
assert.notEqual(lineux('Rapido HF wire cover')[0].id,lineux('Rapido UHF wire cover')[0].id);
assert.equal(searchPrintedMods('Lineux Hotswap','feed').length,0);
const pin=createHash('sha256').update(read('viewer/printed-mod-sources.mjs').replaceAll('\r\n','\n')).digest('hex');
assert.equal(pin,'969b737e9e5e40ac85179b82d8b46ee34fec6e25897a63b0b8a8ea525c5cda5f');
for(const r of rows){
 assert.equal(resolveComponentItem(merged.items,r.id),r);
 if(r.kind!=='mod-piro_air02')assert.equal(r.sourceLabels,undefined);
 assert.equal(r.machine_installation_verified,false);
 assert(!r.module.startsWith('v0mod_')&&!catalog.assets[r.module]);
 assert.equal(r.representation,'STL');
 assert.equal(r.source_url.replace('github.com/','raw.githubusercontent.com/').replace('/blob/','/'),r.raw);
 assert.equal(new URL(r.raw).pathname.split('/')[3],r.source_commit);
 assert.equal(new URL(r.raw).href,r.raw);
 assert(r.source_extents_mm.every(v=>v>0&&Number.isFinite(v)));
 if(r.kind==='mod-piro_air02'&&r.source_url.includes('/STL/Monolith/Clip_'))assert.equal(r.license,'CC BY-SA 4.0');
 else assert.match(r.license,/^(CC BY 4\.0|GPL-3\.0)$/);
}
assert.throws(()=>withPrintedMods(merged),/Duplicate/);
assert.throws(()=>withPrintedMods({items:[],assets:{[rows[0].module]:{}}}),/Duplicate/);
assert.deepEqual(new Set(rows.filter(r=>r.kind==='mod-ab_bn').map(r=>r.section)),new Set(['4020','5015']));
assert(!rows.some(r=>r.id==='voron_m4_80t_gear'||r.id.includes('ab_bn_4020_rapido')));
const smallest=rows.reduce((a,b)=>a.bytes<b.bytes?a:b);
await assert.rejects(readPrintedMod(null,{...smallest},null),/identity/);
await assert.rejects(readPrintedMod(null,smallest,new Uint8Array(7)),/length/);
await assert.rejects(readPrintedMod(null,smallest,new Uint8Array(smallest.bytes)),/checksum/);
console.log('Printed MOD source identities, catalog isolation and rejection cases passed.');
