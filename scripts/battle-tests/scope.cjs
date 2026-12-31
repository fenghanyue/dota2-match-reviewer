// A test group is indivisible. When a replay is implicated, select the whole
// asserted group with its original denominator (even if some games overlap).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {fixture, root} = require('./catalog.cjs');
const {resolver, selectRows} = require('./dependencies.cjs');

function scope(catalog, options) {
  const {owners, groups, suites, modules} = catalog;
  const full = reason => ({full: true, reason, ids: groups.all, owners: []});
  if (options.module) {
    if (!modules.has(options.module)) throw Error('Unknown test module ' + options.module);
    return {full: false, module: options.module, ids: [], owners: []};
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
    return {...result, ...selectRows(fs.readFileSync(index, 'utf8'), catalog, selected, options.replays, resolver(catalog))};
  } catch (error) {
    return full('invalid or stale dependencies: ' + error.message);
  }
}

module.exports = {scope};
