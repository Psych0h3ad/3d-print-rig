"""Only the five exact JSON inputs are eligible for final Pages packing."""
import gzip
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import catalog_transport as transport

ROOT = Path(__file__).resolve().parents[1]


class CatalogPacking(unittest.TestCase):
    def test_release_sources(self):
        site = ROOT / 'site'
        rows = json.loads((site/'APPROVED_DELIVERY.json').read_bytes())['files']
        sources = {name: site/name for name in [transport.MODULE, 'HEAD_VALIDATION.json']}
        before = sum(n for n, _ in transport.PINS.values())
        self.assertEqual(transport.reservation(sources, rows), before-transport.PACKED_LIMIT)
        for name in set(transport.PINS)-set(sources):
            row = next(r for r in rows if r['path'] == name)
            for change in [{'sha256':'f'*64}, {'bytes':1}, {'url':'https://psych0h3ad.github.io/3d-print-rig/'+name}]:
                with self.assertRaises(ValueError):
                    transport.reservation(sources, [*rows, {**row, **change}])

    def test_exact_roundtrip_and_rejection(self):
        with tempfile.TemporaryDirectory() as folder:
            site = Path(folder)
            module = site/transport.MODULE
            module.parent.mkdir()
            original = (ROOT/'site'/transport.MODULE).read_bytes()
            module.write_bytes(original)
            inputs = {k: (json.dumps([k,'日本語',1.0,-0.0,'quote " and spaces  '])+'\n').encode() for k in transport.PINS}
            pins = {k: (len(v),transport.sha(v)) for k,v in inputs.items()}
            for name,data in inputs.items():
                file = site/name
                file.parent.mkdir(exist_ok=True,parents=True)
                file.write_bytes(data)
            with patch.object(transport,'PINS',pins):
                file.write_bytes(data+b' ')
                with self.assertRaises(ValueError):
                    transport.pack(site)
                file.write_bytes(data)
                with patch.object(transport,'PACKED_LIMIT',1), self.assertRaises(ValueError):
                    transport.pack(site)
                self.assertEqual(module.read_bytes(),original)
                self.assertFalse(list(site.rglob('*.gz')))
                transport.pack(site)
                for name,data in inputs.items():
                    self.assertFalse((site/name).exists())
                    self.assertEqual(gzip.decompress((site/(name+'.gz')).read_bytes()),data)
                with self.assertRaises(ValueError):
                    transport.pack(site)
                built = module.read_bytes()
                module.write_bytes(built+b'// changed')
                with self.assertRaises(ValueError):
                    transport.read_packed(site)
                module.write_bytes(built)
                path = site/(name+'.gz')
                path.write_bytes(path.read_bytes()[:-5])
                with self.assertRaises(ValueError):
                    transport.read_packed(site)


if __name__ == '__main__':
    unittest.main()
