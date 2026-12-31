#!/usr/bin/env bash
# Run all parser tests or the selected module cases against the actual APK sources.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/../parser" && pwd)"
deps=${CLARITY_DEPS_DIR:?Prepare the pinned Clarity jars with parser/export-replay.sh}
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
python3 "$here/sources.py" "$work" --tests
javac -proc:none --release 17 -encoding UTF-8 -classpath "$deps/*" -d "$work" "@$work/parser.args"
if [[ $# == 0 ]]; then
  set -- ReplayReportTest
  for file in "$here/tests/"*Test.java; do set -- "$@" "$(basename "$file" .java)"; done
fi
for name in "$@"; do
  if [[ ! "$name" =~ ^[A-Za-z][A-Za-z0-9]*Test$ ]]; then echo "Invalid test class $name" >&2; exit 2; fi
  java -ea -classpath "$work:$deps/*" "io.github.fenghanyue.dotareplay.$name"
done
