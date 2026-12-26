#!/usr/bin/env bash
# Default: run with the pinned Android 14 runtime jar on the build machine.
# --legacy: fetch and check Android 8 through 13 without changing the SDK.
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

check_library() {
  local runtime=$1 classes=$2 reader=$3
  shift 3
  mkdir -p "$classes"
  # The Android jar includes replacement java.* classes; use only its actual
  # Android JSON and preference classes, not the Android VM's java.base.
  python3 - "$runtime" "$classes/test-api.jar" <<'PYZIP'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(sys.argv[2], "w") as out:
    packages = ("android/util/Json", "android/util/MalformedJsonException", "android/content/SharedPreferences",
                "libcore/internal/StringPool", "libcore/util/StringPool", "com/android/internal/util/StringPool", "org/json/")
    for name in src.namelist():
        if name.startswith(packages) and name.endswith(".class"):
            out.writestr(name, src.read(name))
PYZIP
  local android_all="$classes/test-api.jar"
  if [[ -n "$reader" ]]; then
    # AOSP 8–10 bytecode calls an Android-only char[] overload of
    # System.arraycopy. Recompile the original source on this JVM.
    "${JAVA_HOME:+$JAVA_HOME/bin/}javac" -proc:none -cp "$android_all" -d "$classes" "$reader"
  fi
  local pkg="$root/src/io/github/fenghanyue/dotareplay"
  "${JAVA_HOME:+$JAVA_HOME/bin/}javac" -proc:none -cp "$android_all" -d "$classes" "$pkg/ReplaySource.java" "$pkg/ReplayLibrary.java" "$pkg/ReplayEncoding.java" "$root/test/ReplayLibraryTest.java"
  "${JAVA_HOME:+$JAVA_HOME/bin/}java" -cp "$classes:$android_all" io.github.fenghanyue.dotareplay.ReplayLibraryTest "$@"
}

if [[ ${1:-} != --legacy ]]; then
  android_all=${ANDROID_TEST_RUNTIME_JAR:?Set ANDROID_TEST_RUNTIME_JAR to android-all-14-robolectric-10818077.jar}
  printf '%s  %s\n' '6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977' "$android_all" | shasum -a 256 -c -
  check_library "$android_all" "$tmp/current" "" "$@"
  exit
fi

shift
repo=https://repo.maven.apache.org/maven2/org/robolectric/android-all
base=https://android.googlesource.com/platform/frameworks/base
while read -r version digest tag source_digest; do
  if [[ $version == android-all ]]; then continue; fi
  echo "Testing Android $version"
  name=android-all-$version.jar
  runtime=${ANDROID_TEST_CACHE:-$tmp}/$name
  if [[ ! -f $runtime ]]; then
    runtime="$tmp/runtime.jar"
    curl -fsSL --retry 2 "$repo/$version/$name" -o "$runtime"
  fi
  printf '%s  %s\n' "$digest" "$runtime" | shasum -a 256 -c -
  reader=''
  if [[ $tag != - ]]; then
    reader="$tmp/JsonReader.java"
    curl -fsSL --retry 2 "$base/+/$tag/core/java/android/util/JsonReader.java?format=TEXT" |
      python3 -m base64 -d > "$reader"
    printf '%s  %s\n' "$source_digest" "$reader" | shasum -a 256 -c -
  fi
  check_library "$runtime" "$tmp/$version" "$reader" "$@"
done < "$root/test/legacy-libraries.tsv"
