// Load the test descriptions from the current checkout, even when the subject
// under test is a historical checkout without a test manifest.
'use strict';
const {eventKeys, register} = require('./event-keys.cjs');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const fixture = name => path.join(root, 'scripts/fixtures/battle', name);

function csv(name) {
  const [first, ...lines] = fs.readFileSync(fixture(name + '.csv'), 'utf8').trim().split(/\r?\n/);
  const fields = first.split(',');
  return lines.map(line => {
    const row = line.split(',');
    assert.equal(row.length, fields.length, line);
    return Object.fromEntries(fields.map((field, i) => [field, row[i]]));
  });
}

function samples() {
  const groups = {}, byId = new Map(), history = new Map();
  for (const group of ['samples', 'units', 'extra']) {
    groups[group] = csv(group).map(row => {
      assert.match(row.id, /^\d{10}$/);
      assert.match(row.sha256, /^[a-f\d]{64}$/);
      assert(!byId.has(row.id), 'duplicate sample ' + row.id);
      byId.set(row.id, {...row, group});
      return row.id;
    });
  }
  groups.reference = [...groups.samples, ...groups.units];
  groups.all = [...groups.reference, ...groups.extra];
  for (const row of csv('legacy')) {
    assert(byId.has(row.id), 'missing legacy sample ' + row.id);
    if (!history.has(row.script)) history.set(row.script, []);
    history.get(row.script).push(row);
  }
  return {groups, byId, history};
}

function catalog({legacySuite = false} = {}) {
  const declared = new Map();
  const owners = new Map(), keys = new Map(), suites = [], java = new Map(), android = new Map();
  for (const kind of ['heroes', 'items', 'units']) {
    const dir = path.join(root, 'battle', kind);
    for (const id of fs.readdirSync(dir).sort()) {
      const owner = path.join(dir, id), info = path.join(owner, 'manifest.json');
      if (!fs.existsSync(info)) continue;
      const manifest = json(info);
      assert.equal(manifest.id, id);
      assert(!owners.has(id), 'duplicate owner ' + id);
      owners.set(id, {kind, owner, manifest});
      const events = eventKeys(manifest);
      for (const key of events) register(declared, key, id);
      for (const key of [id, ...events, ...(manifest.talents || [])]) {
        if (!keys.has(key)) keys.set(key, new Set());
        keys.get(key).add(id);
      }
      const cases = path.join(owner, 'cases.json');
      if (fs.existsSync(cases)) {
        for (const descriptor of json(cases)) {
          if (descriptor.currentOnly && legacySuite) continue;
          assert(!descriptor.owners || descriptor.owners.includes(id), 'missing declaring owner ' + id);
          suites.push({owners: [id], ...descriptor});
        }
      }
      if (!legacySuite) for (const file of fs.readdirSync(owner).sort()) {
        if (!file.endsWith('Test.java')) continue;
        const name = path.basename(file, '.java');
        assert.match(name, /^[A-Za-z][A-Za-z0-9]*Test$/);
        assert(!java.has(name), 'duplicate parser test ' + name);
        java.set(name, id);
      }
      const library = path.join(owner, 'android');
      if (!legacySuite && fs.existsSync(library)) {
        const tests = fs.readdirSync(library).filter(file => file.endsWith('Test.java')).sort();
        if (tests.length) android.set(id, tests.map(file => 'android/' + file));
      }
      if (!legacySuite && fs.existsSync(path.join(owner, 'test.cjs'))) {
        suites.push({stage: 'offline', script: 'battle/' + kind + '/' + id + '/test.cjs', owners: [id], variant: id});
      }
    }
  }
  suites.push(...json(path.join(__dirname, 'integration.json')));
  const modules = new Map(), dir = path.join(__dirname, 'modules');
  if (!legacySuite && fs.existsSync(dir)) {
    for (const file of fs.readdirSync(dir).filter(v => v.endsWith('.json')).sort()) {
      const name = path.basename(file, '.json');
      const descriptor = json(path.join(dir, file));
      modules.set(name, descriptor);
      for (const test of descriptor.tests) suites.push({stage: 'offline', ...test, module: name});
    }
  }
  // parser/sources.py builds the dispatcher from the same owner directories.
  // The per-class list stays in the plan for audit and incremental invocations.
  const ownerRunner = legacySuite ? null : 'BattleOwnerTest';
  return {owners, keys, suites, java, android, modules, ownerRunner, ...samples()};
}
module.exports = {catalog, fixture, root, json, samples};
