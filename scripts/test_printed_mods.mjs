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
assert.equal(rows.length,538);
assert.equal(printedGroups.length,110);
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
const pin=createHash('sha256').update(read('viewer/printed-mod-sources.mjs').replaceAll('\r\n','\n')).digest('hex');
assert.equal(pin,'82f52e010cc1e56d7a6361996af41c3fe79307a09cb7070bcba978ab58d6ec72');
for(const r of rows){
 assert.equal(resolveComponentItem(merged.items,r.id),r);
 assert.equal(r.machine_installation_verified,false);
 assert(!r.module.startsWith('v0mod_')&&!catalog.assets[r.module]);
 assert.equal(r.representation,'STL');
 assert.equal(r.source_url.replace('github.com/','raw.githubusercontent.com/').replace('/blob/','/'),r.raw);
 assert.equal(new URL(r.raw).pathname.split('/')[3],r.source_commit);
 assert.equal(new URL(r.raw).href,r.raw);
 assert(r.source_extents_mm.every(v=>v>0&&Number.isFinite(v)));
 assert.match(r.license,/^(CC BY 4\.0|GPL-3\.0)$/);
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
