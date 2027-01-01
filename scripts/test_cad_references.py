"""Check static assemblies independently of the configurable printer registry."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import tempfile
from urllib.request import urlopen

SITE = Path(__file__).resolve().parents[1] / 'site'
CATALOG = 'cc30886ba57a3064c3233f8b6942c3b3d61a7b16654c5a6fefd0b56b6fdae1a8'
BASE = ('https://raw.githubusercontent.com/Psych0h3ad/3d-print-rig-community-models/'
        '888cb4d03f4a5884a030d487c424febb495d0141/cad-references-v1/')
PARTS = {'tridex': 1462, 'legacy': 777, 'salad180': 1100, 'tri120': 1584, 'velta': 344}
FILES = ('assembly_manifest.json', 'machine_profile.json', 'model.glb')


def require(test, message):
    if not test:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_catalog(site):
    root = site / 'references'
    data = (root / 'index.json').read_bytes()
    require(digest(data) == CATALOG and CATALOG in (root / 'catalog.mjs').read_text('utf8'), 'CAD catalog digest')
    db = json.loads(data)
    specs = db['rigIndex']['machines']
    require(db['rigIndex']['base_url'] == BASE and len(specs) == len(PARTS), 'Transport')
    require([m['id'] for m in db['machines']] == list(PARTS), 'CAD models')
    for model in db['machines']:
        slug = model['id']
        spec = specs[model['rig']]
        require(spec['machine_id'] == model['rig'] == 'reference_' + slug, slug)
        require(model['parts'] == spec['parts'] == PARTS[slug], slug)
        require(model['license'] == 'GPL-3.0' and model['revision'] in model['cadUrl'], slug)
        require(digest((root / (slug + '.webp')).read_bytes()) == model['thumbnail_sha256'], slug)
        require(set(spec['files']) == set(FILES) and 'base_url' not in spec, slug)
        for name, record in spec['files'].items():
            require(record['path'] == slug + '/' + name + '.gz' and record['encoding'] == 'gzip', name)
        require(spec['files']['model.glb']['decoded_sha256'] == model['sha256'], slug)
    return db


def fetch(record, target):
    url = BASE + record['path'] + '?sha=' + record['sha256'][:16]
    with urlopen(url, timeout=45) as stream:
        require(stream.geturl() == url, 'Asset redirect')
        raw = stream.read(record['bytes'] + 1)
    require(len(raw) == record['bytes'] and digest(raw) == record['sha256'], record['path'])
    target.write_bytes(raw)
    del raw
    with gzip.open(target) as stream:
        data = stream.read(record['decoded_bytes'] + 1)
    require(len(data) == record['decoded_bytes'] and digest(data) == record['decoded_sha256'], 'Decoded ' + record['path'])
    return data


def check_model(db, model):
    spec = db['rigIndex']['machines'][model['rig']]
    with tempfile.TemporaryDirectory() as directory:
        manifest, profile, body = [fetch(spec['files'][name], Path(directory) / name) for name in FILES]
        if model['id'] == 'tridex':
            for name, raw in zip(FILES, (manifest, profile, body), strict=True):
                (Path(directory) / name).write_bytes(raw)
            subprocess.run(['node', '--max-old-space-size=176', '--max-semi-space-size=1',
                            str(Path(__file__).with_name('audit_tridex_motion.mjs')), directory],
                           timeout=120, check=True)
    manifest, profile = json.loads(manifest), json.loads(profile)
    require(profile['motion_preview'] is False and not profile['axes'] and profile['preview_only'] is True, 'Motion')
    require(profile['machine_id'] == manifest['machine_id'] == model['rig'], 'Profile')
    require(profile['source'] == manifest['source'] and profile['source']['source_step_sha256'] == model['original_sha256'], 'Origin')
    magic, version, size, n, kind = struct.unpack_from('<4sIII4s', body)
    require((magic, version, size, kind) == (b'glTF', 2, len(body), b'JSON'), 'GLB')
    doc = json.loads(body[20:20+n])
    require(len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0] and not doc.get('images'), 'Unlisted dependency')
    require(doc['asset']['extras']['revision'] == model['revision'], 'Version')
    require(len(doc['nodes']) == model['parts'] + 1 == len(manifest['parts']) + 1, 'Leaf count')
    require(doc['nodes'][-1]['children'] == list(range(model['parts'])), 'Assembly root')
    indices = 0
    for i, part in enumerate(manifest['parts']):
        node = doc['nodes'][i]
        require(node['extras']['part_key'] == part['key'] == str(i + 1) and part['group'] == 'fixed', 'Part identity')
        require(part['source']['step_id'] == node['extras']['stepId'] and
                part['source']['assembly_path'] == node['extras']['occurrence'], 'Source path')
        require(node['matrix'] == part['native_matrix_mm'] and node['mesh'] == part['mesh'], 'Pose')
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            indices += doc['accessors'][primitive['indices']]['count']
    require(indices == model['triangles'] * 3, 'Triangle count')
    print(model['id'], 'fixed leaves', model['parts'], 'triangles', indices // 3)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, default=SITE)
    parser.add_argument('--model', choices=PARTS, help='Also check all three live files for this model')
    args = parser.parse_args()
    catalog = check_catalog(args.site)
    if args.model:
        check_model(catalog, next(row for row in catalog['machines'] if row['id'] == args.model))
    print('Static reference catalog checked.')
