// Inspector world coordinates are Z-up. Azimuth turns from +X towards +Y.
function direction(n, {axis, azimuth = 0, elevation = 0}) {
  if (axis === 'x') return n.set(1, 0, 0);
  if (axis === 'y') return n.set(0, 1, 0);
  if (axis === 'z') return n.set(0, 0, 1);
  if (axis !== 'free' || !Number.isFinite(azimuth) || !Number.isFinite(elevation)) return null;
  const a = (azimuth % 360) * Math.PI / 180;
  const e = (elevation % 360) * Math.PI / 180;
  // Make quarter turns and the poles coincide exactly with the fixed axes.
  const snap = x => Math.abs(x) < 1e-14 ? 0 : x;
  return n.set(snap(Math.cos(a) * Math.cos(e)), snap(Math.sin(a) * Math.cos(e)), snap(Math.sin(e))).normalize();
}

// A plane intersects at most six edges of a box in distinct vertices.
// Include corners on the plane once, even when a whole face is coplanar.
function boundary(T, corners, distances, normal, positions) {
  const points = [];
  for (let i = 0; i < 8; ++i) {
    const d = distances[i];
    if (d === 0) points.push(corners[i]);
    for (let bit = 1; bit <= 4; bit *= 2) {
      if (i & bit) continue;
      const j = i | bit;
      if (d * distances[j] < 0) {
        points.push(corners[i].clone().lerp(corners[j], d / (d - distances[j])));
      }
    }
  }
  if (points.length < 2) return 0;

  const center = new T.Vector3();
  for (const p of points) center.add(p);
  center.divideScalar(points.length);
  const u = Math.abs(normal.z) < .9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
  u.cross(normal).normalize();
  const v = new T.Vector3().crossVectors(normal, u);
  const delta = new T.Vector3();
  function angle(p) {
    delta.subVectors(p, center);
    return Math.atan2(delta.dot(v), delta.dot(u));
  }
  points.sort((a, b) => angle(a) - angle(b));
  points.forEach((p, i) => positions.setXYZ(i, p.x, p.y, p.z));
  positions.needsUpdate = true;
  return points.length;
}

// r180 omits global planes in the shadow pass. Bind the live plane only
// during each depth draw, including after selection swaps a mesh's material.
function bindShadow(mesh, planes) {
  const before = mesh.onBeforeShadow, after = mesh.onAfterShadow;
  let previous, clip;
  mesh.onBeforeShadow = function (renderer, object, camera, shadowCamera, geometry, depth, group) {
    before.call(this, renderer, object, camera, shadowCamera, geometry, depth, group);
    previous = depth.clippingPlanes;
    clip = depth.clipShadows;
    depth.clippingPlanes = clip && previous?.length ? previous.concat(planes) : planes;
    depth.clipShadows = true;
  };
  mesh.onAfterShadow = function (renderer, object, camera, shadowCamera, geometry, depth, group) {
    depth.clippingPlanes = previous;
    depth.clipShadows = clip;
    after.call(this, renderer, object, camera, shadowCamera, geometry, depth, group);
  };
  return () => {
    mesh.onBeforeShadow = before;
    mesh.onAfterShadow = after;
  };
}

export function createSection(T, renderer, scene) {
  const plane = new T.Plane(), planes = [plane];
  const next = new T.Plane(), bounds = new T.Box3();
  const corners = Array.from({length: 8}, () => new T.Vector3());
  const positions = new T.BufferAttribute(new Float32Array(6 * 3), 3);
  const geometry = new T.BufferGeometry().setAttribute('position', positions);
  // Keep the one-pixel guide exactly on the plane. Clipping this line
  // against itself would cause flicker under camera rotation.
  const outline = new T.LineLoop(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
    uniforms: {ink: {value: new T.Color(0xe98423)}},
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 ink;
      void main() {
        gl_FragColor = vec4(ink, 0.85);
        #include <colorspace_fragment>
      }`
  }));
  outline.frustumCulled = false;
  outline.renderOrder = 3;
  outline.raycast = () => {};

  const restore = [];
  let active = false, disposed = false, globals, local, epsilon;
  function clear() {
    if (!active) return;
    active = false;
    outline.removeFromParent();
    for (const unbind of restore) unbind();
    restore.length = 0;
    renderer.clippingPlanes = globals;
    renderer.localClippingEnabled = local;
    renderer.shadowMap.needsUpdate = true;
  }

  function apply(state, box) {
    if (disposed) return;
    if (!box || box.isEmpty() || !Number.isFinite(state?.fraction)) return clear();
    const n = direction(next.normal, state);
    if (!n) return clear();
    const {min, max} = box;
    const projection = corners.map((p, i) => {
      p.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z);
      return n.dot(p);
    });
    const lo = Math.min(...projection), hi = Math.max(...projection);
    if (!Number.isFinite(hi - lo) || hi <= lo) return clear();
    const f = T.MathUtils.clamp(state.fraction, 0, 1);
    const offset = lo * (1 - f) + hi * f;
    // Three retains nonnegative distances. By default retain [lo, offset].
    next.constant = -offset;
    if (!state.flip) next.negate();
    // UI refreshes can replay the same state. Keep the shadow map and
    // outline buffer intact in that case, even if the caller reuses a Box3.
    if (active && plane.equals(next) && bounds.equals(box)) return;
    plane.copy(next);
    bounds.copy(box);
    epsilon = Math.min((hi - lo) * 1e-6, Number.EPSILON * 32 * Math.max(1, min.length(), max.length()));
    const distances = projection.map(d => Math.abs(d - offset) <= epsilon ? 0 : d - offset);
    const count = boundary(T, corners, distances, n, positions);
    geometry.setDrawRange(0, count);
    outline.visible = count > 0;

    if (!active) {
      globals = renderer.clippingPlanes;
      local = renderer.localClippingEnabled;
      renderer.clippingPlanes = [...globals, plane];
      renderer.localClippingEnabled = true;
      scene.traverse(object => {
        if (object.isMesh && object.castShadow) restore.push(bindShadow(object, planes));
      });
      scene.add(outline);
      active = true;
    }
    renderer.shadowMap.needsUpdate = true;
  }

  function accept(point) {
    return !active || plane.distanceToPoint(point) >= -epsilon;
  }

  function dispose() {
    if (disposed) return;
    clear();
    geometry.dispose();
    outline.material.dispose();
    disposed = true;
  }

  return {apply, accept, clear, dispose};
}
