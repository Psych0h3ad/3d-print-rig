// Pure placement transactions for static planning envelopes, never CAD fit proofs.
import {LIMITS, createCatalog, createDesk, createShelf, createPopStation, createBiquPopStation, resolvePrinterEquipment, applyAction, validateState,
  validatePlacement, deriveScene, catalogSurface, getSurface, migratePopStationFurniture} from './layout-state.mjs?v=2e866a959c6a9496e061';
import {rectangle, rotateXZ, transformPolygon, bounds, polygonContains} from './layout-geometry.mjs?v=129e07e8d3e2b008fab6';

const MAGNET_MM = 14;
const finite = (n, limit) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= limit;
const previewNumber = (n, limit) => typeof n === 'number' && Number.isFinite(n) ? Math.max(-limit, Math.min(limit, n)) : 0;
const errorsOf = error => Array.isArray(error?.errors) ? error.errors : [{code: 'INVALID_PLACEMENT', path: 'placement', params: {}}];
const error = (code, path, params = {}) => ({code, path, params});
const sizeOf = item => Object.fromEntries(['width', 'depth', 'height'].map(axis => [axis,
  Math.max(0, previewNumber(item?.[`${axis}Mm`], LIMITS.maxDimensionMm))]));
const features = (box, axis) => axis === 'x' ? [box.minX, (box.minX + box.maxX) / 2, box.maxX]
  : [box.minZ, (box.minZ + box.maxZ) / 2, box.maxZ];

// Select once from the raw pointer, with stable ties. Trials never feed their
// output back into the grid or the magnet search, avoiding cumulative jitter.
function nearestAlignment(axis, world, polygon, peers) {
  const moving = bounds(transformPolygon(polygon, world));
  let best = null;
  for (const peer of peers) {
    const box = bounds(peer.worldEnvelopeMm);
    for (const value of features(box, axis)) for (const edge of features(moving, axis)) {
      const delta = value - edge, distance = Math.abs(delta);
      const coordinate = world[`${axis}Mm`] + delta;
      if (distance > MAGNET_MM || !finite(coordinate, LIMITS.maxCoordinateMm)) continue;
      // peers are sorted by ID; feature order is fixed even at an exact tie.
      if (!best || distance < best.distance) best = {axis, coordinate, distance, value, box};
    }
  }
  return best;
}

/**
 * Propose a new desk/shelf/printer (copy is an optional entity template).
 * xMm/zMm/yawDeg are WORLD values; printer attachment values are support-local.
 * world.yMm is the support TOP, deliberately excluding catalog baseOffsetMm.
 * snapMm=0 disables grid and magnets. At most four endpoint trials are made:
 * both nearest magnetic axes, individual axes, then the original world grid.
 * Only candidate-related planning warnings reject; unrelated legacy warnings
 * are retained. Invalid previews have finite world/size, null state, no guides.
 */
export function proposePlacement(state, input, catalog) {
  const request = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const {kind, copy: template, machineId = template?.machineId, parentId = null, surfaceId = 'floor', snapMm = 10} = request;
  const id = typeof request.id === 'string' ? request.id : '';
  const world = {xMm: previewNumber(request.xMm, LIMITS.maxCoordinateMm), yMm: 0,
    zMm: previewNumber(request.zMm, LIMITS.maxCoordinateMm), yawDeg: previewNumber(request.yawDeg, LIMITS.maxYawDeg)};
  const issues = [];
  let sizeMm = {width: 0, depth: 0, height: 0}, furniture, machines, surface, equipment;
  const rejected = (problems = issues, pose = world) => ({valid: false, state: null, id, world: {...pose}, sizeMm, issues: problems, guides: []});
  if (!['desk', 'shelf', 'popstation_mini', 'popstation_mini_biqu_v1', 'storage', 'printer'].includes(kind)) issues.push(error('UNKNOWN_PLACEMENT_KIND', 'placement.kind'));
  for (const key of ['xMm', 'zMm', 'yawDeg']) if (!finite(request[key], key === 'yawDeg' ? LIMITS.maxYawDeg : LIMITS.maxCoordinateMm))
    issues.push(error('NUMBER_OUT_OF_RANGE', `placement.${key}`));
  if (snapMm !== 0 && snapMm !== 10) issues.push(error('NUMBER_OUT_OF_RANGE', 'placement.snapMm'));
  if (template !== undefined && (!template || typeof template !== 'object' || Array.isArray(template)
    || (kind === 'printer' ? !Object.hasOwn(template, 'machineId') : template.type !== kind)))
    issues.push(error('COPY_KIND_MISMATCH', 'placement.copy'));
  if (kind === 'desk' || kind === 'shelf' || kind==='popstation_mini'||kind==='popstation_mini_biqu_v1'||kind==='storage') {
    try {
      if(kind==='storage'&&template===undefined)throw Error('Storage model required');
      furniture = template === undefined ? (kind === 'desk' ? createDesk({id}) : kind==='shelf'?createShelf({id}):kind==='popstation_mini'?createPopStation({id}):createBiquPopStation({id})) : {...template, id};
      [furniture]=migratePopStationFurniture([furniture]);
      sizeMm = sizeOf(furniture);
    } catch (e) { issues.push(...errorsOf(e)); }
    if (parentId !== null || surfaceId !== 'floor') issues.push(error('FLOOR_SURFACE_REQUIRED', 'placement.surfaceId'));
  }
  // Surface resolution is independent of the catalog, so a missing machine can
  // still be shown as a finite red preview on the requested board.
  try { surface = getSurface(state, parentId, surfaceId); world.yMm = previewNumber(surface.heightMm, LIMITS.maxDimensionMm); }
  catch (e) { issues.push(...errorsOf(e)); }
  try {
    // Rebuild the small numerical contract. Prepared catalogs may come from a
    // versioned module URL with a different private catalog WeakSet identity.
    machines = createCatalog(Array.isArray(catalog) ? catalog : catalog?.entries ?? catalog ?? []);
    if (kind === 'printer'&&Object.hasOwn(machines.byId,machineId)) {
      equipment=resolvePrinterEquipment(state,{machineId,topCover:template?.topCover,lidAngle:template?.lidAngle,attachment:{parentId}},machines);
      sizeMm=sizeOf(equipment);
    }
  } catch (e) { issues.push(...errorsOf(e)); }
  if (!machines) return rejected();
  try {
    const checked = validateState(state, machines);
    if (!checked.ok) issues.push(...checked.errors);
  } catch (e) { issues.push(...errorsOf(e)); }
  if (issues.length) return rejected();
  if (kind === 'printer' && !Object.hasOwn(machines.byId, machineId))
    return rejected([error('UNKNOWN_MACHINE', 'placement.machineId', {machineId})]);
  const collection = kind === 'printer' ? 'printers' : 'furniture';
  if (state[collection].length >= (kind === 'printer' ? LIMITS.maxPrinters : LIMITS.maxFurniture))
    return rejected([error(kind === 'printer' ? 'PRINTER_COUNT' : 'FURNITURE_COUNT', collection)]);

  const polygon = kind === 'printer' ? equipment.footprintMm : rectangle(furniture.widthMm, furniture.depthMm);
  const support=request.fromSurface&&catalogSurface(state,parentId,surfaceId);
  if(request.fromSurface&&(!support||kind!=='printer'))return rejected([error('UNKNOWN_SURFACE','placement.surfaceId',{surfaceId})]);
  if(support&&sizeMm.height>support.height)return rejected([error(support.number?'SHELF_BOARD_INTERSECTION':'ROOM_HEIGHT_EXCEEDED','placement.surfaceId',{surfaceId})]);
  const grid = {...world};
  const fixedMount=kind==='printer'&&surface.fixedMount===true;
  const mount=surface.mountLocal??{xMm:0,zMm:0};
  // Center the complete footprint, including any asymmetric rear feeder space.
  let centered;
  if(support&&request.centerOnSurface){
    const box=bounds(transformPolygon(polygon,{xMm:0,zMm:0,yawDeg:grid.yawDeg-surface.yawDeg}));
    centered=[-(box.minX+box.maxX)/2||0,-(box.minZ+box.maxZ)/2||0];
    const [x,z]=rotateXZ(centered,surface.yawDeg);
    grid.xMm=surface.xMm+x;grid.zMm=surface.zMm+z;
  }
  else if(fixedMount){
    const [dx,dz]=rotateXZ([mount.xMm,mount.zMm],surface.yawDeg);
    Object.assign(grid,{xMm:surface.xMm+dx,zMm:surface.zMm+dz,yawDeg:surface.yawDeg});
  }
  else if (snapMm) for (const key of ['xMm', 'zMm']) grid[key] = Math.round(world[key] / snapMm) * snapMm || 0;
  function trial(pose, alignments = []) {
    try {
      let action;
      if (kind === 'printer') {
        const local = centered??rotateXZ([pose.xMm - surface.xMm, pose.zMm - surface.zMm], -surface.yawDeg);
        action = {type: 'ADD_PRINTER', printer: {id, machineId, configurationId: template?.configurationId ?? null,
          ...(template?.topCover?{topCover:true}:{}),
          ...(template?.lidAngle?{lidAngle:template.lidAngle}:{}),
          attachment: {parentId, surfaceId, xMm: fixedMount?mount.xMm:local[0], zMm: fixedMount?mount.zMm:local[1], yawDeg: fixedMount?0:pose.yawDeg - surface.yawDeg}}};
      } else action = {type: 'ADD_FURNITURE', furniture: {...furniture, pose: {xMm: pose.xMm, zMm: pose.zMm, yawDeg: pose.yawDeg}}};
      if(support&&!polygonContains(surface.polygonMm,transformPolygon(polygon,action.printer.attachment)))
        return rejected([error('SURFACE_OVERHANG','placement.surfaceId',{surfaceId})],pose);
      const next = applyAction(state, action, machines);
      const problems = validatePlacement(next, machines).filter(warning => !['DOOR_SWING_OBSTRUCTED','DOOR_SWING_WALL'].includes(warning.code)&&warning.entityIds.includes(id));
      if (problems.length) return rejected(problems, pose);
      if(support){
        const placed=deriveScene(next,machines).printers.find(p=>p.id===id);
        if(placed.verticalRangeMm[1]>surface.heightMm+support.height)
          return rejected([error('SHELF_BOARD_INTERSECTION','placement.surfaceId',{surfaceId})],pose);
      }
      const box = bounds(transformPolygon(polygon, pose));
      const guides = alignments.map(a => ({axis: a.axis, valueMm: a.value,
        minMm: a.axis === 'x' ? Math.min(box.minZ, a.box.minZ) : Math.min(box.minX, a.box.minX),
        maxMm: a.axis === 'x' ? Math.max(box.maxZ, a.box.maxZ) : Math.max(box.maxX, a.box.maxX)}));
      return {valid: true, state: next, id, world: {...pose}, sizeMm, ...(equipment?.equipmentVariant?{equipmentVariant:equipment.equipmentVariant}:{}),issues: [], guides};
    } catch (e) { return rejected(errorsOf(e), pose); }
  }
  if(fixedMount||centered)return trial(grid);
  if (snapMm) {
    const scene = deriveScene(state, machines);
    const peers = [...scene.furniture, ...scene.printers].filter(e => e.id !== id
      && (e.type === 'printer' ? e.parentId === parentId && e.surfaceId === surfaceId : parentId === null && surfaceId === 'floor'))
      .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const alignments = ['x', 'z'].map(axis => nearestAlignment(axis, world, polygon, peers)).filter(Boolean);
    const choices = alignments.length === 2 ? [alignments, ...[...alignments].sort((a, b) => a.distance - b.distance).map(a => [a])]
      : alignments.length ? [alignments] : [];
    for (const axes of choices) {
      const pose = {...grid};
      for (const a of axes) pose[`${a.axis}Mm`] = a.coordinate;
      const result = trial(pose, axes);
      if (result.valid) return result;
    }
  }
  return trial(grid);
}
