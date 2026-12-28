import {moveLabels} from '../site/viewer/locales/printer-actions.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../site/viewer/vendor/three.module.js';
import {compileVirtualPrinter,createVirtualPlayback,virtualSettingsFromAdapter} from '../site/viewer/virtual-printer-emulator.mjs';

// Exercise the actual panel handlers with a delayed frame timestamp. A frame's
// timestamp marks the frame start and may precede the Play click's clock read.
class Element {
 constructor(){this.children=[];this.value='';this.textContent='';this.disabled=false;this.classList={add(){},toggle(){}}}
 set innerHTML(html){
  this.html=html;this.nodes=new Map();
  for(const [tag,id] of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){
   const node=new Element();node.disabled=/\bdisabled\b/.test(tag);this.nodes.set(id,node);
  }
  const prefix=this.id.slice(0,-'gcodePanel'.length);
  this.nodes.get(prefix+'gcodeSpeed').value='1';
  const metadata=new Element();metadata.value='{}';this.nodes.set(prefix+'gcodeMetadata',metadata);
 }
 get innerHTML(){return this.html}
 setAttribute(key,value){this[key]=value}
 removeAttribute(key){delete this[key]}
 querySelector(selector){return selector==='summary'?new Element():this.nodes.get(selector.slice(1))}
 append(...children){this.children.push(...children)}
 after(){}
}
const frames=new Map(),cleanups=[];let request=0,clock=1000,pose=[0,0,10];
const document={createElement:()=>new Element(),documentElement:{lang:'en'},body:{dataset:{}},hidden:false};
let languageChanged;
const context={moveLabels,THREE,compileVirtualPrinter,createVirtualPlayback,virtualSettingsFromAdapter,document,window:{},structuredClone,performance:{now:()=>clock},
 workspaceFrame:callback=>{frames.set(++request,callback);return request},cancelAnimationFrame:id=>frames.delete(id),
 workspaceTask:run=>run(),workspaceListen(target,type,callback){if(type==='rig-language-change')languageChanged=callback},onWorkspaceDispose:callback=>cleanups.push(callback)};
const code=(await readFile(new URL('../site/viewer/gcode-panel.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'');
vm.createContext(context);vm.runInContext(code,context);
const container=new Element(),settings={initial:[0,0,10],limits:{X:[0,100],Y:[0,100],Z:[0,100]}};
const options={container,profile:{},adapter:{},scene:new THREE.Group(),setPose:xyz=>{pose=[...xyz]},getPose:()=>[...pose],getLimits:()=>settings.limits,getFirmwareSettings:()=>settings,render(){},drawPath:false};
const controller=context.setupGcodePanel(options);
const panel=container.children[0],get=id=>panel.querySelector('#'+id);
get('gcodeText').value='G90\nG1 X10 F600\nG4 P1000';get('gcodeMacros').value='';
get('gcodeCompile').onclick();assert.equal(document.body.dataset.gcodeComplete,'true');
function frame(frameStart,actualNow){clock=actualNow;const [id,callback]=frames.entries().next().value;frames.delete(id);callback(frameStart)}
function healthy(){assert.equal(document.body.dataset.gcodeComplete,'true');assert.equal(get('gcodePlay').disabled,false);assert(!get('gcodeStatus').textContent.includes('clock reversed'))}
get('gcodePlay').onclick();frame(999.5,1010);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.01);assert.equal(pose[0],.1);
frame(1020,1025);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.025);
get('gcodePlay').onclick();assert.equal(frames.size,0);assert.equal(controller.playing,false);
clock=3000;get('gcodePlay').onclick();frame(2990,3010);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.035);
frame(4980,4990);healthy();assert.equal(controller.playing,false);assert.equal(Number(document.body.dataset.gcodeTime),2);assert.equal(frames.size,0);
// Play at the end must restart from the original program position.
clock=6000;get('gcodePlay').onclick();frame(5990,6010);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.01);assert.equal(pose[0],.1);
document.hidden=true;frame(6020,6030);assert.equal(controller.playing,false);assert.equal(frames.size,0);healthy();
document.hidden=false;clock=7000;get('gcodePlay').onclick();frame(6990,7010);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.02);
for(const dispose of cleanups.splice(0))dispose();assert.equal(frames.size,0);assert.equal(controller.playing,false);

// Exercise the prefixed controls used by embedded panels, including live language changes.
let blocked=false;
const host=new Element(),nav=context.setupGcodePanel({...options,container:host,idPrefix:'rig_',beforePlayback(){if(blocked)throw Error('Playback blocked')}});
const field=id=>host.children[0].querySelector('#rig_gcode'+id);
const prev=field('PrevMove'),next=field('NextMove');
function available(back,forward){assert.equal(prev.disabled,!back);assert.equal(next.disabled,!forward)}
available(false,false);
assert.deepEqual([prev.textContent,next.textContent],['Previous move','Next move']);
const labels=new Set();
for(const lang of ['en','ja','es','ko','ru','de','zh-Hans','zh-Hant']){
 document.documentElement.lang=lang;languageChanged();
 assert(prev.textContent&&next.textContent&&prev.textContent!==next.textContent);
 labels.add(prev.textContent);labels.add(next.textContent);
}
assert.equal(labels.size,16);
function compile(text,macros=''){
 field('Text').value=text;field('Text').oninput();field('Macros').value=macros;field('Compile').onclick();
}
function at(index){
 const event=nav.result.events[index-1],cursor=nav.capture().cursor;
 assert.equal(cursor.event_index,index);assert.equal(cursor.time_s,event.elapsed_s);
 assert.deepEqual(pose,event.to.slice(0,3));assert(field('Line').textContent.includes(event.text));
 assert.equal(field('Frame')['aria-valuetext'],field('Time').textContent);
}
// Two moves share one macro call line. The first ends before the fan command
// at the same instant, well below the slider's normal 10 ms increment.
compile('G90\nG1 F600\nPAIR\nG4 P500\nG1 X0.05\nG1 E1\nM107',
 '[gcode_macro PAIR]\ngcode:\n  G1 X0.025\n  M106 S255\n  G0 X0.05');
assert.equal(nav.result.complete,true);available(false,true);
next.onclick();at(4);available(false,true);
assert.match(field('Line').textContent,/PAIR:/);assert.match(field('VirtualState').textContent,/ 0%/);
assert.equal(field('Time').textContent,'0.0025 / 0.605 s');
field('Step').onclick();at(5);available(true,true);assert.match(field('VirtualState').textContent,/ 100%/);
prev.onclick();at(4);assert.match(field('VirtualState').textContent,/ 0%/);
field('Play').onclick();frame(clock,clock+1);assert(nav.playing);available(true,true);
prev.onclick();at(4);assert.equal(nav.playing,false);assert.equal(frames.size,0);
next.onclick();at(6);available(true,true);const saved=nav.capture();
nav.seekTime(.25);prev.onclick();at(6);
next.onclick();at(9);available(true,false);assert.match(field('Line').textContent,/E 1\.000 mm/);
prev.onclick();at(6);prev.onclick();at(4);field('Start').onclick();available(false,true);
assert.equal(nav.capture().cursor.event_index,0);

compile('G1 F900\nG4 P100');available(false,false);assert.equal(field('Step').disabled,false);
nav.restore(saved);at(6);available(true,true);next.onclick();at(9);
field('Text').oninput();available(false,false);assert.equal(field('Frame')['aria-valuetext'],undefined);
compile('G1 X1 F600\nG999');assert.equal(nav.result.complete,false);available(false,false);
compile('G1 X1 F600');pose[0]=5;next.onclick();available(false,false);
assert.equal(nav.result,null);assert.equal(pose[0],5);
compile('G1 X1 F600');blocked=true;next.onclick();available(false,false);
assert.equal(nav.result,null);assert.equal(pose[0],0);assert.equal(field('Status').textContent,'Playback blocked');
for(const dispose of cleanups)dispose();
console.log('G-code panel playback clock, exact move navigation, language changes, restore and safety guards passed.');
