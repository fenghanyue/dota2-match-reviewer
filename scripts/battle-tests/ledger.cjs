// Scope decisions depend on every cell, even a skill absent from the new
// export. Bind the archived table to the exact extractor that produced it.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const components = ['catalog.cjs', 'dependencies.cjs', 'participation.cjs', 'event-keys.cjs', 'inputs.cjs', '../index-battle-samples.cjs'];
const hash = value => createHash('sha256').update(value).digest('hex');

function identity(text) {
  const files = components.map(name => [name, hash(fs.readFileSync(path.join(__dirname, name)))]);
  return {sha256:hash(text), extractor:Object.fromEntries(files)};
}

function save(file, text) {
  const metadata = file + '.meta.json';
  assert(!fs.existsSync(metadata), 'metadata exists at ' + metadata);
  fs.writeFileSync(file, text, {flag:'wx'});
  fs.writeFileSync(metadata, JSON.stringify(identity(text), null, 2) + '\n', {flag:'wx'});
}

function read(file) {
  const text = fs.readFileSync(file, 'utf8');
  const metadata = JSON.parse(fs.readFileSync(file + '.meta.json', 'utf8'));
  assert.deepEqual(metadata, identity(text), 'sample table or extractor changed');
  return text;
}

// Keep positive and negative fixtures even when only an interaction or
// explicit absence matters. Preserve the fixed corpus order in each run.
function includeEvidence(raw, all, cases) {
  const selected = new Set(raw.ids), evidence = new Map();
  const corpus = new Set(all);
  for (const [id, source] of cases) {
    assert.ok(corpus.has(id), 'unregistered test fixture ' + id);
    if (!selected.has(id) && !evidence.has(id)) evidence.set(id, source);
  }
  if (!evidence.size) return raw;
  return {...raw, evidence:Object.fromEntries(evidence),
    ids:all.filter(id => selected.has(id) || evidence.has(id))};
}
module.exports = {save, read, includeEvidence};
