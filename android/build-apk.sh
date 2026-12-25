#!/usr/bin/env bash
# Standalone Android SDK build. Requires platform 35, build-tools 35, JDK 17+, unzip and zip.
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
for p in "$web/index.html" "$web/replay.html" "$data/replay.json" "$sample"; do
  [ -s "$p" ] || { echo "missing input: $p" >&2; exit 2; }
done
sdkjava=javac
[ -z "${JAVA_HOME:-}" ] || sdkjava="$JAVA_HOME/bin/javac"
stage=$(mktemp -d "${TMPDIR:-/tmp}/dota-apk.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/assets/data" "$stage/assets/raw" "$stage/classes" "$stage/dex"
cp -R "$web/." "$stage/assets/"
cp "$data/replay.json" "$stage/assets/data/replay.json"
[ ! -f "$data/summary.json" ] || cp "$data/summary.json" "$stage/assets/data/summary.json"
cp "$sample" "$stage/assets/raw/9165034472_787299860.dem.bz2"
"$bt/aapt2" compile --dir "$here/res" -o "$stage/res.zip"
"$bt/aapt2" link -o "$stage/shell.apk" -I "$platform" --manifest "$here/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 34 -A "$stage/assets" -0 bz2 "$stage/res.zip"
app_src="$here/src/io/github/fenghanyue/dotareplay/MainActivity.java"
"$sdkjava" -encoding UTF-8 --release 8 -classpath "$platform" -d "$stage/classes" "$app_src"
(cd "$stage/classes" && zip -q -r "$stage/classes.jar" .)
"$bt/d8" "$stage/classes.jar" --lib "$platform" --min-api 24 --output "$stage/dex"
(cd "$stage/dex" && zip -q -0 "$stage/shell.apk" ./*.dex)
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
