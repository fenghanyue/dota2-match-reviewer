// A test group is indivisible. When a replay is implicated, select the whole
// asserted group with its original denominator (even if some games overlap).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {fixture, root} = require('./catalog.cjs');
const {resolver, selectRows} = require('./dependencies.cjs');
const ledger = require('./ledger.cjs');
const {belongsTo} = require('./selectors.cjs');

function* declared(catalog, selected, legacy) {
  const owners = [...selected];
  for (const test of catalog.suites) {
    if (!Array.isArray(test.samples) || !owners.some(id => belongsTo(test, catalog, id))) continue;
    for (const id of test.samples) yield [id, test.script];
  }
  if (legacy) return;
  const {byReplay} = require('./trace.cjs');
  for (const [id, rows] of byReplay(selected)) yield [id, rows[0].id + '/trace.cjs'];
  const {specialists} = require('./specialists.cjs');
  for (const [owner, tests] of specialists('replays', selected).byId) {
    if (!selected.has(owner)) continue;
    for (const id of Object.keys(tests)) {
      if (/^\d{10}$/.test(id)) yield [id, owner + '/replays.cjs'];
    }
  }
}

function selectedModules(catalog, options) {
  const selected = new Set(options.modules || (options.module ? [options.module] : []));
  for (const name of selected) if (!catalog.modules.has(name)) throw Error('Unknown test module ' + name);
  return selected;
}

function scope(catalog, options) {
  const {owners, groups, suites} = catalog;
  const full = reason => ({full: true, reason, ids: groups.all, owners: []});
  const modules = [...selectedModules(catalog, options)];
  if (modules.length) {
    return {full: false, modules, module: modules.length === 1 ? modules[0] : undefined, ids: [], owners: []};
  }
  const selected = new Set(options.owners);
  for (const id of selected) if (!owners.has(id)) throw Error('Unknown owner ' + id);
  for (const file of options.changed) {
    const relative = path.relative(root, path.resolve(root, file)).replaceAll('\\', '/');
    const match = /^battle\/(heroes|items|units)\/(\w+)\/(.+)$/.exec(relative);
    if (match && owners.get(match[2])?.kind === match[1] &&
        !['manifest.json', 'cases.json'].includes(match[3])) {
      selected.add(match[2]);
      continue;
    }
    const assigned = suites.filter(test => test.script === relative);
    if (!assigned.length || assigned.some(test => test.module || !test.owners?.length)) return full('public or unknown path ' + relative);
    for (const test of assigned) for (const id of test.owners) selected.add(id);
  }
  if (!selected.size) return full('all samples requested');
  const result = {full: false, owners: [...selected].sort(), ids: []};
  if (options.stages.every(s => s === 'offline' || (options.libraryChecks && s === 'library'))) return result;
  // This index is pinned to the verified archives, not to the new export.
  // Losing a skill in the changed parser must never remove its own test.
  const index = fixture('dependencies.tsv');
  if (!fs.existsSync(index)) return full('sample dependencies unavailable');
  try {
    const actual = selectRows(ledger.read(index), catalog, selected, options.replays, resolver(catalog));
    const evidence = declared(catalog, selected, options.legacySuite);
    return {...result, ...ledger.includeEvidence(actual, groups.all, evidence)};
  } catch (error) {
    return full('invalid or stale dependencies: ' + error.message);
  }
}

module.exports = {scope, selectedModules};
