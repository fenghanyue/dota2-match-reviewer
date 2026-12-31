#!/usr/bin/env bash
# Exercise the complete #78 installation through the same keyed dispatcher as the APK.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
deps=${CLARITY_DEPS_DIR:-"$work/deps"}
bash parser/desktop-deps.sh "$deps"
classes=$(python3 parser/test_classes.py "$work" "$deps")
javac -proc:none --release 17 -encoding UTF-8 -classpath "$classes:$deps/*" \
  -d "$work" scripts/battle-tests/ParserRouteAudit.java
java -ea -cp "$work:$classes:$deps/*" io.github.fenghanyue.dotareplay.ParserRouteAudit \
  docs/battle/issue-78/sources.tsv
