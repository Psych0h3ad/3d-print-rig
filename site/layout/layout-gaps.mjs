// Straight-line plan distances between the registered envelopes, in world mm.
// A label is a measurement, never permission to bypass the motion validator.
import {polygonAreaSign, bounds} from './layout-geometry.mjs?v=129e07e8d3e2b008fab6';

const outlines = new WeakMap();
function outline(points) {
  const cached = outlines.get(points);
  if (cached) return cached;
  const winding = polygonAreaSign(points);
  const edges = [[], []];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    for (const axis of [0, 1]) {
      const cross = 1 - axis;
      if (a[cross] === b[cross]) continue;
      const [lo, hi] = a[cross] < b[cross] ? [a, b] : [b, a];
      const outward = (lo === a ? 1 : -1) * winding * (axis === 0 ? 1 : -1);
      edges[axis].push({lo:lo[cross], hi:hi[cross], from:lo[axis], to:hi[axis], outward});
    }
  }
  const {minX, maxX, minZ, maxZ} = bounds(points);
  const shape = {edges, min:[minX, minZ], max:[maxX, maxZ]};
  if (Object.isFrozen(points) && points.every(Object.isFrozen)) outlines.set(points, shape);
  return shape;
}
function at(edge, t) {
  if (t <= edge.lo) return edge.from;
  if (t >= edge.hi) return edge.to;
  return edge.from + (edge.to - edge.from) * ((t - edge.lo) / (edge.hi - edge.lo));
}

export const gapDirections = Object.freeze(['left','right','up','down']);

// Sweep the facing edges across the *shared* transverse interval. The gap
// is affine there, so its minimum occurs at an endpoint or everywhere.
// For parallel edges place the label at mid-span. A single shared corner
// cannot block a slide. Room edges are approached from the interior.
function compare(best, moving, target, targetId, offset) {
  for (const axis of [0, 1]) {
    const cross = 1 - axis;
    if (moving.min[cross]+offset[cross] >= target.max[cross] ||
        moving.max[cross]+offset[cross] <= target.min[cross]) continue;
    for (const a of moving.edges[axis]) {
      const sign = a.outward;
      const side = gapDirections[axis*2 + (sign > 0 ? 1 : 0)];
      const limit = sign > 0 ? target.min[axis]-moving.max[axis]-offset[axis]
        : moving.min[axis]+offset[axis]-target.max[axis];
      if (best[side] && limit >= best[side].mm) continue;
      for (const b of target.edges[axis]) {
        if (b.outward !== (targetId === null ? sign : -sign)) continue;
        const lo = Math.max(a.lo+offset[cross], b.lo), hi = Math.min(a.hi+offset[cross], b.hi);
        if (hi <= lo) continue;
        const d0 = sign * (at(b,lo) - (at(a,lo-offset[cross])+offset[axis]));
        const d1 = sign * (at(b,hi) - (at(a,hi-offset[cross])+offset[axis]));
        const mm = Math.min(d0,d1);
        if (mm < 0 || (best[side] && mm >= best[side].mm)) continue;
        const t = d0 === d1 ? (lo+hi)/2 : d0 < d1 ? lo : hi;
        const start = at(a,t-offset[cross])+offset[axis], end = at(b,t);
        best[side] = {mm, targetId, axis, sign, span:d0 === d1 ? [lo, hi] : null,
          from:axis ? [t,start] : [start,t], to:axis ? [t,end] : [end,t]};
      }
    }
  }
}

export function planGaps(state, scene, id, issues = [], offset = [0,0]) {
  if (!scene || !id || !state?.room?.polygonMm?.length) return null;
  const group = state.groups?.find(g => g.id === id);
  const roots = new Set(group?.memberIds ?? [id]);
  const moving = [], others = [], ids = new Set();
  for (const item of [...scene.furniture,...scene.printers]) {
    if (roots.has(item.id) || roots.has(item.parentId)) {
      ids.add(item.id);
      moving.push(item);
    } else others.push(item);
  }
  if (!moving.length || issues.some(i => ['ENVELOPE_OVERLAP','ROOM_OUT_OF_BOUNDS','SURFACE_OVERHANG'].includes(i.code)
    && i.entityIds?.some(key => ids.has(key)))) return null;
  const best = {}, room = outline(state.room.polygonMm);
  for (const item of moving) {
    const source = outline(item.worldEnvelopeMm);
    compare(best,source,room,null,offset);
    for (const peer of others) {
      if (peer.id === item.parentId || peer.parentId === item.id ||
          item.verticalRangeMm[0] >= peer.verticalRangeMm[1] ||
          peer.verticalRangeMm[0] >= item.verticalRangeMm[1]) continue;
      compare(best,source,outline(peer.worldEnvelopeMm),peer.id,offset);
    }
  }
  return gapDirections.every(direction => best[direction]) ? best : null;
}

// A supported item's origin is not necessarily the centre of its footprint.
// Send a world delta to the regular move path, preserving the support frame.
export function gapMove(state, scene, id, gaps, side, requestedMm) {
  if (!gaps || !gapDirections.includes(side) || !Number.isFinite(requestedMm) || requestedMm < 0) return null;
  const pose = state.groups?.find(g => g.id === id)?.pose ??
    scene.furniture.find(e => e.id === id) ?? scene.printers.find(e => e.id === id);
  if (!pose) return null;
  const {axis, sign, mm} = gaps[side], delta = sign * (mm-requestedMm);
  return {type:'move-world',id,xMm:pose.xMm+(axis ? 0 : delta),zMm:pose.zMm+(axis ? delta : 0)};
}
