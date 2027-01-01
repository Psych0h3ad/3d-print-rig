// node scripts/test_reference_explosion.mjs [path-to-community]
// With a directory, also check every manifest leaf against the corresponding
// GLB JSON chunk. Only transforms and source identities are needed here.
// Rendering, camera framing, sectioning and switching IDEX are browser checks.
import assert from 'node:assert/strict';
import {closeSync, openSync, readFileSync, readSync} from 'node:fs';
import {join} from 'node:path';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {createExplosion} from '../site/references/explode.mjs';

const catalog = JSON.parse(readFileSync(new URL('../site/references/index.json', import.meta.url)));
const directory = process.argv[2];

// Manifest key -> expected assembly, STEP definition, occurrence path.
// Repeated definitions deliberately occur on opposite sides of the printer.
const samples = {
  tridex: {
    187: ['bed', 52423, 39546, 38471, 38415],
    512: ['frame', 52731, 39549, 38921, 38736],
    620: ['gantry', 52849, 39549, 38925, 38891],
    672: ['beam', 52895, 39549, 38925, 38894],
    688: ['bed', 52902, 39549, 38926, 38909],
    1124: ['beam', 53274, 39555, 39357],
    1206: ['headRight', 53312, 39556, 39448, 39397],
    1225: ['headLeft', 53326, 39556, 39449, 39417],
    1244: ['headRight', 53340, 39556, 39450, 39434],
    1253: ['headLeft', 53340, 39556, 39451, 39434],
    1262: ['headLeft', 53349, 39556, 39452, 39447, 39444, 39443],
    1265: ['headLeft', 103, 39557, 39487, 39455],
    1297: ['headRight', 103, 39558, 39487, 39455],
    1329: ['headLeft', 53370, 39559, 39500],
    1396: ['headRight', 53370, 39560, 39500],
  },
  legacy: {
    1: ['frame', 8290, 6517, 5822],
    50: ['bed', 8298, 6518, 6348, 5842],
    542: ['gantry', 8469, 6524, 6506],
    639: ['beam', 8499, 6524, 6516, 6499],
    668: ['head', 8514, 6524, 6516, 6502, 6491],
    713: ['head', 8533, 6524, 6516, 6502, 6496],
    777: ['tube', 8561, 6528],
  },
  salad180: {
    1: ['frame', 20987, 4746, 4253],
    26: ['bed', 21001, 4746, 4260],
    29: ['bed', 21015, 4746, 4262, 3604],
    51: ['beam', 21022, 4746, 4265],
    324: ['gantry', 21140, 4748, 4515, 3868, 3835],
    607: ['head', 21265, 4748, 4527, 4502, 3964, 3957],
    680: ['head', 21303, 4748, 4527, 4507, 4021],
  },
  tri120: {
    47: ['frame', 9532, 2949, 2619],
    113: ['gantry', 9550, 2950, 2759, 2636],
    231: ['beam', 9577, 2950, 2764, 2752, 2519],
    269: ['head', 9604, 2950, 2764, 2756, 2610],
    270: ['head', 9605, 2950, 2764, 2756, 2611, 2569],
    1304: ['left', 10568, 2952, 2734, 2689],
    1324: ['right', 10568, 2952, 2734, 2706],
    1332: ['left', 10568, 2952, 2734, 2714],
    1368: ['zRight', 10690, 2954],
    1369: ['zLeft', 10691, 2954],
    1370: ['zRear', 10692, 2954],
    1478: ['bed', 10625, 2954, 2945, 2854],
  },
  velta: {
    2: ['towerRight', 13814, 10638, 10629, 10297],
    8: ['towerRear', 13814, 10638, 10629, 10303],
    9: ['towerLeft', 13814, 10638, 10629, 10304],
    10: ['towerLeft', 9255, 10638, 10630, 10557, 10527],
    67: ['armsLeft', 13821, 10638, 10630, 10557, 10535, 10493],
    78: ['armsLeft', 13824, 10638, 10630, 10557, 10535, 10494],
    147: ['armsRight', 13831, 10638, 10630, 10558, 10545, 10509],
    227: ['armsRear', 13884, 10638, 10630, 10559, 10555, 10525],
    262: ['bed', 13912, 10638, 10632],
    305: ['doors', 13936, 10638, 10634, 10593],
    306: ['left', 13937, 10638, 10634, 10593],
    307: ['right', 13938, 10638, 10634, 10593],
  },
};

// Whole source branches, including bearings, mounts and fasteners.
const expectedCounts = {
  tridex: {headLeft: 130, headRight: 127, beam: 98, gantry: 194, bed: 75},
  legacy: {head: 79, beam: 56, gantry: 97, bed: 58},
  salad180: {head: 103, beam: 91, gantry: 218, bed: 52},
  tri120: {head: 79, beam: 56, gantry: 168, bed: 52},
  velta: {towerLeft: 59, towerRight: 59, towerRear: 59, armsLeft: 22, armsRight: 22, armsRear: 22},
};

function readMetadata(item) {
  const path = join(directory, item.id);
  const {parts} = JSON.parse(readFileSync(join(path, 'assembly_manifest.json')));
  const fd = openSync(join(path, 'model.glb'), 'r');
  try {
    const header = Buffer.alloc(20);
    assert.equal(readSync(fd, header), header.length);
    assert.equal(header.toString('ascii', 16, 20), 'JSON');
    const data = Buffer.alloc(header.readUInt32LE(12));
    assert.equal(readSync(fd, data), data.length);
    const {nodes} = JSON.parse(data);
    assert.equal(parts.length, item.parts);
    assert.equal(nodes.length, parts.length + 1);
    for (const [i, row] of parts.entries()) {
      const node = nodes[i];
      assert.equal(node.extras.part_key, row.key);
      assert.equal(node.extras.stepId, row.source.step_id);
      assert.deepEqual(node.extras.occurrence, row.source.assembly_path);
      assert.deepEqual(node.matrix, row.native_matrix_mm);
    }
    return {parts, basis: new T.Matrix4().fromArray(nodes.at(-1).matrix)};
  } finally {
    closeSync(fd);
  }
}

function fixture({id, axes}) {
  const basis = new T.Matrix4().makeScale(0, 0, 0);
  axes.forEach((axis, i) => {
    basis.elements[4 * (Math.abs(axis) - 1) + i] = .001 * Math.sign(axis);
  });
  const parts = Object.entries(samples[id]).map(([key, [, step_id, ...assembly_path]], i) => ({
    key, source: {step_id, assembly_path},
    native_matrix_mm: new T.Matrix4().makeRotationY(i * .1).setPosition(i, 13, -52).toArray(),
  }));
  return {parts, basis};
}

function check(item, actual) {
  const {id} = item;
  const {parts, basis} = actual ? readMetadata(item) : fixture(item);
  const root = new T.Group(), assembly = new T.Group();
  root.rotation.x = Math.PI / 2;
  root.scale.setScalar(1000);
  root.add(assembly);
  assembly.applyMatrix4(basis);
  const records = new Map(), byKey = new Map();
  const geometry = new T.BoxGeometry(), material = new T.MeshBasicMaterial();
  const meshes = parts.map((row, index) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.applyMatrix4(new T.Matrix4().fromArray(row.native_matrix_mm));
    if (!actual && index % 2) mesh.matrixAutoUpdate = false;
    records.set(mesh, {row, index});
    byKey.set(row.key, mesh);
    assembly.add(mesh);
    return mesh;
  });
  const overlay = new T.Object3D();
  meshes[0].add(overlay);
  root.updateMatrixWorld(true);
  const snapshot = () => meshes.map(m => [
    ...m.matrix.elements, ...m.matrixWorld.elements, ...m.position.toArray(), m.matrixAutoUpdate,
  ]);
  const original = snapshot();
  const {groups, apply, restore} = createExplosion(T, {id, root, records, meshes: [...meshes].reverse()});
  assert.deepEqual(snapshot(), original);
  const assigned = [...groups.values()].flat();
  assert.equal(assigned.length, meshes.length);
  assert.equal(new Set(assigned).size, meshes.length);
  if (actual) {
    for (const [name, count] of Object.entries(expectedCounts[id])) {
      assert.equal(groups.get(name).length, count, id + ' ' + name);
    }
  }
  for (const [key, [name, step, ...path]] of Object.entries(samples[id])) {
    const mesh = byKey.get(key);
    assert.ok(groups.get(name).includes(mesh), id + ' ' + key);
    const {source} = records.get(mesh).row;
    assert.equal(source.step_id, step);
    assert.deepEqual(source.assembly_path, path);
  }

  function offsets(fraction) {
    apply(fraction);
    const deltas = {};
    for (const [name, members] of groups) {
      if (actual) assert.ok(members.length, id + ' ' + name);
      for (const mesh of members) {
        const from = original[records.get(mesh).index];
        assert.equal(mesh.parent, assembly);
        assert.ok(mesh.visible && mesh.geometry === geometry && mesh.material === material);
        assert.deepEqual(mesh.matrix.elements.slice(0, 12), from.slice(0, 12));
        const delta = new T.Vector3().setFromMatrixPosition(mesh.matrixWorld)
          .sub(new T.Vector3().fromArray(from, 28));
        deltas[name] ??= delta;
        assert.ok(delta.distanceTo(deltas[name]) < 1e-8, id + ' rigid ' + name);
        if (fraction === 1) assert.ok(delta.length() > 10, id + ' stationary ' + name);
      }
    }
    assert.ok(overlay.matrixWorld.equals(meshes[0].matrixWorld));
    return deltas;
  }

  const start = offsets(.12);
  const end = offsets(1);
  if (id === 'velta') {
    for (const side of ['Left', 'Right', 'Rear']) {
      const tower = 'tower' + side, arms = 'arms' + side;
      assert.ok(start[tower].distanceTo(start[arms]) < 1e-8);
      assert.ok(end[tower].distanceTo(end[arms]) > 50);
    }
    assert.ok(end.towerLeft.x < -70 && end.towerRight.x > 70 && end.towerRear.y > 80);
    assert.ok(end.left.x < 0 && end.right.x > 0 && end.doors.y < 0 && end.bed.z > 0);
  } else {
    assert.ok(start.gantry.distanceTo(start.beam) < 1e-8);
    assert.ok(end.gantry.z - end.frame.z > 90 && end.beam.z - end.gantry.z > 40);
    assert.ok(end.bed.z < end.frame.z);
    for (const head of id === 'tridex' ? ['headLeft', 'headRight'] : ['head']) {
      assert.ok(start[head].distanceTo(start.beam) < 1e-8);
      assert.ok(end[head].y - end.beam.y < -150);
    }
    if (id === 'tridex') assert.ok(end.headLeft.x < 0 && end.headRight.x > 0);
  }

  offsets(.63);
  const partial = snapshot();
  apply(.08);
  apply(1);
  apply(.63);
  assert.deepEqual(snapshot(), partial);
  apply(0);
  assert.deepEqual(snapshot(), original);
  apply(.63);
  assert.deepEqual(snapshot(), partial);
  restore();
  assert.deepEqual(snapshot(), original);
  console.log(id, actual ? 'source leaves' : 'fixture leaves', meshes.length);
}

for (const item of catalog.machines) {
  check(item, false);
  if (directory) check(item, true);
}
