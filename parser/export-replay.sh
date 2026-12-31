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
while read -r rel checksum; do
  name=${rel##*/}
  if [[ ! -f "$deps/$name" ]]; then
    curl --fail --location --silent --show-error --retry 2 \
       "https://repo.maven.apache.org/maven2/$rel" -o "$deps/$name.partial"
    mv "$deps/$name.partial" "$deps/$name"
  fi
  printf '%s  %s\n' "$checksum" "$deps/$name" | shasum -a 256 -c - >/dev/null
done <<'DEPS'
com/skadistats/clarity/5.1.0/clarity-5.1.0.jar afcc882236e7b7edb0311c1ce7cf30b522f464aed37399b3905fbf93ca427b81
com/skadistats/clarity-protobuf/7.2/clarity-protobuf-7.2.jar 1ca2191a9df2e4dc68135eb01e6fd915de770b110479d8e015b6a808a9d42c1a
it/unimi/dsi/fastutil-core/8.5.12/fastutil-core-8.5.12.jar f31c20f5b06312f3d5e06e6160a32e274d819aa6cebf27528b26b6b5c0c1df19
org/slf4j/slf4j-api/2.0.17/slf4j-api-2.0.17.jar 7b751d952061954d5abfed7181c1f645d336091b679891591d63329c622eb832
org/xerial/snappy/snappy-java/1.1.10.7/snappy-java-1.1.10.7.jar 4c766cb3f855415ee734b2392949a0b6f12a60879334a74518deaf6270d32e36
DEPS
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
  "$java_bin" -ea -cp "$work/classes:$deps/*" io.github.fenghanyue.dotareplay.ReplayReportTest
fi
options=()
if [[ -n "${REPLAY_PROFILE:-}" ]]; then options+=("-Dreplay.profile=$REPLAY_PROFILE"); fi
if [[ "${REPLAY_COMPACT:-0}" == 1 ]]; then options+=(-Dreplay.compact=true); fi
if [[ -n "${REPLAY_DISABLE_RULES:-}" ]]; then options+=("-Dreplay.disableRules=$REPLAY_DISABLE_RULES"); fi
"$java_bin" -Xmx1g -Djava.io.tmpdir="$work" "${options[@]}" -cp "$work/classes:$deps/*" \
  io.github.fenghanyue.dotareplay.ReplayExport "$demo" "$output"
