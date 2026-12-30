import {getPerch,pandaStationSupport} from './layout-panda.mjs?v=0e6e4ed7ef5c27ee4005';
import {getStation} from './layout-stations.mjs?v=335a844135abf6961846';
import {getBiquVault,getVaultSoloSlot,VAULT_SOLO_MACHINE_ID,VAULT_SOLO_SLOTS} from './layout-biqu-vault.mjs?v=81d1f88f5c62c6b9902e';
import {BIQU_POPSTATION_CAD,BIQU_POPSTATION_STANDARD} from './layout-biqu-popstation.mjs?v=49c41d6d1cb8cb8f58d0';
import {polygonProblems, polygonContains, polygonsOverlap, rectangle, rotateXZ, transformPolygon, bounds} from './layout-geometry.mjs?v=129e07e8d3e2b008fab6';
import {rigidMotionStaysInside,boundaryTangents} from './layout-constraints.mjs?v=53e33561b2e7ce324016';
import {WALL_FINISHES, FLOOR_FINISHES, DEFAULT_ROOM_APPEARANCE} from './layout-finishes.mjs?v=001b62f9728770a12303';
import {rootPose,groupRootPose,rebaseLayoutGroups} from './layout-group-data.mjs?v=402a86c4c0754fb6e10f';
import {envelopeOverlaps,envelopeChange,prepareCollisionMotion} from './layout-collision.mjs?v=fbd673edd9961cec8e6c';
import {getLayoutEquipment} from './layout-equipment.mjs?v=1a44b9490add3138ce6b';
import {wallRotationCenters} from './layout-wall-rotation.mjs?v=7ae98b15139f328512eb';
import {isGroupLabel} from './layout-group-labels.mjs?v=1ff84a0cf5540fd3184b';
import {getWhalenRack,whalenShelfProblems,whalenLimits,WHALEN_LINER,shelfSurfaceMm,canSplitWhalen,lowWhalenRows} from './layout-whalen-racks.mjs?v=6b81acfba415a2ff19c5';
import {openingProblems,retainRoomOpenings,doorPlan,doorWallConflicts,withDoorMotion} from './layout-openings.mjs?v=d9067043b36a340dd901';

export const LIMITS = Object.freeze({maxFurniture: 64, maxPrinters: 1000, maxRoomVertices: 32,
  maxFootprintVertices: 32, maxLevels: 32, maxCoordinateMm: 1000000, maxDimensionMm: 100000,
  maxWallHeightMm: 20000, maxYawDeg: 360000, maxJsonChars: 2000000, maxCatalogEntries: 10000, maxGroups: 64});
// Authored layout datums, not a manufacturer mounting or load-rating certificate.
export const U1_LAYOUT_MACHINE_ID = 'snapmaker_u1_layout_reference';
// Snapmaker's published total height includes cables above the reference body.
// https://www.snapmaker.com/en-EU/snapmaker-u1/specs
export const U1_OPERATING_HEIGHT_MM = 730;
const cabinet=getLayoutEquipment('biqu_pop_station_mini_layout_reference','empty'),mount=cabinet.mount;
const [[deckMinX,deckMinZ],[deckMaxX,deckMaxZ]]=mount.support.contactPatch.boundsXZ_M;
export const POPSTATION_MINI = Object.freeze({type:'popstation_mini',
  widthMm:BIQU_POPSTATION_STANDARD.dimensionsMm.width,depthMm:BIQU_POPSTATION_STANDARD.dimensionsMm.depth,heightMm:BIQU_POPSTATION_STANDARD.dimensionsMm.height,
  surfaceId:'top',topMm:BIQU_POPSTATION_STANDARD.supportYM*1000,mountMachineId:U1_LAYOUT_MACHINE_ID,
  supportPolygonMm:Object.freeze([[deckMinX,deckMinZ],[deckMaxX,deckMinZ],[deckMaxX,deckMaxZ],[deckMinX,deckMaxZ]].map(p=>Object.freeze(p.map(v=>v*1000)))),
  u1SupportFootprintMm:Object.freeze(getLayoutEquipment(U1_LAYOUT_MACHINE_ID,'docked').supportFootprintMm.map(p=>Object.freeze([...p])))});
// Old source records remain readable; live cabinet rendering always uses the
// supplied BIQU mesh. This migrates data, never scales or edits its triangles.
const popStationMigrations=new WeakMap();
export const getPopStationMigrations=state=>popStationMigrations.get(state)??Object.freeze([]);
export function migratePopStationFurniture(furniture){
 if(!Array.isArray(furniture))return furniture;
 return furniture.map(f=>{
  if(!f||typeof f!=='object'||Array.isArray(f))return f;
  const legacy=f.type==='popstation_mini'&&f.widthMm===422&&f.depthMm===456&&f.heightMm===428;
  const supplied=f.type==='popstation_mini_biqu_v1'&&f.widthMm===BIQU_POPSTATION_CAD.dimensionsMm.width&&f.depthMm===BIQU_POPSTATION_CAD.dimensionsMm.depth&&f.heightMm===BIQU_POPSTATION_CAD.dimensionsMm.height;
  return legacy||supplied?{...f,type:'popstation_mini',widthMm:POPSTATION_MINI.widthMm,depthMm:POPSTATION_MINI.depthMm,heightMm:POPSTATION_MINI.heightMm}:f;
 });
}
function recordPopStationMigration(state,before,after){
 const ids=Array.isArray(before)&&Array.isArray(after)?before.flatMap((f,i)=>f!==after[i]?[f.id]:[]):[];
 if(ids.length)popStationMigrations.set(state,Object.freeze(ids));
 return state;
}
export class LayoutValidationError extends Error {
  constructor(errors) { super(errors.map(e => `${e.code} (${e.path})`).join('; ')); this.name = 'LayoutValidationError'; this.errors = errors; }
}
const plain = x => x !== null && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
const reserved = new Set(['__proto__', 'prototype', 'constructor']);
const idOK = x => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/.test(x) && !reserved.has(x);
const numberOK = (x, min, max) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const issue = (errors, code, path, params = {}) => errors.push({code, path, params});
function keys(value, allowed, path, errors) {
  if (!plain(value)) { issue(errors, 'EXPECTED_OBJECT', path); return false; }
  for (const key of Object.keys(value)) if (!allowed.includes(key)) issue(errors, 'UNKNOWN_FIELD', `${path}.${key}`);
  return true;
}
function num(value, min, max, path, errors) { if (!numberOK(value, min, max)) issue(errors, 'NUMBER_OUT_OF_RANGE', path, {min, max}); }
function identifier(value, path, errors) { if (!idOK(value)) issue(errors, 'INVALID_ID', path); }
function copy(value) {
  if (Array.isArray(value)) return value.map(copy);
  if (plain(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)]));
  return value;
}
const frozenValues=new WeakSet();
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { for (const child of Object.values(value)) freeze(child); Object.freeze(value); frozenValues.add(value); }
  return value;
}
function poseCheck(pose, path, errors) {
  if (!keys(pose, ['xMm', 'zMm', 'yawDeg'], path, errors)) return;
  num(pose.xMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm, `${path}.xMm`, errors);
  num(pose.zMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm, `${path}.zMm`, errors);
  num(pose.yawDeg, -LIMITS.maxYawDeg, LIMITS.maxYawDeg, `${path}.yawDeg`, errors);
}
function polygonCheck(polygon, path, errors) {
  for (const code of polygonProblems(polygon, {maxVertices: 32, maxCoordinateMm: LIMITS.maxCoordinateMm})) issue(errors, code, path);
}
function roomCheck(room, errors) {
  if (!keys(room, ['polygonMm', 'wallHeightMm', 'appearance', 'openings'], 'room', errors)) return;
  if (Object.hasOwn(room, 'appearance') && keys(room.appearance, ['wall', 'floor'], 'room.appearance', errors)) {
    if (!WALL_FINISHES.includes(room.appearance.wall)) issue(errors, 'INVALID_ROOM_FINISH', 'room.appearance.wall');
    if (!FLOOR_FINISHES.includes(room.appearance.floor)) issue(errors, 'INVALID_ROOM_FINISH', 'room.appearance.floor');
  }
  polygonCheck(room.polygonMm, 'room.polygonMm', errors);
  num(room.wallHeightMm, 100, LIMITS.maxWallHeightMm, 'room.wallHeightMm', errors);
  if (!errors.some(e => e.path === 'room.polygonMm')) {
    const box = bounds(room.polygonMm);
    if (box.maxX - box.minX > LIMITS.maxDimensionMm || box.maxZ - box.minZ > LIMITS.maxDimensionMm) issue(errors, 'ROOM_EXTENT_LIMIT', 'room.polygonMm');
  }
  if (!errors.some(e=>e.path==='room.polygonMm'||e.path==='room.wallHeightMm')) errors.push(...openingProblems(room));
}
function furnitureCheck(f, path, errors) {
  if (!plain(f)) { issue(errors, 'EXPECTED_OBJECT', path); return; }
   const allowed = ['id', 'type', 'widthMm', 'depthMm', 'heightMm', 'pose', ...(f.type === 'desk' ? ['topThicknessMm','modelId'] : f.type === 'shelf' ? ['boardThicknessMm', 'levels', 'modelId'] : f.type === 'storage' ? ['modelId'] : [])];
  keys(f, allowed, path, errors); identifier(f.id, `${path}.id`, errors);
  if (!['desk', 'shelf', 'storage', 'popstation_mini', 'popstation_mini_biqu_v1'].includes(f.type)) issue(errors, 'UNKNOWN_FURNITURE_TYPE', `${path}.type`);
  for (const axis of ['widthMm', 'depthMm', 'heightMm']) num(f[axis], 30, LIMITS.maxDimensionMm, `${path}.${axis}`, errors);
  poseCheck(f.pose, `${path}.pose`, errors);
  if(f.type==='storage'||(f.type==='desk'&&Object.hasOwn(f,'modelId'))){const row=f.type==='desk'?getStation(f.modelId):getBiquVault(f.modelId);if(!row)issue(errors,'UNKNOWN_FURNITURE_MODEL',path);else if(['widthMm','depthMm','heightMm'].some(k=>f[k]!==row[k]))issue(errors,'FIXED_EQUIPMENT_DIMENSIONS',path);}
  else if(Object.hasOwn(f,'modelId'))for(const code of whalenShelfProblems(f))issue(errors,code,path);
  const fixed = f.type==='popstation_mini'?POPSTATION_MINI:f.type==='popstation_mini_biqu_v1'?{widthMm:BIQU_POPSTATION_CAD.dimensionsMm.width,depthMm:BIQU_POPSTATION_CAD.dimensionsMm.depth,heightMm:BIQU_POPSTATION_CAD.dimensionsMm.height}:null;
  if (fixed && ['widthMm','depthMm','heightMm'].some(key=>f[key]!==fixed[key]))
    issue(errors,'POPSTATION_FIXED_DIMENSIONS',path);
  if (f.type === 'desk' && f.topThicknessMm !== 30) issue(errors, 'DESK_TOP_FIXED_30_MM', `${path}.topThicknessMm`);
  if (f.type === 'shelf') {
    num(f.boardThicknessMm, 5, 100, `${path}.boardThicknessMm`, errors);
    if (!Array.isArray(f.levels) || f.levels.length < 1 || f.levels.length > LIMITS.maxLevels) { issue(errors, 'SHELF_LEVEL_COUNT', `${path}.levels`); return; }
    const ids = new Set(); let previous = 0;
    f.levels.forEach((level, i) => {
      const p = `${path}.levels[${i}]`;
      const wire=f.modelId===WHALEN_LINER.modelId;
      if (!keys(level, wire?['id','topMm','liner']:['id','topMm'], p, errors)) return;
      if(wire&&Object.hasOwn(level,'liner'))keys(level.liner,['thicknessMm','color'],p+'.liner',errors);
      identifier(level.id, `${p}.id`, errors);
      if (ids.has(level.id)) issue(errors, 'DUPLICATE_LEVEL_ID', `${p}.id`);
      ids.add(level.id);
      num(level.topMm, f.boardThicknessMm, f.heightMm, `${p}.topMm`, errors);
      if (i && level.topMm - previous < f.boardThicknessMm) issue(errors, 'SHELF_BOARDS_OVERLAP_OR_UNORDERED', `${p}.topMm`);
      previous = level.topMm;
    });
  }
}
function attachmentCheck(a, path, furniture, errors, machineId) {
  if (!keys(a, ['parentId', 'surfaceId', 'xMm', 'zMm', 'yawDeg'], path, errors)) return;
  poseCheck({xMm: a.xMm, zMm: a.zMm, yawDeg: a.yawDeg}, path, errors);
  if (a.parentId === null) { if (a.surfaceId !== 'floor') issue(errors, 'FLOOR_SURFACE_REQUIRED', `${path}.surfaceId`); return; }
  identifier(a.parentId, `${path}.parentId`, errors); identifier(a.surfaceId, `${path}.surfaceId`, errors);
  const parent = furniture.find(f => f?.id === a.parentId);
  if (!parent) { issue(errors, 'UNKNOWN_PARENT', `${path}.parentId`, {parentId: a.parentId}); return; }
  if (parent.type === 'popstation_mini_biqu_v1') { issue(errors,'UNKNOWN_SURFACE',`${path}.surfaceId`,{surfaceId:a.surfaceId}); return; }
  if(parent.type==='storage'){
    const slot=getVaultSoloSlot(parent.modelId,a.surfaceId);
    if(!slot)issue(errors,'UNKNOWN_SURFACE',`${path}.surfaceId`,{surfaceId:a.surfaceId});
    else if(machineId!==VAULT_SOLO_MACHINE_ID)issue(errors,'VAULT_SOLO_ONLY',path);
    else if(a.xMm!==slot.xMm||a.zMm!==slot.zMm||a.yawDeg!==0)issue(errors,'VAULT_SLOT_FIXED',path);
    return;
  }
  if (parent.type === 'popstation_mini') {
    if(a.surfaceId!=='top')issue(errors,'UNKNOWN_SURFACE',`${path}.surfaceId`,{surfaceId:a.surfaceId});
    if(machineId!==U1_LAYOUT_MACHINE_ID)issue(errors,'POPSTATION_U1_ONLY',path);
    if(a.xMm!==0||a.zMm!==0||a.yawDeg!==0)issue(errors,'POPSTATION_MOUNT_FIXED',path);
    return;
  }
  if (parent.type === 'desk' ? a.surfaceId !== 'top' : !Array.isArray(parent.levels) || !parent.levels.some(l => l?.id === a.surfaceId)) issue(errors, 'UNKNOWN_SURFACE', `${path}.surfaceId`, {surfaceId: a.surfaceId});
}
function catalogCheck(entries) {
  const errors = [];
  if (!Array.isArray(entries) || entries.length > LIMITS.maxCatalogEntries) throw new LayoutValidationError([{code: 'CATALOG_ARRAY_REQUIRED', path: 'catalog', params: {}}]);
  const ids = new Set();
  entries.forEach((m, i) => {
    const p = `catalog[${i}]`;
    // Renderer catalog rows also contain source/proxy metadata. Read only this
    // numerical contract; never persist or recursively clone unrelated metadata.
    if (!plain(m)) { issue(errors, 'EXPECTED_OBJECT', p); return; }
    identifier(m.id, `${p}.id`, errors);
    if (ids.has(m.id)) issue(errors, 'DUPLICATE_MACHINE_ID', `${p}.id`); ids.add(m.id);
    for (const axis of ['widthMm', 'depthMm', 'heightMm']) num(m[axis], 0.001, LIMITS.maxDimensionMm, `${p}.${axis}`, errors);
    if (m.baseOffsetMm !== undefined) num(m.baseOffsetMm, -LIMITS.maxDimensionMm, LIMITS.maxDimensionMm, `${p}.baseOffsetMm`, errors);
    if (m.footprintMm !== undefined) polygonCheck(m.footprintMm, `${p}.footprintMm`, errors);
    if (m.supportFootprintMm !== undefined) polygonCheck(m.supportFootprintMm, `${p}.supportFootprintMm`, errors);
  });
  if (errors.length) throw new LayoutValidationError(errors);
}
const catalogs = new WeakSet();
export function createCatalog(entries) {
  catalogCheck(entries);
  const list = entries.map(m => ({id: m.id, widthMm: m.widthMm, depthMm: m.depthMm, heightMm: m.heightMm,
    baseOffsetMm: m.baseOffsetMm ?? 0, footprintMm: copy(m.footprintMm ?? rectangle(m.widthMm, m.depthMm)),
    ...(m.supportFootprintMm!==undefined||m.id===U1_LAYOUT_MACHINE_ID?{supportFootprintMm:copy(m.supportFootprintMm??POPSTATION_MINI.u1SupportFootprintMm)}:{})}));
  const catalog = freeze({entries: list, byId: Object.assign(Object.create(null), Object.fromEntries(list.map(m => [m.id, m])))});
  catalogs.add(catalog); return catalog;
}
function catalogOf(catalog = []) { return catalogs.has(catalog) ? catalog : createCatalog(catalog); }
// Additional height, rear and front clearance in mm over the closed body.
// Bounds include intermediate angles on the model's arc, rounded outwards.
// These are planning presets, not measured hinge stops.
export const lidAngles=Object.freeze([0,30,60,90]);
const box=[[96,0,0],[211,0,0],[262,0,0]];
const lidTravel={
  'bambu-ams':[[77,9,0],[141,46,0],[169,109,0]],
  'bambu-ams-2-pro':[[76,9,0],[138,47,0],[166,108,0]],
  'bambu-ams-ht':[[58,10,0],[101,56,0],[136,113,0]],
  'bambu-ams-3p':[[137,0,9],[290,9,9],[380,65,9]],
  'bambu-ams-3h':[[151,0,12],[327,11,12],[431,70,12]],
  'bambu-p3c-combo':[[137,0,0],[290,0,0],[380,49,0]],
  'bambu-h3c-combo':[[151,0,7],[327,6,7],[431,66,7]],
  'creality-cfs':[[76,48,0],[126,105,0],[136,139,0]],
  'creality-k2-cfs':[[76,15,0],[126,72,0],[136,106,0]],
  'creality-k2-pro-cfs':[[76,0,0],[126,51,0],[136,86,0]],
  'creality-k2-plus-cfs':[[76,0,0],[126,32,0],[136,67,0]],
  'qidi-box':[[96,0,13],[211,8,13],[262,20,13]],
  'qidi-q2-box':box,'qidi-q2c-box':box,'qidi-plus5-box':box,'qidi-max4-box':box
};
export function lidClearance(id,angle){
  const p=getPerch(id);
  if(p?.ams){
    const motion=lidClearance('bambu-'+p.ams,angle);
    if(!motion)return;
    const half=p.ams==='ams'?141.5:140;
    return [motion[0],Math.ceil(Math.max(0,half+motion[1]-p.feedZ-(p.h2?257:194.5))),0];
  }
  if(typeof id!=='string'||!Object.hasOwn(lidTravel,id))return;
  return angle===0?[0,0,0]:lidTravel[id][lidAngles.indexOf(angle)-1]?.slice();
}
function operatingHeight(id){
  return id===U1_LAYOUT_MACHINE_ID?U1_OPERATING_HEIGHT_MM:(id==='creality-k3'||id==='creality-k3-4')?735:0;
}
// Share the planner's cable/rear allowance for standalone equipment.
// Do not apply a mounted profile or simulate any lid/door movement.
export function standaloneEnvelope(entry){
  const {id}=entry,minimum=operatingHeight(id);
  if(!minimum)return;
  const {width,depth,height}=entry.dimensionsMm??{};
  const base={widthMm:width??entry.widthMm,depthMm:depth??entry.depthMm,heightMm:height??entry.heightMm};
  if(!Object.values(base).every(n=>Number.isFinite(n)&&n>0))return;
  base.footprintMm=entry.footprintMm??rectangle(base.widthMm,base.depthMm);
  const m=printerEquipment({furniture:[]},{machineId:id,attachment:{}},{byId:{[id]:base}});
  const span=i=>{
    const values=m.footprintMm.map(p=>p[i]);
    return Math.max(...values)-Math.min(...values);
  };
  return {width:Math.max(m.widthMm,span(0)),depth:Math.max(m.depthMm,span(1)),height:Math.max(m.heightMm,minimum)};
}
function printerEquipment(state, printer, machines) {
  let machine=machines.byId[printer.machineId];
  if(!machine)fail('UNKNOWN_MACHINE','machineId',{machineId:printer.machineId});
  const contact=pandaStationSupport(state,printer,machine);
  if(contact)machine={...machine,supportFootprintMm:contact};
  if(printer.lidAngle){
    const [rise,rear,front]=lidClearance(printer.machineId,printer.lidAngle);
    return {...machine,heightMm:machine.heightMm+rise,
      supportFootprintMm:machine.supportFootprintMm??machine.footprintMm,
      footprintMm:machine.footprintMm.map(([x,z])=>[x,z<0?z-rear:z+front])};
  }
  // Reserve rear feeder space throughout placement, drag and collision tests.
  // The feet and the stored origin of the K3 remain in the body footprint.
  const loaded=printer.machineId==='creality-k3-4';
  if(loaded||printer.machineId==='creality-k3')return {...machine,
    supportFootprintMm:machine.supportFootprintMm??(loaded?rectangle(420,machine.depthMm):machine.footprintMm),
    footprintMm:machine.footprintMm.map(([x,z])=>[x,z<0?z-65:z])};
  if(printer.machineId!==U1_LAYOUT_MACHINE_ID)return machine;
  const docked=state.furniture.some(f=>f.id===printer.attachment.parentId&&f.type==='popstation_mini');
  const variant=docked?'docked':'standalone',profile=getLayoutEquipment(U1_LAYOUT_MACHINE_ID,variant);
  // Top Cover for U1. Keep the source model's deeper footprint including the rear lines.
  const half=printer.topCover?(docked?212:292):0;
  return {...machine,widthMm:half?2*half:profile.dimensionsMm.width,depthMm:profile.dimensionsMm.depth,heightMm:half?753:profile.dimensionsMm.height,
    // Standalone feed tubes emerge from the rear sockets above the feet.
    footprintMm:profile.footprintMm.map(([x,z])=>[half?Math.sign(x)*half:x,!docked&&z<0?Math.min(z,-285):z]),
    supportFootprintMm:copy(profile.supportFootprintMm),equipmentVariant:variant};
}
// The parent attachment is the only saved choice. Variant switches cannot go stale.
export function resolvePrinterEquipment(state, printerOrId, catalog = []) {
  const printer=typeof printerOrId==='string'?requireEntity(state.printers,printerOrId,'printerId'):printerOrId;
  return freeze(copy(printerEquipment(state,printer,catalogOf(catalog))));
}
export function validateState(state, catalog = []) {
  const errors = []; let machines;
  try { machines = catalogOf(catalog); } catch (error) { if (error instanceof LayoutValidationError) return {ok: false, errors: error.errors}; throw error; }
  if (!keys(state, ['format', 'version', 'units', 'room', 'furniture', 'printers', 'groups'], 'state', errors)) return {ok: false, errors};
  if (state.format !== '3d-print-rig-layout') issue(errors, 'FORMAT_UNSUPPORTED', 'state.format');
  if (state.version !== 1) issue(errors, 'VERSION_UNSUPPORTED', 'state.version', {version: state.version});
  if (state.units !== 'mm') issue(errors, 'UNITS_MUST_BE_MM', 'state.units');
  roomCheck(state.room, errors);
  if (!Array.isArray(state.furniture) || state.furniture.length > LIMITS.maxFurniture) issue(errors, 'FURNITURE_COUNT', 'furniture');
  if (!Array.isArray(state.printers) || state.printers.length > LIMITS.maxPrinters) issue(errors, 'PRINTER_COUNT', 'printers');
  const furniture = Array.isArray(state.furniture) ? state.furniture.slice(0, LIMITS.maxFurniture) : [];
  const printers = Array.isArray(state.printers) ? state.printers.slice(0, LIMITS.maxPrinters) : [];
  const ids = new Set(Array.isArray(state.room?.openings)?state.room.openings.map(o=>o?.id):[]);
  for (const [collection, name] of [[furniture, 'furniture'], [printers, 'printers']]) collection.forEach((entity, i) => {
    if (ids.has(entity?.id)) issue(errors, 'DUPLICATE_ENTITY_ID', `${name}[${i}].id`); ids.add(entity?.id);
  });
  furniture.forEach((f, i) => furnitureCheck(f, `furniture[${i}]`, errors));
  printers.forEach((p, i) => {
    const loc = `printers[${i}]`;
    if (!keys(p, ['id', 'machineId', 'configurationId', 'attachment', 'lidAngle', 'topCover'], loc, errors)) return;
    identifier(p.id, `${loc}.id`, errors); identifier(p.machineId, `${loc}.machineId`, errors);
    if (!Object.hasOwn(machines.byId, p.machineId)) issue(errors, 'UNKNOWN_MACHINE', `${loc}.machineId`, {machineId: p.machineId});
    if(Object.hasOwn(p,'topCover')&&(p.topCover!==true||p.machineId!==U1_LAYOUT_MACHINE_ID))
      issue(errors,'INVALID_TOP_COVER',loc+'.topCover');
    if(Object.hasOwn(p,'lidAngle')&&(!p.lidAngle||!lidClearance(p.machineId,p.lidAngle)))
      issue(errors,'INVALID_LID_ANGLE',loc+'.lidAngle');
    if (p.configurationId !== null && (typeof p.configurationId !== 'string' || p.configurationId.length < 1 || p.configurationId.length > 512)) issue(errors, 'INVALID_CONFIGURATION_ID', `${loc}.configurationId`);
    attachmentCheck(p.attachment, `${loc}.attachment`, furniture, errors, p.machineId);
  });
  for(const parent of furniture.filter(f=>f?.type==='popstation_mini')){
    const children=printers.filter(p=>p?.attachment?.parentId===parent.id);
    if(children.length>1)issue(errors,'POPSTATION_CAPACITY','printers',{parentId:parent.id,capacity:1});
  }
  const occupiedVaultSlots=new Set();
  for(const p of printers){
    const parent=furniture.find(f=>f?.id===p?.attachment?.parentId);
    const slot=getVaultSoloSlot(parent?.modelId,p?.attachment?.surfaceId);
    if(!slot)continue;
    const key=JSON.stringify([parent.id,slot.id]);
    if(occupiedVaultSlots.has(key))issue(errors,'VAULT_SLOT_OCCUPIED','printers',{parentId:parent.id,surfaceId:slot.id});
    occupiedVaultSlots.add(key);
  }
  if (state.groups !== undefined) {
    if (!Array.isArray(state.groups) || state.groups.length > LIMITS.maxGroups) issue(errors, 'GROUP_LIMIT', 'groups');
    else {
      const assigned = new Set(), labels = new Set();
      state.groups.forEach((g, i) => {
        const path = `groups[${i}]`;
        if (!keys(g, ['id','name','label','pose','originPose','memberIds','memberPoses'], path, errors)) return;
        identifier(g.id, `${path}.id`, errors);
        if (ids.has(g.id)) issue(errors, 'DUPLICATE_ENTITY_ID', `${path}.id`); ids.add(g.id);
        if (typeof g.name !== 'string' || !g.name.trim() || g.name.length > 80 || /[\u0000-\u001f\u007f]/.test(g.name)) issue(errors, 'GROUP_NAME', `${path}.name`);
        if (Object.hasOwn(g, 'label')) {
          if (!isGroupLabel(g.label)) issue(errors, 'GROUP_LABEL', `${path}.label`);
          else if (labels.has(g.label)) issue(errors, 'GROUP_LABEL_DUPLICATE', `${path}.label`);
          else labels.add(g.label);
        }
        poseCheck(g.pose, `${path}.pose`, errors); poseCheck(g.originPose, `${path}.originPose`, errors);
        if (!Array.isArray(g.memberIds) || !g.memberIds.length || g.memberIds.length > LIMITS.maxFurniture + LIMITS.maxPrinters) { issue(errors, 'GROUP_MEMBERS', `${path}.memberIds`); return; }
        if (!Array.isArray(g.memberPoses) || g.memberPoses.length !== g.memberIds.length) { issue(errors, 'GROUP_MEMBERS', `${path}.memberPoses`); return; }
        const local = new Set();
        g.memberIds.forEach((id, j) => {
          identifier(id, `${path}.memberIds[${j}]`, errors);
          if (assigned.has(id) || local.has(id)) issue(errors, 'GROUP_MEMBER_ASSIGNED', `${path}.memberIds[${j}]`);
          assigned.add(id);local.add(id);
          if (!furniture.some(f=>f?.id===id) && !printers.some(p=>p?.id===id && p.attachment?.parentId===null)) issue(errors, 'GROUP_ROOT_REQUIRED', `${path}.memberIds[${j}]`);
        });
        const references = new Set();
        g.memberPoses.forEach((entry,j)=>{
          const p=`${path}.memberPoses[${j}]`;
          if(!keys(entry,['id','pose'],p,errors))return;
          if(!local.has(entry.id)||references.has(entry.id))issue(errors,'GROUP_MEMBERS',`${p}.id`);
          references.add(entry.id);poseCheck(entry.pose,`${p}.pose`,errors);
        });
        if (!errors.some(e=>e.path.startsWith(path)) && !errors.some(e=>e.path.startsWith('furniture')||e.path.startsWith('printers'))) {
          for(const id of g.memberIds){
            const expected=groupRootPose(g,id),actual=rootPose(state,id);
            if(!actual||!['xMm','zMm','yawDeg'].every(k=>actual[k]===expected[k]))issue(errors,'GROUP_POSE_MISMATCH',path);
          }
        }
      });
    }
  }
  return {ok: errors.length === 0, errors};
}
function assertState(state, catalog) { const result = validateState(state, catalog); if (!result.ok) throw new LayoutValidationError(result.errors); }
function assertRoom(room) { const errors = []; roomCheck(room, errors); if (errors.length) throw new LayoutValidationError(errors); return freeze(copy(room)); }
function roomWithAppearance(room, fallback = DEFAULT_ROOM_APPEARANCE) {
  return plain(room) && !Object.hasOwn(room, 'appearance') ? {...room, appearance: copy(fallback)} : room;
}
function assertFurniture(f) { const errors = []; furnitureCheck(f, 'furniture', errors); if (errors.length) throw new LayoutValidationError(errors); return freeze(copy(f)); }
function dimensions(widthMm, depthMm, errors) {
  num(widthMm, 30, LIMITS.maxDimensionMm, 'widthMm', errors); num(depthMm, 30, LIMITS.maxDimensionMm, 'depthMm', errors);
  if (errors.length) throw new LayoutValidationError(errors);
}
// Shape-only constructors deliberately omit appearance unless supplied. SET_ROOM
// can therefore retain existing finishes after outline editing or SVG import.
export function createRoomPolygon({polygonMm, wallHeightMm = 2400, appearance, openings}) { return assertRoom({polygonMm, wallHeightMm, ...(appearance === undefined ? {} : {appearance}), ...(openings === undefined ? {} : {openings})}); }
export function createRoomRect({widthMm = 4000, depthMm = 3000, wallHeightMm = 2400, appearance, openings} = {}) {
  dimensions(widthMm, depthMm, []); return createRoomPolygon({polygonMm: rectangle(widthMm, depthMm), wallHeightMm, appearance, openings});
}
export function createRoomL({widthMm = 4000, depthMm = 4000, cutWidthMm = 2000, cutDepthMm = 2000, wallHeightMm = 2400, appearance, openings} = {}) {
  const errors = []; dimensions(widthMm, depthMm, errors);
  if (!numberOK(cutWidthMm, 1, widthMm - 1) || !numberOK(cutDepthMm, 1, depthMm - 1)) throw new LayoutValidationError([{code: 'L_CUT_MUST_BE_INTERIOR', path: 'room', params: {}}]);
  const x = widthMm / 2, z = depthMm / 2;
  return createRoomPolygon({polygonMm: [[-x,-z],[x,-z],[x,z-cutDepthMm],[x-cutWidthMm,z-cutDepthMm],[x-cutWidthMm,z],[-x,z]], wallHeightMm, appearance, openings});
}
const defaultPose = () => ({xMm: 0, zMm: 0, yawDeg: 0});
export function createDesk({id = 'desk-1', widthMm = 1200, depthMm = 600, heightMm = 750, pose = defaultPose()} = {}) {
  return assertFurniture({id, type: 'desk', widthMm, depthMm, heightMm, topThicknessMm: 30, pose});
}
export function createBiquPopStation({id='biqu-popstation-1',pose=defaultPose()}={}) {
  return createPopStation({id,pose});
}
export function createPopStation({id='popstation-1',pose=defaultPose()}={}) {
  return assertFurniture({id,type:'popstation_mini',widthMm:POPSTATION_MINI.widthMm,
    depthMm:POPSTATION_MINI.depthMm,heightMm:POPSTATION_MINI.heightMm,pose});
}
export function createShelf({id = 'shelf-1', widthMm = 900, depthMm = 450, heightMm = 1800, boardThicknessMm = 20, levelCount = 4, levels, pose = defaultPose()} = {}) {
  if (levels === undefined) {
    if (!Number.isInteger(levelCount) || levelCount < 1 || levelCount > LIMITS.maxLevels) throw new LayoutValidationError([{code: 'SHELF_LEVEL_COUNT', path: 'levelCount', params: {}}]);
    levels = Array.from({length: levelCount}, (_, i) => ({id: `level-${i + 1}`, topMm: levelCount === 1 ? heightMm : boardThicknessMm + (heightMm - boardThicknessMm) * i / (levelCount - 1)}));
  }
  return assertFurniture({id, type: 'shelf', widthMm, depthMm, heightMm, boardThicknessMm, levels, pose});
}
export function createBiquVault(modelId,{id='vault-1',pose=defaultPose()}={}){
 const r=getBiquVault(modelId);if(!r)fail('UNKNOWN_FURNITURE_MODEL','modelId');
 return assertFurniture({id,type:'storage',modelId,widthMm:r.widthMm,depthMm:r.depthMm,heightMm:r.heightMm,pose});
}
export function createWhalenRack(modelId,{id='whalen-rack-1',pose=defaultPose()}={}){
  const r=getWhalenRack(modelId);if(!r)fail('UNKNOWN_FURNITURE_MODEL','modelId');
  return assertFurniture({id,type:'shelf',modelId,widthMm:r.widthMm,depthMm:r.depthMm,heightMm:r.heightMm,boardThicknessMm:r.boardThicknessMm,
    levels:r.shelfTopsMm.map((topMm,i)=>({id:`level-${i+1}`,topMm})),pose});
}
// Split is a placement transaction. The held part is committed only once
// its new floor location and all supported devices pass the placement checks.
export function prepareWhalenSplit(state,id,catalog){
  const rack=state.furniture.find(f=>f.id===id);
  if(!canSplitWhalen(rack))fail('WHALEN_FIXED_REFERENCE','modelId');
  if(state.groups?.some(g=>g.memberIds.includes(id)))fail('WHALEN_GROUP','groups');
  const supported=deriveScene(state,catalog).printers.filter(p=>p.parentId===id);
  const [base,held]=lowWhalenRows(rack).map(({rack:row,levels})=>{
    const {min,max,drop,gap}=whalenLimits(row),tops=row.shelfTopsMm.slice(-levels.length);
    // Keep the top deck at bench height. Make room under it for existing
    // devices, without moving them sideways or changing their shelf IDs.
    const gaps=levels.map(l=>Math.max(gap,...supported.filter(p=>p.surfaceId===l.id)
      .map(p=>Math.ceil(p.verticalRangeMm[1]-p.supportYM*1000)+drop)));
    for(let i=levels.length-2;i>=0;i--)tops[i]=Math.min(tops[i],tops[i+1]-gaps[i]);
    tops[0]=Math.max(min,tops[0]);
    for(let i=1;i<tops.length;i++)tops[i]=Math.max(tops[i],tops[i-1]+gaps[i-1]);
    if(tops.at(-1)>max)fail('WHALEN_CLEARANCE','levels');
    return {...rack,modelId:row.id,heightMm:row.heightMm,levels:levels.map((l,i)=>({...l,topMm:tops[i]}))};
  });
  const moves=p=>p.attachment.parentId===id&&held.levels.some(l=>l.id===p.attachment.surfaceId);
  const withBase=createDefaultLayout({...state,furniture:state.furniture.map(f=>f===rack?base:f),
    printers:state.printers.filter(p=>!moves(p))},catalog);
  const changed=new Set([id,...supported.map(p=>p.id)]);
  const conflicts=s=>validatePlacement(s,catalog).filter(w=>w.entityIds.some(i=>changed.has(i)));
  if(conflicts(withBase).length)fail('WHALEN_CLEARANCE','levels');
  return {before:state,withBase,held,children:state.printers.filter(moves),finish(result){
    if(!result.valid)return result;
    const printers=state.printers.map(p=>moves(p)?{...p,attachment:{...p.attachment,parentId:result.id}}:p);
    const next=createDefaultLayout({...result.state,printers},catalog);
    const issues=conflicts(next);
    return issues.length?{...result,valid:false,state:null,guides:[],issues}:{...result,state:next};
  }};
}
export function createDefaultLayout({room = createRoomRect(), furniture = [], printers = [], groups} = {}, catalog = []) {
  const originalFurniture=furniture;furniture=migratePopStationFurniture(furniture);
  const state = {format: '3d-print-rig-layout', version: 1, units: 'mm', room, furniture, printers, ...(groups===undefined?{}:{groups})};
  assertState(state, catalog); return recordPopStationMigration(freeze(copy({...state, room: roomWithAppearance(room)})),originalFurniture,furniture);
}
function fail(code, path, params = {}) { throw new LayoutValidationError([{code, path, params}]); }
function requireEntity(list, id, path) { const item = list.find(v => v.id === id); if (!item) fail('UNKNOWN_ENTITY', path, {id}); return item; }
function patchCheck(patch, allowed) { const errors = []; keys(patch, allowed, 'action.patch', errors); if (errors.length) throw new LayoutValidationError(errors); }
export function applyAction(state, action, catalog = []) {
  const machines = catalogOf(catalog); assertState(state, machines);
  if (!plain(action) || typeof action.type !== 'string') fail('INVALID_ACTION', 'action');
  const next = copy(state);
  next.room = roomWithAppearance(next.room);
  const fields = {
    SET_ROOM: ['room'], ADD_FURNITURE: ['furniture'], UPDATE_FURNITURE: ['id', 'patch'], REMOVE_FURNITURE: ['id', 'detachChildren'],
    ADD_PRINTER: ['printer'], UPDATE_PRINTER: ['id', 'patch'], SET_ATTACHMENT: ['id', 'attachment'], REMOVE_PRINTER: ['id'],
    ADD_ROOM_OPENING:['opening'], UPDATE_ROOM_OPENING:['id','patch'], REMOVE_ROOM_OPENING:['id'], SET_ROOM_OPENING_MOTION:['id','motion'],
  };
  if (!Object.hasOwn(fields, action.type)) fail('UNKNOWN_ACTION', 'action.type');
  const errors = []; keys(action, ['type', ...fields[action.type]], 'action', errors); if (errors.length) throw new LayoutValidationError(errors);
  switch (action.type) {
    case 'SET_ROOM': {
      const room=roomWithAppearance(action.room,next.room.appearance);
      // Validate the new outline before calculating wall correspondence.
      assertRoom(room);
      try{next.room=copy(retainRoomOpenings(next.room,room));}
      catch(error){if(error.code)fail(error.code,'room.openings');throw error;}
      break;
    }
    case 'ADD_ROOM_OPENING': next.room.openings=[...(next.room.openings??[]),copy(action.opening)];break;
    case 'UPDATE_ROOM_OPENING': {
      const opening=next.room.openings?.find(o=>o.id===action.id);
      if(!opening)fail('OPENING_NOT_FOUND','action.id');
      patchCheck(action.patch,['wallIndex','offsetMm','widthMm','heightMm','sillMm',...(opening.type==='door'?(opening.motion==='sliding'?['slideDirection','openPercent']:['hinge','openAngleDeg']):opening.type==='window'?['sash','sashOpen']:[])]);
      Object.assign(opening,copy(action.patch));
      if(opening.type==='window'&&action.patch.sash==='fixed'&&!Object.hasOwn(action.patch,'sashOpen')){
        delete opening.sash;delete opening.sashOpen;
      }
      break;
    }
    case 'SET_ROOM_OPENING_MOTION': {
      const index=next.room.openings?.findIndex(o=>o.id===action.id)??-1;
      if(index<0)fail('OPENING_NOT_FOUND','action.id');
      try{next.room.openings[index]=withDoorMotion(next.room.openings[index],action.motion);}
      catch(error){if(error.code)fail(error.code,'action.motion');throw error;}
      break;
    }
    case 'REMOVE_ROOM_OPENING': {
      if(!next.room.openings?.some(o=>o.id===action.id))fail('OPENING_NOT_FOUND','action.id');
      next.room.openings=next.room.openings.filter(o=>o.id!==action.id);break;
    }
    case 'ADD_FURNITURE': next.furniture.push(copy(migratePopStationFurniture([action.furniture])[0])); break;
    case 'ADD_PRINTER': next.printers.push(copy(action.printer)); break;
    case 'UPDATE_FURNITURE': {
      const f = requireEntity(next.furniture, action.id, 'action.id');
      patchCheck(action.patch, ['widthMm', 'depthMm', 'heightMm', 'pose', ...(f.type === 'shelf' ? ['boardThicknessMm', 'levels'] : [])]);
      const fixed=f.type==='storage'?getBiquVault(f.modelId):f.type==='popstation_mini'?POPSTATION_MINI:f.type==='popstation_mini_biqu_v1'?{widthMm:BIQU_POPSTATION_CAD.dimensionsMm.width,depthMm:BIQU_POPSTATION_CAD.dimensionsMm.depth,heightMm:BIQU_POPSTATION_CAD.dimensionsMm.height}:null;
      if(fixed&&['widthMm','depthMm','heightMm'].some(key=>Object.hasOwn(action.patch,key)&&action.patch[key]!==fixed[key]))fail(f.type==='storage'?'FIXED_EQUIPMENT_DIMENSIONS':'POPSTATION_FIXED_DIMENSIONS','action.patch');
      const oldHeight = f.heightMm, oldThickness = f.boardThicknessMm, oldPose = f.pose;
      Object.assign(f, copy(action.patch));
      if (Object.hasOwn(action.patch, 'pose')) { patchCheck(action.patch.pose, ['xMm', 'zMm', 'yawDeg']); f.pose = {...oldPose, ...action.patch.pose}; }
      if (f.type === 'shelf' && !Object.hasOwn(action.patch, 'levels') && (oldHeight !== f.heightMm || oldThickness !== f.boardThicknessMm)) {
        f.levels = f.levels.map(level => ({...level, topMm: oldHeight === oldThickness ? f.heightMm : f.boardThicknessMm + (f.heightMm - f.boardThicknessMm) * (level.topMm - oldThickness) / (oldHeight - oldThickness)}));
      }
      break;
    }
    case 'REMOVE_FURNITURE': {
      requireEntity(next.furniture, action.id, 'action.id');
      if (action.detachChildren !== undefined && typeof action.detachChildren !== 'boolean') fail('EXPECTED_BOOLEAN', 'action.detachChildren');
      const children = state.printers.filter(p => p.attachment.parentId === action.id);
      if (children.length && action.detachChildren !== true) fail('PARENT_OCCUPIED', 'action.id', {childIds: children.map(p => p.id)});
      const poses = new Map(children.map(p => [p.id, worldTransform(state, p.id, catalog)]));
      for (const p of next.printers) if (poses.has(p.id)) { const t = poses.get(p.id); p.attachment = {parentId: null, surfaceId: 'floor', xMm: t.xMm, zMm: t.zMm, yawDeg: t.yawDeg}; }
      next.furniture = next.furniture.filter(f => f.id !== action.id); break;
    }
    case 'UPDATE_PRINTER': {
      const p = requireEntity(next.printers, action.id, 'action.id'); patchCheck(action.patch, ['machineId', 'configurationId', 'attachment', 'lidAngle', 'topCover']);
      if(Object.hasOwn(action.patch,'machineId')&&p.machineId!==action.patch.machineId){delete p.lidAngle;delete p.topCover;}
      const previous = p.attachment; Object.assign(p, copy(action.patch));
      if(p.topCover===false&&p.machineId===U1_LAYOUT_MACHINE_ID)delete p.topCover;
      if(p.lidAngle===0&&lidClearance(p.machineId,0))delete p.lidAngle;
      if (Object.hasOwn(action.patch, 'attachment')) { patchCheck(action.patch.attachment, ['parentId', 'surfaceId', 'xMm', 'zMm', 'yawDeg']); p.attachment = {...previous, ...action.patch.attachment}; }
      break;
    }
    case 'SET_ATTACHMENT': requireEntity(next.printers, action.id, 'action.id').attachment = copy(action.attachment); break;
    case 'REMOVE_PRINTER': requireEntity(next.printers, action.id, 'action.id'); next.printers = next.printers.filter(p => p.id !== action.id); break;
  }
  if(state.groups)next.groups=rebaseLayoutGroups(state,next);
  assertState(next, machines);
  if (JSON.stringify(next) === JSON.stringify(state)) return state;
  restrictPlacementChange(state, next, action, machines);
  return freeze(next);
}
function affectedEntities(state, next, action) {
  if (action.type === 'SET_ROOM') return [...next.furniture, ...next.printers].map(e => e.id);
  if (action.type === 'ADD_FURNITURE') return [action.furniture.id];
  if (action.type === 'ADD_PRINTER') return [action.printer.id];
  if (action.type === 'UPDATE_FURNITURE') return [action.id, ...next.printers.filter(p => p.attachment.parentId === action.id).map(p => p.id)];
  if (action.type === 'UPDATE_PRINTER' || action.type === 'SET_ATTACHMENT') return [action.id];
  return []; // Deletion/detach does not silently repair an imported invalid placement.
}
function localPrinterPolygon(p, machines, state) { return transformPolygon(printerEquipment(state,p,machines).footprintMm, p.attachment); }
function boardDrop(parent,lidAngle){
  const rack=lidAngle&&getWhalenRack(parent.modelId);
  return rack?whalenLimits(rack).drop:parent.boardThicknessMm;
}
function supportPolygon(parent,surfaceId) {
  const slot=getVaultSoloSlot(parent.modelId,surfaceId);
  if(slot)return transformPolygon(rectangle(slot.widthMm,slot.depthMm),{...slot,yawDeg:0});
  if(parent.type==='shelf'&&parent.levels.find(l=>l.id===surfaceId)?.liner)
    return rectangle(WHALEN_LINER.clearWidthMm,WHALEN_LINER.depthMm);
  return parent.type==='popstation_mini'?POPSTATION_MINI.supportPolygonMm:rectangle(parent.widthMm,parent.depthMm);
}
function printerSupportPolygon(p,machines,state) {const m=printerEquipment(state,p,machines);return m.supportFootprintMm??m.footprintMm;}
function localPrinterSupportPolygon(p,machines,state) {return transformPolygon(printerSupportPolygon(p,machines,state),p.attachment);}
function containmentIssues(state, scene, machines, ids) {
  const result = [], wanted = new Set(ids);
  for (const e of [...scene.furniture, ...scene.printers]) if (wanted.has(e.id) && !polygonContains(state.room.polygonMm, e.worldEnvelopeMm))
    result.push({code: 'ROOM_OUT_OF_BOUNDS', path: 'action', params: {entityIds: [e.id]}});
  for (const p of state.printers) if (wanted.has(p.id) && p.attachment.parentId !== null) {
    const parent = state.furniture.find(f => f.id === p.attachment.parentId);
    // Compare in parent-local coordinates: a rotated shared edge is still a shared edge.
    if (!polygonContains(supportPolygon(parent,p.attachment.surfaceId), localPrinterSupportPolygon(p, machines, state)))
      result.push({code: 'SURFACE_OVERHANG', path: 'action', params: {entityIds: [p.id, parent.id]}});
  }
  return result;
}
export const PLACEMENT_BOUNDARY_CODES = Object.freeze(['ROOM_OUT_OF_BOUNDS', 'SURFACE_OVERHANG']);
const MOTION_REJECTION_CODES=[...PLACEMENT_BOUNDARY_CODES,'ENVELOPE_OVERLAP'];
// Parsing preserves legacy plans. These two boundary warnings define explicit
// repair mode; height, board and inter-item envelope warnings keep their meaning.
export function placementViolations(state, catalog = []) {
  const machines = catalogOf(catalog), scene = deriveScene(state, machines);
  return freeze(containmentIssues(state, scene, machines, [...state.furniture, ...state.printers].map(e => e.id))
    .map(({code, params}) => ({code, entityIds: params.entityIds, params: {}})));
}
const samePolygon = (a, b) => a.length === b.length && a.every((p, i) => p[0] === b[i][0] && p[1] === b[i][1]);
function restrictPlacementChange(state, next, action, machines) {
  const ids = new Set(affectedEntities(state, next, action)); if (!ids.size) return;
  const before = deriveScene(state, machines), after = deriveScene(next, machines);
  const previous = new Map([...before.furniture, ...before.printers].map(e => [e.id, e]));
  const reject = (code, id, reason) => fail(code, 'action', {entityIds: [id], reason});
  const boundary = (code, id, oldOuter, oldPolygon, outer, polygon, path) => {
    const unchanged = oldPolygon && samePolygon(oldOuter, outer) && samePolygon(oldPolygon, polygon);
    if (unchanged) return; // An unrelated legacy violation is retained, never hidden or worsened.
    if (!polygonContains(outer, polygon)) {
      const wasInvalid = oldPolygon && !polygonContains(oldOuter, oldPolygon);
      // A one-field-at-a-time repair can remain outside on another axis. Permit
      // only set inclusion: shrink inside the old footprint under an unchanged
      // boundary, or expand the boundary around an unchanged footprint. Every
      // other affected room/surface domain is still checked independently.
      const shrinks = wasInvalid && samePolygon(oldOuter, outer) && polygonContains(oldPolygon, polygon);
      const expands = wasInvalid && samePolygon(oldPolygon, polygon) && polygonContains(outer, oldOuter);
      if (shrinks || expands) return;
      reject(code, id, 'TARGET_FOOTPRINT_NOT_CONTAINED');
    }
    // An invalid start may explicitly recover to a fully contained endpoint.
    // Other partial outside targets reject; loading never moves or discards it.
    if (oldPolygon && polygonContains(oldOuter, oldPolygon) && path && !path())
      reject(code, id, 'CONTINUOUS_FOOTPRINT_PATH_NOT_CONTAINED');
  };
  for (const end of [...after.furniture, ...after.printers]) if (ids.has(end.id)) {
    const start = previous.get(end.id);
    let local, from = start, to = end, roomPath;
    if (start && action.type !== 'SET_ROOM' && end.widthMm === start.widthMm && end.depthMm === start.depthMm) {
      if (end.type !== 'printer') local = rectangle(start.widthMm, start.depthMm);
      else {
        const old = state.printers.find(p => p.id === end.id), current = next.printers.find(p => p.id === end.id);
        if (old.machineId === current.machineId && old.attachment.parentId === current.attachment.parentId && old.attachment.surfaceId === current.attachment.surfaceId) {
          local = printerEquipment(next,current,machines).footprintMm;
          if (action.type === 'UPDATE_FURNITURE' && current.attachment.parentId === action.id) {
            local = localPrinterPolygon(old, machines, state);
            from = state.furniture.find(f => f.id === action.id).pose; to = next.furniture.find(f => f.id === action.id).pose;
          }
        }
      }
      if (local) roomPath = () => rigidMotionStaysInside(next.room.polygonMm, local, from, to);
    }
    boundary('ROOM_OUT_OF_BOUNDS', end.id, state.room.polygonMm, start?.worldEnvelopeMm,
      next.room.polygonMm, end.worldEnvelopeMm, roomPath);
    if (end.type !== 'printer') continue;
    const current = next.printers.find(p => p.id === end.id), old = state.printers.find(p => p.id === end.id);
    const overhead=end.lidAngle||end.topCover||getPerch(current.machineId);
    if(overhead&&end.verticalRangeMm[1]>next.room.wallHeightMm)
      reject('ROOM_HEIGHT_EXCEEDED',end.id,'LID_CLEARANCE');
    if (current.attachment.parentId === null) continue;
    const parent = next.furniture.find(f => f.id === current.attachment.parentId);
    const lined=parent.type==='shelf'&&parent.levels.find(l=>l.id===current.attachment.surfaceId)?.liner;
    if(lined){
      const [base,top]=end.verticalRangeMm,prior=previous.get(end.id);
      if(top>next.room.wallHeightMm&&(!prior||prior.verticalRangeMm[1]<top))fail('WHALEN_CLEARANCE','levels');
      if(action.type!=='UPDATE_FURNITURE'&&parent.levels.some(l=>l.topMm>base&&l.topMm-whalenLimits(getWhalenRack(parent.modelId)).drop<top))
        fail('WHALEN_CLEARANCE','levels');
    }
    if(overhead&&parent.type==='shelf'){
      const drop=boardDrop(parent,overhead);
      const [bottom,top]=end.verticalRangeMm;
      if(parent.levels.some(l=>l.topMm>bottom&&l.topMm-drop<top))
        reject('SHELF_BOARD_INTERSECTION',end.id,'LID_CLEARANCE');
    }
    const oldParent = old && state.furniture.find(f => f.id === old.attachment.parentId);
    const sameSurface = oldParent && old.attachment.parentId === current.attachment.parentId && old.attachment.surfaceId === current.attachment.surfaceId;
    const outer = supportPolygon(parent,current.attachment.surfaceId), polygon = localPrinterSupportPolygon(current, machines, next);
    const oldOuter = sameSurface ? supportPolygon(oldParent,old.attachment.surfaceId) : null;
    const oldPolygon = sameSurface ? localPrinterSupportPolygon(old, machines, state) : null;
    const surfacePath = sameSurface && old.machineId === current.machineId && samePolygon(oldOuter, outer)
      ? () => rigidMotionStaysInside(outer, printerSupportPolygon(current,machines,next), old.attachment, current.attachment) : null;
    boundary('SURFACE_OVERHANG', end.id, oldOuter, oldPolygon, outer, polygon, surfacePath);
  }
  const moving=[...ids],oldFurniture=state.furniture.find(f=>f.id===action.id),newFurniture=next.furniture.find(f=>f.id===action.id);
  const oldPrinter=state.printers.find(p=>p.id===action.id),newPrinter=next.printers.find(p=>p.id===action.id);
  let origin,target,locals;
  if(action.type==='UPDATE_FURNITURE'&&oldFurniture&&newFurniture){
    origin=oldFurniture.pose;target=newFurniture.pose;
    locals=new Map([[action.id,rectangle(oldFurniture.widthMm,oldFurniture.depthMm)],
      ...state.printers.filter(p=>p.attachment.parentId===action.id).map(p=>[p.id,localPrinterPolygon(p,machines,state)])]);
  }else if(oldPrinter&&newPrinter&&oldPrinter.machineId===newPrinter.machineId
    &&oldPrinter.attachment.parentId===newPrinter.attachment.parentId&&oldPrinter.attachment.surfaceId===newPrinter.attachment.surfaceId){
    origin=previous.get(action.id);target=after.printers.find(p=>p.id===action.id);
    locals=new Map([[action.id,printerEquipment(state,oldPrinter,machines).footprintMm]]);
  }
  const rigid=!!origin&&oldFurniture?.widthMm===newFurniture?.widthMm&&oldFurniture?.depthMm===newFurniture?.depthMm
    &&oldFurniture?.heightMm===newFurniture?.heightMm&&JSON.stringify(oldFurniture?.levels)===JSON.stringify(newFurniture?.levels);
  if(!rigid&&action.type==='UPDATE_FURNITURE'&&getWhalenRack(newFurniture?.modelId)){
    const hits=scene=>scene.printers.filter(p=>p.parentId===action.id).flatMap(p=>
      scene.furniture.find(f=>f.id===action.id).boards.filter(b=>b.topMm>p.verticalRangeMm[0]&&
        p.verticalRangeMm[1]>b.topMm-whalenLimits(getWhalenRack(newFurniture.modelId)).drop)
        .map(b=>[p.id,b.id,p.verticalRangeMm[1]-b.topMm]));
    const prior=hits(before);
    if(hits(after).some(([id,level,depth])=>!prior.some(([i,l,d])=>id===i&&level===l&&depth<=d)))
      fail('WHALEN_CLEARANCE','levels');
  }
  const pair=envelopeChange(before,after,moving,{rigid});
  if(pair)fail('ENVELOPE_OVERLAP','action',{entityIds:pair,reason:'TARGET_ENVELOPES_INTERSECT'});
  if(origin&&['xMm','zMm','yawDeg'].some(k=>origin[k]!==target[k])
    &&!prepareCollisionMotion(before,moving,origin,locals).accepts(target))
    fail('ENVELOPE_OVERLAP','action',{entityIds:moving,reason:'CONTINUOUS_ENVELOPE_PATH_BLOCKED'});
}
function worldMoveLocalPoint(parent, attachment, xMm, zMm, snapOrigin) {
  if (!parent) return [xMm, zMm];
  // Exact forward-image matches retain stored coordinates for a no-op or an
  // anchored A-B-A. No rounding/tolerance is applied to other pointer targets.
  for (const reference of [attachment, snapOrigin]) if (reference) {
    const q = rotateXZ([reference.xMm, reference.zMm], parent.pose.yawDeg);
    if (q[0] + parent.pose.xMm === xMm && q[1] + parent.pose.zMm === zMm) return [reference.xMm, reference.zMm];
  }
  return rotateXZ([xMm - parent.pose.xMm, zMm - parent.pose.zMm], -parent.pose.yawDeg);
}
function sumAtMost(a, b, limit) {
  const sum = a + b;
  if (sum !== limit) return sum < limit;
  // TwoSum retains the exact residual when a translated vertex rounds onto
  // the support edge. A one-ULP centre overhang must not disappear on addition.
  const roundedB = sum - a;
  return (a - (sum - roundedB)) + (b - roundedB) <= 0;
}
function applyPrinterMove(state, printer, xMm, zMm, machines, parent) {
  const a = printer.attachment;
  if(parent?.type==='popstation_mini'&&(xMm!==0||zMm!==0))fail('POPSTATION_MOUNT_FIXED','action',{entityIds:[printer.id,parent.id]});
  if(getVaultSoloSlot(parent?.modelId,a.surfaceId)){
    if(xMm!==a.xMm||zMm!==a.zMm)fail('VAULT_SLOT_FIXED','action',{entityIds:[printer.id,parent.id]});
    return state;
  }
  if (parent && numberOK(xMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm)
    && numberOK(zMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm) && (xMm !== a.xMm || zMm !== a.zMm)) {
    const inside = printerSupportPolygon(printer,machines,state).every(p => {
      const [x, z] = rotateXZ(p, a.yawDeg);
      return sumAtMost(xMm, x, parent.widthMm / 2) && sumAtMost(-xMm, -x, parent.widthMm / 2)
        && sumAtMost(zMm, z, parent.depthMm / 2) && sumAtMost(-zMm, -z, parent.depthMm / 2);
    });
    if (!inside) fail('SURFACE_OVERHANG', 'action', {entityIds: [printer.id, parent.id], reason: 'SUPPORT_LOCAL_TRANSLATION_NOT_CONTAINED'});
  }
  return applyAction(state, {type: 'UPDATE_PRINTER', id: printer.id, patch: {attachment: {xMm, zMm}}}, machines);
}
// Keep exact support-local coordinates when arranging a row on a rotated board.
export function moveOnSurface(state,id,patch,catalog){
  const p=requireEntity(state.printers,id,'printerId'),a=p.attachment;
  const parent=requireEntity(state.furniture,a.parentId,'parentId');
  return applyPrinterMove(state,p,patch.xMm??a.xMm,patch.zMm??a.zMm,catalogOf(catalog),parent);
}
export function applyWorldMove(state, {id, xMm, zMm}, catalog = [], {snapMm = 0, snapOrigin = null} = {}) {
  const machines = catalogOf(catalog); assertState(state, machines);
  if (!numberOK(xMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm) || !numberOK(zMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm)
    || !numberOK(snapMm, 0, LIMITS.maxDimensionMm)) fail('NUMBER_OUT_OF_RANGE', 'worldMove');
  const furniture = state.furniture.find(f => f.id === id), printer = state.printers.find(p => p.id === id);
  if (!furniture && !printer) fail('UNKNOWN_ENTITY', 'worldMove.id');
  if (snapOrigin !== null && (!numberOK(snapOrigin?.xMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm) || !numberOK(snapOrigin?.zMm, -LIMITS.maxCoordinateMm, LIMITS.maxCoordinateMm))) fail('NUMBER_OUT_OF_RANGE', 'snapOrigin');
  // Quantize against the original gesture's source pose, not each preview segment.
  // A fractional imported pose therefore survives a no-op, cancel and A-B-A.
  const snap = (n, origin) => snapMm === 0 ? n : origin + Math.round((n - origin) / snapMm) * snapMm;
  if (furniture) return applyAction(state, {type: 'UPDATE_FURNITURE', id, patch: {pose: {xMm: snap(xMm, snapOrigin?.xMm ?? furniture.pose.xMm), zMm: snap(zMm, snapOrigin?.zMm ?? furniture.pose.zMm)}}}, machines);
  const parent = state.furniture.find(f => f.id === printer.attachment.parentId);
  const local = worldMoveLocalPoint(parent, printer.attachment, xMm, zMm, snapOrigin);
  return applyPrinterMove(state, printer, snap(local[0], snapOrigin?.xMm ?? printer.attachment.xMm),
    snap(local[1], snapOrigin?.zMm ?? printer.attachment.zMm), machines, parent);
}
// A resolved transaction stays private to the app until pointerup. Retaining its
// exact frozen state avoids re-snapping or a second world/local roundtrip at drop.
export function resolveWorldMove(state, {id, x, z}, catalog = [], {snapMm = 10, snapOrigin = null} = {}) {
  const machines = catalogOf(catalog);
  const result = next => {
    const world = worldTransform(next, id, machines);
    return Object.freeze({x: world.xMm, z: world.zMm, state: next});
  };
  let target;
  try {
    return result(applyWorldMove(state, {id, xMm: x, zMm: z}, machines, {snapMm, snapOrigin}));
  } catch (error) {
    if (!(error instanceof LayoutValidationError)) throw error;
    if (error.errors.some(e => !MOTION_REJECTION_CODES.includes(e.code))) return false;
  }
  const furniture = state.furniture.find(f => f.id === id), printer = state.printers.find(p => p.id === id);
  const ids = furniture ? [id, ...state.printers.filter(p => p.attachment.parentId === id).map(p => p.id)] : [id];
  // A legacy outside start recovers only to a fully contained endpoint. It is not
  // swept/clamped through outside space; partial outside targets keep repair mode.
  if (placementViolations(state, machines).some(e => ids.includes(e.entityIds[0]))) return false;
  const parent = printer && state.furniture.find(f => f.id === printer.attachment.parentId);
  const pointOf = from => parent ? from.printers.find(p => p.id === id).attachment : worldTransform(from, id, machines);
  // Keep attached-printer trials in their stored support-local frame. Repeated
  // world/local roundtrips can turn an exact contact into a one-ULP overhang
  // and make the prefix predicate numerically nonmonotone along a valid slide.
  // applyAction still proves the complete room and support paths for each leg.
  const applyPoint = (from, point) => parent
    ? applyPrinterMove(from, from.printers.find(p => p.id === id), point.x, point.z, machines, parent)
    : applyWorldMove(from, {id, xMm: point.x, zMm: point.z}, machines);
  const snap = (n, base) => snapMm === 0 ? n : base + Math.round((n - base) / snapMm) * snapMm;
  if (furniture) target = {x: snap(x, snapOrigin?.xMm ?? furniture.pose.xMm), z: snap(z, snapOrigin?.zMm ?? furniture.pose.zMm)};
  else {
    const a = printer.attachment;
    const local = worldMoveLocalPoint(parent, a, x, z, snapOrigin);
    const point = [snap(local[0], snapOrigin?.xMm ?? a.xMm), snap(local[1], snapOrigin?.zMm ?? a.zMm)];
    target = {x: point[0], z: point[1]};
  }
  const worldPoint = parent ? rotateXZ([target.x, target.z], parent.pose.yawDeg) : null;
  const worldTarget = parent ? {x: worldPoint[0] + parent.pose.xMm, z: worldPoint[1] + parent.pose.zMm} : target;
  // Full swept containment is a monotone prefix predicate. These are bounded
  // binary contact brackets, not sampled poses or endpoint-only collision tests.
  // Every accepted trial includes every intermediate translation. No EPS/gap.
  const prepareLeg=from=>{
    const scene=deriveScene(from,machines),all=[...scene.furniture,...scene.printers],root=all.find(e=>e.id===id);
    const support=parent&&from.furniture.find(f=>f.id===parent.id),source=from.printers.find(p=>p.id===id);
    const followers=furniture?from.printers.filter(p=>p.attachment.parentId===id):[];
    const locals=new Map([[id,furniture?rectangle(root.widthMm,root.depthMm):printerEquipment(from,source,machines).footprintMm],
      ...followers.map(p=>[p.id,localPrinterPolygon(p,machines,from)])]);
    const collision=prepareCollisionMotion(scene,ids,root,locals);
    return goal=>{
      if(!numberOK(goal.x,-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm)||!numberOK(goal.z,-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm))return false;
      const q=support?rotateXZ([goal.x,goal.z],support.pose.yawDeg):[goal.x,goal.z];
      const end={xMm:q[0]+(support?.pose.xMm??0),zMm:q[1]+(support?.pose.zMm??0),yawDeg:root.yawDeg};
      if(support){
        const a=source.attachment;
        const contact=printerSupportPolygon(source,machines,from);
        if(!contact.every(p=>{
          const [x,z]=rotateXZ(p,a.yawDeg);
          return sumAtMost(goal.x,x,support.widthMm/2)&&sumAtMost(-goal.x,-x,support.widthMm/2)
            &&sumAtMost(goal.z,z,support.depthMm/2)&&sumAtMost(-goal.z,-z,support.depthMm/2);
        }))return false;
        if(!rigidMotionStaysInside(supportPolygon(support,a.surfaceId),contact,a,{...a,xMm:goal.x,zMm:goal.z}))return false;
      }
      const endpoints=new Map();
      for(const [entityId,local]of locals){
        if(!rigidMotionStaysInside(from.room.polygonMm,local,root,end))return false;
        let polygon;
        const child=followers.find(p=>p.id===entityId);
        if(child){
          const a=child.attachment,[x,z]=rotateXZ([a.xMm,a.zMm],end.yawDeg);
          polygon=transformPolygon(printerEquipment(from,child,machines).footprintMm,{xMm:end.xMm+x,zMm:end.zMm+z,yawDeg:end.yawDeg+a.yawDeg});
        }else polygon=transformPolygon(local,end);
        if(!polygonContains(from.room.polygonMm,polygon))return false;
        endpoints.set(entityId,polygon);
      }
      return collision.accepts(end,endpoints);
    };
  };
  const sweptPrefix = (from,goal) => {
    const start=pointOf(from);
    const accepts=prepareLeg(from);
    // Search on cached numerical entities, then allocate/validate the complete
    // immutable transaction once. The authoritative action remains the commit
    // gate; a rare numerical disagreement falls back to its bounded predicate.
    let cheapLow=0,cheapHigh=1,point=null;
    if(accepts(goal))point=goal;
    else for(let i=0;i<64;i++){
      const t=cheapLow+(cheapHigh-cheapLow)/2;if(t===cheapLow||t===cheapHigh)break;
      const candidate={x:start.xMm+(goal.x-start.xMm)*t,z:start.zMm+(goal.z-start.zMm)*t};
      if(accepts(candidate)){cheapLow=t;point=candidate;}else cheapHigh=t;
    }
    if(!point)return from;
    try{return applyPoint(from,point);}
    catch(error){if(!(error instanceof LayoutValidationError))throw error;}
    let low=0,high=1,best=from;
    for(let i=0;i<64;i++){
      const t=low+(high-low)/2;if(t===low||t===high)break;
      const xMm=start.xMm+(goal.x-start.xMm)*t,zMm=start.zMm+(goal.z-start.zMm)*t;
      try{best=applyPoint(from,{x:xMm,z:zMm});low=t;}
      catch(error){if(!(error instanceof LayoutValidationError))throw error;high=t;}
    }
    return best;
  };
  // First reach the contact, then retain the component parallel to that wall.
  // Each leg has the same complete swept-containment proof as a direct move;
  // this is not a new origin-to-end chord through a concave room or a corner.
  let best=sweptPrefix(state,target);
  const contactState=best,scene=deriveScene(best,machines),contact=pointOf(best);
  const domains=ids.map(entityId=>[best.room.polygonMm,[...scene.furniture,...scene.printers].find(e=>e.id===entityId).worldEnvelopeMm]);
  if(parent){
    // Prefer exact support-local tangents before any parallel room tangent;
    // converting a shared rotated edge back to local can add a false normal.
    domains.unshift([supportPolygon(parent,printer.attachment.surfaceId),localPrinterSupportPolygon(best.printers.find(p=>p.id===id),machines,best),true]);
  }
  const obstacleMotion=prepareCollisionMotion(scene,ids,worldTransform(best,id,machines));
  const obstacleTangents=obstacleMotion.tangents(worldTransform(best,id,machines));
  let score=(contact.xMm-target.x)**2+(contact.zMm-target.z)**2;
  const remainder=[target.x-contact.xMm,target.z-contact.zMm],seen=[];
  const candidates=domains.flatMap(([outer,polygon,local])=>boundaryTangents(outer,polygon).map(direction=>({direction,local})));
  candidates.push(...obstacleTangents.map(direction=>({direction,local:false})));
  for(const {direction,local}of candidates){
    const tangent=parent&&!local?rotateXZ(direction,-parent.pose.yawDeg):direction;
    if(seen.some(t=>Math.abs(t[0]*tangent[1]-t[1]*tangent[0])<1e-12))continue;seen.push(tangent);
    const distance=remainder[0]*tangent[0]+remainder[1]*tangent[1];
    if(Math.abs(distance)<1e-9)continue;
    const next=sweptPrefix(contactState,{x:contact.xMm+tangent[0]*distance,z:contact.zMm+tangent[1]*distance});
    const pose=pointOf(next),nextScore=(pose.xMm-target.x)**2+(pose.zMm-target.z)**2;
    if(nextScore<score){score=nextScore;best=next;}
  }
  return Object.freeze({...result(best),boundaryLimited:true,pointerRemainder:Object.freeze({x:x-worldTarget.x,z:z-worldTarget.z})});
}
// World angles remain unwrapped: +360 and -270 describe directed paths, not
// equivalent endpoints or a shortest turn. Each preview starts at the previous
// accepted state; the app alone commits that frozen transaction on pointerup.
function rotateInPlace(state,id,goal,machines,exactLocalYaw=null){
  const furniture=state.furniture.find(f=>f.id===id),printer=state.printers.find(p=>p.id===id);
  const origin=worldTransform(state,id,machines),parent=printer&&state.furniture.find(f=>f.id===printer.attachment.parentId);
  const ids=furniture?[id,...state.printers.filter(p=>p.attachment.parentId===id).map(p=>p.id)]:[id];
  const local=furniture?rectangle(furniture.widthMm,furniture.depthMm):printerEquipment(state,printer,machines).footprintMm;
  const locals=new Map([[id,local],...(furniture?state.printers.filter(p=>p.attachment.parentId===id).map(p=>[p.id,localPrinterPolygon(p,machines,state)]):[])]);
  const surface=parent&&supportPolygon(parent,printer.attachment.surfaceId),contact=printer&&printerSupportPolygon(printer,machines,state);
  const collision=prepareCollisionMotion(deriveScene(state,machines),ids,origin,locals);
  const delta=goal-origin.yawDeg,count=Math.max(1,Math.ceil(Math.abs(delta)/90));
  let next=state,previous=origin;
  for(let i=1;i<=count;i++){
    const yaw=i===count?goal:origin.yawDeg+delta*i/count;
    const localYaw=i===count&&exactLocalYaw!==null?exactLocalYaw:yaw===origin.yawDeg?(furniture?.pose.yawDeg??printer.attachment.yawDeg):yaw-(parent?.pose.yawDeg??0);
    const before=next;
    next=applyAction(before,furniture?{type:'UPDATE_FURNITURE',id,patch:{pose:{yawDeg:localYaw}}}:{type:'UPDATE_PRINTER',id,patch:{attachment:{yawDeg:localYaw}}},machines);
    const world=worldTransform(next,id,machines);
    for(const polygon of locals.values())if(!rigidMotionStaysInside(state.room.polygonMm,polygon,previous,world))return false;
    if(surface&&!rigidMotionStaysInside(surface,contact,before.printers.find(p=>p.id===id).attachment,next.printers.find(p=>p.id===id).attachment))return false;
    previous=world;
  }
  const scene=deriveScene(next,machines),endpoints=new Map([...scene.furniture,...scene.printers].filter(e=>ids.includes(e.id)).map(e=>[e.id,e.worldEnvelopeMm]));
  return collision.accepts(worldTransform(next,id,machines),endpoints)?next:false;
}
export function resolveWorldRotation(state, input, catalog = [], options = {}) {
  try {
    if (!plain(input) || Object.keys(input).some(k => !['id', 'yawDeg'].includes(k)) || !idOK(input.id)
      || !plain(options) || Object.keys(options).some(k => !['snapDeg', 'snapOrigin','anchorPointMm','anchorLocalPointMm','targetLocalYawDeg'].includes(k))) return false;
    const {id, yawDeg} = input, {snapDeg = 15, snapOrigin = null,anchorPointMm=null,anchorLocalPointMm=null,targetLocalYawDeg=null} = options;
    if (!numberOK(yawDeg, -2 * LIMITS.maxYawDeg, 2 * LIMITS.maxYawDeg)
      || !numberOK(snapDeg, 0, 360)
      || snapOrigin !== null && !numberOK(snapOrigin, -2 * LIMITS.maxYawDeg, 2 * LIMITS.maxYawDeg)
      || anchorPointMm!==null&&(!plain(anchorPointMm)||Object.keys(anchorPointMm).some(k=>!['xMm','zMm'].includes(k))||!['xMm','zMm'].every(k=>numberOK(anchorPointMm[k],-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm)))
      || anchorLocalPointMm!==null&&(!plain(anchorLocalPointMm)||Object.keys(anchorLocalPointMm).some(k=>!['xMm','zMm'].includes(k))||!['xMm','zMm'].every(k=>numberOK(anchorLocalPointMm[k],-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm)))
      || targetLocalYawDeg!==null&&!numberOK(targetLocalYawDeg,-LIMITS.maxYawDeg,LIMITS.maxYawDeg)) return false;
    const machines = catalogOf(catalog); assertState(state, machines);
    const furniture = state.furniture.find(f => f.id === id), printer = state.printers.find(p => p.id === id);
    if (!furniture && !printer) return false;
    const origin = worldTransform(state, id, machines), anchor = snapOrigin ?? origin.yawDeg;
    const snapped = snapDeg === 0 ? yawDeg : anchor + Math.round((yawDeg - anchor) / snapDeg) * snapDeg;
    // A finite wall contact can lie between snap angles. Continued pressure or
    // a stationary pointer must not reverse to the grid point behind it.
    const target = yawDeg === origin.yawDeg || (yawDeg - origin.yawDeg) * (snapped - origin.yawDeg) < 0 ? origin.yawDeg : snapped;
    const parent = printer && state.furniture.find(f => f.id === printer.attachment.parentId);
    const parentYaw = parent?.pose.yawDeg ?? 0;
    if(anchorLocalPointMm){
      if(!parent||!anchorPointMm)return false;
      const q=rotateXZ([anchorLocalPointMm.xMm,anchorLocalPointMm.zMm],parentYaw);
      if(q[0]+parent.pose.xMm!==anchorPointMm.xMm||q[1]+parent.pose.zMm!==anchorPointMm.zMm)return false;
    }
    if (!numberOK(target - parentYaw, -LIMITS.maxYawDeg, LIMITS.maxYawDeg)) return false;
    if(targetLocalYawDeg!==null&&parentYaw+targetLocalYawDeg!==target)return false;
    const ids = furniture ? [id, ...state.printers.filter(p => p.attachment.parentId === id).map(p => p.id)] : [id];
    // Rotation is not an implicit repair of an imported overhang/outside pose.
    if (placementViolations(state, machines).some(e => ids.includes(e.entityIds[0]))) return false;
    const local = furniture ? rectangle(furniture.widthMm, furniture.depthMm) : printerEquipment(state,printer,machines).footprintMm;
    const followers = furniture ? state.printers.filter(p => p.attachment.parentId === id).map(p => localPrinterPolygon(p, machines, state)) : [];
    const surface = parent && supportPolygon(parent,printer.attachment.surfaceId), supportLocal=printer&&printerSupportPolygon(printer,machines,state);
    const accepted = (goal,from=state) => {
      try { return rotateInPlace(from,id,goal,machines,goal===target?targetLocalYawDeg:null); }
      catch (error) {
        if (!(error instanceof LayoutValidationError)) throw error;
        if (error.errors.some(e => !MOTION_REJECTION_CODES.includes(e.code))) throw error;
        return false;
      }
    };
    const restore=next=>{
      if(!anchorPointMm)return next;
      return resolveWorldMove(next,{id,x:anchorPointMm.xMm,z:anchorPointMm.zMm},machines,{snapMm:0,snapOrigin:anchorLocalPointMm})?.state??next;
    };
    const result = (next, limited = false,assisted=false) => {next=restore(next);const world=worldTransform(next,id,machines);return Object.freeze({state: next,
      yawDeg:world.yawDeg,x:world.xMm,z:world.zMm,
      ...(assisted||world.xMm!==origin.xMm||world.zMm!==origin.zMm?{wallAdjusted:true}:{}),
      ...(limited ? {boundaryLimited: true} : {}),
      // A clipped arc consumes blocked overshoot. Re-adding a signed grid
      // remainder at an off-grid contact could incorrectly reverse the drag.
      ...(!limited && target === snapped ? {pointerRemainderDeg: yawDeg - snapped} : {})});};
    const complete = accepted(target);
    if (complete) return result(complete);
    // A centre-fixed arc cannot turn away from an exact wall contact. Retreat
    // only as required by the room/support, turn there, then approach the old
    // anchor again. Every leg uses the existing continuous containment and
    // peer-collision predicates; a clear endpoint alone never accepts a turn.
    // Use the exact stored support frame for attached printers. Transforming
    // both contact polygons independently to world space can round a flush
    // source vertex onto opposite sides of an angled desk's edge.
    const helperOrigin=parent?printer.attachment:origin;
    const domains=parent?[{outer:state.room.polygonMm.map(([x,z])=>rotateXZ([x-parent.pose.xMm,z-parent.pose.zMm],-parentYaw)),locals:[local]},
      {outer:surface,locals:[supportLocal]}]:[{outer:state.room.polygonMm,locals:[local,...followers]}];
    // Repeated full turns sweep the same support envelope. The actual trial
    // below still checks every signed <=90deg leg and retains the turn count.
    const helperTarget=helperOrigin.yawDeg+Math.sign(target-origin.yawDeg)*Math.min(360,Math.abs(target-origin.yawDeg));
    for(const proposed of wallRotationCenters(domains,helperOrigin,helperTarget)){
      try{
        const away=parent?applyPrinterMove(state,printer,proposed.xMm,proposed.zMm,machines,parent)
          :applyWorldMove(state,{id,xMm:proposed.xMm,zMm:proposed.zMm},machines);
        const turned=accepted(target,away);if(!turned)continue;
        const back=resolveWorldMove(turned,{id,x:origin.xMm,z:origin.zMm},machines,{snapMm:0});
        return result(back?.state??turned,false,true);
      }catch(error){if(!(error instanceof LayoutValidationError))throw error;}
    }
    // Every predicate trial proves the entire signed interval prefix, split
    // into <=90deg sweeps. A valid endpoint beyond a blocked arc cannot jump it.
    let low = 0, high = 1, best = state;
    for (let i = 0; i < 64; i++) {
      const t = low + (high - low) / 2; if (t === low || t === high) break;
      const candidate = accepted(origin.yawDeg + (target - origin.yawDeg) * t);
      if (candidate) { low = t; best = candidate; } else high = t;
    }
    return result(best, true);
  } catch (error) {
    if (error instanceof LayoutValidationError) return false;
    throw error;
  }
}
// Discrete supported-printer edits are pick-up/reorient/place operations. Only
// the final pose must fit; continuous scene handles still use resolveWorldRotation.
// Candidate boundaries are vertex/edge contacts in support-local configuration
// space. Their projections and pair intersections contain the nearest feasible
// point of each polygonal cell. Bounds keep this source-only planner search small;
// exhaustion rejects atomically, never accepts an unchecked fallback.
export function resolveSupportedPrinterRotation(state,input,catalog=[]){
  try{
    if(!plain(input)||Object.keys(input).some(k=>!['id','yawDeg','anchorLocalPointMm'].includes(k))
      ||!idOK(input.id)||!numberOK(input.yawDeg,-LIMITS.maxYawDeg,LIMITS.maxYawDeg))return false;
    const machines=catalogOf(catalog);assertState(state,machines);
    const printer=state.printers.find(p=>p.id===input.id),a=printer?.attachment;
    const parent=a&&state.furniture.find(f=>f.id===a.parentId);if(!parent)return false;
    const surface=surfaceUnchecked(state,a.parentId,a.surfaceId);
    if(surface.fixedMount&&input.yawDeg!==a.yawDeg)return false;
    if(placementViolations(state,machines).some(e=>e.entityIds[0]===printer.id))return false;
    const anchor=input.anchorLocalPointMm??a;
    if(!plain(anchor)||!numberOK(anchor.xMm,-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm)||!numberOK(anchor.zMm,-LIMITS.maxCoordinateMm,LIMITS.maxCoordinateMm))return false;
    const equipment=printerEquipment(state,printer,machines),body=equipment.footprintMm,contact=equipment.supportFootprintMm??body;
    const rotated=contact.map(p=>rotateXZ(p,input.yawDeg)),box=bounds(rotated),outer=bounds(surface.polygonMm);
    const loX=outer.minX-box.minX,hiX=outer.maxX-box.maxX,loZ=outer.minZ-box.minZ,hiZ=outer.maxZ-box.maxZ;
    if(loX>hiX||loZ>hiZ)return false;
    const clamp=p=>[Math.max(loX,Math.min(hiX,p[0])),Math.max(loZ,Math.min(hiZ,p[1]))];
    const origin=[anchor.xMm,anchor.zMm],nearest=clamp(origin),yaw=parent.pose.yawDeg+input.yawDeg;
    const worldPoint=p=>{const q=rotateXZ(p,parent.pose.yawDeg);return [q[0]+parent.pose.xMm,q[1]+parent.pose.zMm];};
    const trial=p=>{
      if(!p.every(Number.isFinite)||p[0]<loX||p[0]>hiX||p[1]<loZ||p[1]>hiZ)return false;
      const next=freeze({...state,printers:state.printers.map(o=>o.id===printer.id?{...o,attachment:{...a,xMm:p[0],zMm:p[1],yawDeg:input.yawDeg}}:o)});
      assertState(next,machines);
      // Includes whole-body room/height, authored foot support, shelf boards,
      // fixed mounts and all final peer envelopes. Door warnings remain warnings.
      if(validatePlacement(next,machines).some(e=>e.entityIds.includes(printer.id)&&!['DOOR_SWING_OBSTRUCTED','DOOR_SWING_WALL'].includes(e.code)))return false;
      const world=worldTransform(next,printer.id,machines);
      return Object.freeze({state:next,yawDeg:world.yawDeg,x:world.xMm,z:world.zMm,pickupRotation:true});
    };
    const first=trial(nearest);if(first)return first;
    if(surface.fixedMount)return false;
    const lines=[],seen=new Set(),MAX_LINES=256,MAX_TRIALS=128;
    const line=(nx,nz,c)=>{const length=Math.hypot(nx,nz);if(!length)return;
      nx/=length;nz/=length;c/=length;if(nx<0||nx===0&&nz<0){nx=-nx;nz=-nz;c=-c;}
      const key=[nx,nz,c].join(':');if(!seen.has(key)){seen.add(key);lines.push({nx,nz,c});}
    };
    line(1,0,loX);line(1,0,hiX);line(0,1,loZ);line(0,1,hiZ);
    const localPoint=([x,z])=>rotateXZ([x-parent.pose.xMm,z-parent.pose.zMm],-parent.pose.yawDeg);
    const turned=body.map(p=>rotateXZ(p,input.yawDeg));
    const contacts=polygon=>{
      for(let i=0;i<polygon.length;i++){const q=polygon[i],r=polygon[(i+1)%polygon.length],nx=r[1]-q[1],nz=q[0]-r[0];for(const v of turned)line(nx,nz,nx*(q[0]-v[0])+nz*(q[1]-v[1]));}
      for(let i=0;i<turned.length;i++){const q=turned[i],r=turned[(i+1)%turned.length],nx=r[1]-q[1],nz=q[0]-r[0];for(const v of polygon)line(nx,nz,nx*(v[0]-q[0])+nz*(v[1]-q[1]));}
    };
    contacts(state.room.polygonMm.map(localPoint));
    const scene=deriveScene(state,machines),own=scene.printers.find(p=>p.id===printer.id);
    for(const peer of [...scene.furniture,...scene.printers]){
      if(peer.id===printer.id||peer.id===parent.id||Math.min(own.verticalRangeMm[1],peer.verticalRangeMm[1])<=Math.max(own.verticalRangeMm[0],peer.verticalRangeMm[0]))continue;
      contacts(peer.worldEnvelopeMm.map(localPoint));if(lines.length>MAX_LINES)return false;
    }
    if(lines.length>MAX_LINES)return false;
    const points=[nearest],add=p=>{if(p.every(Number.isFinite)&&p[0]>=loX&&p[0]<=hiX&&p[1]>=loZ&&p[1]<=hiZ)points.push(p);};
    for(const l of lines){const d=l.c-l.nx*origin[0]-l.nz*origin[1];add([origin[0]+l.nx*d,origin[1]+l.nz*d]);}
    for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){const a=lines[i],b=lines[j],det=a.nx*b.nz-a.nz*b.nx;if(det)add([(a.c*b.nz-a.nz*b.c)/det,(a.nx*b.c-a.c*b.nx)/det]);}
    // These are actual inward/outward candidate displacements, not validation
    // tolerances. Exact final predicates below still decide every acceptance.
    const candidates=[],keys=new Set();
    for(const p of points)for(const dx of [0,-1e-8,1e-8])for(const dz of [0,-1e-8,1e-8]){const q=[p[0]+dx,p[1]+dz],key=q.join(':');if(!keys.has(key)){keys.add(key);candidates.push(q);}}
    candidates.sort((a,b)=>Math.hypot(a[0]-origin[0],a[1]-origin[1])-Math.hypot(b[0]-origin[0],b[1]-origin[1]));
    let tries=0;
    for(const p of candidates){
      if(p[0]<loX||p[0]>hiX||p[1]<loZ||p[1]>hiZ||!polygonContains(surface.polygonMm,rotated.map(v=>[v[0]+p[0],v[1]+p[1]])))continue;
      const w=worldPoint(p),polygon=transformPolygon(body,{xMm:w[0],zMm:w[1],yawDeg:yaw});
      if(!polygonContains(state.room.polygonMm,polygon))continue;
      if([...scene.furniture,...scene.printers].some(peer=>peer.id!==printer.id&&peer.id!==parent.id&&Math.min(own.verticalRangeMm[1],peer.verticalRangeMm[1])>Math.max(own.verticalRangeMm[0],peer.verticalRangeMm[0])&&polygonsOverlap(polygon,peer.worldEnvelopeMm)))continue;
      if(++tries>MAX_TRIALS)return false;const result=trial(p);if(result)return result;
    }
    return false;
  }catch(error){if(error instanceof LayoutValidationError)return false;throw error;}
}
// Public renderer callback shape. The app uses resolveWorldMove to retain the
// same transaction for its once-only commit; this convenience remains pure.
export function previewWorldMove(state, input, catalog = [], options = {}) {
  const result = resolveWorldMove(state, input, catalog, options);
  return result && Object.freeze({x: result.x, z: result.z});
}
const sceneCache=new WeakMap();
function surfaceUnchecked(state, parentId, surfaceId) {
  if (parentId === null) {
    if (surfaceId !== 'floor') fail('FLOOR_SURFACE_REQUIRED', 'surfaceId');
    return {parentId: null, surfaceId: 'floor', heightMm: 0, xMm: 0, zMm: 0, yawDeg: 0,
      positionM: {x: 0, y: 0, z: 0}, yawRad: 0, polygonMm: copy(state.room.polygonMm), worldEnvelopeMm: copy(state.room.polygonMm)};
  }
  const f = requireEntity(state.furniture, parentId, 'parentId');
  const slot=getVaultSoloSlot(f.modelId,surfaceId);
  if(slot){
    const polygonMm=supportPolygon(f,surfaceId);
    const [dx,dz]=rotateXZ([slot.xMm,slot.zMm],f.pose.yawDeg),{heightMm}=slot;
    return {parentId,surfaceId,heightMm,...f.pose,positionM:{x:(f.pose.xMm+dx)/1000,y:heightMm/1000,z:(f.pose.zMm+dz)/1000},
      yawRad:f.pose.yawDeg*Math.PI/180,polygonMm,worldEnvelopeMm:transformPolygon(polygonMm,f.pose),
      furnitureType:f.type,mountMachineId:VAULT_SOLO_MACHINE_ID,fixedMount:true,capacity:1,
      mountLocal:{xMm:slot.xMm,zMm:slot.zMm},widthM:slot.widthMm/1000,depthM:slot.depthMm/1000};
  }
  if(f.type==='popstation_mini'){
    if(surfaceId!=='top')fail('UNKNOWN_SURFACE','surfaceId',{surfaceId});
    const polygonMm=copy(POPSTATION_MINI.supportPolygonMm),heightMm=POPSTATION_MINI.topMm;
    return {parentId,surfaceId,heightMm,...f.pose,positionM:{x:f.pose.xMm/1000,y:heightMm/1000,z:f.pose.zMm/1000},
      yawRad:f.pose.yawDeg*Math.PI/180,polygonMm,worldEnvelopeMm:transformPolygon(polygonMm,f.pose),
      furnitureType:f.type,mountMachineId:U1_LAYOUT_MACHINE_ID,fixedMount:true,capacity:1};
  }
  const level=f.type==='shelf'?f.levels.find(l=>l.id===surfaceId):null;
  const heightMm = f.type === 'desk' && surfaceId === 'top' ? f.heightMm : level?shelfSurfaceMm(level):undefined;
  if (heightMm === undefined) fail('UNKNOWN_SURFACE', 'surfaceId', {surfaceId});
  const rack=getWhalenRack(f.modelId),inset=rack?.insetMm??0;
  const polygonMm = level?.liner?supportPolygon(f,surfaceId):rectangle(f.widthMm-2*inset, f.depthMm-2*inset);
  return {parentId, surfaceId, heightMm, ...f.pose, positionM: {x: f.pose.xMm / 1000, y: heightMm / 1000, z: f.pose.zMm / 1000},
    yawRad: f.pose.yawDeg * Math.PI / 180, polygonMm, worldEnvelopeMm: transformPolygon(polygonMm, f.pose)};
}
export function getSurface(state, parentId = null, surfaceId = 'floor') {
  // Does not require the machine catalog: surfaces depend only on room/furniture.
  const errors = []; roomCheck(state?.room, errors);
  if (!Array.isArray(state?.furniture)) fail('FURNITURE_COUNT', 'furniture');
  state.furniture.forEach((f, i) => furnitureCheck(f, `furniture[${i}]`, errors));
  if (errors.length) throw new LayoutValidationError(errors);
  return freeze(surfaceUnchecked(state, parentId, surfaceId));
}
// Catalog searches on validated plans use the clear rectangle in support axes.
// The beam below the next shelf limits height even without a liner.
export function catalogSurface(state, parentId, surfaceId) {
  const parent=state.furniture.find(f=>f.id===parentId);
  const shelf=parent?.type==='shelf';
  const index=shelf?parent.levels.findIndex(level=>level.id===surfaceId):-1;
  if(shelf?index<0:parent?.type!=='desk'||parent.modelId||surfaceId!=='top')return null;
  const surface=surfaceUnchecked(state,parentId,surfaceId),box=bounds(surface.polygonMm);
  const next=shelf&&parent.levels[index+1];
  const ceiling=next?Math.min(state.room.wallHeightMm,next.topMm-boardDrop(parent,true)):state.room.wallHeightMm;
  return {parentId,surfaceId,number:shelf?index+1:null,yawDeg:parent.pose.yawDeg,
    width:box.maxX-box.minX,depth:box.maxZ-box.minZ,height:Math.max(0,ceiling-surface.heightMm)};
}
export function deriveScene(state, catalog = []) {
  const machines = catalogOf(catalog);
  const cached=frozenValues.has(state)&&sceneCache.get(state)?.get(machines);if(cached)return cached;
  assertState(state, machines);
  const surfaces = [surfaceUnchecked(state, null, 'floor')];
  const furniture = state.furniture.map(f => {
    if(f.modelId==='biqu-vault-main')for(const slot of VAULT_SOLO_SLOTS)surfaces.push(surfaceUnchecked(state,f.id,slot.id));
    const boards = (f.type === 'desk' ? [{id: 'top', topMm: f.heightMm}] : f.type==='popstation_mini'?[{id:'top',topMm:POPSTATION_MINI.topMm}]:['storage','popstation_mini_biqu_v1'].includes(f.type)?[]:f.levels).map(l => {
      if(f.type==='popstation_mini'){
        surfaces.push(surfaceUnchecked(state,f.id,'top'));
        // A zero-thickness picking surface, not a procedural furniture board.
        return {id:'top',widthM:.382,depthM:.426,thicknessM:0,localCenterXM:0,localCenterYM:POPSTATION_MINI.topMm/1000,localCenterZM:-.002,topYM:POPSTATION_MINI.topMm/1000};
      }
      const thicknessMm = f.type === 'desk' ? 30 : f.boardThicknessMm;
      surfaces.push(surfaceUnchecked(state, f.id, l.id));
      const inset=getWhalenRack(f.modelId)?.insetMm??0;
      const rack=getWhalenRack(f.modelId);
      return {id:l.id,...(rack?{topMm:l.topMm}:{}),...(l.liner?{liner:l.liner}:{}),
        widthM:(l.liner?WHALEN_LINER.clearWidthMm:f.widthMm-2*inset)/1000,
        depthM:(l.liner?WHALEN_LINER.depthMm:f.depthMm-2*inset)/1000,thicknessM:thicknessMm/1000,
        localCenterYM: (l.topMm - thicknessMm / 2) / 1000, topYM: shelfSurfaceMm(l) / 1000};
    });
    return {id: f.id, type: f.type, ...(f.modelId?{modelId:f.modelId}:{}), ...f.pose, widthMm: f.widthMm, depthMm: f.depthMm, heightMm: f.heightMm,
      ...(f.type==='popstation_mini_biqu_v1'?{equipmentVariant:'supplied'}:{}),
      ...(f.type==='popstation_mini'?{equipmentVariant:'standard-feet'}:{}),
      widthM: f.widthMm / 1000, depthM: f.depthMm / 1000, heightM: f.heightMm / 1000,
      positionM: {x: f.pose.xMm / 1000, y: 0, z: f.pose.zMm / 1000}, yawRad: f.pose.yawDeg * Math.PI / 180,
      worldEnvelopeMm: transformPolygon(rectangle(f.widthMm, f.depthMm), f.pose), verticalRangeMm: [0, f.heightMm], boards};
  });
  const printers = state.printers.map(p => {
    const a = p.attachment, s = surfaceUnchecked(state, a.parentId, a.surfaceId), m = printerEquipment(state,p,machines);
    const local = rotateXZ([a.xMm, a.zMm], s.yawDeg), pose = {xMm: s.xMm + local[0], zMm: s.zMm + local[1], yawDeg: s.yawDeg + a.yawDeg};
    const cableHeight=operatingHeight(p.machineId);
    return {id: p.id, type: 'printer', machineId: p.machineId, configurationId: p.configurationId, ...pose,
      ...(p.topCover?{topCover:true}:{}),
      ...(p.lidAngle?{lidAngle:p.lidAngle}:{}),
      ...(m.equipmentVariant?{equipmentVariant:m.equipmentVariant}:{}),
      parentId: a.parentId, surfaceId: a.surfaceId, supportYM: s.heightMm / 1000,
      positionM: {x: pose.xMm / 1000, y: (s.heightMm + m.baseOffsetMm) / 1000, z: pose.zMm / 1000}, yawRad: pose.yawDeg * Math.PI / 180,
      worldEnvelopeMm: transformPolygon(m.footprintMm, pose),
      verticalRangeMm: [s.heightMm, s.heightMm + Math.max(m.heightMm,cableHeight)],
      widthMm: m.widthMm, depthMm: m.depthMm, heightMm: m.heightMm,
      widthM: m.widthMm / 1000, depthM: m.depthMm / 1000, heightM: m.heightMm / 1000};
  });
  const scene=freeze({furniture, printers, surfaces});
  if(frozenValues.has(state)){
    let cache=sceneCache.get(state);if(!cache){cache=new WeakMap();sceneCache.set(state,cache);}cache.set(machines,scene);
  }
  return scene;
}
export function worldTransform(state, entityId, catalog = []) {
  const scene = deriveScene(state, catalog), entity = [...scene.furniture, ...scene.printers].find(e => e.id === entityId);
  if (!entity) fail('UNKNOWN_ENTITY', 'entityId', {id: entityId}); return entity;
}
export function validatePlacement(state, catalog = []) {
  const scene = deriveScene(state, catalog), warnings = [], all = [...scene.furniture, ...scene.printers];
  const warn = (code, entityIds, params = {}) => warnings.push({code, entityIds, params});
  for (const e of all) if (!polygonContains(state.room.polygonMm, e.worldEnvelopeMm)) warn('ROOM_OUT_OF_BOUNDS', [e.id]);
  for (const e of all) if (e.verticalRangeMm[1] > state.room.wallHeightMm)
    warn('ROOM_HEIGHT_EXCEEDED', [e.id], {topMm: e.verticalRangeMm[1], roomHeightMm: state.room.wallHeightMm});
  for (const p of scene.printers) if (p.parentId !== null) {
    const s = scene.surfaces.find(s => s.parentId === p.parentId && s.surfaceId === p.surfaceId);
    const parent = state.furniture.find(f => f.id === p.parentId);
    const source = state.printers.find(e => e.id === p.id), machines = catalogOf(catalog);
    if (!polygonContains(supportPolygon(parent,p.surfaceId), localPrinterSupportPolygon(source, machines, state))) warn('SURFACE_OVERHANG', [p.id, p.parentId], {surfaceId: p.surfaceId});
    const lined=parent.type==='shelf'&&parent.levels.find(l=>l.id===p.surfaceId)?.liner;
    if (parent.type === 'shelf') for (const level of parent.levels) {
      const bottom = level.topMm - boardDrop(parent,p.lidAngle||p.topCover||lined||getPerch(p.machineId));
      if (level.topMm > s.heightMm && p.verticalRangeMm[1] > bottom && p.verticalRangeMm[0] < level.topMm
        && polygonsOverlap(p.worldEnvelopeMm, s.worldEnvelopeMm)) warn('SHELF_BOARD_INTERSECTION', [p.id, parent.id], {levelId: level.id, boardBottomMm: bottom, printerTopMm: p.verticalRangeMm[1]});
    }
  }
  // Dense imported plans can exceed the engine's function argument limit.
  for(const overlap of envelopeOverlaps(scene))warnings.push(overlap);
  for(const opening of state.room.openings??[])if(opening.type==='door'){
    const plan=doorPlan(state.room,opening),volumes=plan.obstructionVolumes??[{polygonMm:plan.sweepPolygonMm,bottomMm:0,topMm:opening.heightMm}],
      blocked=all.filter(e=>volumes.some(v=>e.verticalRangeMm[0]<v.topMm&&e.verticalRangeMm[1]>v.bottomMm&&polygonsOverlap(v.polygonMm,e.worldEnvelopeMm)));
    if(blocked.length)warn('DOOR_SWING_OBSTRUCTED',blocked.map(e=>e.id),{openingId:opening.id,entityIds:blocked.map(e=>e.id)});
    const walls=doorWallConflicts(state.room,opening);if(walls.length)warn('DOOR_SWING_WALL',[],{openingId:opening.id,walls:walls.map(i=>i+1).join(', ')});
  }
  return freeze(warnings);
}
export function serializeLayout(state, catalog = []) {
  assertState(state, catalog); const text = JSON.stringify({...state, room: roomWithAppearance(state.room)}, null, 2);
  if (text.length > LIMITS.maxJsonChars) fail('JSON_SIZE_LIMIT', 'json'); return text;
}
export function parseLayout(text, catalog = []) {
  if (typeof text !== 'string' || text.length > LIMITS.maxJsonChars) fail('JSON_SIZE_LIMIT', 'json');
  let state; try { state = JSON.parse(text); } catch { fail('JSON_PARSE_ERROR', 'json'); }
  const before=state?.furniture;
  if(state&&typeof state==='object'&&!Array.isArray(state))state={...state,furniture:migratePopStationFurniture(before)};
  assertState(state, catalog); return recordPopStationMigration(freeze({...state, room: roomWithAppearance(state.room)}),before,state.furniture);
}
