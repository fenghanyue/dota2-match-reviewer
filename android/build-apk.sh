#!/usr/bin/env bash
# Standalone Android SDK build. Requires platform 35, build-tools 35, JDK 21+, Python 3, Node.js 22+, unzip and zip.
set -euo pipefail
here=$(cd -- "$(dirname -- "$0")" && pwd)
if [ "$#" != 2 ]; then
  echo "usage: $0 WEB_DIR OUTPUT_APK" >&2; exit 2
fi
web=$1; output=$2
if [[ $(cd "$web" && pwd -P) == $(cd "$here/../web" && pwd -P) ]]; then
  node "$here/../scripts/build-player.cjs" --if-needed
fi
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
platform=${ANDROID_PLATFORM_JAR:-${sdk:+$sdk/platforms/android-35/android.jar}}
bt=${ANDROID_BUILD_TOOLS:-${sdk:+$sdk/build-tools/35.0.0}}
if [ -z "$platform" ] || [ ! -f "$platform" ] || [ -z "$bt" ] || [ ! -x "$bt/aapt2" ] || [ ! -x "$bt/apksigner" ]; then
  echo "Set ANDROID_HOME or both ANDROID_PLATFORM_JAR and ANDROID_BUILD_TOOLS" >&2; exit 2
fi
for p in "$web/index.html" "$web/replay.html" "$web/library.html" "$web/common.js" "$web/common.css" "$web/landscape.webp" "$web/assets/catalog.json"; do
  [ -s "$p" ] || { echo "missing input: $p" >&2; exit 2; }
done
sdkjava="${JAVA_HOME:+$JAVA_HOME/bin/}javac"
java="${JAVA_HOME:+$JAVA_HOME/bin/}java"
stage=$(mktemp -d "${TMPDIR:-/tmp}/dota-apk.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
min_api=26
# Only stage the viewer and offline artwork. Replays are test inputs or user imports.
art="$stage/assets/assets"
mkdir -p "$art/catalog" "$art/minimap" "$art/map742" "$stage/classes" "$stage/dex"
cp "$web"/*.html "$web"/*.css "$web"/*.js "$web/landscape.webp" "$stage/assets/"
cp "$web/assets/catalog.json" "$web/assets/empty.svg" "$web/assets/"*.jpg "$web/assets/"*.png "$art/"
cp "$web/assets/catalog/"*.webp "$art/catalog/"
cp "$web/assets/minimap/"*.png "$art/minimap/"
cp "$web/assets/map742/"{0..7}-{0..7}.webp "$art/map742/"
"$bt/aapt2" compile --dir "$here/res" -o "$stage/res.zip"
"$bt/aapt2" link -o "$stage/shell.apk" -I "$platform" --manifest "$here/AndroidManifest.xml" \
  --min-sdk-version "$min_api" --target-sdk-version 34 -A "$stage/assets" "$stage/res.zip"
app_src="$here/src/io/github/fenghanyue/dotareplay"
parser="$here/../parser"
bash "$parser/prepare-parser.sh" "${CLARITY_DEPS_DIR:-$stage/deps}" "$stage"
deps=("$stage/parser-deps"/*.jar)
classpath=$(IFS=:; printf '%s' "${deps[*]}")
python3 "$parser/sources.py" "$stage"
python3 "$here/replay_sources.py" "$stage"
sources=("$app_src"/*.java "@$stage/parser.args" "@$stage/android.args")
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
