#!/usr/bin/env bash
# Run only on a disposable Android 10+ emulator. Both APKs must be signed
# with the same local test key. The fixture is embedded only in the test APK.
set -euo pipefail
[[ ${ANDROID_SERIAL:-} =~ ^emulator-[0-9]+$ ]] || { echo "Select a disposable AVD using ANDROID_SERIAL"; exit 2; }
[[ $(adb shell getprop ro.kernel.qemu | tr -d '\r') == 1 ]] || exit 2
: "${REPLAY_KEYSTORE:?Use a temporary local test key}" "${REPLAY_STORE_PASSWORD_FILE:?}"
root=$(cd "$(dirname "$0")/.." && pwd)
pkg="$root/src/io/github/fenghanyue/dotareplay"
fixture=${1:?Supply an exported JSON file or original DEM}
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
bt=${ANDROID_BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
platform=${ANDROID_PLATFORM_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
name=io.github.fenghanyue.dotareplay
mkdir -p "$stage/classes" "$stage/assets" "$stage/dex"
args=()
if [[ $fixture =~ ^stored:([1-9][0-9]{0,18})$ ]]; then
  args=(-e stored "${BASH_REMATCH[1]}")
else
  if [[ -n ${BATTLE_EXPECTED_SHA256:-} ]]; then
    [[ $BATTLE_EXPECTED_SHA256 =~ ^[0-9a-f]{64}$ ]] || { echo 'Invalid BATTLE_EXPECTED_SHA256'; exit 2; }
    args=(-e sha256 "$BATTLE_EXPECTED_SHA256")
  fi
  cp "$fixture" "$stage/assets/fixture.dat"
fi
driver=BattleDevice
if [[ -n ${BATTLE_CAMERA:-} ]]; then
  [[ $fixture =~ ^stored:[1-9][0-9]{9}$ && $BATTLE_CAMERA =~ ^[123],[0-9]{1,5},[0-9]{1,5}$ ]] || exit 2
  driver=CameraDevice
  args+=(-e camera "$BATTLE_CAMERA")
  cp "$root/test/camera/sweep.js" "$stage/assets/"
else
  node "$root/test/device/build.cjs" "$stage/assets"
fi
cat >"$stage/AndroidManifest.xml" <<XML
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$name.check">
  <application android:testOnly="true"/>
  <instrumentation android:name="$name.$driver" android:targetPackage="$name"/>
</manifest>
XML
"$bt/aapt2" link -I "$platform" --manifest "$stage/AndroidManifest.xml" -A "$stage/assets" \
  --min-sdk-version 29 --target-sdk-version 34 -0 dat -o "$stage/check.apk"
if [[ $driver == CameraDevice ]]; then
  javac -proc:none --release 17 -cp "$platform" -d "$stage/classes" "$root/test/camera/CameraDevice.java"
else
  python3 "$root/replay_sources.py" "$stage"
  javac -proc:none --release 17 "@$stage/android.args" -cp "$platform" -d "$stage/classes" "$pkg"/{ReplaySource,ReplayLibrary,ReplayEncoding}.java "$root/test/BattleDevice.java"
fi
"$bt/d8" "$stage/classes/io/github/fenghanyue/dotareplay/$driver.class" --lib "$platform" --min-api 29 --output "$stage/dex"
(cd "$stage/dex" && zip -q -0 "$stage/check.apk" classes.dex)
"$bt/zipalign" -f 4 "$stage/check.apk" "$stage/aligned.apk"
"$bt/apksigner" sign --ks "$REPLAY_KEYSTORE" --ks-key-alias "${REPLAY_KEY_ALIAS:-dota-replay}" \
 --ks-pass "file:$REPLAY_STORE_PASSWORD_FILE" --out "$stage/test.apk" "$stage/aligned.apk"
adb install --no-streaming --no-incremental -r -t "$stage/test.apk"
raw=true
if [[ "$fixture" == *.json ]]; then raw=false; fi
legacy=false
if [[ "${2:-}" == --legacy ]]; then legacy=true; fi
seconds=${BATTLE_START_SECONDS:-2476}
[[ $seconds =~ ^[0-9]+([.][0-9]+)?$ ]] || { echo 'Invalid BATTLE_START_SECONDS'; exit 2; }
adb shell am instrument -w -e importOnly "${BATTLE_IMPORT_ONLY:-false}" -e seconds "$seconds" "${args[@]}" -e raw "$raw" -e legacy "$legacy" "$name.check/$name.$driver" | tee "$stage/device.log"
adb logcat -d -s ReplayTest:I | tail -30
if ! grep -q 'result=PASS' "$stage/device.log"; then
  # The instrumentation process can exit before returning its result bundle.
  adb logcat -d -b crash -t 80
  adb logcat -d -s AndroidRuntime:E chromium:E ActivityManager:W | tail -50
  exit 1
fi
