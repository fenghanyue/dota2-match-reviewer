// No replay data required. Prove that the aggregate rejects broken evidence.
'use strict';
const assert = require('node:assert/strict');
const {groups} = require('./run.cjs');
const {expected, inspect, table} = require('./check.cjs');

function verify(wanted) {
  const owners = new Set(), tags = new Set();
  let pages = 0, draws = 0;
  for (const sample of wanted.values()) {
    const {id, owner, key, layer, mode, pageDraws} = sample;
    owners.add(owner);
    const tag = [id, owner, key, layer].join('/');
    if (mode === 'page') {
      assert(!tags.has(tag), tag);
      assert(pageDraws > 0);
      pages++;
      draws += pageDraws;
      tags.add(tag);
    } else {
      assert.equal(mode, 'player');
      assert.equal(pageDraws, 0);
    }
  }
  assert.equal(wanted.size, 2 * pages);
  assert.equal(table(wanted).trimEnd().split('\n').length, 1 + pages);
  // Selecting one directory must preserve every row in it and no other row.
  for (const owner of owners) {
    const checks = new Set();
    for (const [id, cases] of groups([owner])) for (const test of cases) {
      assert.equal(test.id, owner);
      checks.add([id, owner, test.key, test.layer].join('/'));
    }
    assert.deepEqual(checks, new Set([...tags].filter(tag => tag.split('/')[1] === owner)));
  }
  assert.throws(() => groups(['unknown_source']), /missing observation/);
  const rows = [...wanted.values()].map(row => ({...row, source:'current'}));
  const changed = (values, source = 'current') => inspect(wanted, values.map(r => JSON.stringify(r)), source);
  changed([...rows].reverse());
  assert.throws(() => changed(rows.slice(1)), /missing observation/);
  assert.throws(() => changed([...rows, rows[0]]), /duplicate observation/);
  assert.throws(() => changed(rows, 'baseline'), assert.AssertionError);
  const index = rows.findIndex(row => row.mode === 'page');
  const original = rows[index];
  const edits = [
    {id:'0'}, {owner:'unknown_source'}, {key:'untracked'}, {layer:'other'},
    {mode:'other'}, {sha256:'bad'}, {pageDraws:original.pageDraws + 1}, {pageDraws:0},
    {source:'baseline'}, {extra:true}
  ];
  for (const change of edits) {
    const copy = rows.slice();
    copy[index] = {...original, ...change};
    assert.throws(() => changed(copy), assert.AssertionError);
  }
  return {owners:owners.size, observations:pages, draws, negative:4 + edits.length};
}
if (require.main === module) console.log(verify(expected()));
module.exports = {verify};
