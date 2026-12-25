#!/usr/bin/env python3
"""Prepare locally cached Dota artwork for this sample build. No assets in Git."""
import concurrent.futures
import json
import pathlib
import urllib.request

root = pathlib.Path(__file__).resolve().parents[1]
assets = root / 'web' / 'assets'
assets.mkdir(parents=True, exist_ok=True)
manifest = json.loads((root / 'scripts' / 'assets-7.42.json').read_text())

def download(entry):
    file, src = entry
    p = assets / file
    if p.is_file() and p.stat().st_size:
        return
    with urllib.request.urlopen(src, timeout=20) as response:
        image = response.read(4_000_000)
    if not (image.startswith(b'\x89PNG\r\n\x1a\n') if file.endswith('.png') else image.startswith(b'\xff\xd8')):
        raise ValueError(f'{file}: invalid image')
    pending = p.with_suffix('.tmp')
    pending.write_bytes(image)
    pending.replace(p)

with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(download, manifest.items()))
print(f'{len(manifest)} images ready')

