#!/usr/bin/env python3
"""Recover the reproducible sample and existing approved artwork from the baseline APK."""
from pathlib import Path
import argparse
import hashlib
import json
import re
from zipfile import ZipFile

BASELINE_APK_SHA256 = "a8f005dcc3ea98ee4470a6ed0af1cd5b6e3b893a8022ba0d02424d9fe6ad21d8"
REPLAY_NAME = "9165034472_787299860.dem.bz2"
REPLAY_SHA256 = "3775574e2cdc31baa9f18850941dcf0be62d82ebbb916f3ae3a1ff1455a9af42"

def sha_file(path):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for buffer in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(buffer)
    return digest.hexdigest()

def seed(apk, baseline_manifest, dest):
    if sha_file(apk) != BASELINE_APK_SHA256:
        raise ValueError("Baseline APK SHA-256 does not match; cannot trust its recording or artwork")
    dest.mkdir(parents=True,exist_ok=True)
    original = dest / REPLAY_NAME
    paths = json.loads(Path("scripts/assets-7.42.json").read_text())
    baseline = json.loads(baseline_manifest.read_text())
    asset_dir = Path("web/assets")
    asset_dir.mkdir(parents=True,exist_ok=True)
    count=0
    with ZipFile(apk) as bundle:
        name = "assets/raw/" + REPLAY_NAME
        info = bundle.getinfo(name)
        if info.file_size != 50823006:
            raise ValueError("Unexpected baseline replay size")
        original.write_bytes(bundle.read(info))
        if sha_file(original) != REPLAY_SHA256:
            original.unlink()
            raise ValueError("Original replay bytes from the baseline are not the expected sample")
        for filename, url in paths.items():
            if not re.fullmatch(r"[a-zA-Z0-9_-]+\.(?:png|jpe?g)",filename):
                raise ValueError(f"Unexpected artwork filename: {filename!r}")
            if baseline.get(filename) != url:
                continue
            member = "assets/assets/" + filename
            try:
                info = bundle.getinfo(member)
            except KeyError:
                continue # New assets are downloaded by the existing, checked fetcher.
            if info.file_size > 4_000_000:
                raise ValueError("Artwork file exceeds normal size")
            raw = bundle.read(info)
            magic = b"\x89PNG\r\n\x1a\n" if filename.endswith(".png") else b"\xff\xd8"
            if not raw.startswith(magic):
                raise ValueError(f"Invalid artwork image: {filename}")
            (asset_dir / filename).write_bytes(raw)
            count += 1
    print(f"Verified raw replay: {REPLAY_SHA256}; seeded {count} unchanged artwork files")

if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("apk",type=Path)
    cli.add_argument("baseline_manifest",type=Path)
    cli.add_argument("sample_dir",type=Path)
    a=cli.parse_args()
    seed(a.apk,a.baseline_manifest,a.sample_dir)

