#!/usr/bin/env python3
"""Read Android's single version source; preserve monotonic, immutable releases."""
import argparse
from dataclasses import dataclass
import re
import subprocess
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

NS = "{http://schemas.android.com/apk/res/android}"
MANIFEST = "android/AndroidManifest.xml"
STABLE = re.compile(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\Z")

@dataclass(frozen=True)
class Version:
    name: str
    code: int
    semver: tuple

    @property
    def tag(self):
        return "v" + self.name

def parse(manifest):
    root = ET.fromstring(manifest)
    name = root.attrib.get(NS + "versionName", "")
    code = root.attrib.get(NS + "versionCode", "")
    match = STABLE.fullmatch(name)
    if not match or not re.fullmatch(r"[1-9][0-9]*", code) or int(code) > 2100000000:
        raise ValueError("AndroidManifest versionName must be X.Y.Z and versionCode a positive Android integer")
    return Version(name, int(code), tuple(map(int, match.groups())))

def read_released():
    tags = subprocess.check_output(["git", "tag", "--list", "v*"], text=True).splitlines()
    for tag in tags:
        if not STABLE.fullmatch(tag[1:]):
            continue
        ref = "refs/tags/" + tag + ":" + MANIFEST
        obj = subprocess.run(["git", "show", ref], capture_output=True, text=True)
        if obj.returncode:
            raise ValueError(f"Cannot read the Android manifest from stable tag {tag}. Refusing release.")
        version = parse(obj.stdout)
        if version.tag != tag:
            raise ValueError(f"Stable tag {tag} does not match the manifest version {version.tag}")
        yield version

def decision(current, releases):
    releases = list(releases)
    if not releases:
        raise ValueError("No Android release tags found; checkout all tags and publish baseline v0.1.0 first")
    previous = max(releases, key=lambda v: v.semver)
    highest_code = max(v.code for v in releases)
    for old in releases:
        if current.tag == old.tag:
            if current.code != old.code:
                raise ValueError(f"{current.tag} already exists with a different versionCode")
            return False, f"{current.tag} already exists; verified build only"
    if current.semver <= previous.semver or current.code <= highest_code:
        raise ValueError(f"New release needs BOTH versionName > {previous.name} and versionCode > {highest_code}")
    return True, f"{current.tag} with versionCode {current.code} advances both version fields"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--github-output", type=Path)
    args = parser.parse_args()
    current = parse(Path(MANIFEST).read_text())
    allowed, message = decision(current, read_released())
    print(message)
    values = {"name":current.name,"code":current.code,"tag":current.tag,"eligible":str(allowed).lower()}
    if args.github_output:
        with args.github_output.open("a",encoding="utf-8") as out:
            for key,value in values.items():
                print(f"{key}={value}",file=out)
    if not allowed:
        print("No release will be published.")

if __name__ == "__main__":
    try:
        main()
    except (ValueError,ET.ParseError,OSError) as error:
        sys.exit(str(error))

