#!/usr/bin/env bash
# Standalone Android SDK build. Requires platform 35, build-tools 35, JDK 21+, Python 3, unzip and zip.
set -euo pipefail
here=$(cd -- "$(dirname -- "$0")" && pwd)
if [ "$#" != 4 ]; then
  echo "usage: $0 WEB_DIR DATA_DIR ORIGINAL_DEM_BZ2 OUTPUT_APK" >&2; exit 2
fi
web=$1; data=$2; sample=$3; output=$4
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
platform=${ANDROID_PLATFORM_JAR:-${sdk:+$sdk/platforms/android-35/android.jar}}
bt=${ANDROID_BUILD_TOOLS:-${sdk:+$sdk/build-tools/35.0.0}}
if [ -z "$platform" ] || [ ! -f "$platform" ] || [ -z "$bt" ] || [ ! -x "$bt/aapt2" ] || [ ! -x "$bt/apksigner" ]; then
  echo "Set ANDROID_HOME or both ANDROID_PLATFORM_JAR and ANDROID_BUILD_TOOLS" >&2; exit 2
fi
for p in "$web/index.html" "$web/replay.html" "$web/library.html" "$web/common.js" "$web/common.css" "$web/landscape.webp" "$data/replay.json" "$sample"; do
  [ -s "$p" ] || { echo "missing input: $p" >&2; exit 2; }
done
sdkjava="${JAVA_HOME:+$JAVA_HOME/bin/}javac"
java="${JAVA_HOME:+$JAVA_HOME/bin/}java"
stage=$(mktemp -d "${TMPDIR:-/tmp}/dota-apk.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
min_api=26
mkdir -p "$stage/assets/data" "$stage/assets/raw" "$stage/classes" "$stage/dex"
cp -R "$web/." "$stage/assets/"
# Opening the library should not parse a whole match. Keep participant IDs
# out of the bundled JSON. Local imports retain IDs for device-only matching.
python3 - "$data/replay.json" "$stage/assets/data" <<'PY'
import json, pathlib, sys
source, dest = map(pathlib.Path, sys.argv[1:])
data = json.loads(source.read_bytes())
data.pop("steamIds", None)
card = {k: data[k] for k in ("id", "duration", "winner", "scores", "heroNames",
        "teams", "kda", "teamTags", "leagueId") if k in data}
if "kda" not in card:
    card["kda"] = [p[1:4] if p else None for p in data.get("summary", [])]
for name, obj in [("sample-card", card), ("replay", data)]:
    with (dest / (name + ".json")).open("w", encoding="utf-8") as out:
        json.dump(obj, out, separators=(",", ":"), ensure_ascii=False)
PY
[ ! -f "$data/summary.json" ] || cp "$data/summary.json" "$stage/assets/data/summary.json"
cp "$sample" "$stage/assets/raw/9165034472_787299860.dem.bz2"
"$bt/aapt2" compile --dir "$here/res" -o "$stage/res.zip"
"$bt/aapt2" link -o "$stage/shell.apk" -I "$platform" --manifest "$here/AndroidManifest.xml" \
  --min-sdk-version "$min_api" --target-sdk-version 34 -A "$stage/assets" -0 bz2 "$stage/res.zip"
app_src="$here/src/io/github/fenghanyue/dotareplay"
parser="$here/../parser"
bash "$parser/prepare-parser.sh" "${CLARITY_DEPS_DIR:-$stage/deps}" "$stage"
deps=("$stage/parser-deps"/*.jar)
classpath=$(IFS=:; printf '%s' "${deps[*]}")
sources=("$app_src"/*.java "$parser/ReplayExport.java")
while IFS= read -r -d '' src; do sources+=("$src"); done < <(find "$parser/android-shims" -type f -name '*.java' -print0)
"$sdkjava" -proc:none -encoding UTF-8 --release 17 -classpath "$platform:$classpath" -d "$stage/classes" "${sources[@]}"
(cd "$stage/classes" && zip -q -r "$stage/classes.jar" .)
"$java" -cp "$stage/parser-d8.jar" com.android.tools.r8.D8 "$stage/classes.jar" "${deps[@]}" \
  --lib "$platform" --min-api "$min_api" --output "$stage/dex"
(cd "$stage/dex" && zip -q -0 "$stage/shell.apk" ./*.dex)
(cd "$stage/parser-resources" && zip -q -r "$stage/shell.apk" META-INF)
(cd "$stage/parser-jni" && zip -q -0 -r "$stage/shell.apk" lib)
"$bt/zipalign" -P 16 -f 4 "$stage/shell.apk" "$stage/aligned.apk"
mkdir -p "$(dirname "$output")"
if [ -n "${REPLAY_KEYSTORE:-}" ]; then
  : "${REPLAY_STORE_PASSWORD_FILE:?Set REPLAY_STORE_PASSWORD_FILE}"
  "$bt/apksigner" sign --ks "$REPLAY_KEYSTORE" --ks-key-alias "${REPLAY_KEY_ALIAS:-dota-replay}" \
    --ks-pass "file:$REPLAY_STORE_PASSWORD_FILE" --v1-signing-enabled false \
    --v2-signing-enabled true --v3-signing-enabled true --out "$output" "$stage/aligned.apk"
  "$bt/apksigner" verify --verbose --print-certs "$output"
else
  cp "$stage/aligned.apk" "$output"
  echo "Unsigned build. Set REPLAY_KEYSTORE and REPLAY_STORE_PASSWORD_FILE for a signed APK."
fi
"$bt/zipalign" -c -P 16 4 "$output"
