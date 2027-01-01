import {BufferAttribute} from 'three';
import {GLTFLoader} from '../viewer/vendor-r180/GLTFLoader.js';
import {checkedExtraAsset} from '../viewer/extra-asset-integrity.mjs?v=7483c3e6dfe211e4d6b5';
import {loadedPrinterAssetIdentity} from '../viewer/gcode-loaded-asset-identity.mjs?v=42ac134c2d9a8b8f8dfc';

function requireValue(test) {
  if (!test) throw new Error('Unexpected static CAD data');
}

// These exports use a single embedded buffer with contiguous, non-interleaved
// attributes. Let GLTFLoader handle materials and transforms, and give each
// attribute a direct view into the verified bytes to avoid two model-sized copies.
export async function readAssembly(bytes) {
  const raw = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const uint = offset => raw.getUint32(offset, true);
  requireValue(uint(0) === 0x46546c67 && uint(4) === 2 && uint(8) === bytes.length && uint(16) === 0x4e4f534a);
  const end = 20 + uint(12);
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, end)));
  const start = end + 8;
  requireValue(uint(end + 4) === 0x004e4942 && uint(end) + start === bytes.length &&
    doc.buffers.length === 1 && doc.buffers[0].byteLength === uint(end) &&
    !doc.buffers[0].uri && !doc.images && !doc.textures && !doc.extensionsUsed);
  const attrs = doc.accessors.map(a => {
    const v = doc.bufferViews[a.bufferView];
    const Type = {5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}[a.componentType];
    const width = a.type === 'VEC3' ? 3 : 1;
    requireValue(Type && (Type === Float32Array ? a.type === 'VEC3' : a.type === 'SCALAR') &&
      !a.normalized && !a.sparse && !a.byteOffset && !v.byteStride && v.buffer === 0 &&
      Number.isSafeInteger(a.count) && a.count > 0 && Number.isSafeInteger(v.byteOffset) && v.byteOffset >= 0 &&
      v.byteLength === a.count * width * Type.BYTES_PER_ELEMENT && v.byteOffset + v.byteLength <= uint(end));
    const array = new Type(bytes.buffer, bytes.byteOffset + start + v.byteOffset, width * a.count);
    return new BufferAttribute(array, width);
  });
  const loader = new GLTFLoader();
  loader.register(parser => {
    parser.loadAccessor = async i => {
      requireValue(attrs[i]);
      return attrs[i];
    };
    return {name: 'RigStaticViews'};
  });
  return (await loader.parseAsync(doc, '')).scene;
}

export async function loadReference(index, machine, {signal}) {
  const spec = index.machines[machine];
  const base = new URL(index.base_url);
  const names = ['assembly_manifest.json', 'machine_profile.json', 'model.glb'];
  requireValue(spec.machine_id === machine && !spec.base_url && Object.keys(spec.files).length === names.length);
  const read = name => checkedExtraAsset(base, spec.files[name], {signal});
  const json = async name => JSON.parse(new TextDecoder().decode(await read(name)));
  const [manifest, profile, bytes] = await Promise.all([json(names[0]), json(names[1]), read(names[2])]);
  requireValue(manifest.machine_id === machine && profile.machine_id === machine &&
    manifest.native_leaf_count === spec.parts && profile.preview_only === true &&
    profile.motion_preview === false && !Object.keys(profile.axes).length &&
    JSON.stringify(Object.keys(profile.configurations)) === '["stock"]' &&
    manifest.parts.every(row => row.group === 'fixed'));
  signal.throwIfAborted();
  const identity = await loadedPrinterAssetIdentity({machine, spec, manifest, profile, checkedFileNames: names});
  const root = await readAssembly(bytes);
  const nodes = new Map();
  root.traverse(node => {
    if (!node.isMesh) return;
    const key = node.userData.part_key;
    requireValue(key && !nodes.has(key));
    nodes.set(key, node);
  });
  return {root, manifest, profile, nodes, identity};
}
