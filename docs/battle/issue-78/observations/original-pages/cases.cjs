// Replay the exact source assertions registered for the main page suite.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../../..');
const {byReplay} = require(path.join(root, 'scripts/battle-tests/trace.cjs'));
const {requests} = require(path.join(root, 'scripts/battle-tests/page/trace.cjs'));
const {digest} = require(path.join(root, 'scripts/battle-tests/inputs.cjs'));
const {sha, subject} = require(path.join(root, 'scripts/battle-tests/trials/identity.cjs'));

function plan(owners = []) {
  const table = path.join(root, 'scripts/fixtures/battle/dependencies.tsv');
  const [columns, ...records] = fs.readFileSync(table, 'utf8').trimEnd().split('\n').map(row => row.split('\t'));
  assert.equal(columns[0], 'id');
  const index = columns.indexOf('export_sha256');
  assert(index > 0);
  const files = new Map(records.map(row => [row[0], row[index]]));
  const rows = [];
  for (const [id, checks] of byReplay(owners)) {
    const identity = files.get(id);
    assert.match(identity, /^[0-9a-f]{64}$/);
    const tags = new Set(), lines = [];
    let draws = 0;
    for (const test of checks) {
      const tag = [id, test.id, test.key, test.layer].join(' ');
      assert(!tags.has(tag), 'duplicate observation ' + tag);
      tags.add(tag);
      assert(!Object.hasOwn(test.probe, 'intervalSkill'), 'unexpected alternate interval');
      const count = requests(test).steps.length;
      assert(count > 0);
      draws += count;
      lines.push('PASS ' + tag + ' ' + count + ' page draws');
    }
    lines.push(`PASS ${id} ${checks.length} traces ${draws} official page draws`);
    rows.push({id, identity, checks, draws, text:lines.join('\n') + '\n'});
  }
  assert(rows.length);
  return rows.sort((a,b) => a.id.localeCompare(b.id));
}

function stamp(baseline) {
  const {identity} = subject({root:baseline, legacySuite:true});
  const bridge = ['../historical.cjs','../driver.cjs','cases.cjs','run.cjs','batch.py'].map(
    name => [name, digest(path.join(__dirname, name))]);
  const expected = plan().map(({id, identity, checks, draws, text}) =>
    ({id, sha256:identity, groups:checks.length, draws, assertions:createHash('sha256').update(text).digest('hex')}));
  const current = subject({root, legacySuite:false}).identity;
  assert.equal(current.environment, identity.environment);
  return {sources:identity.sources, tests:current.sources, runtime:identity.environment, bridge:sha(bridge), expected};
}

module.exports = {root, plan, stamp};
