#!/usr/bin/env bash
# Manual branch verification on a disposable Linux runner. Neither the release
# key nor a production package is used. Keep all test fixtures on the runner.
set -euo pipefail
mode=${1:?Expected webview or import}
[[ $mode == webview || $mode == import || $mode =~ ^[0-9]{10}$ ]] || exit 2
: "${RUNNER_TEMP:?}" "${ANDROID_HOME:?}" "${BASELINE_COMMIT:?}"
export JAVA_HOME="${JAVA_HOME_21_X64:?}"
tools=$(find "$ANDROID_HOME/cmdline-tools" -name sdkmanager -type f | sort -V | tail -1)
test -x "$tools"
export PATH="$(dirname "$tools"):$JAVA_HOME/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
work=$(mktemp -d "$RUNNER_TEMP/verify-webview.XXXXXXXX")
export ANDROID_AVD_HOME="$work/avds" ANDROID_SERIAL=emulator-5562
export CLARITY_DEPS_DIR="$work/deps"
mkdir -p "$ANDROID_AVD_HOME" "$work/dem" "$work/old"
cleanup() {
  if (( $? != 0 )); then
    tail -50 "$work/emulator.log" 2>/dev/null || true
  fi
  if [[ -n ${log_pid:-} ]]; then kill "$log_pid" 2>/dev/null || true; fi
  if [[ -n ${emulator_pid:-} ]]; then
    timeout 20 adb emu kill || kill "$emulator_pid" 2>/dev/null || true
    wait "$emulator_pid" || true
  fi
  rm -rf "$work"
}
trap cleanup EXIT
image='system-images;android-34;default;x86_64'
sdkmanager 'platforms;android-35' 'build-tools;35.0.0' "$image"
# Pin Android Emulator 36.2.12 from developer.android.com/studio/emulator_archive.
# 37.3.10 intermittently crashes the host process during software rendering.
curl -fsSL --retry 3 https://dl.google.com/android/repository/emulator-linux_x64-14214601.zip -o "$work/emulator.zip"
echo "55e7ce272dd27413855c81b4629c107a1553d07a2f77fa55a6049fdca22f4221  $work/emulator.zip" | sha256sum -c -
unzip -q "$work/emulator.zip" -d "$work"
export PATH="$work/emulator:$PATH"
echo no | avdmanager create avd --name replay --package "$image"
cat >> "$ANDROID_AVD_HOME/replay.avd/config.ini" <<'CONF'
hw.lcd.width=590
hw.lcd.height=1278
hw.lcd.density=240
hw.gpu.enabled=yes
hw.gpu.mode=host
vm.heapSize=512
CONF
adb start-server
# A virtual display and Mesa keep the software OpenGL driver identical
# between installs. Headless mode silently falls back to host SwiftShader.
export LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe
command -v xvfb-run
xvfb-run -a -s '-screen 0 1280x1600x24' emulator -avd replay -port 5562 -accel on \
  -no-audio -no-boot-anim -no-snapshot -feature -Vulkan -gpu host -memory 3072 -cores 2 \
  -no-metrics >"$work/emulator.log" 2>&1 &
emulator_pid=$!

curl -fsSL --retry 3 "https://github.com/$GITHUB_REPOSITORY/releases/download/v0.1.0/Dota2-Replay-v0.1.0.apk" -o "$work/seed.apk"
git show "$BASELINE_COMMIT:scripts/assets-7.42.json" > "$work/assets.json"
python3 android/ci/seed_sample.py "$work/seed.apk" "$work/assets.json" "$work/dem"
python3 scripts/fetch-assets.py --seed-apk scripts/vendor/dota7.42-verified-icons-seed.zip
old=4c16377b9df244a39c0f4b03a3b753d15123c1de
old_paths=(android parser web)
if [[ $mode =~ ^[0-9]{10}$ ]]; then
  old=13d3fb0411a32e19add21643a75953ef4d528b49
  old_paths+=(scripts/fixtures/battle/{connections,blocks,aim,stances}.json)
fi
git archive "$old" "${old_paths[@]}" | tar -xC "$work/old"
mkdir -p "$work/old/web/assets"
cp -a web/assets/. "$work/old/web/assets/"
export REPLAY_KEYSTORE="$work/check.p12" REPLAY_STORE_PASSWORD_FILE="$work/pw"
openssl rand -hex 24 > "$work/pw"
keytool -genkeypair -keystore "$REPLAY_KEYSTORE" -storepass:file "$work/pw" -alias dota-replay \
  -storetype PKCS12 -keyalg RSA -keysize 2048 -validity 2 -dname CN=LocalTest
bash "$work/old/android/build-apk.sh" "$work/old/web" "$work/old.apk"
if [[ ${BATTLE_BENCHMARK:-off} != baseline ]]; then
  bash android/build-apk.sh web "$work/new.apk"
fi
if [[ $mode =~ ^[0-9]{10}$ ]]; then
  bash android/ci/benchmark_import.sh "$work" "$mode" "$BATTLE_BENCHMARK"
  exit
fi

# Extra public matches expire on Valve's replay servers. Require exact pinned
# digests before using them. The baseline match is mandatory and reproducible.
extra() {
  local server=$1 file=$2
  if curl -fsS --max-filesize 150000000 --max-time 120 --retry 1 \
      "http://replay$server.valve.net/570/$file" -o "$work/sample.part"; then
    mv "$work/sample.part" "$work/dem/$file"
  else
    echo "::notice::Optional archived replay $file unavailable"
  fi
}
extra 447 9168079939_1594545068.dem.bz2
extra 405 9169499873_389066106.dem.bz2
# Two shared matches cover native parsing on Android for all three heroes.
extra 184 9165559999_961408953.dem.bz2
extra 182 9167618065_958376084.dem.bz2
# Exercise the new hero cues in the offline Android 14 player. These
# additional replays need only the current desktop export.
if [[ $mode == webview ]]; then
  extra 184 9169526277_471779447.dem.bz2
  extra 154 9167647966_1811481450.dem.bz2
  extra 190 9169723650_1525087203.dem.bz2
  extra 151 9169469888_11872386.dem.bz2
  extra 189 9166249957_1698505117.dem.bz2
  extra 154 9170099995_1908616169.dem.bz2
  extra 271 9169039960_1851286398.dem.bz2
  extra 202 9166999913_2116158128.dem.bz2
  extra 153 9169591966_1041022396.dem.bz2
  extra 271 9169499895_365403528.dem.bz2
  extra 187 9166249949_1433039915.dem.bz2
  extra 129 9167099869_777737281.dem.bz2
  extra 436 9166249993_968195464.dem.bz2
  extra 381 9166639742_1580330664.dem.bz2
  extra 405 9166828402_1275437947.dem.bz2
  extra 183 9166189874_59494209.dem.bz2
  extra 185 9167119976_285910262.dem.bz2
  extra 186 9166522960_1265477941.dem.bz2
fi
# Use one list for both the desktop export and the emulator pass.
current_only() {
  case "$1" in
    9169469888|9169526277|9167647966|9169723650|9166249957|9170099995|9169039960) return 0 ;;
    9166999913|9169591966|9169499895|9166249949|9167099869|9166249993) return 0 ;;
    9165559999|9166639742|9167618065|9166828402|9166189874|9167119976|9166522960) return 0 ;;
    *) return 1 ;;
  esac
}
for demo in "$work/dem/"*.dem.bz2; do
  id=$(basename "$demo"); id=${id%%_*}
  python3 scripts/export-battle-samples.py "$work/dem" --id "$id"
  if ! current_only "$id"; then
    CLARITY_DEPS_DIR="$work/desktop" bash "$work/old/parser/export-replay.sh" "$demo" "$work/$id.json"
  fi
  # Compare the APK's native output to the desktop export before indexing.
  # A valid replay can still be missing effects if callbacks run out of order.
  REPLAY_COMPACT=1 CLARITY_DEPS_DIR="$work/desktop" bash parser/export-replay.sh "$demo" "$work/$id.new.json"
done
test -s "$work/9165034472.json"
kill -0 "$emulator_pid"
timeout 240 adb wait-for-device
for ((i=0; i<120; ++i)); do
  if [[ $(adb shell getprop sys.boot_completed | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
[[ $(adb shell getprop sys.boot_completed | tr -d '\r') == 1 ]]
adb shell dumpsys SurfaceFlinger | sed -n '/GLES:/p'
adb shell dumpsys webviewupdate | sed -n '1,10p'
adb logcat -T 1 -s ReplayTest:I AndroidRuntime:E libc:F &
log_pid=$!
exercise() {
  local variant=$1 demo id input build desktop digest
  local options=()
  if [[ $variant == old ]]; then options=(--legacy); fi
  adb install --no-incremental --no-streaming -r "$work/$variant.apk"
  for demo in "$work/dem/"*.dem.bz2; do
    id=$(basename "$demo"); id=${id%%_*}
    case "$id" in
      9166249949) export BATTLE_START_SECONDS=52 ;;
      9167099869) export BATTLE_START_SECONDS=1054 ;;
      9166249993) export BATTLE_START_SECONDS=1671 ;;
      9165559999) export BATTLE_START_SECONDS=519.8 ;;
      9166639742) export BATTLE_START_SECONDS=1433 ;;
      9167618065) export BATTLE_START_SECONDS=2176.5 ;;
      9166828402) export BATTLE_START_SECONDS=2865 ;;
      9166189874) export BATTLE_START_SECONDS=3106.2 ;;
      9167119976) export BATTLE_START_SECONDS=1428 ;;
      9166522960) export BATTLE_START_SECONDS=1425.4 ;;
      9166999913) export BATTLE_START_SECONDS=9 ;;
      9169591966) export BATTLE_START_SECONDS=2037 ;;
      9169499895) export BATTLE_START_SECONDS=2778 ;;
      9169526277) export BATTLE_START_SECONDS=2461 ;;
      9167647966) export BATTLE_START_SECONDS=2155 ;;
      9169723650) export BATTLE_START_SECONDS=1843 ;;
      9169469888) export BATTLE_START_SECONDS=1747 ;;
      9166249957) export BATTLE_START_SECONDS=3610 ;;
      9170099995) export BATTLE_START_SECONDS=1327.8 ;;
      9169039960) export BATTLE_START_SECONDS=695.7 ;;
      9165034472) export BATTLE_START_SECONDS=2476 ;;
      9168079939) export BATTLE_START_SECONDS=1972.1 ;;
      9169499873) export BATTLE_START_SECONDS=2979.5 ;;
    esac
    if [[ $variant == old ]] && current_only "$id"; then continue; fi
    echo "Testing $mode $variant $id"
    if [[ $mode == import && $variant == old ]]; then
      # v0.6.6's native importer supports 7053 and 7054 only. Keep the
      # desktop JSON comparison for the other builds in the WebView job.
      build=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["mapBuild"])' "$work/$id.json")
      if [[ $build != dota_v7053 && $build != dota_v7054 ]]; then
        echo "v0.6.6 raw import unsupported for $build"
        continue
      fi
    fi
    if [[ $variant == old && $(stat -c %s "$work/$id.json") -gt 67108864 ]]; then
      echo "Old JSON exceeds Android's 64 MiB import limit"
      continue
    fi
    desktop="$work/$id.new.json"
    if [[ $variant == old ]]; then desktop="$work/$id.json"; fi
    input=$demo
    if [[ $mode == webview ]]; then input=$desktop; fi
    digest=$(sha256sum < "$desktop")
    BATTLE_EXPECTED_SHA256=${digest%% *} bash android/test/run-battle-device.sh "$input" "${options[@]}"
  done
}
if [[ $mode == import ]]; then export BATTLE_IMPORT_ONLY=true; fi
exercise old
exercise new
if [[ $mode == import ]]; then
  # Confirm cold-start playback of the locally parsed match even after
  # subsequent imports have replaced the active library selection.
  echo 'Opening the original match again after import'
  BATTLE_IMPORT_ONLY=false BATTLE_START_SECONDS=2476 bash android/test/run-battle-device.sh stored:9165034472
fi
