// Rob Mink / Printcepts, Babybelt BB11-0, CC BY-NC-SA 4.0
// https://github.com/RobMink/Babybelt/tree/49f0c6f97736a6ab4561d0bf8e321e0d6e24f952
// https://creativecommons.org/licenses/by-nc-sa/4.0/
// STEP ba0337c626b5245b44128da3b5215b01f0ca3d23d2af29c26aabb7b05520bcd1
// Four parent frames (#259, #260, #237, #238) have inch-based child offsets.
// Recompose in mm using t = 25.4 * parentOffset - R * childOrigin in those
// frames before concatenating the outer mm transforms. Solids are already mm.
// Rows are occurrence, solid, assembly usage path and recomposed origin in mm.
const placements = [
  [4,822,[259,216],[-5.8000000000000895,56.18175589969728,169.00000000000034]],
  [5,854,[259,217],[-140.5999999999991,56.181755899697286,169.0000000000003]],
  [6,854,[259,218],[3.0,56.18175589969726,169.0000000000003]],
  [7,823,[259,219],[-15.799999999999969,56.181755899697265,169.0000000000003]],
  [8,823,[259,220],[-124.29999999999905,56.18175589969727,169.00000000000028]],
  [9,822,[260,216],[-5.8000000000000895,56.18175589969714,47.727922061357965]],
  [10,854,[260,217],[-140.5999999999991,56.18175589969714,47.72792206135798]],
  [11,854,[260,218],[3.0,56.18175589969716,47.72792206135797]],
  [12,823,[260,219],[-15.799999999999969,56.18175589969715,47.72792206135797]],
  [13,823,[260,220],[-124.29999999999905,56.18175589969717,47.72792206135798]],
  [25,830,[261,237,213,212,209],[-101.09235754515771,209.38303427322575,120.32691899509861]],
  [26,831,[261,237,213,212,210],[-101.09235754515771,209.38303427322575,120.32691899509861]],
  [27,832,[261,237,213,212,211],[-101.09235754515771,209.38303427322575,120.32691899509861]],
  [28,833,[261,238,221],[-1.8500000000009051,61.77429665441272,-3.5933473615145317]],
  [29,834,[261,238,222],[-2.8478000000013646,62.21570339130943,-5.004144728895028]],
  [30,835,[261,238,223],[-0.5500000000019291,61.774296833771984,-3.593347316675249]],
  [31,854,[261,238,224],[14.449999999505087,58.59231611845718,21.508943389083242]],
  [32,836,[261,238,225],[14.113709766853004,78.9714430969141,7.493777219134046]]
]

// Called only on a fresh, hash-verified model, before framing and motion binding.
export function placeBabyBelt(meshes, spec, planHash) {
  const reject = () => { throw Error('BabyBelt assembly mismatch') }
  if (spec.sha256 !== '16550f4571167e1f35c6c6ec1f328cfe1b57944992f023a94eb8b9ce41515f06' ||
      planHash !== '35b86cac10cf7c2e5fe0ef45697c2ac991dd142e4d8c3eb18b61eb73f1a8ba95' ||
      meshes.length !== 58 || spec.roller?.join() !== '4,9') reject()
  const byId = new Map(meshes.map(o => [o.userData.occurrence, o]))
  if (byId.size !== 58) reject()
  for (const [id, body, path] of placements) {
    const o = byId.get(id)
    if (!o || o.userData.bodyId !== body || o.userData.sourcePath?.join() !== path.join()) reject()
  }
  for (const [id, , , origin] of placements) {
    const o = byId.get(id)
    o.position.fromArray(origin)
    o.updateMatrix()
  }
  // Keep the downloaded motion plan intact for reloads and stored pose keys.
  return {...spec, centers: spec.roller.map(id => byId.get(id).position.toArray())}
}
