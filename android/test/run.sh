#!/usr/bin/env bash
set -euo pipefail
android=$(cd -- "$(dirname -- "$0")/.." && pwd)
build=$(mktemp -d "${TMPDIR:-/tmp}/dota-replay-test.XXXXXXXX")
trap 'rm -rf "$build"' EXIT
"${JAVA_HOME:+$JAVA_HOME/bin/}javac" -d "$build"  "$android/src/io/github/fenghanyue/dotareplay/ReplaySource.java" "$android/test/ReplaySourceTest.java"
"${JAVA_HOME:+$JAVA_HOME/bin/}java" -cp "$build" io.github.fenghanyue.dotareplay.ReplaySourceTest
