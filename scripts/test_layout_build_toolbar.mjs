import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';
import {createLayoutBuildToolbar} from '../site/layout/layout-build-toolbar.mjs';
import {createLayoutTranslator,supportedLanguages} from '../site/layout/layout-i18n.mjs';

const doc=new TestDocument(),container=doc.createElement('nav'),actions=[];
doc.body.append(container);
const toolbar=createLayoutBuildToolbar({container,t:createLayoutTranslator('en'),onAction:a=>actions.push(a)});
const button=kind=>container.querySelector(`[data-layout-build=${kind}]`);
const expected=[{type:'select-tool'},{type:'open-printer-catalog'},{type:'add',kind:'desk'},{type:'add',kind:'shelf'},
  {type:'room-opening-place',kind:'window'},{type:'room-opening-place',kind:'door',motion:'hinged'},{type:'room-opening-place',kind:'door',motion:'sliding'},{type:'room-opening-place',kind:'vent'}];
for(const kind of ['select','printer','desk','shelf','window','hinged','sliding','vent'])button(kind).click();
assert.deepEqual(actions,expected,'Scene tools must use normal placement commands, not directly create objects');
assert.equal(button('vent').tabIndex,0);assert.equal(button('select').tabIndex,-1);
assert.equal(button('vent').getAttribute('aria-keyshortcuts'),'8');
assert.equal(container.querySelectorAll('button').length,8);
assert.equal(button('select').getAttribute('aria-pressed'),'true');
for(const [state,kind]of [[{placementKind:'desk'},'desk'],[{placementKind:'shelf'},'shelf'],[{placementKind:'printer'},'printer'],[{openingTool:{kind:'window'}},'window'],[{openingTool:{kind:'door',motion:'sliding'}},'sliding'],[{openingTool:{kind:'vent'}},'vent'],[{openingTool:{kind:'door'}},'hinged'],[{openingTool:{kind:'vent'}},'vent'],[{},'select']]){
  toolbar.setState(state);assert.equal(button(kind).getAttribute('aria-pressed'),'true');
  assert.equal(container.querySelectorAll('button').filter(b=>b.getAttribute('aria-pressed')==='true').length,1);
}
toolbar.setState({placementKind:'group'});assert(!container.querySelectorAll('button').some(b=>b.getAttribute('aria-pressed')==='true'));
const key=(value,extra={})=>{const e={key:value,target:{closest:()=>null},preventDefault(){this.defaultPrevented=true;},...extra};return {handled:toolbar.handleKey(e),event:e};};
for(let n=1;n<=8;n++){const r=key(String(n));assert(r.handled&&r.event.defaultPrevented);assert.deepEqual(actions.at(-1),expected[n-1]);}
for(const value of ['0','9','F8'])assert.equal(key(value).handled,false);
for(const extra of [{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{repeat:true},{isComposing:true},{defaultPrevented:true},{target:{closest:()=>({})}}]){
  const before=actions.length;for(const value of ['3','8'])assert.equal(key(value,extra).handled,false);assert.equal(actions.length,before);
}
for(const state of [{busy:true},{roomEditing:true}]){
  toolbar.setState(state);const before=actions.length;
  for(const b of container.querySelectorAll('button')){assert(b.disabled);b.click();}
  assert.equal(key('5').handled,false);assert.equal(key('8').handled,false);assert.equal(actions.length,before);
}
toolbar.setState({});
const buttons=container.querySelectorAll('button'),first=button('select'),last=button('vent');
const css=readFileSync(new URL('../site/layout/layout-build-toolbar.css',import.meta.url),'utf8').replace(/\s+/g,'');
assert(css.includes('container:layout-tools/inline-size;'));
assert.match(css,/display:grid;[^}]*grid-template-columns:repeat\(8,minmax\(44px,1fr\)\);[^}]*gap:3px/);
assert.match(css,/@containerlayout-tools\(width<373px\)\{[^}]*grid-template-columns:repeat\(4,minmax\(44px,1fr\)\)/);
assert.match(css,/min-height:48px/);

// The DOM fixture has no layout engine. Simulate the two possible row arrangements.
let columns=8;
buttons.forEach((b,i)=>Object.defineProperty(b,'offsetTop',{get:()=>Math.floor(i/columns)*51}));
function navigate(from,key,to){
  let prevented=false,stopped=false;
  for(const fn of from.listeners.get('keydown'))fn({key,preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});
  assert.equal(prevented,!!to);assert.equal(stopped,!!to);
  if(to){
    assert.equal(doc.activeElement,to);assert.equal(to.tabIndex,0);assert.equal(from.tabIndex,-1);
    assert.equal(buttons.filter(b=>b.tabIndex===0).length,1);
  }
}
const actionCount=actions.length;
navigate(first,'ArrowRight',button('printer'));
navigate(button('printer'),'Home',first);
navigate(first,'ArrowLeft',last);
navigate(last,'ArrowRight',first);
navigate(first,'End',last);
navigate(last,'ArrowUp');
columns=4;
navigate(last,'ArrowUp',button('shelf'));
navigate(button('shelf'),'ArrowDown',last);
navigate(last,'Home',first);
navigate(first,'ArrowDown',button('window'));
navigate(button('window'),'ArrowLeft',button('shelf'));
navigate(button('shelf'),'ArrowRight',button('window'));
columns=8;
navigate(button('window'),'ArrowDown');
assert.equal(doc.activeElement,button('window'));assert.equal(actions.length,actionCount);

const languages=supportedLanguages;
assert.equal(languages.length,8);
for(const language of languages){
  const t=createLayoutTranslator(language);
  toolbar.setLocale(t);
  for(const [index,b]of buttons.entries()){
    const label=b.querySelector('[data-tool-label]'),text=t(label.dataset.toolLabel);
    assert(text&&!text.includes('layout.'));assert.equal(label.textContent,text);
    assert.equal(b.getAttribute('aria-label'),text);assert.equal(b.title,`${text} (${index+1})`);
    assert.equal(b.getAttribute('aria-keyshortcuts'),String(index+1));
    assert.equal(b.querySelector('kbd').textContent,String(index+1));
    assert.equal(b.querySelector('svg').getAttribute('aria-hidden'),'true');
  }
  assert.equal(last.getAttribute('aria-label'),t('layout.openings.vent'));
}
toolbar.dispose();const before=actions.length;assert.equal(key('1').handled,false);first.click();assert.equal(actions.length,before);assert(container.hidden&&!container.children.length);
console.log(JSON.stringify({passed:true,scene_tools:8,languages:languages.length,normal_commands:true,busy_and_text_shortcut_guards:true,roving_focus:true,scope:'Build-toolbar DOM transactions; application/browser and actual catalog placement checked separately.'}));
