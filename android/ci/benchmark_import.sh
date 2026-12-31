#!/usr/bin/env bash
# Called only on the disposable API 34 device from test_webview.sh.
# Benchmark the release parser and the branch on the same AVD, alternating
# the order of the two APKs. Only fixture copies and the test app are reset.
set -euo pipefail
work=${1:?}
id=${2:?}
kind=${3:?}
[[ $ANDROID_SERIAL == emulator-5562 && $(adb shell getprop ro.kernel.qemu | tr -d '\r') == 1 ]]
[[ $kind == baseline || $kind == compare || $kind == camera ]]
case "$id" in
  9165034472) server=413 salt=787299860 start=1843.7 focus=14282,18125 ;;
  9165559999) server=184 salt=961408953 start=2361.867 focus=10048,19213 ;;
  9167618065) server=182 salt=958376084 start=2174.867 focus=18830,22110 ;;
  9169723650) server=190 salt=1525087203 start=2360.334 focus=21664,20816 ;;
  9169499873) server=405 salt=389066106 start=2979.5 focus=10390,12608 ;;
  *) exit 2 ;;
esac
file=${id}_${salt}.dem.bz2
demo="$work/dem/$file"
if [[ ! -e $demo ]]; then
  curl -fsS --max-filesize 150000000 --max-time 180 --retry 3 \
    "http://replay$server.valve.net/570/$file" -o "$demo"
fi
python3 scripts/export-battle-samples.py "$work/dem" --id "$id"
REPLAY_COMPACT=1 CLARITY_DEPS_DIR="$work/desktop" bash "$work/old/parser/export-replay.sh" "$demo" "$work/base.json"
digest=$(sha256sum < "$work/base.json")
if [[ $kind != baseline ]]; then
  REPLAY_COMPACT=1 CLARITY_DEPS_DIR="$work/desktop" bash parser/export-replay.sh "$demo" "$work/head.json"
  cmp "$work/base.json" "$work/head.json"
fi
timeout 240 adb wait-for-device
for ((i=0; i<120; ++i)); do
  if [[ $(adb shell getprop sys.boot_completed | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
[[ $(adb shell getprop sys.boot_completed | tr -d '\r') == 1 ]]
adb shell dumpsys webviewupdate | head -10
for round in 1 2 3; do
  versions=(old new)
  if (( round == 2 )); then versions=(new old); fi
  if [[ $kind == baseline ]]; then versions=(old); fi
  for variant in "${versions[@]}"; do
    # Assertions call the corresponding player API (e.g. packSourceToggles
    # on the baseline, ReplayPanels on the branch). Import and playback
    # use the same timing boundaries, sample, device and six-second window.
    driver=android/test/run-battle-device.sh
    if [[ $variant == old ]]; then driver="$work/old/$driver"; fi
    echo "MEASURE id=$id round=$round variant=$variant bytes=$(stat -c %s "$work/$variant.apk")"
    adb install --no-streaming --no-incremental -r "$work/$variant.apk"
    adb shell pm clear io.github.fenghanyue.dotareplay | grep -q Success
    adb logcat -c
    if [[ $kind == camera ]]; then
      # The Android import benchmark is separate. For playback use the
      # byte-identical compact desktop fixture in fresh storage.
      BATTLE_IMPORT_ONLY=true BATTLE_EXPECTED_SHA256=${digest%% *} bash "$driver" "$work/base.json"
      adb logcat -c
      BATTLE_CAMERA="$round,$focus" BATTLE_START_SECONDS=$start bash android/test/run-battle-device.sh "stored:$id"
      continue
    fi
    BATTLE_IMPORT_ONLY=true BATTLE_EXPECTED_SHA256=${digest%% *} bash "$driver" "$demo"
    # Read every point even when native parsing emitted more than 30 messages.
    adb logcat -d -s ReplayTest:I | sed -n '/start DEM\|validate [0-9]\|replay sha256\|published /p'
    adb logcat -c
    BATTLE_START_SECONDS=$start bash "$driver" "stored:$id"
  done
done
