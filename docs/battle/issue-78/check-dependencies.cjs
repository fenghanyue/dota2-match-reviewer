#!/usr/bin/env node
// An empty diagnostic column is a real field. Require the exact tab count,
// a final LF, no other whitespace and matching content / extractor hashes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {catalog, fixture} = require('../../../scripts/battle-tests/catalog.cjs');
const {resolver} = require('../../../scripts/battle-tests/dependencies.cjs');
const {columns} = require('../../../scripts/battle-tests/participation.cjs');
const {digest} = require('../../../scripts/battle-tests/inputs.cjs');
const {createHash} = require('node:crypto');
const ledger = require('../../../scripts/battle-tests/ledger.cjs');

function identity(text) {
  const dir = path.dirname(require.resolve('../../../scripts/battle-tests/ledger.cjs'));
  const names = ['catalog.cjs', 'dependencies.cjs', 'participation.cjs',
    'event-keys.cjs', 'inputs.cjs', '../index-battle-samples.cjs'];
  const extractor = Object.fromEntries(names.map(name => [name, digest(path.resolve(dir, name))]));
  return {sha256:createHash('sha256').update(text).digest('hex'), extractor};
}

function verify(text, metadata, registry, fingerprint, replays) {
  assert.deepEqual(metadata, identity(text), 'ledger or extractor digest changed');
  assert(text.endsWith('\n'), 'missing final LF');
  assert(!/[^\S\t\n]/u.test(text), 'whitespace other than tab or LF');
  const [head, ...rows] = text.slice(0,-1).split('\n');
  assert.equal(head, columns.join('\t'));
  assert.equal(rows.length, registry.groups.all.length);
  const seen = new Set();
  let diagnostic = 0, outside = 0;
  for (const [n, row] of rows.entries()) {
    const cells = row.split('\t');
    assert.equal(cells.length, columns.length, 'wrong field count at row ' + n);
    const [id, archive, owners, exported, heroes, prior, index, notes] = cells;
    assert.equal(id, registry.groups.all[n], 'wrong id or order');
    assert.equal(index, fingerprint, id + ' source registry');
    assert.equal(archive, registry.byId.get(id).sha256, id + ' DEM');
    assert.match(exported, /^[0-9a-f]{64}$/);
    if (replays) assert.equal(digest(path.join(replays, id + '.json')), exported, id + ' export');
    const names = owners.split(','), roster = heroes.split(',');
    assert.deepEqual(names, [...new Set(names)].sort(), id);
    for (const name of names) {
      assert(registry.owners.has(name), 'unknown source ' + name);
      seen.add(name);
    }
    for (const hero of roster) {
      assert(names.includes(hero) && registry.owners.get(hero).kind === 'heroes', id + ' roster ' + hero);
    }
    const records = prior ? prior.split(',') : [];
    const extra = names.filter(name => !roster.includes(name) && registry.owners.get(name).kind === 'heroes');
    assert.deepEqual(records.map(s => s.split('=')[0]), extra, id + ' outside roster');
    assert(records.every(s => /^\w+=.+$/.test(s)), id + ' reason');
    outside += extra.length;
    const excluded = notes ? notes.split(',') : [];
    assert.deepEqual(excluded, [...new Set(excluded)].sort(), id);
    for (const name of excluded) {
      assert(records.some(s => s.startsWith(name + '=unassigned:')), id + ' diagnostic ' + name);
    }
    diagnostic += excluded.length;
  }
  return {matches:rows.length, sources:seen.size, outside, diagnostic, sha256:metadata.sha256};
}

function rejectionTests(registry, fingerprint) {
  const [owner] = [...registry.owners].find(([, source]) => source.kind === 'heroes');
  const samples = registry.groups.all.map(id =>
    [id, registry.byId.get(id).sha256, owner, '0'.repeat(64), owner, '', fingerprint, ''].join('\t'));
  const text = [columns.join('\t'), ...samples].join('\n') + '\n';
  const check = (input, metadata = identity(input)) => verify(input, metadata, registry, fingerprint);
  assert.equal(check(text).matches, samples.length);
  const edit = value => text.replace(samples[0], value);
  const cases = [
    text.slice(0,-1), text + '\n', text.replaceAll('\n','\r\n'),
    edit(samples[0].slice(0,-1)), edit(samples[0] + '\t'), edit(samples[0] + ' '),
    edit(samples[0].replace('\t', ' \t')), edit(samples[1]), edit(samples[0] + owner),
    edit(samples[0].replace('0'.repeat(64), 'x')), edit(samples[0].replace(fingerprint,'0'.repeat(64)))
  ];
  for (const bad of cases) assert.throws(() => check(bad), assert.AssertionError);
  assert.throws(() => check(edit(samples[1]), identity(text)), /digest changed/);
  assert.throws(() => check(text, {...identity(text), extractor:{}}), /digest changed/);
  return cases.length + 2;
}

function main(args) {
  const string = {type:'string'};
  const {values:v} = parseArgs({args, options:{file:string, replays:string, 'self-test':{type:'boolean'}}});
  const registry = catalog(), {fingerprint} = resolver(registry);
  const negative = rejectionTests(registry, fingerprint);
  if (v['self-test']) {
    assert(!v.file && !v.replays);
    return console.log('PASS malformed dependency fixtures', negative);
  }
  const file = v.file || fixture('dependencies.tsv');
  const text = ledger.read(file);
  const metadata = JSON.parse(fs.readFileSync(file + '.meta.json', 'utf8'));
  console.log({...verify(text, metadata, registry, fingerprint, v.replays), negative});
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {verify, rejectionTests};
