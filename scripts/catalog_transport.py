"""Lossless Pages delivery for large, independently pinned catalogs."""
import gzip
import hashlib
import json
import re
from pathlib import Path

MODULE = 'viewer/catalog-transport.mjs'
EMPTY = b'const packed = {};'
# Both catalogs and the three machine inputs have independent external or
# tracked sources. Never pack a body that a subsequent build fetches from us.
PINS = {
    'HEAD_VALIDATION.json': (7039619, '307de76ad2fa77fd9f41c62269d8103aa760467f5651cc20a7a71438e99036ec'),
    'TOOLHEAD_CONFIGURATIONS.json': (8916573, 'c95523f09e893ed2b4a7603a3e3c74aa39aa0c97508f00b2d60202e26b33afbf'),
    'machines/voron_trident_250/configurations.json': (2504295, '2b5f915606417bba2dd3cf6f42d03196342f3d2f77daaf6a375de478350bd253'),
    'machines/voron_trident_300/configurations.json': (2504293, '666745d74ad91f54d1a40a773581f0c5732853505fafd321d284d823ba07920e'),
    'machines/voron_trident_350/configurations.json': (2504188, '87efc42e819be3d84f2751223e281b12452d8a3df820f93dde4ac0247f1321cd'),
}
# Includes the transport table, with margin for different zlib builds.
PACKED_LIMIT = 700_000


def sha(data):
    return hashlib.sha256(data).hexdigest()


def reservation(sources, rows):
    """Bound the final artifact. Raw staging is never a deployable artifact."""
    external = {r['path']: r for r in rows}
    if MODULE not in sources or sources[MODULE].read_bytes().count(EMPTY) != 1:
        raise ValueError('Missing catalog transport module')
    for name, pin in PINS.items():
        if name+'.gz' in sources or name+'.gz' in external:
            raise ValueError('Packed output collision: '+name)
        if name in sources:
            body = sources[name].read_bytes()
            actual = len(body), sha(body)
        else:
            row = external[name]
            if row['url'].startswith('https://psych0h3ad.github.io/3d-print-rig/'):
                raise ValueError('Self-hosted input needs independent storage: '+name)
            actual = row['bytes'], row['sha256']
        if actual != pin:
            raise ValueError('Unapproved catalog input: '+name)
    return sum(n for n, _ in PINS.values()) - PACKED_LIMIT


def encode(data):
    return gzip.compress(data, compresslevel=9, mtime=0)


def read_packed(site):
    """Recheck both representations from disk, including all generated pins."""
    module = (site/MODULE).read_bytes()
    lines = re.findall(rb'^const packed = (.+);\r?$', module, re.M)
    if len(lines) != 1:
        raise ValueError('Missing generated catalog table')
    table = json.loads(lines[0])
    original = (Path(__file__).resolve().parents[1]/'site'/MODULE).read_bytes()
    expected = original.replace(EMPTY, b'const packed = '+lines[0]+b';')
    if module != expected or json.dumps(table, separators=(',', ':')).encode('ascii') != lines[0]:
        raise ValueError('Unexpected catalog transport module')
    if not isinstance(table, dict) or table.keys() != PINS.keys():
        raise ValueError('Unexpected catalog set')
    total = len(lines[0])-2
    for name, (size, digest) in PINS.items():
        pin = table[name]
        file = site/(name+'.gz')
        total += file.stat().st_size
        if (site/name).exists() or total > PACKED_LIMIT:
            raise ValueError('Unexpected catalog footprint: '+name)
        data = file.read_bytes()
        if pin != dict(bytes=size, sha256=digest, gzipBytes=len(data), gzipSha256=sha(data)):
            raise ValueError('Wrong catalog delivery pin: '+name)
        with gzip.open(file,'rb') as stream:
            raw = stream.read(size+1)
        if len(raw) != size or sha(raw) != digest:
            raise ValueError('Wrong expanded catalog: '+name)
    return total


def pack(site):
    """Run only in a fresh output directory, after all original-byte audits."""
    module = site/MODULE
    original = module.read_bytes()
    if original.count(EMPTY) != 1:
        raise ValueError('Catalog transport already built or changed')
    table, outputs = {}, {}
    for name, (n, digest) in PINS.items():
        source, dest = site/name, site/(name+'.gz')
        if source.is_symlink() or dest.exists() or dest.is_symlink():
            raise ValueError('Unsafe catalog output: '+name)
        body = source.read_bytes()
        if (len(body), sha(body)) != (n, digest):
            raise ValueError('Unexpected catalog before packing: '+name)
        compressed = encode(body)
        if gzip.decompress(compressed) != body:
            raise ValueError('Catalog roundtrip failed: '+name)
        table[name] = dict(bytes=n, sha256=digest, gzipBytes=len(compressed), gzipSha256=sha(compressed))
        outputs[dest] = compressed
    payload = json.dumps(table, separators=(',', ':')).encode('ascii')
    if len(payload)-2+sum(map(len,outputs.values())) > PACKED_LIMIT:
        raise ValueError('Packed catalogs over budget')
    for path, data in outputs.items():
        with path.open('xb') as stream:
            stream.write(data)
    if module.is_symlink() or module.read_bytes() != original:
        raise ValueError('Changed transport module')
    module.write_bytes(original.replace(EMPTY,b'const packed = '+payload+b';'))
    for name, (_, digest) in PINS.items():
        if sha((site/name).read_bytes()) != digest:
            raise ValueError('Changed catalog while packing: '+name)
    for name in PINS:
        (site/name).unlink()
    return read_packed(site)
