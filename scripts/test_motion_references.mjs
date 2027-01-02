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
for (const [parent, files] of [[page, ['motion.css', 'motion.mjs']], [gallery, ['motion-links.css', 'motion-links.mjs']], [app, ['motion-copy.mjs', 'motion-engine.mjs']]]) {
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
