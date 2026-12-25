#!/usr/bin/env python3
"""Verify packed offline art paths, checksums and the bundled replay coverage."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

import runpy

P = Path(__file__).resolve().parent
ROOT = P.parent
ASSETS = ROOT / 'web' / 'assets'
CHECK = runpy.run_path(str(P / 'fetch-assets.py'))['check_catalog']

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apk', type=Path, help='Verify inside the final APK, not just the staging directory')
    parser.add_argument('--replay', type=Path, help='Also check that all hero, item and ability keys have known names')
    opts = parser.parse_args()
    source = (P / 'catalog-7.42.json').read_bytes()
    catalog = json.loads(source)
    icons = json.loads((P / 'icon-lock-7.42.json').read_text())
    legacy = json.loads((P / 'assets-7.42.json').read_text())
    CHECK(catalog, icons)
    z = ZipFile(opts.apk) if opts.apk else None
    def read(name):
        if z:
            entry = z.getinfo('assets/assets/' + name)
            if not 0 < entry.file_size <= 4_000_000:
                raise ValueError(f'{name}: unexpected packed size')
            return z.read(entry)
        return (ASSETS / name).read_bytes()
    try:
        if source != read('catalog.json'):
            raise ValueError('Packed icon catalog differs from the pinned metadata snapshot')
        for filename, (_, _, expected) in icons.items():
            body = read(filename)
            if body[:4]!=b'RIFF' or body[8:12]!=b'WEBP' or sha256(body).hexdigest()!=expected:
                raise ValueError(f'{filename}: invalid or mismatched WebP icon')
        for name in legacy:
            if not read(name).startswith(b'\xff\xd8' if name.endswith('.jpg') else b'\x89PNG\r\n\x1a\n'):
                raise ValueError(f'{name}: missing/invalid legacy image')
        if opts.replay:
            data = json.loads(opts.replay.read_text())
            for kind, section, field in [('hero','heroes','heroNames'), ('item','items','itemKeys'),
                                         ('ability','abilities','skillKeys')]:
                keys = {key for key in data[field] if key}
                rows = catalog[section]
                unknown = {key for key in keys if key not in rows and key not in catalog['aliases'][kind]}
                if unknown:
                    raise ValueError(f'{field}: missing names for {sorted(unknown)}')
                no_icon = sorted(key for key in keys if not rows.get(catalog['aliases'][kind].get(key,key),{}).get('icon'))
                print(f'{field}: {len(keys)} named; {len(no_icon)} use local labeled fallback ({", ".join(no_icon)})')
        print(f'{len(icons)} WebP hashes and {len(legacy)} baseline image formats verified')
    finally:
        if z:
            z.close()

if __name__ == '__main__':
    main()
