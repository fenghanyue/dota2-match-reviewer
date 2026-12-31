#!/usr/bin/env bash
# AOSP classes from the Robolectric Android 14 runtime jar (not the SDK stub android.jar).
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
android_all=${ANDROID_TEST_RUNTIME_JAR:?Set ANDROID_TEST_RUNTIME_JAR to android-all-14-robolectric-10818077.jar}
# org.robolectric:android-all:14-robolectric-10818077
printf '%s  %s\n' '6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977' "$android_all" | shasum -a 256 -c -
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
# The Android jar includes replacement java.* classes; use only its actual
# Android JSON and preference classes, not the Android VM's java.base.
python3 - "$android_all" "$tmp/test-api.jar" <<'PYZIP'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(sys.argv[2], "w") as out:
    for name in src.namelist():
        if name.startswith(("android/util/Json", "android/util/MalformedJsonException", "android/content/SharedPreferences", "libcore/util/StringPool", "com/android/internal/util/StringPool", "org/json/")) and name.endswith(".class"):
            out.writestr(name, src.read(name))
PYZIP
android_all="$tmp/test-api.jar"
pkg="$root/src/io/github/fenghanyue/dotareplay"
python3 "$root/replay_sources.py" "$tmp" --tests
"${JAVA_HOME:+$JAVA_HOME/bin/}javac" -proc:none "@$tmp/android.args" -cp "$android_all" -d "$tmp" "$pkg/ReplaySource.java" "$pkg/ReplayLibrary.java" "$pkg/ReplayEncoding.java" "$root/test/ReplayLibraryTest.java"
"${JAVA_HOME:+$JAVA_HOME/bin/}java" -cp "$tmp:$android_all" io.github.fenghanyue.dotareplay.ReplayLibraryTest "$@"
