import {moveLabels,moveNumberLabels,selectLineTitles} from '../site/viewer/locales/printer-actions.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../site/viewer/vendor/three.module.js';
import {compileVirtualPrinter,createVirtualPlayback,virtualSettingsFromAdapter} from '../site/viewer/virtual-printer-emulator.mjs';

// Exercise the actual panel handlers with a delayed frame timestamp. A frame's
// timestamp marks the frame start and may precede the Play click's clock read.
class Element {
 constructor(){this.children=[];this.value='';this.textContent='';this.disabled=false;this.classList={add(){},toggle(){}}}
 set value(value){this.raw=String(value).replace(/\r\n?/g,'\n')}
 get value(){return this.raw}
 focus(){document.activeElement=this}
 setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end}
 scrollIntoView(){this.reveals=(this.reveals??0)+1}
 // Three visible rows, with a soft wrap every 40 characters.
 get clientWidth(){return 320}
 get clientHeight(){return 48}
 get scrollHeight(){return this.value.split('\n').reduce((n,s)=>n+16*Math.max(1,Math.ceil(s.length/40)),0)}
 cloneNode(){const probe=new Element();probe.style={};return probe}
 remove(){}
 set innerHTML(html){
  this.html=html;this.nodes=new Map();
  for(const [tag,id] of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){
   const node=new Element();node.step=tag.match(/\bstep="([^"]+)"/)?.[1];node.disabled=/\bdisabled\b/.test(tag);this.nodes.set(id,node);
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
const context={getComputedStyle:()=>({}),URL,moveLabels,moveNumberLabels,selectLineTitles,THREE,compileVirtualPrinter,createVirtualPlayback,virtualSettingsFromAdapter,document,window:{PointerEvent:class{}},structuredClone,performance:{now:()=>clock},
 workspaceFrame:callback=>{frames.set(++request,callback);return request},cancelAnimationFrame:id=>frames.delete(id),
 workspaceTask:run=>run(),workspaceListen(target,type,callback){
  if(type==='rig-language-change')languageChanged=callback;
  if(target instanceof Element)target['on'+type]=callback;
 },onWorkspaceDispose:callback=>cleanups.push(callback)};
const panelURL=new URL('../site/viewer/gcode-panel.js',import.meta.url);
const code=(await readFile(panelURL,'utf8')).replaceAll('import.meta.url',JSON.stringify(panelURL.href)).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'');
vm.createContext(context);vm.runInContext(code,context);
assert.equal(context.inputLines('G90 ;note\nG91\nG4 P100','G90 ;note\rG91\nG4 P100'),null);
assert.deepEqual([...context.inputLines('G90\nG4 P100','G90\r\nG4 P100').starts],[0,4]);
const container=new Element(),settings={initial:[0,0,10],limits:{X:[0,100],Y:[0,100],Z:[0,100]}};
const options={container,profile:{},adapter:{},scene:new THREE.Group(),setPose:xyz=>{pose=[...xyz]},getPose:()=>[...pose],getLimits:()=>settings.limits,getFirmwareSettings:()=>settings,render(){},drawPath:false};
const controller=context.setupGcodePanel(options);
const panel=container.children[0],get=id=>panel.querySelector('#'+id);
assert(get('gcodeMoveNumber').disabled&&get('gcodeJumpMove').disabled);
get('gcodeText').value='G90\nG1 X10 F600\nG4 P1000';get('gcodeMacros').value='';
get('gcodeCompile').onclick();assert.equal(document.body.dataset.gcodeComplete,'true');
function frame(frameStart,actualNow){clock=actualNow;const [id,callback]=frames.entries().next().value;frames.delete(id);callback(frameStart)}
function healthy(){assert.equal(document.body.dataset.gcodeComplete,'true');assert.equal(get('gcodePlay').disabled,false);assert(!get('gcodeStatus').textContent.includes('clock reversed'))}
get('gcodePlay').onclick();frame(999.5,1010);healthy();assert.equal(Number(document.body.dataset.gcodeTime),.01);assert.equal(pose[0],.1);
assert.equal(get('gcodeMoveCount').textContent,'1 / 1');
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
const number=field('MoveNumber'),count=field('MoveCount'),jump=field('JumpMove'),label=field('MoveLabel');
function typeMove(value,event={}){number.value=value;number.oninput(event)}
function enterMove(options={}){
 let handled=false;
 number.onkeydown({key:'Enter',preventDefault(){handled=true},...options});
 return handled;
}
function clearedMoves(display=''){
 assert.equal(number.value,'');assert.equal(number.disabled,true);assert.equal(jump.disabled,true);
 assert.equal(count.textContent,display);assert.equal(number['aria-invalid'],undefined);
}
clearedMoves();assert.equal(label.textContent,'Move number');
assert.match(host.children[0].innerHTML,/for="rig_gcodeMoveNumber"/);
assert.match(host.children[0].innerHTML,/<input id="rig_gcodeMoveNumber" type="text" inputmode="numeric" enterkeyhint="go"/);
assert.match(host.children[0].innerHTML,/<button type="button" id="rig_gcodeJumpMove"/);
assert.equal(number['aria-describedby'],'rig_gcodeMoveCount');assert.equal(jump['aria-controls'],'rig_gcodeFrame');
function available(back,forward){assert.equal(prev.disabled,!back);assert.equal(next.disabled,!forward)}
available(false,false);
assert.deepEqual([prev.textContent,next.textContent],['Previous move','Next move']);
const line=field('Line'),input=field('Text');
assert.equal(line.disabled,true);assert.equal(line['aria-controls'],'rig_gcodeText');
assert.match(host.children[0].innerHTML,/<button type="button" id="rig_gcodeLine"/);
const labels=new Set(),titles=new Set();
for(const lang of ['en','ja','es','ko','ru','de','zh-Hans','zh-Hant']){
 document.documentElement.lang=lang;languageChanged();
 assert(prev.textContent&&next.textContent&&prev.textContent!==next.textContent);
 assert(label.textContent);assert.equal(label.textContent,moveNumberLabels[lang]);
 assert.equal(jump['aria-label'],label.textContent);
 labels.add(prev.textContent);labels.add(next.textContent);
 assert(line.title);titles.add(line.title);
}
assert.equal(labels.size,16);assert.equal(titles.size,8);assert.equal(moveNumberLabels.ja,'移動番号');
function compile(text,macros=''){
 field('Text').value=text;field('Text').oninput();field('Macros').value=macros;field('Compile').onclick();
}
function at(index){
 const event=nav.result.events[index-1],cursor=nav.capture().cursor;
 assert.equal(cursor.event_index,index);assert.equal(cursor.time_s,event.elapsed_s);
 assert.deepEqual(pose,event.to.slice(0,3));assert(field('Line').textContent.includes(event.text));
 assert.equal(Number.parseInt(field('Line').textContent,10),event.line);
 assert.equal(Number(field('Frame').value),event.elapsed_s);
 assert.equal(field('Frame')['aria-valuetext'],field('Time').textContent);
}
function selectLine(expected,start=input.value.indexOf(expected)){
 assert.equal(line.disabled,false);assert.equal(line.hidden,false);assert(start>=0);
 const before=nav.capture(),xyz=[...pose],text=input.value,reveals=input.reveals??0;
 const display=()=>[line.textContent,field('Time').textContent,field('Frame').value,field('Frame')['aria-valuetext'],field('VirtualState').textContent];
 const displayed=display();
 document.activeElement=line;line.onclick();
 assert.equal(document.activeElement,input);assert.equal(input.reveals,reveals+1);
 assert.equal(input.value,text);assert.equal(input.selectionStart,start);
 assert.equal(input.selectionEnd,start+expected.length);
 assert.equal(text.slice(input.selectionStart,input.selectionEnd),expected);
 assert.equal(nav.playing,false);assert.equal(frames.size,0);
 assert.deepEqual(nav.capture(),before);assert.deepEqual(pose,xyz);assert.deepEqual(display(),displayed);
}
function unavailableLine(){
 const reveals=input.reveals;
 assert.equal(line.disabled,true);line.onclick();assert.equal(input.reveals,reveals);
}
// Two moves share one macro call line. The first ends before the fan command
// at the same instant, well below the slider's normal 10 ms increment.
compile('G90\nG1 F600\nPAIR\nG4 P500\nG1 X0.05\nG1 E1\nM107',
 '[gcode_macro PAIR]\ngcode:\n  G1 X0.025\n  M106 S255\n  G0 X0.05');
assert.equal(nav.result.complete,true);available(false,true);
assert.equal(count.textContent,'0 / 3');assert.equal(number.disabled,false);assert(jump.disabled);
next.onclick();at(4);available(false,true);assert.equal(count.textContent,'1 / 3');
assert.match(field('Line').textContent,/PAIR:/);assert.match(field('VirtualState').textContent,/ 0%/);
assert.equal(field('Time').textContent,'0.0025 / 0.605 s');
const slider=field('Frame');
assert.equal(slider.step,'any');assert.equal(Number(slider.max),nav.result.duration_s);
field('Play').onclick();frame(clock,clock);at(4);
field('Play').onclick();at(4);assert.equal(frames.size,0);assert.match(field('VirtualState').textContent,/ 0%/);
field('Play').onclick();clock+=100;selectLine('PAIR');at(4);
field('Step').onclick();at(5);selectLine('PAIR');available(true,true);assert.equal(count.textContent,'1 / 3');assert.match(field('VirtualState').textContent,/ 100%/);
prev.onclick();at(4);assert.match(field('VirtualState').textContent,/ 0%/);
field('Play').onclick();frame(clock,clock+1);assert(nav.playing);available(true,true);
prev.onclick();at(4);assert.equal(nav.playing,false);assert.equal(frames.size,0);
next.onclick();at(6);available(true,true);const saved=nav.capture();
nav.seekTime(.25);assert.equal(count.textContent,'2 / 3');prev.onclick();at(6);
next.onclick();at(9);available(true,false);assert.match(field('Line').textContent,/E 1\.000 mm/);
prev.onclick();at(6);prev.onclick();at(4);field('Start').onclick();available(false,true);
assert.equal(nav.capture().cursor.event_index,0);

// Only an explicit confirmation of an in-range integer can interrupt playback.
assert.equal(count.textContent,'0 / 3');
field('Play').onclick();frame(clock,clock+1);
const moving=nav.capture();
assert.equal(count.textContent,'1 / 3');
for(const value of ['',' ','0','4','-1','+2','1.0','2e0','0x2','1 2','2x','②','9'.repeat(400)]){
 typeMove(value);assert(jump.disabled);assert.equal(number['aria-invalid'],value?'true':undefined);
 jump.onclick();enterMove();
}
typeMove('2');assert(!jump.disabled);assert.equal(number['aria-invalid'],undefined);
for(const key of ['isComposing','ctrlKey','shiftKey','metaKey','altKey','defaultPrevented']){
 assert.equal(enterMove({[key]:true}),false);
}
assert.equal(enterMove({keyCode:229}),false);assert.equal(enterMove({key:'ArrowUp'}),false);
assert(enterMove({repeat:true}));
number.oncompositionstart();typeMove('２',{isComposing:true});assert(jump.disabled);
assert.equal(enterMove(),false);jump.onclick();number.oncompositionend();
assert(!jump.disabled);assert.deepEqual(nav.capture(),moving);
document.documentElement.lang='ja';languageChanged();assert.equal(jump['aria-label'],'移動番号 2');
frame(clock,clock+1);assert.equal(number.value,'２');assert.equal(count.textContent,'1 / 3');
const beforePress=nav.capture();
jump.onpointerdown();clock+=1000;jump.onpointerup();jump.onclick({detail:1});
jump.onpointerdown();jump.onpointercancel();jump.onclick({detail:1});
jump.onpointerdown();typeMove('1');jump.onpointerup();jump.onclick({detail:1});
assert.deepEqual(nav.capture(),beforePress);assert(nav.playing);assert.equal(frames.size,1);
typeMove('２');assert(enterMove({code:'NumpadEnter'}));at(6);assert.deepEqual(nav.capture(),saved);
assert.equal(nav.playing,false);assert.equal(frames.size,0);assert.equal(count.textContent,'2 / 3');
assert.equal(number.value,'');assert(jump.disabled);selectLine('PAIR');
typeMove('1');jump.onpointerdown();at(6);jump.onpointerup();clock+=700;
jump.onclick({pointerType:'touch',detail:1});at(4);
assert.equal(count.textContent,'1 / 3');assert.match(field('VirtualState').textContent,/ 0%/);
typeMove('3');jump.onclick({detail:0});at(9);available(true,false);
assert.equal(count.textContent,'3 / 3');assert.match(field('Line').textContent,/E 1\.000 mm/);

// 0.5 - 0.4 falls just below 0.1. The exact first endpoint must still
// show the first line and position, including after a round trip.
compile('G1 X1 F600\nG1 X5');
next.onclick();at(1);const first=nav.capture();
next.onclick();at(2);prev.onclick();at(1);
nav.restore(first);at(1);available(false,true);selectLine('G1 X1 F600');assert.equal(input.scrollTop,0);

// Both moves fit inside one keyboard step. Scrubbing can still reach the
// middle of either move, and the thumb reaches the actual program end.
compile('G1 X0.025 F600\nG1 X0.05');
assert.equal(Number(slider.max),.005);
slider.value='0.00375';slider.oninput();available(true,true);
prev.onclick();at(1);next.onclick();at(2);available(true,false);
function arrow(key){
 let handled=false;slider.onkeydown({key,preventDefault(){handled=true}});assert(handled);
}
arrow('ArrowLeft');assert.equal(nav.capture().cursor.time_s,0);
arrow('ArrowRight');at(2);

// Each move lasts exactly 1/1024 s. Pause between frames after an hour
// of program time, then resume from a saved half-completed move.
compile('G4 P3600000\nG91\n'+'G1 X0.015625 F960\n'.repeat(1024));
const moveMs=1000/1024;
nav.seekTime(3600.5);at(514);
field('Play').onclick();frame(clock,clock+4*moveMs);
clock+=1.5*moveMs;field('Play').onclick();
assert.equal(nav.playing,false);assert.equal(frames.size,0);
const midway=nav.capture();
assert.equal(count.textContent,'518 / 1024');
assert.equal(midway.cursor.event_index,519);assert.equal(midway.cursor.time_s,3600+517.5/1024);
assert.equal(field('Time').textContent,'3600.505371 / 3601.00 s');
assert.equal(pose[0],517.5/64);prev.onclick();at(519);
nav.restore(midway);assert.equal(pose[0],517.5/64);available(true,true);
selectLine('G1 X0.015625 F960','G4 P3600000\nG91\n'.length+517*'G1 X0.015625 F960\n'.length);
assert(input.scrollTop>8000);
assert.equal(nav.capture().cursor.time_s,midway.cursor.time_s);assert.equal(nav.playing,false);
clock+=5000;field('Play').onclick();frame(clock,clock+moveMs/2);at(520);
next.onclick();at(521);assert.equal(frames.size,0);prev.onclick();at(520);
arrow('ArrowUp');assert.equal(nav.capture().cursor.time_s,3600+518/1024+.01);

typeMove('1024');enterMove();at(1026);assert.equal(count.textContent,'1024 / 1024');
typeMove('517');enterMove();at(519);assert.equal(count.textContent,'517 / 1024');
typeMove('999');nav.restore(midway);assert.equal(count.textContent,'518 / 1024');
assert.equal(number.value,'');assert(jump.disabled);enterMove();assert.deepEqual(nav.capture(),midway);

// Blank lines, CRLF, wrapped comments and identical commands are physical
// input lines. Select the second occurrence including indentation and spaces.
const command='  G1 X1 F480  ',comment='; '+'説明'.repeat(80);
compile(['','  ','G91',command,comment,'',command,'  ',''].join('\r\n'));
next.onclick();selectLine(command);
field('Play').onclick();frame(clock,clock+62.5);assert(nav.playing);
clock+=200;selectLine(command,input.value.lastIndexOf(command));
assert(input.scrollTop>=9*16);assert.equal(pose[0],1.5);
field('Play').onclick();frame(clock,clock+62.5);assert.equal(pose[0],2);
typeMove('1');field('Metadata').oninput();unavailableLine();clearedMoves();
compile('  G1 X1 F600  ; end  ');next.onclick();selectLine(input.value);
field('Start').onclick();unavailableLine();
next.onclick();typeMove('1');field('Macros').oninput();unavailableLine();clearedMoves();
compile('G1 F900\nG4 P100');available(false,false);assert.equal(field('Step').disabled,false);clearedMoves('0 / 0');
nav.restore(saved);at(6);selectLine('PAIR');available(true,true);next.onclick();at(9);
typeMove('2');field('Text').oninput();unavailableLine();available(false,false);clearedMoves();assert.equal(field('Frame')['aria-valuetext'],undefined);
// Recompilation can also fail without an intervening input event.
nav.restore(first);assert.equal(line.disabled,false);typeMove('1');
input.value='G1 X1 F600\nG999';field('Compile').onclick();
assert.equal(nav.result.complete,false);available(false,false);unavailableLine();clearedMoves();
assert.equal(line.textContent,'');assert.equal(field('Time').textContent,'');
compile('G1 X1 F600');next.onclick();input.value='G1 X2 F600';line.onclick();
assert.equal(nav.result,null);unavailableLine();
compile('G1 X1 F600');pose[0]=5;next.onclick();available(false,false);
assert.equal(nav.result,null);assert.equal(pose[0],5);
compile('G1 X1 F600');blocked=true;next.onclick();available(false,false);
assert.equal(nav.result,null);assert.equal(pose[0],0);assert.equal(field('Status').textContent,'Playback blocked');
blocked=false;

// Recompiling and opening a saved file both replace the move index. Neither
// an unsubmitted value nor a click from the previous index may carry over.
compile('G1 X1 F600');typeMove('1');jump.onpointerdown();field('Compile').onclick();
assert.equal(number.value,'');assert(jump.disabled);
typeMove('1');jump.onpointerup();jump.onclick({detail:1});assert.equal(nav.capture().cursor.event_index,0);
const file=field('ReplayFile');file.files=[{text:async()=>JSON.stringify(saved)}];
await file.onchange();at(6);assert.equal(count.textContent,'2 / 3');
assert.equal(number.value,'');assert(jump.disabled);enterMove();jump.onclick();at(6);
typeMove('1');field('Settings').oninput();clearedMoves();jump.onclick();assert.equal(nav.result,null);
nav.restore(saved);typeMove('2');
const sourceFile=field('FileInput');sourceFile.files=[{text:async()=>'G1 X9 F600'}];
await sourceFile.onchange();clearedMoves();assert.equal(input.value,'G1 X9 F600');
assert.equal(nav.result,null);field('Compile').onclick();assert.equal(count.textContent,'0 / 1');
assert(jump.disabled);enterMove();assert.equal(nav.capture().cursor.event_index,0);
for(const editor of [input,field('Macros'),field('Metadata'),field('Settings')]){
 nav.restore(first);typeMove('2');editor.value+=' ';enterMove();clearedMoves();assert.equal(nav.result,null);
}
nav.restore(first);typeMove('2');pose[0]=5;jump.onclick();clearedMoves();assert.equal(pose[0],5);
nav.restore(first);typeMove('2');blocked=true;enterMove();clearedMoves();
assert.equal(field('Status').textContent,'Playback blocked');assert.equal(pose[0],1);
blocked=false;nav.restore(first);typeMove('2');assert.equal(line.disabled,false);
for(const dispose of cleanups)dispose();
unavailableLine();clearedMoves();jump.onclick();enterMove();assert.equal(pose[0],1);
// Exercise a queued pose. The route accepts a target before applying it.
const queueHost=new Element();let rendered=[0,0,10],goal=null;
const queue=context.setupGcodePanel({...options,container:queueHost,idPrefix:'route_',
 setPose:xyz=>{goal=Array.from(xyz)},getPose:()=>rendered.slice(),getPendingPose:()=>goal});
const q=id=>queueHost.children[0].querySelector('#route_gcode'+id);
function queueMove(){
 rendered=[0,0,10];goal=null;
 q('Text').value='G90\nG1 X5 F600\nG1 X10 F600';q('Macros').value='';q('Compile').onclick();
 q('MoveNumber').value='2';q('MoveNumber').oninput();q('JumpMove').onclick();
 assert.equal(q('MoveCount').textContent,'0 / 2',q('Status').textContent);assert.deepEqual(goal,[10,0,10]);
 assert(q('Save').disabled&&q('MoveNumber').disabled);assert.equal(frames.size,1);
}
queueMove();rendered=[5,0,10];frame(clock,clock);assert.equal(q('MoveCount').textContent,'0 / 2');
rendered=goal;goal=null;frame(clock,clock);assert(!q('Save').disabled&&!q('MoveNumber').disabled);
assert.equal(q('MoveCount').textContent,'2 / 2');assert.equal(frames.size,0);assert(queue.capture());
queueMove();goal=[7,0,10];frame(clock,clock);assert.equal(queue.result,null);assert.equal(frames.size,0);
queueMove();goal=null;frame(clock,clock);assert.equal(queue.result,null);
queueMove();q('Text').oninput();assert.equal(frames.size,0);assert.equal(queue.result,null);
queueMove();cleanups.at(-1)();assert.equal(frames.size,0);
// A real 350 route with multiple deferred frames must only commit once.
const {createCaptured47}=await import('../site/viewer/source47/captured47-state-v14-fixed-terminal.mjs');
const captureInput=JSON.parse(await readFile(new URL('../site/viewer/source47/data/ROUTE350_CAPTURE_BINDINGS_V2.json',import.meta.url),'utf8'));
const ref=captureInput.machines.find(m=>m.size===350).reference_xy_mm;
const initial=[...ref,0],articulated=new Element();let live=initial.slice();
const chain=createCaptured47(captureInput,350,{onApply:row=>{live=[ref[0]+row.xy[0],ref[1]+row.xy[1],0]}});
const routeSettings={initial,limits:{X:[0,350],Y:[0,360],Z:[0,230]}};
const route=context.setupGcodePanel({...options,container:articulated,idPrefix:'chain_',
 getLimits:()=>routeSettings.limits,getFirmwareSettings:()=>routeSettings,
 setPose:([x,y])=>chain.planMove(x-ref[0],y-ref[1]),getPose:()=>live,
 getPendingPose:()=>chain.pendingCount?[chain.target.xy[0]+ref[0],chain.target.xy[1]+ref[1],0]:null});
const r=id=>articulated.children[0].querySelector('#chain_gcode'+id);
r('Text').value='G91\nG1 X2 F600\nG1 X3';r('Macros').value='';r('Compile').onclick();
assert(route.result?.complete,r('Status').textContent);
while(chain.pendingCount)chain.applyNext();
r('MoveNumber').value='2';r('MoveNumber').oninput();r('JumpMove').onclick();
assert(chain.pendingCount>1,r('Status').textContent);
while(chain.pendingCount){
 assert.equal(r('MoveCount').textContent,'0 / 2');chain.applyNext();frame(clock,clock);
}
assert.equal(r('MoveCount').textContent,'2 / 2');
assert(Math.abs(live[0]-ref[0]-5)<1e-7);assert(route.capture());assert.equal(frames.size,0);
cleanups.at(-1)();
console.log('G-code panel playback clock, numbered and adjacent move navigation, source line selection, language changes, restore and safety guards passed.');
