import assert from 'node:assert/strict';
import {createConfigurationDraft} from '../site/viewer/configuration-draft.mjs';
import {setupConfigurationEditor} from '../site/viewer/configuration-editor.mjs';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
const a={id:'a',toolhead:'sb',extruder:'cw2',hotend:'revo'},b={id:'b',toolhead:'xol',extruder:'sherpa',hotend:'revo'},c={...b,id:'c',hotend:'rapido'};
const catalog={dimensions:['toolhead','extruder','hotend'],toolheads:[{id:'sb',label:'SB'},{id:'xol',label:'Xol'}],extruders:[{id:'cw2',label:'CW2'},{id:'sherpa',label:'Sherpa'}],hotends:[{id:'revo',label:'Revo'},{id:'rapido',label:'Rapido'}],variants:[a,b,c]};
const draft=createConfigurationDraft(catalog,a);
assert.equal(draft.pending,false);
assert.equal(draft.choose('toolhead','xol'),true);
assert.equal(draft.current,b);
assert.deepEqual(draft.changes.map(({key,automatic})=>[key,automatic]),[['toolhead',false],['extruder',true]]);
assert.equal(draft.changes[1].from,'CW2');assert.equal(draft.changes[1].to,'Sherpa');
assert.equal(draft.choose('hotend','rapido'),true);assert.equal(draft.current,c);
assert.equal(draft.choose('hotend','missing'),false);assert.equal(draft.current,c);
draft.reset();assert.equal(draft.current,a);assert.deepEqual(draft.changes,[]);
draft.choose('toolhead','xol');draft.choose('toolhead','sb');assert.equal(draft.pending,false);
draft.reset(c);assert.equal(draft.pending,false);draft.choose('hotend','revo');assert.equal(draft.changes.length,1);
assert.equal(draft.changes[0].automatic,false);assert.equal(c.hotend,'rapido');
console.log('Registered configuration drafts: dependent changes, cumulative edits, invalid choice, cancel, revert and immutable applied state passed.');

// Exercise the production tray with the same draft getters and callbacks as the controller.
class EditorDocument extends TestDocument {
 documentElement={lang:'en'};
 getElementById(id){return this.body.querySelector('#'+id)}
 querySelector(selector){return this.body.querySelector(selector)}
 createElement(tag){
  const node=super.createElement(tag);
  Object.defineProperty(node,'parentElement',{get:()=>node.parentNode});
  node.prepend=child=>{child.remove();child.parentNode=node;node.children.unshift(child)};
  const insert=(child,offset)=>{
   child.remove();child.parentNode=node.parentNode;
   node.parentNode.children.splice(node.parentNode.children.indexOf(node)+offset,0,child);
  };
  node.before=child=>insert(child,0);node.after=child=>insert(child,1);
  node.closest=selector=>{
   for(let el=node;el;el=el.parentNode)if(selector==='[hidden]'?el.hidden:el.matches(selector))return el;
   return null;
  };
  node.classList.toggle=(name,on)=>{
   if(on)node.classList.add(name);
   else node.className=node.className.split(' ').filter(value=>value!==name).join(' ');
  };
  node.click=()=>{if(!node.disabled)node.onclick?.()};
  node.scrollIntoView=options=>{node.scrolled=options};
  return node;
 }
}

function checkEditor(wide){
 const doc=new EditorDocument(),view=new EventTarget();
 view.matchMedia=()=>({matches:wide});
 globalThis.document=doc;globalThis.window=view;
 const add=(tag,id,parent=doc.body)=>{const node=doc.createElement(tag);node.id=id;parent.append(node);return node};
 const get=id=>doc.getElementById(id);
 const tab=add('button','tab-configuration'),panel=add('div','panel-configuration');
 panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
 tab.onclick=()=>{panel.hidden=false};
 const root=add('details','configurationControls',panel);
 for(const id of catalog.dimensions)add('select',id+'Config',root);
 const target=get('extruderConfig');target.setAttribute('aria-describedby','safetyNote');
 const status=add('p','configStatus',root),save=add('button','saveConfiguration',add('div','footer'));
 const staged=createConfigurationDraft(catalog,a),calls=[];
 const editor=setupConfigurationEditor(catalog,{
  ids:catalog.dimensions,apply:()=>calls.push('apply'),discard:()=>calls.push('discard'),undo:()=>calls.push('undo'),
 });
 const render=(busy=false,actual=a)=>editor.update({actual,draft:staged,busy,canUndo:true});
 const tray=get('configurationDraft'),review=tray.querySelector('details'),summary=review.querySelector('summary');
 const list=review.querySelector('ul'),row=id=>review.querySelector('[aria-controls="'+id+'Config"]');
 const apply=get('applyConfiguration'),discard=get('discardConfiguration'),undo=get('configurationOverview').querySelector('button');
 render();
 assert.equal(tray.hidden,true);assert.equal(save.disabled,false);assert.equal(undo.hidden,false);
 staged.choose('toolhead','xol');render();
 assert.equal(review.open,wide);assert.equal(tray.hidden,false);assert.equal(undo.hidden,true);
 assert.equal(status.dataset.pending,'true');assert.equal(save.disabled,true);
 assert.match(summary.textContent,/2 changes.*Companion change 1.*SB→Xol/);
 assert.match(row('toolhead').textContent,/Selected.*SB→Xol/);
 assert.match(row('extruder').textContent,/Companion change.*CW2→Sherpa/);
 assert.match(row('extruder').getAttribute('aria-label'),/Open settings.*Current.*CW2.*Selected.*Sherpa/);
 assert.equal(target.getAttribute('aria-describedby'),'safetyNote extruderChoiceHelp');
 assert.match(get('extruderChoiceHelp').textContent,/Companion change.*CW2→Sherpa/);
 assert.equal(get('hotendChoiceHelp').hidden,true);

 // Passing through the installed option with the same picker must not reset a manual toggle.
 const picker=get('toolheadConfig');picker.focus();review.open=!wide;
 list.scrollTop=review.open?26:0;
 staged.choose('toolhead','sb');render();
 assert.ok(tray.hidden&&apply.disabled&&discard.disabled&&!save.disabled);
 assert.equal(doc.activeElement,picker);assert.equal(picker.scrolled.block,'nearest');
 apply.click();discard.click();
 list.scrollTop=0; // No remaining content to scroll.
 staged.choose('toolhead','xol');render();
 assert.equal(review.open,!wide);assert.equal(list.scrollTop,wide?0:26);assert.equal(doc.activeElement,picker);
 assert.ok(undo.disabled);undo.click();assert.deepEqual(calls,[]);

 // Scrolling, keyboard focus and the latest preview are independent.
 review.open=true;list.scrollTop=38;
 const companion=row('extruder'),head=row('toolhead'),hotend=get('hotendConfig');
 hotend.focus();staged.choose('hotend','rapido');render();
 assert.equal(review.open,true);assert.equal(list.scrollTop,38);
 assert.equal(list.firstChild.firstChild,head);assert.match(summary.textContent,/Revo→Rapido/);
 assert.equal(doc.activeElement,hotend);assert.equal(hotend.scrolled.block,'nearest');
 companion.focus();render();
 assert.equal(row('extruder'),companion);assert.equal(doc.activeElement,companion);assert.ok(list.contains(companion));
 row('hotend').focus();staged.choose('hotend','revo');render();
 assert.equal(row('hotend'),null);assert.equal(doc.activeElement,summary);
 assert.equal(list.scrollTop,38);assert.equal(review.open,true);
 companion.focus();
 const escape=new Event('keydown',{cancelable:true});escape.key='Escape';
 for(const listener of review.listeners.get('keydown'))listener(escape);
 assert.ok(escape.defaultPrevented&&!review.open);assert.equal(doc.activeElement,summary);
 assert.deepEqual(calls,[]);assert.equal(staged.current,b);

 review.open=true;panel.hidden=true;root.open=false;target.parentElement.open=false;
 row('extruder').click();
 assert.equal(panel.hidden,false);assert.ok(root.open&&target.parentElement.open);
 assert.equal(doc.activeElement,target);assert.equal(target.scrolled.block,'center');
 assert.equal(review.open,wide);assert.deepEqual(calls,[]);assert.equal(staged.current,b);
 review.open=false;staged.choose('hotend','rapido');render();
 assert.equal(review.open,false,'A user collapse survives cumulative edits');
 assert.match(summary.textContent,/3 changes.*Companion change 1.*Revo→Rapido/);
 doc.documentElement.lang='ja';view.dispatchEvent(new Event('rig-language-change'));
 assert.match(summary.textContent,/変更 3項目.*連動変更 1.*Revo→Rapido/);
 assert.equal(row('extruder'),companion);assert.match(companion.getAttribute('aria-label'),/連動変更/);
 assert.match(row('extruder').textContent,/連動変更.*CW2→Sherpa/);
 assert.equal(staged.current,c);
 // Explicitly selecting the companion clears its automatic flag without changing the assembly.
 assert.equal(staged.choose('extruder','sherpa'),true);render();
 assert.equal(staged.current,c);assert.doesNotMatch(review.textContent,/連動変更/);
 assert.match(summary.textContent,/CW2→Sherpa/);
 assert.match(get('extruderChoiceHelp').textContent,/選択中.*CW2→Sherpa/);
 assert.equal(row('extruder'),companion);assert.doesNotMatch(companion.getAttribute('aria-label'),/連動変更/);
 assert.equal(review.open,false);assert.equal(list.scrollTop,38);assert.equal(doc.activeElement,target);
 assert.equal(target.scrolled.block,'nearest');

 const stale=row('hotend');
 render(true);
 assert.ok(apply.disabled&&discard.disabled&&save.disabled&&row('hotend').disabled);
 stale.click();apply.click();discard.click();
 assert.equal(doc.activeElement,target);assert.deepEqual(calls,[]);
 render();assert.equal(apply.disabled,false);assert.equal(staged.pending,true);
 discard.click();assert.deepEqual(calls,['discard']);
 staged.reset();render();
 assert.equal(tray.hidden,true);assert.equal(row('hotend'),null);assert.equal(save.disabled,false);
 assert.equal(get('extruderChoiceHelp').hidden,true);assert.equal(get('extruderChoiceHelp').textContent,'');
 assert.ok(!target.className.includes('configuration-changed'));
 stale.click();assert.equal(doc.activeElement,target);
 undo.click();assert.deepEqual(calls,['discard','undo']);

 staged.reset(c);staged.choose('hotend','revo');render(false,c);
 assert.equal(review.open,wide);assert.match(summary.textContent,/Rapido→Revo/);
 assert.doesNotMatch(summary.textContent,/連動変更/);
 staged.invalidateApplied();render(false,null);
 assert.ok(!tray.hidden&&review.hidden&&discard.disabled&&save.disabled&&!apply.disabled);
 assert.equal(review.querySelectorAll('li').length,0);assert.equal(apply.textContent,'CADを再読み込み');
 apply.click();assert.deepEqual(calls,['discard','undo','apply']);
}
const previousDocument=globalThis.document,previousWindow=globalThis.window;
try{checkEditor(true);checkEditor(false)}
finally{
 if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
 if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
}
console.log('Configuration tray: comparisons, linked choices, control navigation, language changes, busy state and retry passed.');
