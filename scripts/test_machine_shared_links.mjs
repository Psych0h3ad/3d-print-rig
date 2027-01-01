import assert from 'node:assert/strict';
import {machineShareURL, readMachineShare, machineLinkLimit, beginMachineSharing,
  currentMachineLink, restoreMachineLink, fileView, paletteView, machineShareText} from '../site/viewer/machine-shared-links.mjs';
import {supportedLanguages} from '../site/viewer/languages.mjs';
import {embedURL} from '../site/viewer/embed-contract.mjs';
import {xShareURL} from '../site/viewer/workspace-share.mjs';

const base = 'https://example.org/rig/viewer/';
const machine = 'voron_trident_300';
const page = new URL('trident.html?machine='+machine+'&configuration=installed&lang=ja&analytics=off', base);
page.searchParams.set('tools',JSON.stringify({enabled:true,active:1,tools:['a','a']}));
const camera = {position:[0.42,0.3,-1.2],target:[0,0.1,0],up:[0,1,0]};
const palette = {base:'#253545',accent:'#de2143',frame:'#dedede'};
const state = {configuration:'installed',accessories:['fan','panel'],palette};
const link = machineShareURL(page.href+'&token=ignored#inspectorTabs',machine,state,camera);
const url = new URL(link);
assert.match(url.hash,/^#rig1=[a-zA-Z0-9_-]+$/u);
assert.equal(url.search,page.search);
assert.equal(url.href.length <= machineLinkLimit,true);
assert.deepEqual(readMachineShare(link,machine).state,state);
assert.deepEqual(readMachineShare(link,machine).camera,camera);
assert.equal(new URL(embedURL(link)).hash,'');
assert.equal(new URL(xShareURL({title:'Rig',url:link})).searchParams.get('url'),link);
assert.equal(readMachineShare(page.href+'#inspectorTabs',machine),null);
assert.equal(readMachineShare(link.replace('?','?embed=1&'),machine),null);
assert.throws(()=>machineShareURL(page.href+'&embed=1',machine,state,camera));
assert.throws(()=>readMachineShare(link,'voron_trident_350'));
assert.throws(()=>readMachineShare(link,machine,page.href.replace('installed','other')));
for (const href of [
  link.replace('rig1=','rig2='),link+'=',link.slice(0,-4),page.href+'#rig1=***',
  page.href+'#rig1='+'A'.repeat(machineLinkLimit),
  link.replace('installed','other'),link.replace('trident.html','v24.html'),
  link.replace('?', '?machine='+machine+'&'), link.replace('?', '?configuration=installed&'),
  link.replace('tools=', 'tools=other'),
]) assert.throws(()=>readMachineShare(href,machine));
assert.throws(()=>machineShareURL(page.href,machine,JSON.parse('{"__proto__":{"test":1}}'),camera));
assert.throws(()=>machineShareURL(page.href,machine,{a:'x'.repeat(1025)},camera));
assert.throws(()=>machineShareURL(page.href,machine,{a:Array(97).fill(1)},camera));
assert.throws(()=>machineShareURL(page.href,machine,{deep:JSON.parse('['.repeat(12)+'1'+']'.repeat(12))},camera));
for (const bad of [{up:[0,2,0]},{position:camera.target},{position:[Infinity,0,1]},
  {position:[1,2,3,4]},{target:[0,0,0],position:[0,2,0]},{position:[100,0,0]}])
  assert.throws(()=>machineShareURL(page.href,machine,state,{...camera,...bad}));

const part = new URL('components.html?component=plate&view=individual&part=p12',base);
const selected = machineShareURL(part.href,'components',{},camera);
assert.equal(readMachineShare(selected,'components').target.keys.part,'p12');
assert.throws(()=>readMachineShare(selected.replace('p12','p13'),'components'));
const v0 = new URL('v0.html?machine=voron_v02_120',base);
v0.searchParams.set('v0_mods',JSON.stringify({toolhead:'stock'}));
const mods = machineShareURL(v0.href,'voron_v02_120',{mods:{toolhead:'stock'}},camera);
assert.throws(()=>readMachineShare(mods.replace('stock','other'),'voron_v02_120'));

const data = {schema:'v1',machine,palette:{...palette,note:'omit'},grid:false,night:false,
  configuration:'installed',axes:{x:0},references:false,notes:'omit',file:'omit',gcode:'omit'};
const projected = fileView(machine,null,null,()=>data,null,['configuration','axes','references']).capture();
assert.equal(JSON.stringify(projected).includes('omit'),false);
assert.deepEqual(projected.palette,palette);

// Stand-ins implement only the public orbit API used by restoreCamera.
function vector(initial) {
  return {values:initial, toArray(){return this.values.slice()},fromArray(next){this.values=next.slice();return this},
    clone(){return vector(this.toArray())},copy(other){return this.fromArray(other.toArray())}};
}
const lens = {position:vector([1,1,1]),up:vector([0,1,0]),zoom:1,lookAt(){},updateProjectionMatrix(){}};
const controls = {target:vector([0,0,0]),update(){}};
let release, installed = [], applied, calls = 0;
const scope = {cleanup(fn){release=fn}};
globalThis.document = {body:{dataset:{}},documentElement:{lang:'en'},getElementById(){return null}};
globalThis.location = page;
globalThis.localStorage = {setItem(){assert.fail('Unexpected persistent edit')}};
for (const lang of supportedLanguages) {
  document.documentElement.lang=lang;
  for (const i of [0,1,2]) assert.ok(machineShareText(i));
}
scope.sharedView = paletteView(machine,lens,controls,()=>applied||palette,value=>{applied=value},{
  busy:()=>false, capture:()=>({configuration:'installed',accessories:installed}),
  async restore(value){calls++;await Promise.resolve();installed=value.accessories;return true},
});
beginMachineSharing(scope);
for (const rejected of [{...state,configuration:'other'},{...state,notes:'invalid'},
  {...state,palette:{...palette,base:'red'}},{...state,accessories:['fan','fan']}]) {
  await restoreMachineLink(scope,machineShareURL(page.href,machine,rejected,camera));
  assert.equal(document.body.dataset.sharedView,'invalid');
  assert.equal(calls,0);
}
await restoreMachineLink(scope,link);
assert.equal(document.body.dataset.sharedView,'restored');
assert.equal(calls,1);
assert.deepEqual(installed,state.accessories);
assert.deepEqual(applied,palette);
assert.deepEqual(lens.position.toArray(),camera.position);
assert.deepEqual(controls.target.toArray(),camera.target);
assert.equal(currentMachineLink(page.href).url,link);
lens.position.fromArray([0.5,0.7,0.9]);
assert.notEqual(currentMachineLink(page.href).url,link);
scope.sharedView.busy=()=>true;
assert.equal(currentMachineLink(link).url,page.href);
release();
assert.equal(currentMachineLink(link).included,false);
console.log('Machine share links preserve committed choices, camera and part IDs, reject mismatches and leave preferences alone.');
