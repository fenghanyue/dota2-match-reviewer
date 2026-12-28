#!/usr/bin/env python3
"""Check offline artwork and ensure the application ships without replay data."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

import runpy

P = Path(__file__).resolve().parent
ROOT = P.parent
ASSETS = ROOT / 'web' / 'assets'
FETCH = runpy.run_path(str(P / 'fetch-assets.py'))

def check_runtime_assets(names, artwork):
    allowed = {'assets/assets/' + name for name in artwork}
    allowed.update({'assets/assets/catalog.json', 'assets/assets/empty.svg', 'assets/landscape.webp'})
    for name in names:
        if not name.startswith('assets/') or name.endswith('/') or name in allowed:
            continue
        path = Path(name)
        if path.parent != Path('assets') or path.suffix not in {'.html', '.css', '.js'}:
            raise ValueError(f'Unexpected APK asset (replays must stay outside the app): {name}')

def check_item_coverage(catalog):
    lock = json.loads((P / 'items-coverage-7.42.json').read_text())
    items = catalog['items']
    tiers = lock['neutralTiers']
    neutral = {key for tier in tiers.values() for key in tier}
    enchants = set(lock['enchantments'])
    excluded = set(lock['excludedUnnamedInternalKeys'])
    if lock['valveItemListSha256'] != catalog['provenance']['metadata']['itemlist']['sha256']:
        raise ValueError('Item coverage manifest differs from the pinned Valve item list')
    if set(tiers) != {'1','2','3','4'} or any(len(tier) != 12 for tier in tiers.values()) or len(neutral) != 48:
        raise ValueError('Missing or duplicate neutral artifact in the four 7.42 tiers')
    if enchants != {key for key in items if key.startswith('enhancement_')} or len(enchants) != 27:
        raise ValueError('Missing or duplicate neutral enchantment in the Valve item list')
    if (neutral & enchants or excluded & items.keys() or
            len(items) + len(excluded) != lock['officialCount']):
        raise ValueError('Item catalog does not cover the locked Valve item list')
    without_art = {key for key, entry in items.items() if not entry.get('icon')}
    if without_art != set(lock['withoutPublishedIcon']):
        raise ValueError(f'Unexpected item icons missing: {sorted(without_art)}')
    for key in neutral | enchants:
        if not items.get(key, {}).get('icon'):
            raise ValueError(f'Missing neutral equipment artwork: {key}')
    for key in lock['addedGenericRecipes']:
        if items.get(key, {}).get('icon') != 'assets/catalog/item-recipe.webp':
            raise ValueError(f'Recipe missing the official generic scroll: {key}')
    print(f"{len(items)} item entries; all {len(neutral)} tiered neutral artifacts and "
          f"{len(enchants)} named enchantments have pinned offline icons")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apk', type=Path, help='Verify inside the final APK, not just the staging directory')
    parser.add_argument('--replay', type=Path, help='Check hero, item and ability names against an external test replay')
    opts = parser.parse_args()
    source = (P / 'catalog-7.42.json').read_bytes()
    catalog = json.loads(source)
    icons = json.loads((P / 'icon-lock-7.42.json').read_text())
    legacy = json.loads((P / 'assets-7.42.json').read_text())
    FETCH['check_catalog'](catalog, icons)
    minimap = FETCH['minimap_icons'](catalog)
    tiles = FETCH['map_tiles']()
    check_item_coverage(catalog)
    z = ZipFile(opts.apk) if opts.apk else None
    def read(name):
        if z:
            entry = z.getinfo('assets/assets/' + name)
            if not 0 < entry.file_size <= 4_000_000:
                raise ValueError(f'{name}: unexpected packed size')
            return z.read(entry)
        return (ASSETS / name).read_bytes()
    try:
        if z:
            check_runtime_assets(z.namelist(), icons.keys() | legacy.keys() | minimap.keys() | tiles.keys())
            print('Only viewer files and offline artwork in APK assets')
        if source != read('catalog.json'):
            raise ValueError('Packed icon catalog differs from the pinned metadata snapshot')
        for folder, expected in [('minimap', minimap), ('map742', tiles)]:
            prefix = f'assets/assets/{folder}/'
            packed = ([p.removeprefix('assets/assets/') for p in z.namelist() if p.startswith(prefix) and not p.endswith('/')]
                      if z else [p.relative_to(ASSETS).as_posix() for p in (ASSETS / folder).rglob('*') if p.is_file()])
            if sorted(packed) != sorted(expected):
                raise ValueError(f'Missing, duplicate or unexpected artwork in {folder}')
            for name, body in expected.items():
                if read(name) != body:
                    raise ValueError(f'{name}: mismatched artwork')
            print(f'{len(expected)} images in {folder} verified')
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
