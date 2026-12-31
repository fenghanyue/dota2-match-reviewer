// A test group is indivisible. When a replay is implicated, select the whole
// asserted group with its original denominator (even if some games overlap).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {fixture, root} = require('./catalog.cjs');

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
    if (!assigned.length || assigned.some(test => !test.owners?.length)) return full('public or unknown path ' + relative);
    for (const test of assigned) for (const id of test.owners) selected.add(id);
  }
  if (!selected.size) return full('all samples requested');
  const result = {full: false, owners: [...selected].sort(), ids: []};
  if (options.stages.every(s => s === 'offline')) return result;
  // This index is pinned to the verified archives, not to the new export.
  // Losing a skill in the changed parser must never remove its own test.
  const index = fixture('dependencies.tsv');
  if (!fs.existsSync(index)) return full('sample dependencies unavailable');
  const pending = new Set(groups.all);
  const observed = new Set();
  for (const row of fs.readFileSync(index, 'utf8').trim().split(/\r?\n/).slice(1)) {
    const [id, digest, list] = row.split('\t');
    if (!pending.delete(id) || !list || digest !== catalog.byId.get(id)?.sha256) {
      return full('incomplete or stale sample dependency ' + id);
    }
    const involved = list.split(',');
    if (involved.some(owner => !owners.has(owner))) return full('unresolved dependency ' + id);
    if (involved.some(owner => selected.has(owner))) result.ids.push(id);
    for (const owner of involved) observed.add(owner);
  }
  if (pending.size || [...selected].some(owner => !observed.has(owner))) return full('unknown impact');
  return result;
}

module.exports = {scope};
