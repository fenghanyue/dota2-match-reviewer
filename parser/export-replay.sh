#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 2 ]]; then
  printf '%s\n' 'Usage: export-replay.sh INPUT.dem[.bz2|.zst] OUTPUT.json' >&2
  exit 2
fi
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
input="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
output="$2"
java_bin=${JAVA_HOME:+$JAVA_HOME/bin/}java
javac_bin=${JAVA_HOME:+$JAVA_HOME/bin/}javac
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
deps=${CLARITY_DEPS_DIR:-"$work/deps"}
mkdir -p "$deps" "$work/classes"
bash "$here/desktop-deps.sh" "$deps"
magic=$(od -An -tx1 -N8 "$input" | tr -d ' \n')
case "$magic" in
  504244454d533200*) demo=$input ;;
  28b52ffd*) zstd -dq -o "$work/demo.dem" -- "$input"; demo="$work/demo.dem" ;;
  425a68*) bzip2 -dc "$input" >"$work/demo.dem"; demo="$work/demo.dem" ;;
  *) echo "Unrecognized replay magic: $magic" >&2; exit 2 ;;
esac
sources=("@$work/parser.args")
opts=()
if [[ "${REPLAY_VERIFY_REPORT:-0}" == 1 ]]; then opts+=(--tests); fi
python3 "$here/sources.py" "$work" "${opts[@]}"
"$javac_bin" -proc:none -cp "$deps/*" -d "$work/classes" "${sources[@]}"
if [[ "${REPLAY_VERIFY_REPORT:-0}" == 1 ]]; then
  for case in "$here/ReplayReportTest.java" "$work/BattleOwnerTest.java" "$here/tests/"*Test.java "$here"/../battle/events/*/*Test.java; do
    "$java_bin" -ea -cp "$work/classes:$deps/*" "io.github.fenghanyue.dotareplay.$(basename "$case" .java)"
  done
fi
options=()
if [[ -n "${REPLAY_PROFILE:-}" ]]; then options+=("-Dreplay.profile=$REPLAY_PROFILE"); fi
if [[ "${REPLAY_COMPACT:-0}" == 1 ]]; then options+=(-Dreplay.compact=true); fi
if [[ -n "${REPLAY_DISABLE_RULES:-}" ]]; then options+=("-Dreplay.disableRules=$REPLAY_DISABLE_RULES"); fi
"$java_bin" -Xmx1g -Djava.io.tmpdir="$work" "${options[@]}" -cp "$work/classes:$deps/*" \
  io.github.fenghanyue.dotareplay.ReplayExport "$demo" "$output"
