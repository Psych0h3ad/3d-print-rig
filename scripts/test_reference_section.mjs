// CPU fixtures for the reference inspector. No DOM, model downloads or WebGL.
import assert from 'node:assert/strict';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {createSection} from '../site/references/section.mjs';

const vec = (x, y, z) => new T.Vector3(x, y, z);
const scene = new T.Scene();
const mesh = new T.Mesh(new T.BoxGeometry(8, 4, 12), new T.MeshStandardMaterial({side: T.DoubleSide}));
mesh.position.set(1, 12, -2);
mesh.castShadow = true;
scene.add(mesh);
const box = new T.Box3().setFromObject(mesh);
const original = mesh.material, geometry = mesh.geometry;
const vertices = geometry.attributes.position.array.slice();
const globals = [new T.Plane(vec(1, 0, 0), 100)];
const renderer = {clippingPlanes: globals, localClippingEnabled: false, shadowMap: {needsUpdate: false}};
let before = 0, after = 0;
const onBefore = mesh.onBeforeShadow = () => { ++before; };
const onAfter = mesh.onAfterShadow = () => { ++after; };
const section = createSection(T, renderer, scene);
assert.ok(section.accept(box.max));

section.apply({axis: 'x', fraction: .25}, box);
const plane = renderer.clippingPlanes[1];
const guide = scene.children.find(child => child.isLineLoop);
assert.equal(renderer.clippingPlanes[0], globals[0]);
assert.ok(renderer.localClippingEnabled && renderer.shadowMap.needsUpdate);
assert.equal(guide.material.depthWrite, false);
assert.equal(guide.castShadow, false);
assert.equal(mesh.material, original);
assert.equal(original.clippingPlanes, null);
assert.equal(original.clipShadows, false);
const shadowHook = mesh.onBeforeShadow;
const version = guide.geometry.attributes.position.version;
renderer.shadowMap.needsUpdate = false;
section.apply({axis: 'x', fraction: .25, flip: false}, box.clone());
assert.equal(renderer.shadowMap.needsUpdate, false);
assert.equal(guide.geometry.attributes.position.version, version);

function outline(count) {
  assert.equal(guide.visible, count > 0);
  assert.equal(guide.geometry.drawRange.count, count);
  const points = Array.from({length: count}, (_, i) =>
    new T.Vector3().fromBufferAttribute(guide.geometry.attributes.position, i));
  for (const p of points) assert.ok(Math.abs(plane.distanceToPoint(p)) < 1e-5);
  return points;
}

// Off-centre, unequal extents. Flipping keeps the same plane location.
for (const [axis, cut] of [['x', -1], ['y', 11], ['z', -5]]) {
  for (const flip of [true, false]) {
    renderer.shadowMap.needsUpdate = false;
    section.apply({axis, fraction: .25, flip}, box);
    assert.ok(renderer.shadowMap.needsUpdate);
    assert.equal(renderer.clippingPlanes[1], plane);
    assert.equal(mesh.onBeforeShadow, shadowHook);
    assert.equal(section.accept(box.min), !flip);
    assert.equal(section.accept(box.max), flip);
    for (const p of outline(4)) {
      assert.equal(p[axis], cut);
      assert.ok(box.containsPoint(p) && section.accept(p));
    }
  }
}

// A clipped nearest face must not prevent picking a deeper, retained hit.
const ray = new T.Raycaster(vec(2, 12, 20), vec(0, 0, -1));
const hits = ray.intersectObject(mesh);
section.apply({axis: 'free', azimuth: 37, elevation: 90, fraction: .5}, box);
assert.equal(hits[0].point.z, 4);
assert.equal(hits.find(hit => section.accept(hit.point)).point.z, -8);

// -x + y - z spans [1,25] on this box. Its quarter cut is at 7.
const elevation = T.MathUtils.radToDeg(Math.asin(1 / Math.sqrt(3)));
section.apply({axis: 'free', azimuth: 135, elevation: -elevation, fraction: .25}, box);
assert.ok(section.accept(vec(5, 10, 4)));
assert.ok(section.accept(vec(1, 12, 4)));
assert.ok(!section.accept(vec(1, 12, 3)));
assert.ok(Math.abs(plane.constant - 7 / Math.sqrt(3)) < 1e-12);

// Simulate r180's depth draw after selecting a part (new material instance).
mesh.material = original.clone();
const depth = new T.MeshDepthMaterial();
const args = [renderer, mesh, null, null, geometry, depth, null];
mesh.onBeforeShadow(...args);
assert.ok(depth.clipShadows);
assert.equal(depth.clippingPlanes[0], plane);
mesh.onAfterShadow(...args);
assert.equal(depth.clippingPlanes, null);
assert.equal(depth.clipShadows, false);
assert.deepEqual([before, after], [1, 1]);
mesh.material.dispose();
mesh.material = original;

// Six cyclically ordered vertices, then a tangent corner, edge and face.
const cube = new T.Box3(vec(-1, -1, -1), vec(1, 1, 1));
const diagonal = {axis: 'free', azimuth: 45, elevation, fraction: .5};
section.apply(diagonal, cube);
const hexagon = outline(6);
hexagon.forEach((p, i) => {
  assert.ok(Math.abs(p.distanceToSquared(hexagon[(i + 1) % 6]) - 2) < 1e-6);
});
section.apply({...diagonal, fraction: 0}, cube);
outline(0);
section.apply({...diagonal, elevation: 0, fraction: 1}, cube);
outline(2);
section.apply({...diagonal, azimuth: 90, elevation: 0, fraction: 1}, cube);
for (const p of outline(4)) assert.equal(p.y, 1);
// The same cut can have a different footprint after moving the bounds.
cube.translate(vec(5, 0, 0));
section.apply({axis: 'y', fraction: 1}, cube);
for (const p of outline(4)) assert.ok(cube.containsPoint(p));

renderer.shadowMap.needsUpdate = false;
section.clear();
section.clear();
assert.ok(renderer.shadowMap.needsUpdate && section.accept(box.max));
assert.equal(renderer.clippingPlanes, globals);
assert.equal(renderer.localClippingEnabled, false);
assert.equal(mesh.onBeforeShadow, onBefore);
assert.equal(mesh.onAfterShadow, onAfter);
assert.equal(guide.parent, null);
assert.equal(mesh.geometry, geometry);
assert.deepEqual(geometry.attributes.position.array, vertices);

let releases = 0;
for (const resource of [guide.geometry, guide.material]) {
  resource.addEventListener('dispose', () => { ++releases; });
}
section.apply(diagonal, cube);
section.apply({...diagonal, azimuth: NaN}, cube);
assert.equal(renderer.clippingPlanes, globals);
scene.remove(mesh);
const replacement = new T.Mesh(geometry, original);
replacement.castShadow = true;
const originalHook = replacement.onBeforeShadow;
scene.add(replacement);
renderer.localClippingEnabled = true;
section.apply(diagonal, cube);
assert.notEqual(replacement.onBeforeShadow, originalHook);
section.dispose();
section.dispose();
assert.equal(releases, 2);
assert.equal(guide.parent, null);
assert.equal(renderer.clippingPlanes, globals);
assert.equal(renderer.localClippingEnabled, true);
assert.equal(replacement.onBeforeShadow, originalHook);
assert.equal(mesh.onBeforeShadow, onBefore);
console.log('Reference section CPU fixtures passed.');
