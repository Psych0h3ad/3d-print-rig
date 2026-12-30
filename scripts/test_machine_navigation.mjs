import assert from 'node:assert/strict';
import {setupMachineNavigation,selectMachineCandidate,machineChoices} from '../site/viewer/machines.js';
const nodes=new Map();
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.listeners={};this.classList={toggle(){}};this.value=''}
 set id(v){this._id=v;nodes.set('#'+v,this)}get id(){return this._id}
 setAttribute(){}before(){}after(){}append(...c){this.children.push(...c)}replaceChildren(...c){this.children=c;this.value=c[0]?.value||''}
 addEventListener(type,f){(this.listeners[type]||=[]).push(f)}change(value){this.value=String(value);for(const f of this.listeners.change||[])f()}
}
const select=new Element('select');select.id='machineConfig';const label=new Element('label');nodes.set('label[for="machineConfig"]',label);
globalThis.document={querySelector:s=>nodes.get(s),createElement:t=>new Element(t),body:{dataset:{}}};const assigned=[];globalThis.location={href:'https://example.test/viewer/?configuration=abc&lang=en',assign:u=>assigned.push(new URL(u))};globalThis.history={replaceState(){}};const saved=new Map();globalThis.localStorage={setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)||null};
setupMachineNavigation('siboor_trident_350');const count=nodes.size;setupMachineNavigation('siboor_trident_350');assert.equal(nodes.size,count);
for(const row of machineChoices.filter(m=>m.available!==false)){
 assert(selectMachineCandidate(select,row.id));assert.equal(select.value,row.id);
 for(const key of ['Family','Size','Vendor'])assert.equal(nodes.get('#machine'+key).value,String(row[key.toLowerCase()]));
 assert.equal(nodes.get('#showMachine').disabled,row.id==='siboor_trident_350');
}
assert(selectMachineCandidate(select,'siboor_trident_350'));
for(const bad of ['unknown',...machineChoices.filter(m=>m.available===false).map(m=>m.id)]){
 assert.equal(selectMachineCandidate(select,bad),false);assert.equal(select.value,'siboor_trident_350');
}
assert.equal(assigned.length,0);assert.equal(saved.size,0);
location.href+='&analytics=off';
nodes.get('#machineFamily').change('v24');nodes.get('#machineVendor').change('voron');nodes.get('#machineSize').change(250);select.change('voron_v24_250_printed');assert.equal(assigned.length,0);assert.equal(nodes.get('#showMachine').disabled,false);nodes.get('#showMachine').onclick();assert.equal(assigned.length,1);assert.equal(assigned[0].searchParams.get('machine'),'voron_v24_250_printed');assert.equal(saved.get('3d-print-rig-last-configuration-siboor_trident_350'),'abc');
nodes.get('#machineVendor').change('fysetc');nodes.get('#machineSize').change(350);assert.equal(nodes.get('#showMachine').disabled,true);nodes.get('#showMachine').onclick();assert.equal(assigned.length,1,'Unavailable CAD must not navigate');
assert.equal(assigned[0].searchParams.get('analytics'),'off');
assert.equal(assigned[0].searchParams.get('lang'),'en','Explicit language survives printer navigation');
console.log('Machine navigation: staged family/vendor/size/spec choices, one explicit navigation, unavailable CAD and duplicate initialization passed.');
