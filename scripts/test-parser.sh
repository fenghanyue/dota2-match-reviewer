#!/usr/bin/env bash
# Run all parser tests or the selected module cases against the actual APK sources.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/../parser" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
deps=${CLARITY_DEPS_DIR:-"$work/deps"}
bash "$here/desktop-deps.sh" "$deps"
classes="$(python3 "$here/test_classes.py" "$work" "$deps")"
if [[ $# == 0 ]]; then
  set -- ReplayReportTest BattleOwnerTest
  for file in "$here/tests/"*Test.java "$here"/../battle/events/*/*Test.java; do set -- "$@" "$(basename "$file" .java)"; done
fi
for name in "$@"; do
  if [[ ! "$name" =~ ^[A-Za-z][A-Za-z0-9]*Test$ ]]; then echo "Invalid test class $name" >&2; exit 2; fi
  java -ea -classpath "$classes:$deps/*" "io.github.fenghanyue.dotareplay.$name"
done
