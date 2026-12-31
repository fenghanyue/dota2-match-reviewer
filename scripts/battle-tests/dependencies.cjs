// Index the archived export separately from the subject under test. A stolen
// spell can occur outside the draft. A consumed item can leave no final slot.
'use strict';
const {eventKeys, register} = require('./event-keys.cjs');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {digest} = require('./inputs.cjs');
const {aliases} = require('../catalog-7.42.json');
const columns = ['id', 'dem_sha256', 'owners', 'export_sha256', 'roster', 'outside_roster', 'registry_sha256'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function resolver(catalog, names = aliases) {
  const {keys, owners} = catalog;
  const subscriptions = new Map(), events = new Map(), objectives = new Map(), alternate = new Map();
  const objectiveFlags = new Map(), declared = new Map();
  const versions = [], registrations = new Map();
  // Read declarative subscriptions only. No replay or production handler
  // runs here, so a broken selector cannot erase its own test cases.
  const context = vm.createContext({register(id, metadata) {
    assert(!registrations.has(id), 'duplicate index declaration ' + id);
    registrations.set(id, metadata);
  }});
  function subscribe(table, fields, id) {
    for (const field of fields) {
      if (!table.has(field)) table.set(field, new Set());
      table.get(field).add(id);
    }
  }
  for (const [id, {kind, manifest, owner}] of owners) {
    const vision = path.join(owner, 'vision.cjs'), index = path.join(owner, 'index.js');
    if (fs.existsSync(index)) {
      vm.runInContext(fs.readFileSync(index, 'utf8'), context, {filename: index});
      assert(registrations.has(id), 'missing index registration ' + id);
    }
    const {fields = [], aliases = [], globals = [], objectives: labels = [], objectiveFlag} = registrations.get(id) || {};
    const streams = [...new Set([...fields, ...(fs.existsSync(vision) ? require(vision).raw || [] : [])])].sort();
    const eventNames = eventKeys(manifest);
    for (const key of eventNames) register(declared, key, id);
    versions.push([kind, id, eventNames, manifest.talents || [], streams, aliases, globals, labels, objectiveFlag]);
    subscribe(subscriptions, streams, id);
    subscribe(events, globals, id);
    subscribe(objectives, labels, id);
    subscribe(alternate, aliases, id);
    if (objectiveFlag) subscribe(objectiveFlags, [objectiveFlag], id);
  }
  const fingerprint = hash(JSON.stringify([versions, names]));
  const cache = new Map();
  function resolve(raw) {
    if (cache.has(raw)) return cache.get(raw);
    const matches = new Set(alternate.get(raw));
    let key = raw.toLowerCase().replace(/^(?:modifier_|npc_dota_hero_|npc_dota_)/, '');
    // Longer names take priority over parent names with a shared prefix.
    while (key) {
      if (key.startsWith('special_bonus_') && declared.has(key)) {
        matches.add(declared.get(key));
        break;
      }
      const compact = key.replaceAll('_', '');
      const item = key.startsWith('item_') && names.item[compact.slice(4)];
      const candidates = [key, names.ability[compact], names.hero[compact]];
      if (item) candidates.push('item_' + item);
      for (const token of candidates) for (const id of keys.get(token) || []) matches.add(id);
      if (matches.size) break;
      const end = key.lastIndexOf('_');
      if (end < 0) break;
      key = key.slice(0, end);
    }
    cache.set(raw, matches);
    return matches;
  }
  return {fingerprint, resolve, subscriptions, events, objectives, objectiveFlags};
}

function dependencies(data, catalog, lookup) {
  const {heroNames: roster, battle: b} = data;
  assert(Array.isArray(roster) && roster.length && Array.isArray(b?.names), 'incomplete export ' + data.id);
  const selected = new Map();
  const note = (id, source) => {
    assert(catalog.owners.has(id), 'unknown owner ' + id);
    if (!selected.has(id)) selected.set(id, source);
  };
  for (const id of roster) note(id, 'roster');
  const word = (raw, field, slot) => {
    if (!raw || typeof raw !== 'string') return;
    const matches = lookup.resolve(raw);
    // A generic talent shared by several trees is indexed at its actual
    // roster slot. The talent's name alone doesn't imply a copied spell.
    if (raw.startsWith('special_bonus_') && matches.size > 1) {
      if (roster[slot]) note(roster[slot], field + ':' + raw);
      return;
    }
    for (const id of matches) note(id, field + ':' + raw);
  };
  const item = (key, field) => {
    if (typeof key === 'string' && key) word(key.startsWith('item_') ? key : 'item_' + key, field);
  };
  for (const [field, ids] of lookup.subscriptions) if (b[field]?.length) {
    for (const id of ids) note(id, 'battle.' + field);
  }
  for (const row of b.globals || []) {
    for (const id of lookup.events.get(row[1]) || []) note(id, 'battle.globals');
  }
  for (const row of data.objectives || []) {
    for (const id of lookup.objectives.get(row[2]) || []) note(id, 'objectives');
    for (const [flag, ids] of lookup.objectiveFlags) if (row[flag]) {
      for (const id of ids) note(id, 'objectives.' + flag);
    }
  }
  for (const key of b.names) word(key, 'battle.names');
  for (const row of b.diagnostics?.unassigned || []) {
    word(row[1], 'unassigned');
    word(row[2], 'unassigned');
  }
  for (const key of data.itemKeys || []) item(key, 'itemKeys');
  for (const key of data.skillKeys || []) word(key, 'skillKeys');
  for (const row of data.purchases || []) item(row[3], 'purchases');
  for (const row of data.skillUpgrades || []) word(row[3], 'skillUpgrades', row[2]);
  for (const row of data.events || []) for (const i of [3, 4, 5, 9, 13]) word(row[i], 'events');
  for (const row of data.extraDamage || []) word(row[4], 'extraDamage');
  // Read literal opening values and later replacements as well as the two
  // dictionaries. Delta-encoded numeric references are covered by the latter.
  for (const [, , players] of data.frames || []) if (Array.isArray(players)) {
    for (const player of players) {
      if (!Array.isArray(player)) continue;
      const inventory = list => {
        if (!Array.isArray(list)) return;
        for (const key of list) item(Array.isArray(key) ? key[0] : key, 'inventory');
      };
      inventory(player[8]);
      if (Array.isArray(player[18])) for (const seen of player[18]) {
        if (Array.isArray(seen)) {
          inventory(seen[2]);
          inventory(seen[3]);
        } else item(seen, 'inventory');
      }
      inventory(player[19]);
      item(player[20]?.[0], 'inventory');
      if (Array.isArray(player[9])) for (const row of player[9]) word(Array.isArray(row) ? row[0] : row, 'skills');
    }
  }
  return selected;
}

function row(id, directory, catalog, lookup) {
  const file = path.join(directory, id + '.json');
  const bytes = fs.readFileSync(file);
  const data = JSON.parse(bytes);
  assert.equal(data.id, id, file);
  const selected = dependencies(data, catalog, lookup);
  const owners = [...selected.keys()].sort();
  const outside = owners.filter(owner => !data.heroNames.includes(owner) && catalog.owners.get(owner).kind === 'heroes');
  return [id, catalog.byId.get(id).sha256, owners.join(','), hash(bytes), data.heroNames.join(','),
    outside.map(owner => owner + '=' + selected.get(owner)).join(','), lookup.fingerprint];
}

function selectRows(text, catalog, selected, directory, lookup) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  assert.equal(header, columns.join('\t'), 'invalid sample dependency columns');
  const pending = new Set(catalog.groups.all), observed = new Set(), ids = [], changed = [];
  for (const line of lines) {
    const cells = line.split('\t');
    assert.equal(cells.length, columns.length);
    const [id, sha, list, exportHash, roster, , registry] = cells;
    assert(pending.delete(id) && list && sha === catalog.byId.get(id)?.sha256, 'invalid sample ' + id);
    assert.equal(registry, lookup.fingerprint, 'ownership changed');
    assert.match(exportHash, /^[a-f\d]{64}$/);
    const owners = new Set(list.split(','));
    assert(roster && roster.split(',').every(owner => owners.has(owner)), 'incomplete roster ' + id);
    for (const owner of owners) assert(catalog.owners.has(owner), 'unresolved dependency ' + owner);
    const file = path.join(directory, id + '.json');
    if (fs.existsSync(file) && digest(file) !== exportHash) {
      const data = JSON.parse(fs.readFileSync(file));
      assert.equal(data.id, id);
      for (const owner of dependencies(data, catalog, lookup).keys()) owners.add(owner);
      changed.push(id);
    }
    for (const owner of owners) observed.add(owner);
    if ([...selected].some(owner => owners.has(owner))) ids.push(id);
  }
  assert(!pending.size && [...selected].every(owner => observed.has(owner)), 'unknown sample impact');
  return {ids, changed};
}

module.exports = {columns, resolver, dependencies, row, selectRows};
