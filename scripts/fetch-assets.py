#!/usr/bin/env python3
"""Prepare and verify offline Dota artwork."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import sys
import time
import urllib.request
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / 'scripts'
ASSETS = ROOT / 'web' / 'assets'
BASE = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/'
MAX_INPUT_BYTES = 4_000_000
LOCK_PATH = SCRIPTS / 'icon-lock-7.42.json'
CATALOG_PATH = SCRIPTS / 'catalog-7.42.json'
MINIMAP_PATH = SCRIPTS / 'vendor' / 'dota7.42-minimap-icons.zip'
MINIMAP_SHA256 = 'aea1a256301cb1d3be06ec6c0947730d831f544c40e1811dd38e64fecfaea50a'
MAP_PATH = SCRIPTS / 'vendor' / 'dota7.42-map-8k.zip'
MAP_SHA256 = '18354c89f13b2b1eb73ce9344be27bc7ed07f192dbea9bf57a433fe1cc1cd124'
PNG = b'\x89PNG\r\n\x1a\n'

def checksum(data):
    return hashlib.sha256(data).hexdigest()

def minimap_icons(catalog):
    # This snapshot contains the original transparent PNGs, keyed by the
    # canonical names already validated in check_catalog. No WebP conversion.
    raw = MINIMAP_PATH.read_bytes()
    if checksum(raw) != MINIMAP_SHA256:
        raise ValueError('Minimap icon snapshot checksum mismatch')
    names = sorted(key + '.png' for key in catalog['heroes'])
    with ZipFile(BytesIO(raw)) as bundle:
        if sorted(bundle.namelist()) != names:
            raise ValueError('Minimap icons must match the hero catalog exactly')
        return {'minimap/' + name: bundle.read(name) for name in names}

def map_tiles():
    raw = MAP_PATH.read_bytes()
    if checksum(raw) != MAP_SHA256:
        raise ValueError('Map tile snapshot checksum mismatch')
    names = [f'{row}-{col}.webp' for row in range(8) for col in range(8)]
    with ZipFile(BytesIO(raw)) as bundle:
        if sorted(bundle.namelist()) != names:
            raise ValueError('Expected the complete 8 × 8 map tile grid')
        return {'map742/' + name: bundle.read(name) for name in names}

def atomic_write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + '.tmp')
    temp.write_bytes(data)
    temp.replace(path)

def get_url(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=18) as response:
                raw = response.read(MAX_INPUT_BYTES + 1)
            if not raw or len(raw) > MAX_INPUT_BYTES:
                raise ValueError('Invalid upstream image size')
            return raw
        except OSError:
            if attempt == 2:
                raise
            time.sleep(attempt + 1)

def pinned_png(source, expected):
    primary = BASE + source
    alternate = primary.replace('cdn.cloudflare.steamstatic.com', 'cdn.akamai.steamstatic.com', 1)
    # A CDN edge can serve stale bytes for the unversioned path. Try an
    # explicitly version-keyed request and the other official Valve edge,
    # without accepting a different source digest.
    candidates = (primary, primary + '?sha=' + expected,
                  alternate + '?sha=' + expected, alternate)
    for url in candidates:
        try:
            raw = get_url(url)
        except (OSError, ValueError):
            continue
        if checksum(raw) == expected:
            return raw
    raise ValueError(f'{source}: no official CDN edge returned the pinned Valve image.')


def valid_seed(path, expected, limit=MAX_INPUT_BYTES):
    if path.is_file() and 0 < path.stat().st_size <= limit:
        data = path.read_bytes()
        if checksum(data) == expected:
            return data
    return None

def asset_data_from_zip(bundle, member, expected):
    if bundle is None:
        return None
    try:
        info = bundle.getinfo(member)
    except KeyError:
        return None
    if not 0 < info.file_size <= MAX_INPUT_BYTES:
        return None
    data = bundle.read(info)
    return data if checksum(data) == expected else None

def optimize(raw, category):
    from PIL import Image, __version__, features
    if __version__ != '11.3.0' or features.version('webp') != '1.5.0':
        raise RuntimeError('Rebuilding icons needs Pillow 11.3.0 (WebP 1.5.0). See README.')
    if not raw.startswith(PNG):
        raise ValueError('Icon source is not PNG')
    with Image.open(BytesIO(raw)) as source:
        if source.width <= 0 or source.height <= 0 or source.width * source.height > 2_000_000:
            raise ValueError('Icon resolution exceeds expected bound')
        image = source.convert('RGBA')
        image.thumbnail({'heroes': (192, 112), 'items': (96, 72), 'abilities': (96, 96)}[category],
                        Image.Resampling.LANCZOS)
        out = BytesIO()
        image.save(out, 'WEBP', quality=86, method=6, exact=True)
        return out.getvalue()

def rebuild(output, row, cache, bundle):
    source, source_sha, final_sha = row
    category, name = source.split('/')
    path = ASSETS / output
    if valid_seed(path, final_sha) is not None:
        return 'local'
    packed = asset_data_from_zip(bundle, 'assets/assets/' + output, final_sha)
    if packed is not None:
        atomic_write(path, packed)
        return 'baseline'

    legacy = {'heroes': 'hero', 'items': 'item', 'abilities': 'spell'}[category] + '-' + name
    raw = valid_seed(ASSETS / legacy, source_sha)
    cache_path = cache / (source_sha + '.png')
    if raw is None:
        raw = valid_seed(cache_path, source_sha)
    status = 'cached'
    if raw is None:
        raw = pinned_png(source, source_sha)
        atomic_write(cache_path, raw)
        status = 'downloaded'
    converted = optimize(raw, category)
    if checksum(converted) != final_sha:
        raise ValueError(f'{source}: optimized image differs from the pin; check Pillow/WebP version')
    atomic_write(path, converted)
    return status

def check_catalog(catalog, icons):
    known = set()
    for kind, plural in [('hero', 'heroes'), ('item', 'items'), ('ability', 'abilities')]:
        entries = catalog[plural]
        for key, row in entries.items():
            if not re.fullmatch('[a-z0-9_]+', key) or not row.get('name'):
                raise ValueError(f'Bad catalog {kind} key: {key!r}')
            icon = row.get('icon')
            if icon is not None:
                if not icon.startswith('assets/') or icon[7:] not in icons:
                    raise ValueError(f'{kind}/{key}: non-pinned icon')
                known.add(icon[7:])
        for alias, target in catalog['aliases'][kind].items():
            if target not in entries or alias in entries:
                raise ValueError(f'{kind}/{alias}: invalid alias target {target}')
    if known != set(icons):
        raise ValueError('Unreferenced icon lock entries')
    for output, row in icons.items():
        if not re.fullmatch(r'catalog/(?:hero|item|spell)-[a-z0-9_]+\.webp', output):
            raise ValueError(f'Illegal output image path: {output}')
        src, original_sha, webp_sha = row
        if not re.fullmatch(r'(?:heroes|items|abilities)/[a-z0-9_]+\.png', src):
            raise ValueError(f'Illegal upstream image route: {src}')
        if not all(re.fullmatch('[0-9a-f]{64}', h) for h in [original_sha, webp_sha]):
            raise ValueError(f'Illegal digest for {output}')

def get_legacy(entry):
    # Preserve the baseline file names for the old UI paths and external tools.
    filename, url = entry
    if not re.fullmatch(r'[a-z0-9_-]+\.(?:png|jpg)', filename):
        raise ValueError(f'Illegal legacy asset filename: {filename}')
    magic = PNG if filename.endswith('.png') else b'\xff\xd8'
    path = ASSETS / filename
    if path.is_file() and path.stat().st_size <= MAX_INPUT_BYTES:
        with path.open('rb') as f:
            if f.read(len(magic)) == magic:
                return
    data = get_url(url)
    if not data.startswith(magic):
        raise ValueError(f'Legacy asset has wrong image format: {filename}')
    atomic_write(path, data)

def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--seed-apk', type=Path, help='Reuse verified WebP bytes from a previous APK or build artwork ZIP')
    cli.add_argument('--cache', type=Path, default=ROOT / '.dota-asset-cache', help='Original image cache')
    cli.add_argument('--workers', type=int, default=12)
    args = cli.parse_args()
    cache = args.cache.resolve()
    if cache.is_relative_to(ASSETS.resolve()):
        cli.error('Keep the original image cache outside web/assets')
    catalog_raw = CATALOG_PATH.read_bytes()
    catalog = json.loads(catalog_raw)
    icons = json.loads(LOCK_PATH.read_text())
    check_catalog(catalog, icons)
    minimap = minimap_icons(catalog)
    tiles = map_tiles()

    seed = ZipFile(args.seed_apk) if args.seed_apk else None
    counts = {}
    try:
        with ThreadPoolExecutor(max_workers=max(1, min(args.workers, 16))) as pool:
            jobs = {pool.submit(rebuild, output, row, cache, seed): output for output, row in icons.items()}
            for future, key in jobs.items():
                try:
                    status = future.result()
                except Exception as e:
                    raise RuntimeError(f'{key}: {e}') from e
                counts[status] = counts.get(status, 0) + 1
        legacy = json.loads((SCRIPTS / 'assets-7.42.json').read_text())
        with ThreadPoolExecutor(max_workers=max(1, min(args.workers, 16))) as pool:
            list(pool.map(get_legacy, sorted(legacy.items())))
        for name, raw in (minimap | tiles).items():
            atomic_write(ASSETS / name, raw)
        atomic_write(ASSETS / 'catalog.json', catalog_raw)
    finally:
        if seed:
            seed.close()
    print(f'{len(icons)} verified offline icons ready: {counts}; {len(legacy)} baseline artwork files ready')
    print(f'{len(minimap)} minimap hero icons and {len(tiles)} offline map tiles ready')

if __name__ == '__main__':
    main()
