// Preserve raw name matches in the archive. A loose hero-name prefix on an
// unassigned cosmetic projectile is diagnostic evidence, not a cast. A real
// registration, alias, assignment or other participation always takes priority.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const raw = require('./dependencies.cjs');
const {createHash} = require('node:crypto');
const {aliases} = require('../catalog-7.42.json');
const columns = [...raw.columns, 'diagnostic_only'];
const named = new WeakMap();

function registered(owner, token, catalog) {
  const entry = catalog.owners.get(owner);
  if (entry?.kind !== 'heroes' || !token.startsWith(owner + '_')) return true;
  if (!named.has(entry)) {
    const keys = new Set([...entry.manifest.skills, ...entry.manifest.talents || []]);
    const file = path.join(entry.owner, 'index.js');
    if (fs.existsSync(file)) {
      vm.runInNewContext(fs.readFileSync(file, 'utf8'), {register(id, spec) {
        assert.equal(id, owner);
        for (const name of spec.aliases || []) keys.add(name);
      }}, {filename:file});
    }
    named.set(entry, keys);
  }
  for (let key = token; key !== owner; key = key.slice(0, key.lastIndexOf('_'))) {
    const compact = key.replaceAll('_', '');
    if (catalog.keys.has(key) || named.get(entry).has(key) || aliases.ability[compact] || aliases.hero[compact]) return true;
  }
  return false;
}

function classify(data, catalog, lookup) {
  const found = raw.dependencies(data, catalog, lookup);
  if (![...found.values()].some(reason => reason.startsWith('unassigned:'))) {
    return {active:found, diagnostic:new Map()};
  }
  const b = data.battle;
  const unassigned = b.diagnostics.unassigned.map(row => {
    const [kind, key] = row;
    if (typeof key !== 'string' || !key || !['linearNoSpell', 'trackingNoSpell'].includes(kind)) return row;
    const matches = lookup.resolve(key);
    if (!matches.size || [...matches].some(id => registered(id, key, catalog))) return row;
    // Retain the actual actor and every other record in the same replay.
    const copy = row.slice();
    copy[1] = '';
    return copy;
  });
  const battle = {...b, diagnostics:{...b.diagnostics, unassigned}};
  const active = raw.dependencies({...data, battle}, catalog, lookup);
  const diagnostic = new Map([...found].filter(([id]) => !active.has(id)));
  return {active, diagnostic};
}

function row(id, directory, catalog, lookup) {
  const values = raw.row(id, directory, catalog, lookup);
  if (!values[5].includes('=unassigned:')) return [...values, ''];
  const bytes = fs.readFileSync(path.join(directory, id + '.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), values[3], 'replay changed during indexing');
  const data = JSON.parse(bytes);
  assert.equal(data.id, id);
  const {diagnostic} = classify(data, catalog, lookup);
  return [...values, [...diagnostic.keys()].sort().join(',')];
}

function selectRows(text, catalog, selected, directory, lookup) {
  const [header, ...lines] = text.replace(/\r?\n$/, '').split(/\r?\n/);
  assert.equal(header, columns.join('\t'), 'invalid participation columns');
  const stored = new Map(), table = [raw.columns.join('\t')];
  for (const line of lines) {
    const cells = line.split('\t');
    assert.equal(cells.length, columns.length);
    const excluded = new Set(cells.pop().split(',').filter(Boolean));
    const [id, , names] = cells;
    const owners = new Set(names.split(','));
    for (const owner of excluded) {
      assert(owners.has(owner) && cells[5].split(',').some(v => v.startsWith(owner + '=unassigned:')),
        'missing diagnostic evidence ' + owner);
    }
    table.push(cells.join('\t'));
    stored.set(id, {owners, excluded});
  }
  const result = raw.selectRows(table.join('\n'), catalog, selected, directory, lookup);
  const changed = new Set(result.changed), seen = new Set(), diagnosticOnly = {};
  const ids = result.ids.filter(id => {
    const {owners, excluded} = stored.get(id);
    const current = changed.has(id)
      ? classify(JSON.parse(fs.readFileSync(path.join(directory, id + '.json'))), catalog, lookup)
      : null;
    let retain = false;
    for (const owner of selected) {
      if ((owners.has(owner) && !excluded.has(owner)) || current?.active.has(owner)) {
        retain = true;
        seen.add(owner);
      } else if (excluded.has(owner) || current?.diagnostic.has(owner)) {
        (diagnosticOnly[id] ||= []).push(owner);
      }
    }
    return retain;
  });
  assert.equal(seen.size, selected.size, 'unknown sample impact');
  return {ids, changed:result.changed, diagnosticOnly};
}

module.exports = {classify, columns, row, selectRows};
