import assert from 'node:assert/strict';
import {encodeView, decodeView} from '../site/references/view-link.mjs';

const model = {id:'tridex', sha256:'3'.repeat(64), center:{toArray:()=>[0,0,0]}, radius:400};
const steps = [53399, 31, 53399];
const pose = ['tridex', model.sha256, 'studio', [620,400,370], [4,-1,2], 1.25, [2,53399,true], [''], [[2,0x0033ff],[0,0x0033ff]], 'dark'];
const read = (arr, input=model, ids=steps) => decodeView(encodeView(arr), input, ids);
for (const panel of [[''],['explode',100],['cut','free',42,-111,25,true],['idex','mirror',-295,-95,0]]) {
  const arr = pose.with(7, panel);
  const state = read(arr);
  assert.deepEqual(state, {view:arr[2],position:arr[3],target:arr[4],zoom:arr[5],
    selected:arr[6],panel,colors:arr[8],theme:'dark'});
}
assert.equal(read(pose,{...model,sha256:'4'.repeat(64)}),null);
assert.equal(read(pose,model,[53399,53399,31]),null);
assert.equal(read(pose.with(0,'legacy').with(7,['idex','copy',0,1,2]),{...model,id:'legacy'}),null);
for (const [at,value] of [
  [0,'legacy'],[2,'sideways'],[3,pose[4]],[4,[0,1e7,0]],[5,0],[6,[1,53399,true]],
  [6,[0,53399,1]],[6,[-1,31,false]],[7,['cut','free',0,-181,0,false]],
  [7,['cut','z',20,1,2,0]],[7,['explode',101]],[7,['idex','sync',0,1,2]],
  [8,[[2,255],[2,0]]],[8,[[0,-1]]],[8,[[3,0]]],[9,'<svg>']
]) assert.equal(read(pose.with(at,value)), null);
for (const fragment of ['#cad1=', '#cad1=!', '#cad1=A', '#cad1='+'a'.repeat(64000), '#cad2=abc']) {
  assert.equal(decodeView(fragment,model,steps),null);
}
console.log('Reference links preserve an exact occurrence and reject stale or invalid views.');
