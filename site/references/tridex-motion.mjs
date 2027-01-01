// Tridex_Assembly v13, FrankenVoron/Tridex e81abf1519dc. Kinematic reference
// only. No controller, firmware support, collision certification or print area.
// Bind after inspectAssembly has verified the GLB, manifest and stock profile.
const digest = '87eb4f8076632f6906a28c0ff95480f1b4b71602392b32fe03a136f0b2fe1178';
const count = 1462;

// Inclusive source ordinals and STEP occurrence path prefixes. Part IDs alone
// repeat between heads. In particular the MGN12H instances are in the opposite
// order to the Stealthburners. The separate KW10 sits on the left (guide §6).
const branches = [
  [672, 687, 'gantry', 39549, 38925, 38894], // coincident Frame beam and its nuts
  [982, 1034, 'front', 39553],              // fixed front idlers
  [1035, 1123, 'back', 39554],              // fixed drives
  [1124, 1205, 'gantry', 39555],            // XY joints, MGN9H blocks, beam, X rail
  [1206, 1224, 't1', 39556, 39448],         // right carriage
  [1225, 1243, 't0', 39556, 39449],         // left carriage
  [1244, 1252, 't1', 39556, 39450],         // right MGN12H
  [1253, 1261, 't0', 39556, 39451],         // left MGN12H
  [1262, 1264, 't0', 39556, 39452],         // KW10
  [1265, 1296, 't0', 39557],                // Stealthburner and Revo
  [1297, 1328, 't1', 39558],
  [1329, 1395, 't0', 39559],                // Clockwork 2
  [1396, 1462, 't1', 39560],
];

const close = (a, b) => Math.abs(a - b) < 1e-7;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round = n => Math.round(n * 100) / 100;
const up = n => Math.ceil(n * 100) / 100;
const down = n => Math.floor(n * 100) / 100;

function bind(T, model) {
  const {meshes, records} = model;
  const parent = meshes[0]?.parent;
  // The inspector's Z-up mm wrapper cancels the GLB's Y-up metre parent.
  // Do not apply these local translations in any other frame.
  if (!parent?.matrixWorld?.elements.every((n, i) => close(n, i % 5 ? 0 : 1))) return null;
  const parts = [];
  const positions = [];
  let triangles = 0;
  for (const mesh of meshes) {
    const entry = records.get(mesh);
    const row = entry?.row;
    const key = entry?.index + 1;
    const data = mesh?.userData;
    const path = row?.source?.assembly_path;
    const position = mesh?.geometry?.attributes?.position?.array;
    if (!mesh?.isMesh || mesh.parent !== parent || !mesh.matrixAutoUpdate ||
        !Number.isInteger(key) || key < 1 || key > count || parts[key] ||
        row?.key !== String(key) || row.group !== 'fixed' || row.source?.source_ordinal !== key ||
        !Number.isInteger(row.mesh) || row.mesh < 0 || row.mesh >= 1173 ||
        !position || (positions[row.mesh] && positions[row.mesh] !== position) ||
        !row.mesh_name?.startsWith('STEP ' + row.source.step_id + ' ') ||
        data?.part_key !== row.key || data.stepId !== row.source.step_id ||
        data.sourceLabel !== row.source_label || !Array.isArray(path) ||
        data.occurrence?.length !== path.length || !path.every((n, i) => n === data.occurrence[i]) ||
        row.native_matrix_mm?.length !== 16 ||
        !mesh.matrix.elements.every((n, i) => close(n, row.native_matrix_mm[i])) ||
        !mesh.position.toArray().every((n, i) => close(n, row.native_matrix_mm[12 + i]))) return null;
    positions[row.mesh] = position;
    triangles += mesh.geometry.index?.count / 3;
    parts[key] = mesh;
  }
  // fixed-loader exposes direct views of this single verified GLB buffer.
  // Check all 1,173 mesh definitions in buffer order to catch swapped geometry,
  // including companions whose occurrence labels or extents alone would pass.
  if (triangles !== 2750481 || positions.length !== 1173) return null;
  for (let i = 1; i < positions.length; ++i) {
    if (!positions[i] || !positions[i - 1] || positions[i].buffer !== positions[i - 1].buffer ||
        positions[i].byteOffset <= positions[i - 1].byteOffset) return null;
  }
  const groups = {gantry: [], t0: [], t1: [], front: [], back: []};
  const boxes = [];
  for (const [first, last, group, ...prefix] of branches) {
    for (let key = first; key <= last; ++key) {
      const mesh = parts[key];
      const local = mesh.geometry?.boundingBox;
      if (!prefix.every((n, i) => mesh.userData.occurrence[i] === n) ||
          !local?.isBox3 || local.isEmpty()) return null;
      const box = local.clone().applyMatrix4(mesh.matrix);
      if (![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) return null;
      boxes[key] = box;
      groups[group].push(key);
    }
  }
  const bounds = keys => keys.reduce((box, key) => box.union(boxes[key]), new T.Box3());
  const range = (first, last) => bounds(Array.from({length: last - first + 1}, (_, i) => first + i));
  const left = bounds(groups.t0), right = bounds(groups.t1);
  const gantry = bounds(groups.gantry);
  const rail = boxes[1205];
  const block0 = range(1253, 1261), block1 = range(1244, 1252);
  const a = parts[1284], b = parts[1316];
  // STEP 104 has its origin at the centre of the tip annulus, well away
  // from the centre of the combined heater/nozzle bounding box.
  if (a.userData.stepId !== 104 || b.userData.stepId !== 104 ||
      !close(a.position.z, left.min.z) || !close(b.position.z, right.min.z) ||
      !close(a.position.y, b.position.y) || !close(a.position.z, b.position.z) ||
      round(a.position.x) !== round((block0.min.x + block0.max.x) / 2) ||
      round(b.position.x) !== round((block1.min.x + block1.max.x) / 2) ||
      parts[1205].userData.stepId !== 53311 || !close(rail.max.x - rail.min.x, 400) ||
      !block0.intersectsBox(rail) || !block1.intersectsBox(rail) ||
      !boxes[672].intersectsBox(boxes[1190])) return null;

  // Round travel inward at the inspector's 0.01 mm display precision.
  // Translations from the original pose preserve the finer CAD offsets.
  const x0 = round(a.position.x), x1 = round(b.position.x), y = round(a.position.y);
  const copyOffset = round(x1 - x0);
  const mirrorCenter = round((rail.min.x + rail.max.x) / 2);
  const minGap = up(copyOffset + left.max.x - right.min.x);
  // Keep the whole MGN12H on the guide and the whole head between the
  // inboard faces of the two upper XY joints, even at the opposite stop.
  const lo = up(x0 + Math.max(rail.min.x - block0.min.x, boxes[1125].max.x - left.min.x));
  const hi = down(x1 + Math.min(rail.max.x - block1.max.x, boxes[1124].min.x - right.max.x));
  // No separate Y rails in v13. Bound the moving assembly between the
  // actual front idlers and the rear drive bodies, including both beams.
  const front = up(y + bounds(groups.front).max.y - gantry.min.y);
  const back = down(y + bounds(groups.back).min.y - gantry.max.y);
  if (!(lo < x0 && x0 < x1 && x1 < hi && front < y && y < back &&
      minGap > 0 && minGap < copyOffset && x0 + x1 === 2 * mirrorCenter)) return null;
  const moving = ['t0', 't1', 'gantry'].flatMap(group => groups[group].map(key => {
    const mesh = parts[key];
    return {mesh, group, origin: mesh.position.clone()};
  }));
  return {moving, x0, x1, y, lo, hi, front, back, minGap, copyOffset, mirrorCenter};
}

/** Absolute nozzle coordinates in inspector mm. Bind once, before any display offsets. */
export function createTridexMotion(T, model) {
  if (model?.id !== 'tridex' || model.sha256 !== digest || !(model.records instanceof Map) ||
      model.records.size !== count || !Array.isArray(model.meshes) || model.meshes.length !== count) return null;
  const source = bind(T, model);
  if (!source) return null;
  const {moving, x0, x1, y, lo, hi, front, back, minGap, copyOffset, mirrorCenter} = source;
  const home = {mode: 'independent', t0: x0, t1: x1, y};
  let current = home;

  function describe(mode = 'independent') {
    const t0 = {min: lo, max: round(hi - minGap), home: x0};
    const t1 = {min: round(lo + minGap), max: hi, home: x1};
    if (mode === 'copy') {
      t0.max = round(hi - copyOffset);
      t1.min = round(lo + copyOffset);
    } else if (mode === 'mirror') {
      t0.min = Math.max(lo, round(2 * mirrorCenter - hi));
      t0.max = down(mirrorCenter - minGap / 2);
      t1.min = round(2 * mirrorCenter - t0.max);
      t1.max = round(2 * mirrorCenter - t0.min);
    } else if (mode !== 'independent') throw new RangeError('Invalid Tridex mode');
    return {t0, t1, y: {min: front, max: back, home: y}, minGap, copyOffset, mirrorCenter};
  }

  function apply(patch) {
    const {mode, t0, t1, y: targetY} = {...current, ...patch};
    if (typeof mode !== 'string' || ![t0, t1, targetY].every(Number.isFinite)) {
      throw new TypeError('Invalid Tridex coordinates');
    }
    const limits = describe(mode);
    let left = clamp(round(t0), limits.t0.min, limits.t0.max);
    let right = clamp(round(t1), limits.t1.min, limits.t1.max);
    if (mode === 'copy') right = round(left + copyOffset);
    else if (mode === 'mirror') right = round(2 * mirrorCenter - left);
    else if (right === current.t1) left = Math.min(left, round(right - minGap));
    else right = Math.max(right, round(left + minGap));
    const nextY = clamp(round(targetY), front, back);
    const dx = {t0: left - x0, t1: right - x1, gantry: 0};
    for (const {mesh, group, origin} of moving) {
      mesh.position.set(origin.x + dx[group], origin.y + (nextY - y), origin.z);
      mesh.updateMatrixWorld(true);
    }
    current = {mode, t0: left, t1: right, y: nextY};
    return {...current};
  }

  return {describe, apply, restore: () => apply(home)};
}
