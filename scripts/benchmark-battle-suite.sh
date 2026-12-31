#!/usr/bin/env bash
# Same viewport, clock, camera and cold page for each build. Write every
# sample immediately so partial results can be distinguished from three runs.
set -euo pipefail
old=${1:?baseline directory}
data=${2:?baseline compact JSON directory}
out=${3:?empty report directory}
new=${4:-$old}
after=${5:-$data}
if (($# == 3)); then export BATTLE_SINGLE=1
elif (($# == 5)); then export BATTLE_SINGLE=0
else echo "usage: $0 BASE BASE_JSON OUT [HEAD HEAD_JSON]" >&2; exit 2; fi
mkdir -p "$out"
export BATTLE_RAW="$out/rounds.jsonl"
[[ ! -e $BATTLE_RAW ]] || { echo "$BATTLE_RAW already exists" >&2; exit 2; }
while read -r id at x y; do
  for zoom in 2 4 8; do
    for all in 0 1; do
      echo "match=$id time=$at zoom=$zoom all=$all"
      BATTLE_ALL=$all BATTLE_ZOOM=$zoom node "$(dirname "$0")/benchmark-battle.cjs" \
        "$old/web" "$data/$id.json" "$new/web" "$after/$id.json" 3 "$at" "$x" "$y" \
        > "$out/$id-$zoom-$all.json"
    done
  done
done <<'SCENES'
9165034472 1843.7 14282 18125
9165559999 2361.867 10048 19213
9167618065 2174.867 18830 22110
9169723650 2360.334 21664 20816
9169499873 2979.5 10390 12608
SCENES
