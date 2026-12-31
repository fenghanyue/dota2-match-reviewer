#!/usr/bin/env node
// Build the dependency ledger from the complete verified reference corpus.
// A partial directory cannot replace a complete ledger.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {catalog} = require('./battle-tests/catalog.cjs');
const {resolver, columns, row} = require('./battle-tests/dependencies.cjs');

const {values: {replays, out}} = parseArgs({options: {replays: {type: 'string'}, out: {type: 'string'}}});
if (!replays || !out) throw Error('node scripts/index-battle-samples.cjs --replays DIR --out dependencies.tsv');
const registry = catalog(), lookup = resolver(registry);
const rows = [columns.join('\t')];
for (const id of registry.groups.all) {
  const data = row(id, path.resolve(replays), registry, lookup);
  rows.push(data.join('\t'));
}
fs.writeFileSync(out, rows.join('\n') + '\n', {flag: 'wx'});
console.log('Indexed', rows.length - 1, 'replays, registry SHA-256', lookup.fingerprint);
