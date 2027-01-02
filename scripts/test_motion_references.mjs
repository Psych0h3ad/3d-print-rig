import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {supportedLanguages} from '../site/viewer/languages.mjs';
import {copy} from '../site/references/motion-copy.mjs';
import {flyerSpan, flyerPoint, bindMotion} from '../site/references/motion-engine.mjs';

const read = path => readFileSync(new URL('../site/' + path, import.meta.url), 'utf8').replaceAll('\r\n','\n');
const app = read('references/motion.mjs');
const page = read('references/motion.html');
const gallery = read('viewer/machines.html');
for (const [parent, files] of [[page, ['motion.css', 'motion.mjs']], [gallery, ['motion-links.css', 'motion-links.mjs']], [app, ['motion-babybelt.mjs', 'motion-copy.mjs', 'motion-engine.mjs']]]) {
  for (const name of files) {
    const hash = createHash('sha256').update(read('references/' + name)).digest('hex').slice(0, 20);
    assert.ok(parent.includes(name + '?v=' + hash), name);
  }
}
for (const lang of supportedLanguages) {
  assert.deepEqual(Object.keys(copy[lang]).sort(), Object.keys(copy.en).sort());
  for (const [, key] of page.matchAll(/data-[ta]="(\w+)"/g)) assert.ok(copy[lang][key].trim());
}
assert.doesNotMatch(page + app, /google-analytics|googletagmanager|\.innerHTML\s*=|\.srcdoc\s*=/);
const models = JSON.parse(app.match(/const rigs=(\{[\s\S]+?\n\})/)[1]);
assert.deepEqual(Object.keys(models), ['delta', 'baby', 'm9', 'm12']);
for (const [key, meta] of Object.entries(models)) {
  assert.ok(page.includes('value="' + key + '"'));
  for (const field of ['sha256','gzSha256','planSha256']) assert.match(meta[field], /^[0-9a-f]{64}$/);
  for (const field of ['count','tris','bytes','gzBytes','planBytes']) assert.ok(Number.isSafeInteger(meta[field]) && meta[field] > 0);
}
assert.match(app, /raw\.githubusercontent\.com\/Psych0h3ad\/3d-print-rig-community-models\/[0-9a-f]{40}\/motion-v1\//);
// Motion previews are distinct from configurable printer registrations.
// A model or motion plan change calls for a fresh view of that assembly.
const thumbnails = {
  "m9": {
    "thumbnail": "motion-m9.webp",
    "sha256": "86684b13a43bc1cf03ca5f0a2847adbf32ab671cc77553dfb0b924169bb9912d",
    "bytes": 45342,
    "geometry": "f6358730a7a33edaf229c3c1e4c8b7b39b91ad217880d3a6deace66d1aa162f4",
    "plan": "de750e471ea029bd3037fe6006f97edcf9f47108384e2b526752c3f481590f52"
  },
  "m12": {
    "thumbnail": "motion-m12.webp",
    "sha256": "0ab4d972dc775e4ea5747a7534db5c7508956c8aa0b3aca1df896156db3c2458",
    "bytes": 30264,
    "geometry": "a05e34a85722d6ef687705bd5db841b24d7ae4475a115961a2380c6da4a49353",
    "plan": "f64158433c2155117d02a14248d0e4eef28c5e13f09ed94f227bb6057a128471"
  },
  "delta": {
    "thumbnail": "motion-delta.webp",
    "sha256": "42209be969b06376f491b7a7094b896e2461f4ce1e04a27e1590f400e48eaf76",
    "bytes": 19262,
    "geometry": "ec8a66727f992da211837d0bf77a87d1a533d8de6f9fff6a59d29afd76b89f8f",
    "plan": "df4502ccd035bb75db3717ee89acea25243ac13725d303ab4083d7513e559b64"
  },
  "baby": {
    "thumbnail": "motion-baby.webp",
    "sha256": "2b0628259749cd601bea02a267f3edeb98cddbf5d4e09c0c64d43b08ebda7122",
    "bytes": 25148,
    "geometry": "16550f4571167e1f35c6c6ec1f328cfe1b57944992f023a94eb8b9ce41515f06",
    "plan": "35b86cac10cf7c2e5fe0ef45697c2ac991dd142e4d8c3eb18b61eb73f1a8ba95"
  }
};
assert.equal((gallery.match(/data-rig="/g) ?? []).length, Object.keys(models).length);
for (const [key, model] of Object.entries(models)) {
  const {thumbnail, sha256, bytes, geometry, plan} = thumbnails[key];
  assert.equal(geometry, model.sha256);
  assert.equal(plan, model.planSha256);
  const body = readFileSync(new URL('../site/references/' + thumbnail, import.meta.url));
  assert.equal(body.length, bytes);
  assert.equal(createHash('sha256').update(body).digest('hex'), sha256);
  assert.equal(body.toString('ascii', 8, 16), 'WEBPVP8 ');
  assert.equal(body.readUInt16LE(26) & 0x3fff, 640);
  assert.equal(body.readUInt16LE(28) & 0x3fff, 480);
  const link = gallery.split('href="../references/motion.html?lang=en#' + key + '" data-rig="' + key + '"');
  assert.equal(link.length, 2, key);
  assert.ok(link[1].split('</a>')[0].includes('src="../references/' + thumbnail + '?v=' + sha256.slice(0, 20) + '"'));
}
assert.equal(copy.ja.angle,'傾斜軸');
const disk = {radius:57.5};
const centreX = 43.5 / Math.cos(23 * Math.PI / 180);
assert.ok(flyerSpan(disk,0,0).every((x,i)=>Math.abs(x-(i?centreX:-centreX))<1e-9));
assert.ok(flyerSpan(disk,0,-14).every((x,i)=>Math.abs(x-(i?50.2:-50.2))<1e-9));
for (let i=0;i<360;i++) {
  const a=i*Math.PI/180;
  const [x,y]=flyerPoint(disk,90*Math.cos(a),90*Math.sin(a));
  assert.ok(Math.hypot(x,y)<=57.5+1e-8 && Math.hypot(x,y)>=43.5-1e-8);
  for (const [axis,value,fixed] of [[0,x,y],[1,y,x]]) {
    const [lo,hi]=flyerSpan(disk,axis,fixed);
    assert.ok(lo-1e-8<=value && value<=hi+1e-8);
  }
}
const parts = [3,7,9,12].map(occurrence=>({userData:{occurrence}, matrix:new T.Matrix4().makeTranslation(1,2,3)}));
const plan={head:[3],gantry:[7],bed:[9],parked:[12],limits:[[-45,45],[-12,64],[-36,36]]};
assert.throws(()=>bindMotion(T,{...plan,bed:[3]},parts));
const move=bindMotion(T,plan,parts);
const locations=()=>parts.map(o=>o.matrix.elements.slice(12,15));
const origin=locations();
move([45,64,36]);
assert.deepEqual(locations(),[[46,2,67],[1,2,67],[1,38,3],[1,2,3]]);
assert.throws(()=>move([45.1,0,0]));
move([0,0,0]);
assert.deepEqual(locations(),origin);
console.log('Motion references, language coverage, XY limits and independent carriage, gantry and bed transforms checked.');

import {bindPadButton} from '../site/references/motion-touch.mjs';
import {toolsCopy} from '../site/references/motion-tools-copy.mjs';
import {compile,example,readPose,atTime} from '../site/references/motion-program.mjs';
for (const lang of supportedLanguages) {
  assert.deepEqual(Object.keys(toolsCopy[lang]).sort(),Object.keys(toolsCopy.en).sort());
  for (const [,key] of page.matchAll(/data-tool="(\w+)"/g)) assert.ok(toolsCopy[lang][key].trim());
}
for (const name of ['motion-touch.mjs','motion-program.mjs','motion-tools-copy.mjs']) {
  const hash = createHash('sha256').update(read('references/'+name)).digest('hex').slice(0,20);
  assert.ok(app.includes(name+'?v='+hash),name);
}
const start=[0,0,0];
const check=(coords,aligned=true)=>move(coords,aligned,true);
const script=compile('G21\nG90\nG1 X20 Y10 F1200 ; travel\nG91\nG01X-5Y10Z10', plan,start,check);
assert.deepEqual(locations(),origin);
assert.deepEqual(atTime(script,0).coords,start);
assert.deepEqual(atTime(script,script.segments[0].end/2).coords,[10,5,0]);
assert.deepEqual(atTime(script,script.duration),{line:5,coords:[15,20,10],done:true});
assert.equal(atTime(script,script.duration+1).done,true);
assert.ok(compile(example(plan),plan,start,check).duration>0);
for (const code of ['G0 X46','G1 Z37','G1 Y-13','G1 X1 X2','G1 X 2','G0 X','G1 Y-','G1 X1M104','G90 G0 X1','G1 A1','G20','G28','G1 X5 F0','G1F-1X2','G1 X2'.repeat(9000),'G1 X1\nM112']) {
  assert.throws(()=>compile(code,plan,start,check));
}
assert.throws(()=>compile('G91\nG1 X1\nG1 X45',plan,start,check),e=>e.line===3&&e.message==='range');
const belt={roller:[1],limits:[[-20,24],[-8,22],[-90,90]]};
const r=compile('G1 A90 F60',belt,start,()=>{});
assert.equal(r.duration,90000);
assert.deepEqual(atTime(r,45000).coords,[0,0,45]);
assert.throws(()=>compile('G1 Z10',belt,start,()=>{}));
assert.throws(()=>compile('G1 A91',belt,start,()=>{}));
const simulated={links:[],home:[5,2,10],limits:[[-25,20],[-25,20],[-9,25]]};
const relative=compile('G1 X15 Y2 Z5',simulated,start,()=>{});
assert.deepEqual(relative.segments[0].to,[10,0,-5]);
assert.throws(()=>compile('G1 X15',simulated,start,v=>{if (v[0]===4) throw Error('mid');}),
  e=>e.message==='range'&&e.line===1);
const saved={format:'3d-print-rig.motion.v1',key:'m9',model:models.m9.sha256,plan:models.m9.planSha256,
  coords:[2,3,4],aligned:false,part:0,eye:[0,2,0],target:start,view:'front',code:'G91\nG1 X5'};
const parse=edit=>readPose(JSON.stringify({...saved,...edit}),'m9',models.m9.sha256,models.m9.planSha256,check,id=>id===0);
assert.equal(parse({}).part,0);
for(const edit of [{format:'other'},{key:'m12'},{plan:'fake'},{model:'wrong'},{coords:[3,22,999]},{coords:[null,1,2]},
  {aligned:1},{part:22},{part:'0'},{eye:start},{view:'oops'},{code:'x'.repeat(32769)}]) assert.throws(()=>parse(edit));
assert.deepEqual(locations(),origin);


{
  const doc = new EventTarget();
  const calls = [];
  function preset(name) {
    const button = Object.assign(new EventTarget(), {
      ownerDocument: doc,
      disabled: false,
      getBoundingClientRect: () => ({left: 10, top: 20, right: 110, bottom: 60})
    });
    bindPadButton(button, () => calls.push(name));
    return button;
  }
  const top = preset('flyTop'), low = preset('flyLow'), home = preset('flyHome');
  function send(target, type, fields = {}) {
    const event = Object.assign(new Event(type, {cancelable: true}), fields);
    target.dispatchEvent(event);
    return event;
  }
  function pointer(button, type, fields = {}) {
    const p = {pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0,
      clientX: 60, clientY: 40, ...fields};
    // Node EventTarget has no ancestors. Deliver the document capture phase first.
    if (type === 'pointerdown') send(doc, type, p);
    return send(button, type, p);
  }
  const click = (button, fields) => send(button, 'click', {detail: 1, ...fields});

  // The first release after a fling may be the last event the button receives.
  assert.equal(pointer(top, 'pointerdown').defaultPrevented, false);
  pointer(top, 'pointermove', {clientX: 63, clientY: 44});
  assert.deepEqual(calls, []);
  pointer(top, 'pointerup', {clientX: 63, clientY: 44});
  assert.deepEqual(calls.splice(0), ['flyTop'], 'release without click');
  assert.equal(click(top, {detail: 0, pointerType: ''}).defaultPrevented, false);
  assert.deepEqual(calls.splice(0), ['flyTop'], 'keyboard immediately after touch');

  for (const button of [home, low, top, top]) {
    pointer(button, 'pointerdown');
    pointer(button, 'pointerup');
    pointer(button, 'lostpointercapture');
    assert.equal(click(button, {pointerType: 'touch'}).defaultPrevented, true);
  }
  assert.deepEqual(calls.splice(0), ['flyHome', 'flyLow', 'flyTop', 'flyTop']);
  for (const fields of [{}, {pointerType: 'mouse', sourceCapabilities: {firesTouchEvents: true}}]) {
    pointer(top, 'pointerdown');
    pointer(top, 'pointerup');
    assert.equal(click(top, fields).defaultPrevented, true);
    assert.deepEqual(calls.splice(0), ['flyTop'], 'legacy compatibility click');
  }

  function rejected(reason, during, start = {}, end = start) {
    pointer(top, 'pointerdown', start);
    during();
    pointer(top, 'pointerup', end);
    click(top, {pointerType: 'touch'});
    assert.deepEqual(calls, [], reason);
  }
  for (const type of ['pointerout', 'pointerleave', 'pointercancel', 'lostpointercapture']) {
    rejected(type, () => pointer(top, type));
  }
  rejected('scroll during press', () => send(doc, 'scroll'));
  rejected('move past threshold and return', () =>
    pointer(top, 'pointermove', {clientX: 66, clientY: 46}));
  rejected('coalesced excursion', () =>
    pointer(top, 'pointermove', {getCoalescedEvents: () => [{clientX: 72, clientY: 40}]}));
  rejected('large movement on up alone', () => {}, {}, {clientX: 69});
  rejected('captured move outside and back', () =>
    pointer(top, 'pointermove', {clientX: 111}), {clientX: 109});
  rejected('release just outside', () => {}, {clientY: 21}, {clientY: 19});
  rejected('non-primary touch', () => {}, {isPrimary: false});
  rejected('disabled before release', () => { top.disabled = true; });
  top.disabled = false;
  const second = {pointerId: 8, isPrimary: false};
  for (const other of [top, low, new EventTarget()]) {
    rejected('second finger on same button, another preset or elsewhere', () => {
      pointer(other, 'pointerdown', second);
      pointer(other, 'pointerup', second);
      click(other, {pointerType: 'touch'});
    });
  }

  pointer(top, 'pointerdown');
  pointer(top, 'pointerup', {pointerId: 9});
  pointer(top, 'pointercancel', {pointerId: 9});
  assert.deepEqual(calls, [], 'unrelated pointer cannot complete a tap');
  pointer(top, 'pointerup', {clientX: 68});
  pointer(top, 'pointerup');
  assert.deepEqual(calls.splice(0), ['flyTop'], 'fresh tap at threshold fires once');
  for (const pointerType of ['mouse', 'pen']) {
    pointer(top, 'pointerdown', {pointerType});
    pointer(top, 'pointerup', {pointerType});
    assert.deepEqual(calls, [], pointerType + ' waits for click');
    assert.equal(click(top, {pointerType}).defaultPrevented, false);
    assert.deepEqual(calls.splice(0), ['flyTop']);
  }
  pointer(home, 'pointerdown');
  pointer(home, 'pointerup');
  assert.deepEqual(calls.splice(0), ['flyHome']);
  pointer(home, 'pointerdown', {pointerType: 'mouse'});
  pointer(home, 'pointerup', {pointerType: 'mouse'});
  assert.equal(click(home, {}).defaultPrevented, false);
  assert.deepEqual(calls, ['flyHome'], 'legacy mouse click after touch');
}

import {placeBabyBelt} from '../site/references/motion-babybelt.mjs';
{
  const {sha256,planSha256} = models.baby;
  const frame = {sha256, roller:[4,9], centers:[[1,2,3],[4,5,6]]};
  const objects = Array.from({length:58}, (_,occurrence) => {
    const o = new T.Object3D();
    o.userData = {occurrence};
    o.position.set(occurrence, 12, 5);
    o.rotateX(.45);
    o.updateMatrix();
    return o;
  });
  for (const [id,bodyId,sourcePath] of [[4,822,[259,216]],[5,854,[259,217]],[6,854,[259,218]],[7,823,[259,219]],[8,823,[259,220]],[9,822,[260,216]],[10,854,[260,217]],[11,854,[260,218]],[12,823,[260,219]],[13,823,[260,220]],[25,830,[261,237,213,212,209]],[26,831,[261,237,213,212,210]],[27,832,[261,237,213,212,211]],[28,833,[261,238,221]],[29,834,[261,238,222]],[30,835,[261,238,223]],[31,854,[261,238,224]],[32,836,[261,238,225]]]) {
    Object.assign(objects[id].userData,{bodyId,sourcePath});
  }
  const snapshot = () => objects.map(o => o.matrix.toArray());
  const before = snapshot();
  const run = () => placeBabyBelt(objects.slice().reverse(),frame,planSha256);
  assert.throws(() => placeBabyBelt(objects,frame,'wrong'));
  assert.throws(() => placeBabyBelt(objects,{...frame,sha256:'wrong'},planSha256));
  objects[32].userData.sourcePath[2] = 224;
  assert.throws(run);
  objects[32].userData.sourcePath[2] = 225;
  assert.deepEqual(snapshot(),before);
  const plan = run();
  assert.deepEqual(frame.centers,[[1,2,3],[4,5,6]]);
  const adapted = snapshot();
  assert.deepEqual(adapted.flatMap((m,i) => m.some((x,k)=>x!==before[i][k])?[i]:[]),
                   [4,5,6,7,8,9,10,11,12,13,25,26,27,28,29,30,31,32]);
  for (const [i,m] of adapted.entries()) assert.deepEqual(m.slice(0,12),before[i].slice(0,12));
  for (const [i,start] of [4,9].entries()) {
    const center = plan.centers[i];
    assert.deepEqual(adapted[start].slice(12,15),center);
    assert.ok(Math.abs(center[0]+5.8)<1e-9 && Math.abs(center[1]-56.18175589969728)<1e-9);
    for(let k=1;k<=4;k++) assert.ok(Math.hypot(...center.slice(1).map((v,j)=>v-adapted[start+k][13+j]))<1e-9);
  }
  assert.ok(Math.abs(plan.centers[0][2]-169)<1e-9);
  assert.ok(plan.centers[1][2]>47 && plan.centers[1][2]<48);
  run();
  assert.deepEqual(snapshot(),adapted);
  const use = bindMotion(T,{...plan,head:[14],gantry:[25,26,27],axis:[0,1,0],
    parked:objects.map(o=>o.userData.occurrence).filter(i=>![4,9,14,25,26,27].includes(i)),
    limits:[[-20,24],[-8,22],[-90,90]]},objects);
  for(const angle of [-90,45,90]) {
    use([12,-2,angle]);
    for(const i of [4,9]) assert.deepEqual(objects[i].matrix.elements.slice(12),adapted[i].slice(12));
    use([0,0,0]);
    assert.deepEqual(snapshot(),adapted);
  }
}

import {createBuild} from '../site/references/motion-build.mjs';
import {buildCopy} from '../site/references/motion-build-copy.mjs';
for (const language of supportedLanguages) {
  assert.deepEqual(Object.keys(buildCopy[language]), Object.keys(buildCopy.en));
  for (const value of Object.values(buildCopy[language])) assert.ok(value.trim());
}
for (const name of ['motion-build.mjs', 'motion-build-copy.mjs']) {
  const h = createHash('sha256').update(read('references/'+name)).digest('hex').slice(0,20);
  assert.ok(app.includes(name+'?v='+h));
}
{
  const m = new T.MeshStandardMaterial({color:0x415263});
  const meshes = ['Y Axis MGN12H:1','Y Axis MGN12H:1','X Axis MGN12H:1',
    'Z Axis MGN12H L:1','Z Axis MGN12H R:1','Bed:1','XY GT2 Belts MGN12H:1'].map((description,i)=>{
    const o = new T.Mesh(new T.BoxGeometry(), m);
    o.userData = {description,occurrence:104+i};
    return o;
  });
  assert.throws(()=>createBuild('m12',[...meshes,meshes[0]]));
  assert.throws(()=>createBuild('m12',meshes.slice(1,-1)));
  const b = createBuild('m12',meshes);
  b.edit('paint',[104],'#d91a20');
  b.edit('check',[105]);
  b.edit('remove',[106]);
  b.apply();
  assert.equal(meshes[0].material.color.getHex(),0xd91a20);
  assert.equal(meshes[1].material,m);
  assert.equal(m.color.getHex(),0x415263);
  assert.equal(meshes[2].visible,false);
  assert.equal(b.edit('remove',[104,105,107,108,109,110]),false);
  b.history(false);
  b.view('assembly',1);
  b.apply();
  assert.deepEqual(meshes.map(o=>o.visible),[true,true,true,false,false,false,false]);
  assert.equal(meshes[0].material.color.getHex(),0xa0a8b5);
  b.view('assembly',1,false);
  b.apply();
  assert.equal(meshes[0].material.color.getHex(),0xd91a20);
  b.history(true);
  const original = b.snapshot();
  assert.deepEqual(original.checked,[105]);
  assert.deepEqual(original.removed,[106]);
  for (const bad of [{colors:[[104,'red']]},{colors:[[104,'#ff2211'],[104,'#ffffff']]},
    {checked:[105,105]},{removed:[-1]},{group:6},{mode:'other'},{dim:null}]) {
    assert.throws(()=>b.restore({...original,...bad}));
    assert.deepEqual(b.snapshot(),original);
  }
  b.edit('reset');
  b.restore(JSON.parse(JSON.stringify(original)));
  assert.deepEqual(b.snapshot(),original);
  b.dispose();
  for (const o of meshes) assert.ok(o.visible && o.material===m);
}
