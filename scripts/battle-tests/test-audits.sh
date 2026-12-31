#!/usr/bin/env bash
# Build raw observers separately and verify the published replay ledger schema.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
deps=${CLARITY_DEPS_DIR:-"$work/deps"}
bash parser/desktop-deps.sh "$deps"
classes="$(python3 parser/test_classes.py "$work" "$deps")"

python3 scripts/build-battle-audits.py "$work/all"
python3 scripts/build-battle-audits.py "$work/audit" --audit-only
cmp "$work/all/BattleAuditRegistry.java" "$work/audit/BattleAuditRegistry.java"
javac -proc:none --release 17 -encoding UTF-8 -cp "$classes:$deps/*" \
  -d "$work/classes" @"$work/audit/audits.args"
java -ea -cp "$work/classes:$classes:$deps/*" io.github.fenghanyue.dotareplay.BattleTrioAudit > "$work/header"
head -n 1 docs/battle/full-map/legion-kez-clinkz.tsv | diff -u - "$work/header"
python3 scripts/battle-tests/test-audits.py
