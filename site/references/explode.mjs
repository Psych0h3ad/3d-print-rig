// Display translations in the inspector's Z-up millimetres. Each entry gives
// a slider interval, offset, STEP occurrence IDs and optional parent group.
// The deepest assigned occurrence wins. This keeps fasteners with their
// assembly even when the same part definition appears on both sides.
// These offsets describe an illustration, not a disassembly sequence.
const outer = [0, .78];
const main = [0, 1];
const secondary = [.16, .94];
const detail = [.34, 1];

const layouts = {
  tridex: {
    frame: [main, [0, 24, 0], [39549]],
    // The horizontal extrusions are in Frame, apart from their XY hardware.
    gantry: [main, [0, 0, 244], [38925, 39553, 39554]],
    beam: [secondary, [0, -38, 65], [38894, 39555], 'gantry'],
    // CW2 carriage, MGN12H, Stealthburner and Clockwork. T0 has the switch.
    headLeft: [detail, [-32, -298, 0], [39449, 39451, 39452, 39557, 39559], 'beam'],
    headRight: [detail, [32, -298, 0], [39448, 39450, 39558, 39560], 'beam'],
    bed: [main, [0, -90, -65], [38926, 38469, 38471, 38472, 38291, 38343, 38394]],
    zLeft: [main, [-92, -42, 0], [38466, 38474]],
    zRight: [main, [92, -42, 0], [38468, 38475]],
    zRear: [main, [0, 126, 0], [38467, 38470, 38473, 38476]],
    deck: [main, [0, 0, -54], [38985, 39153, 39154, 39157]],
    electronics: [main, [0, 0, -116], [39548]],
    skirt: [main, [0, 0, -203], [39547]],
    bottom: [outer, [0, 0, -264], [38984]],
    doors: [outer, [0, -195, 0], [39124, 39125, 39155, 39156]],
    left: [outer, [-193, 0, 0], [39126]],
    right: [outer, [193, 0, 0], [39127]],
    rear: [outer, [0, 220, 0], [38986, 39551, 39552]],
    lid: [outer, [0, 0, 331], [39128]],
  },

  legacy: {
    frame: [main, [0, 24, 0], [6517, 6521, 6525, 6526, 6527]],
    gantry: [main, [0, 0, 128], [6524]],
    beam: [secondary, [0, -32, 68], [6516], 'gantry'],
    head: [detail, [0, -215, 0], [6502], 'beam'],
    // Keep the exported Bowden curve rigid and separate from the M4.
    tube: [main, [0, 55, 223], [6528]],
    feeder: [main, [103, 78, 54], [6522]],
    holder: [main, [123, 0, 0], [6523]],
    zLeft: [main, [-112, 0, 0], [6345, 6346, 6350]],
    zRight: [main, [112, 0, 0], [6347, 6351, 6352]],
    bed: [main, [0, -138, -90], [6348, 6349, 6353]],
    electronics: [main, [0, 158, 0], [6519]],
    display: [outer, [0, -116, 0], [6520]],
  },

  salad180: {
    frame: [main, [0, 18, 0], [4746]],
    gantry: [main, [0, 0, 239], [4748, 4266, 4270, 4273]],
    beam: [secondary, [0, -24, 56], [4265, 4520, 4521, 4524, 4525, 4526], 'gantry'],
    head: [detail, [0, -214, 0], [4527], 'beam'],
    // The 180 bed and both bed extrusions live under Frame.
    bed: [main, [0, -79, -50], [4260, 4261, 4262, 4314, 4315]],
    zLeft: [main, [-72, -32, 0], [4151, 4306, 4310, 3826, 4317]],
    zRight: [main, [72, -32, 0], [4152, 4307, 4311, 3827, 4316]],
    zRear: [main, [0, 105, 0], [4153, 4308, 4309, 4313, 4318, 4257, 4258, 4259, 4276]],
    deck: [main, [0, 0, -44], [4277]],
    electronics: [main, [0, 0, -93], [4751]],
    skirt: [main, [0, 0, -169], [4749]],
    doors: [outer, [0, -171, 0], [4458, 4621, 4631, 4632, 4633, 4634, 4635, 4636, 4637, 4645]],
    left: [outer, [-149, 0, 0], [4457, 4623, 4627, 4644]],
    right: [outer, [149, 0, 0], [4456, 4622, 4628, 4629, 4630, 4643]],
    rear: [outer, [0, 172, 0], [4649, 4638, 4639, 4640, 4641, 4642]],
    lid: [outer, [0, 0, 251], [4459, 4624, 4625, 4626, 4646]],
  },

  tri120: {
    frame: [main, [0, 12, 0], [2949]],
    gantry: [main, [0, 0, 108], [2950, 2616, 2617, 2618, 2620, 2623, 2624, 2625, 2730]],
    beam: [secondary, [0, -15, 76], [2764], 'gantry'],
    head: [detail, [0, -182, 0], [2756], 'beam'],
    bed: [main, [0, -56, -60], [2945]],
    // The source's unmirrored "Left Front Z" sits at positive X.
    zLeft: [main, [-55, -21, 0], [2433, 2944]],
    zRight: [main, [55, -21, 0], [2436, 2943, 2916]],
    zRear: [main, [0, 73, 0], [2434, 2435, 2942, 2946]],
    electronics: [main, [0, 139, 0], [2951, 2731]],
    power: [main, [0, 0, -82], [2684, 2948]],
    deck: [main, [0, 0, -41], [2744]],
    skirt: [main, [0, 0, -149], [2947]],
    lid: [outer, [0, 0, 259], [2953]],
    doors: [outer, [0, -126, 0], [2719, 2720, 2690, 2735]],
    rear: [outer, [0, 190, 0], [2732, 2635, 2740, 2693, 2697, 2698, 2711, 2713]],
    left: [outer, [-110, 0, 0], [2722, 2724, 2726, 2727, 2729, 2736, 2738, 2739,
      2689, 2692, 2694, 2701, 2702, 2704, 2708, 2709, 2712, 2714, 2717, 2718]],
    right: [outer, [110, 0, 0], [2721, 2723, 2725, 2728, 2737, 2741, 2742, 2743,
      2691, 2695, 2696, 2699, 2700, 2703, 2705, 2706, 2707, 2710, 2715, 2716]],
  },

  velta: {
    // The three vertical extrusions belong to Frame. Their rails, carriages,
    // belts, motors and paired rods are nested under separate Corners.
    towerLeft: [main, [-90, -52, 0], [10304, 10557]],
    towerRight: [main, [90, -52, 0], [10297, 10558]],
    towerRear: [main, [0, 104, 0], [10303, 10559]],
    armsLeft: [detail, [57, 33, -35], [10535], 'towerLeft'],
    armsRight: [detail, [-57, 33, -35], [10545], 'towerRight'],
    armsRear: [detail, [0, -66, -35], [10555], 'towerRear'],
    coverLeft: [outer, [-161, -93, 0], [10564]],
    coverRight: [outer, [161, -93, 0], [10565]],
    coverRear: [outer, [0, 186, 0], [10566]],
    doors: [outer, [0, -191, 0], [10594, 10561]],
    left: [outer, [-165, 95, 0], []],
    right: [outer, [165, 95, 0], []],
    bed: [main, [0, -75, 43], [10632]],
    base: [main, [0, 0, -51], [10296, 10298, 10299, 10590]],
    electronics: [main, [0, 0, -105], [10622]],
    skirt: [main, [0, 0, -193], [10585]],
    bottom: [outer, [0, 0, -235], [10595]],
    crown: [main, [0, 0, 61], [10300, 10301, 10302, 10591, 10621]],
    holder: [secondary, [-84, 48, 0], [10636], 'crown'],
    feeder: [secondary, [0, 113, 0], [10637], 'crown'],
    upperSkirt: [main, [0, 0, 123], [10586]],
    lid: [outer, [0, 0, 183], [10592, 10596]],
  },
};

// Multiple bodies share a single occurrence for Tri-Zero's three Z belts
// and Velta's three side sheets. Use their individual STEP definitions.
const bodies = {
  tri120: {10690: 'zRight', 10691: 'zLeft', 10692: 'zRear'},
  velta: {13936: 'doors', 13937: 'left', 13938: 'right'},
};

function progress(fraction, [start, end]) {
  const t = Math.min(1, Math.max(0, (fraction - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Capture once after inspection, with IDEX at rest. Only the original leaf
// meshes move. Selection overlays remain children and follow automatically.
// groups maps internal assembly names to meshes for coverage checks.
export function createExplosion(T, model) {
  const {id, meshes, records, root} = model;
  const layout = layouts[id];
  if (!layout) throw new Error('Unknown reference assembly');
  const groups = new Map();
  const offsets = new Map();
  const occurrences = new Map();
  for (const [name, [interval, xyz, ids, parent]] of Object.entries(layout)) {
    groups.set(name, []);
    offsets.set(name, {
      interval, shift: new T.Vector3(...xyz), delta: new T.Vector3(),
      parent: offsets.get(parent),
    });
    for (const occurrence of ids) occurrences.set(occurrence, name);
  }

  // inspectAssembly has updated matrixWorld. Convert displacements through
  // the inverse linear basis only, including the source's axes and scale.
  const bases = new Map();
  const parts = meshes.map(mesh => {
    const {source} = records.get(mesh).row;
    let name = bodies[id]?.[source.step_id];
    for (const occurrence of source.assembly_path) {
      name = occurrences.get(occurrence) ?? name;
    }
    if (!name) throw new Error('Unassigned reference occurrence');
    groups.get(name).push(mesh);
    if (!bases.has(mesh.parent)) {
      bases.set(mesh.parent, new T.Matrix3().setFromMatrix4(mesh.parent.matrixWorld).invert());
    }
    return {
      mesh, original: mesh.matrix.clone(), position: mesh.position.clone(), auto: mesh.matrixAutoUpdate,
      basis: bases.get(mesh.parent), delta: offsets.get(name).delta,
    };
  });

  function restore() {
    for (const {mesh, original, position, auto} of parts) {
      mesh.matrix.copy(original);
      mesh.position.copy(position);
      mesh.matrixAutoUpdate = auto;
    }
    root.updateMatrixWorld(true);
  }

  const local = new T.Vector3();
  function apply(fraction) {
    if (!Number.isFinite(fraction) || fraction <= 0) return restore();
    // Parents precede children, so the beam first rises with the gantry
    // and only then do the beam and head separate from their carriers.
    for (const {delta, shift, interval, parent} of offsets.values()) {
      delta.copy(shift).multiplyScalar(progress(fraction, interval));
      if (parent) delta.add(parent.delta);
    }
    for (const {mesh, original, basis, delta} of parts) {
      local.copy(delta).applyMatrix3(basis);
      mesh.matrixAutoUpdate = false;
      mesh.position.setFromMatrixPosition(original).add(local);
      mesh.matrix.copy(original).setPosition(mesh.position);
    }
    root.updateMatrixWorld(true);
  }

  return {apply, restore, groups};
}
