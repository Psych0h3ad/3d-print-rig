// node --max-old-space-size=176 scripts/audit_tridex_motion.mjs <decoded-tridex-directory>
// Single process, no downloads. Use the inspector's r180 import map and GLB reader.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {join} from 'node:path';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {createTridexMotion} from '../site/references/tridex-motion.mjs';

const directory = process.argv[2];
assert.ok(directory, 'Supply the directory containing the three decoded Tridex files');
const db = JSON.parse(readFileSync(new URL('../site/references/index.json', import.meta.url)));
const item = db.machines.find(row => row.id === 'tridex');
const pins = db.rigIndex.machines[item.rig].files;
function checked(name) {
  const bytes = readFileSync(join(directory, name));
  assert.equal(bytes.length, pins[name].decoded_bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), pins[name].decoded_sha256);
  return bytes;
}
const manifest = JSON.parse(checked('assembly_manifest.json'));
const profile = JSON.parse(checked('machine_profile.json'));
assert.equal(profile.motion_preview, false);
assert.deepEqual(profile.axes, {});
assert.deepEqual(profile.source, manifest.source);
assert.equal(manifest.source.revision, 'e81abf1519dcd1ead141bc3ad16c281365a4d6df');
assert.equal(item.sha256, pins['model.glb'].decoded_sha256);
const hook = registerHooks({
  resolve(name, context, next) {
    if (name !== 'three') return next(name, context);
    return {url: new URL('../site/viewer/vendor-r180/three.module.js', import.meta.url).href, shortCircuit: true};
  },
});
const {readAssembly} = await import('../site/references/fixed-loader.mjs');
hook.deregister();
const root = new T.Group();
root.add(await readAssembly(checked('model.glb')));
root.rotation.x = Math.PI / 2;
root.scale.setScalar(1000);
root.updateMatrixWorld(true);
const meshes = [], records = new Map(), parts = [];
const model = {id: item.id, sha256: item.sha256, root, meshes, records};
const near = (n, expected, label) => assert.ok(Math.abs(n - expected) < 1e-7, label + ' ' + n + ' vs ' + expected);

// Independently identify the moving branches by source labels and actual
// vertex positions, rather than the production ordinal ranges or GLB order.
const groups = {t0: [], t1: [], gantry: [], fixed: []};
root.traverseVisible(mesh => {
  if (!mesh.isMesh) return;
  const key = Number(mesh.userData.part_key), index = key - 1;
  const row = manifest.parts[index];
  assert.equal(row.source.step_id, mesh.userData.stepId);
  assert.deepEqual(row.source.assembly_path, mesh.userData.occurrence);
  assert.equal(row.source_label, mesh.userData.sourceLabel);
  const box = new T.Box3().setFromObject(mesh, true);
  const label = row.source_label;
  let group = 'fixed';
  if (/^(Tridex_CW2_Carriages|Clockwork2 |Stealthburner_Assembly )/.test(label)) {
    group = box.max.x < -195 ? 't0' : 't1';
    assert.ok(group === 't0' || box.min.x > -195);
  } else if (/^(Tridex_XY_RC |Frame:1 > Gantry Extrusions:1 > HFSB5-20-430:1)/.test(label)) {
    group = 'gantry';
  }
  groups[group].push(key);
  parts[key] = {mesh, row, box, group, local: mesh.matrix.clone(), world: mesh.matrixWorld.clone(),
    geometry: mesh.geometry, material: mesh.material};
  records.set(mesh, {index, row});
  meshes.push(mesh);
});
assert.deepEqual(Object.values(groups).map(keys => keys.length), [130, 127, 98, 1107]);
assert.equal(meshes.length, 1462);
assert.equal(parts[1262].group, 't0');
assert.equal(parts[1244].group, 't1');
assert.equal(parts[1253].group, 't0');
assert.equal(parts[1205].group, 'gantry');
assert.equal(parts[672].group, 'gantry');
assert.equal(parts[1190].group, 'gantry');
for (const key of [1284, 1316]) {
  const {geometry, row, world, box} = parts[key];
  assert.equal(row.source.step_id, 104);
  assert.match(row.source_label, /Revo Heater and Nozzle/);
  const tip = new T.Box3(), p = new T.Vector3();
  const attr = geometry.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    p.fromBufferAttribute(attr, i).applyMatrix4(world);
    if (p.z < box.min.z + 1e-6) tip.expandByPoint(p);
  }
  assert.ok(tip.max.x - tip.min.x > 0.9 && tip.max.x - tip.min.x < 1);
  near(tip.getCenter(p).x, world.elements[12], 'tip X');
  near(tip.getCenter(p).y, world.elements[13], 'tip Y');
  near(box.min.z, world.elements[14], 'tip Z');
}

// Identity, frame and companion failures must disable the entire binding.
for (const invalid of [{id: 'legacy'}, {sha256: '0'.repeat(64)}, {meshes: meshes.slice(1)},
  {records: new Map()}, {meshes: meshes.with(0, meshes[1])}]) {
  assert.equal(createTridexMotion(T, {...model, ...invalid}), null);
}
function rejectChange(object, field, value) {
  const original = object[field];
  try {
    object[field] = value;
    assert.equal(createTridexMotion(T, model), null, 'unexpected binding after changing ' + field);
  } finally {
    object[field] = original;
  }
}
rejectChange(parts[1262].mesh.userData, 'occurrence', parts[1244].mesh.userData.occurrence);
rejectChange(parts[1253].row.source, 'step_id', 0);
rejectChange(parts[1266].row, 'mesh', parts[1267].row.mesh);
rejectChange(parts[1266].mesh, 'geometry', parts[1267].geometry);
rejectChange(parts[1462].mesh, 'geometry', parts[1461].geometry);
rejectChange(parts[672].mesh.position, 'x', 0);
rejectChange(parts[1284].mesh, 'geometry', parts[1283].geometry);
rejectChange(parts[1205].mesh, 'geometry', parts[1190].geometry);
rejectChange(parts[1399].row, 'group', 'other');
rejectChange(parts[1297].mesh.parent.matrixWorld.elements, 0, 0.001);
assert.ok(createTridexMotion(T, {...model, meshes: meshes.toReversed()}));
const motion = createTridexMotion(T, model);
assert.ok(motion, 'verified v13 model must bind');
const home = {mode: 'independent', t0: -295, t1: -95, y: 240.1};
const limits = motion.describe('independent');
assert.deepEqual(limits, {
  t0: {min: -342.51, max: -118.56, home: -295},
  t1: {min: -271.44, max: -47.49, home: -95},
  y: {min: 32.73, max: 283.79, home: 240.1},
  minGap: 71.07, copyOffset: 200, mirrorCenter: -195,
});

// Sweep each complete moving body through its full XY rectangle, including
// stowed extremes. Report pre-existing side foam overlaps separately.
const extent = keys => keys.reduce((box, key) => box.union(parts[key].box), new T.Box3());
function swept(key) {
  const {box, group} = parts[key];
  const sweep = box.clone();
  if (group !== 'gantry') {
    sweep.min.x += limits[group].min - home[group];
    sweep.max.x += limits[group].max - home[group];
  }
  sweep.min.y += limits.y.min - home.y;
  sweep.max.y += limits.y.max - home.y;
  return sweep;
}
const foam = new Set();
for (const key of [...groups.t0, ...groups.t1, ...groups.gantry]) {
  const sweep = swept(key);
  for (const other of groups.fixed) {
    const fixed = parts[other].box;
    if (!sweep.intersectsBox(fixed)) continue;
    assert.ok(parts[key].group === 'gantry' && [814, 848].includes(other) &&
      parts[key].box.intersectsBox(fixed), 'unexpected swept overlap ' + key + ' with ' + other);
    foam.add(other);
  }
}
assert.equal(foam.size, 2);
for (const key of [...groups.t0, ...groups.t1]) {
  const sweep = swept(key);
  for (let other = 1124; other <= 1189; other++) {
    const joint = parts[other].box;
    assert.ok(sweep.min.x > joint.max.x || sweep.max.x < joint.min.x,
      'head ' + key + ' crosses side hardware ' + other);
  }
}
for (let key = 1244; key <= 1261; key++) {
  const sweep = swept(key), rail = parts[1205].box;
  assert.ok(sweep.min.x >= rail.min.x && sweep.max.x <= rail.max.x);
}
const left = extent(groups.t0), right = extent(groups.t1);
assert.ok(right.min.x - left.max.x + limits.minGap - limits.copyOffset > 0);

// Both X beams, their nuts and the guide share Y with the heads. Their
// combined box spans the entire head sweep along X. The two arms on each
// carriage straddle it in Z, so a whole-part box alone gives a false hit.
// Project every candidate triangle edge onto Y within the beam's Z slab.
// A linear edge reaches its maximum at a vertex or a slab crossing.
const beam = extent(groups.gantry.filter(k => k <= 687 || k >= 1190));
const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
const arms = [];
let armGap = Infinity;
for (const key of [...groups.t0, ...groups.t1]) {
  const {box, world, geometry} = parts[key];
  if (key >= 1244 && key <= 1261) continue; // MGN12H rides the guide
  const sweep = swept(key);
  assert.ok(sweep.min.x > beam.min.x && sweep.max.x < beam.max.x);
  if (!box.intersectsBox(beam)) continue;
  arms.push(key);
  const index = geometry.index.array;
  const {min, max} = beam;
  for (let i = 0; i < index.length; i += 3) {
    for (let j = 0; j < 3; ++j) {
      points[j].fromBufferAttribute(geometry.attributes.position, index[i + j]).applyMatrix4(world);
    }
    for (let j = 0; j < 3; ++j) {
      const a = points[j], b = points[(j + 1) % 3];
      if (a.z >= min.z && a.z <= max.z) armGap = Math.min(armGap, min.y - a.y);
      if (a.z === b.z) continue;
      for (const z of [min.z, max.z]) {
        const t = (z - a.z) / (b.z - a.z);
        if (t > 0 && t < 1) armGap = Math.min(armGap, min.y - (a.y + t * (b.y - a.y)));
      }
    }
  }
}
assert.deepEqual(arms.sort((a, b) => a - b), [1206, 1207, 1225, 1226]);
assert.ok(Math.abs(armGap - 5) < 1e-5);

let poses = 0;
function check(state) {
  const {mode, t0, t1, y} = state;
  const ranges = motion.describe(mode);
  for (const axis of ['t0', 't1', 'y']) {
    assert.ok(state[axis] >= ranges[axis].min && state[axis] <= ranges[axis].max);
  }
  assert.ok(t1 - t0 >= limits.minGap - 1e-9);
  if (mode === 'mirror') near(t1 + t0, 2 * limits.mirrorCenter, 'mirror');
  if (mode === 'copy') near(t1 - t0, limits.copyOffset, 'copy');
  for (const part of parts.slice(1)) {
    const {mesh, local, world, group, material, geometry} = part;
    const dx = group === 't0' ? t0 - home.t0 : group === 't1' ? t1 - home.t1 : 0;
    const dy = group === 'fixed' ? 0 : y - home.y;
    assert.equal(mesh.material, material);
    assert.equal(mesh.geometry, geometry);
    assert.ok(mesh.visible);
    for (let i = 0; i < 16; i++) {
      const d = i === 12 ? dx : i === 13 ? dy : 0;
      assert.equal(mesh.matrix.elements[i], local.elements[i] + d);
      near(mesh.matrixWorld.elements[i], world.elements[i] + d, part.row.key);
    }
    if (!dx && !dy) assert.ok(mesh.matrix.equals(local) && mesh.matrixWorld.equals(world));
  }
  poses++;
  return state;
}

assert.deepEqual(check(motion.restore()), home);
// Both ends of Y with both heads stowed, followed by crossed demands from
// each side. Keep the untouched axis parked even against the opposing stop.
for (const y of [limits.y.min, limits.y.max]) {
  const parked = {...home, t0: limits.t0.min, t1: limits.t1.max, y};
  assert.deepEqual(check(motion.apply(parked)), parked);
  const crossed = check(motion.apply({t0: parked.t1, t1: parked.t0}));
  near(crossed.t1 - crossed.t0, limits.minGap, 'crossing stop');
  assert.deepEqual(check(motion.apply(parked)), parked);
  assert.deepEqual(check(motion.apply({t0: parked.t1})), {...parked, t0: limits.t0.max});
  assert.deepEqual(check(motion.apply(parked)), parked);
  assert.deepEqual(check(motion.apply({t1: parked.t0})), {...parked, t1: limits.t1.min});
}
assert.deepEqual(check(motion.restore()), home);
assert.deepEqual(check(motion.apply({t0: 1000})), {...home, t0: -166.07});
assert.deepEqual(check(motion.apply({t1: -1000})), {...home, t0: -166.07});
check(motion.restore());
assert.deepEqual(check(motion.apply({t1: -1000})), {...home, t1: -223.93});
for (const mode of ['independent', 'copy', 'mirror']) {
  const {t0, t1, y} = motion.describe(mode);
  const min = check(motion.apply({mode, t0: -1e6, t1: 1e6, y: -1e6}));
  assert.equal(min.t0, t0.min);
  assert.equal(min.y, y.min);
  if (mode === 'independent') {
    assert.equal(min.t1, t1.max);
    assert.equal(check(motion.apply({t1: -1e6})).t1, t1.min);
  }
  const max = check(motion.apply({mode, t0: 1e6, t1: 1e6, y: 1e6}));
  assert.equal(max.t0, t0.max);
  assert.equal(max.y, y.max);
  const mid = check(motion.apply({mode, t0: -264, t1: -120, y: 127.25}));
  assert.equal(mid.t0, -264);
  assert.deepEqual(check(motion.apply(JSON.parse(JSON.stringify(min)))), min);
  assert.deepEqual(check(motion.apply(mid)), mid);
  assert.deepEqual(check(motion.restore()), home);
  assert.deepEqual(check(motion.apply(max)), max);
  assert.deepEqual(check(motion.restore()), home);
}
for (const invalid of [{mode: 'other'}, {mode: undefined}, {t0: NaN}, {t1: Infinity}, {y: '0'}]) {
  assert.throws(() => motion.apply(invalid));
  check(home);
}
assert.deepEqual(manifest, JSON.parse(checked('assembly_manifest.json')));
console.log(JSON.stringify({id: item.id, sha256: item.sha256, poses, limits,
  t0: groups.t0.length, t1: groups.t1.length, gantry: groups.gantry.length,
  fixed: groups.fixed.length, armGap, existingSideFoamBounds: [...foam], newFixedOverlaps: 0}));
