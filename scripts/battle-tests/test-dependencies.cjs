// These fake descriptors have no Dota identifiers or business assertions.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const {columns, resolver, row, selectRows} = require('./dependencies.cjs');
const archived = require('./ledger.cjs');

function check(dir) {
  const id = '1234567890', keys = new Map(), owners = new Map();
  function add(name, skills = [], metadata = {}) {
    const owner = path.join(dir, name);
    fs.mkdirSync(owner);
    const kind = name.startsWith('item_') ? 'items' : 'heroes';
    owners.set(name, {owner, kind, manifest: {id: name, skills}});
    fs.writeFileSync(path.join(owner, 'index.js'), 'register(' + JSON.stringify(name) + ',' +
      JSON.stringify(metadata) + ',()=>{throw Error("must not instantiate production handlers")})');
    for (const key of [name, ...skills]) keys.set(key, new Set([name]));
  }
  add('actor');
  add('caster');
  add('off_roster', ['off_roster_ability']);
  add('effect_owner');
  const talent = 'special_bonus_shared';
  keys.set(talent, new Set(['actor', 'effect_owner']));
  owners.get('actor').manifest.talents = [talent];
  owners.get('effect_owner').manifest.talents = [talent];
  owners.get('effect_owner').manifest.eventTalents = [talent];
  add('replacement', ['level_one']);
  add('hidden', [], {aliases: ['modifier_disguised']});
  add('controlled', ['owned']);
  add('remnant', [], {fields: ['tracks']});
  add('item_consumed');
  add('item_transferred');
  add('item_implicit', [], {globals: [27]});
  add('item_object', [], {objectives: ['object']});
  add('item_flag', [], {objectiveFlag: 'flagged'});
  add('item_swapped');
  add('item_pocket');
  add('item_memory');
  add('item_neutral');
  add('item_enchantment');
  add('item_slot');
  add('item_first');
  add('item_sale');
  add('item_new');
  const registry = {groups: {all: [id]}, byId: new Map([[id, {sha256: 'abc'}]]), owners, keys};
  const names = {ability: {}, hero: {}, item: {}};
  const lookup = resolver(registry, names);
  assert.deepEqual([...lookup.resolve(talent)], ['effect_owner']);
  assert.deepEqual([...lookup.resolve('modifier_' + talent)], ['effect_owner']);
  owners.get('actor').manifest.eventTalents = [talent];
  assert.throws(() => resolver(registry, names), /duplicate source key/);
  delete owners.get('actor').manifest.eventTalents;
  delete owners.get('effect_owner').manifest.eventTalents;
  assert.notEqual(resolver(registry, names).fingerprint, lookup.fingerprint);
  owners.get('effect_owner').manifest.eventTalents = [talent];
  const data = {
    id, heroNames: ['actor', 'caster'],
    battle: {names: ['off_roster_ability', 'off_roster_ability', talent], tracks: [[1]], globals: [[9, 27]]},
    purchases: [[0, 0, 0, 'consumed'], [1, 0, 0, 'sale']], itemKeys: ['transferred'],
    events: [[0, 0, '', 'actor', 'caster', 'modifier_disguised', 0, 0, false, null, 0, null, 0, 'owned']],
    objectives: [[2, 3, 'object'], {flagged: true}],
    frames: [[0, 0, [{8: []}, [...Array(8), [['first', 1]], [['level_one']], ...Array(8), ['pocket']]]],
      [1, 0, [[...Array(8), ['swapped']]]],
      [2, 0, [[...Array(18), [null, [80, 6, [['memory', 1]], ['neutral','enchantment']]], ['slot']]]]]
  };
  const file = path.join(dir, id + '.json');
  fs.writeFileSync(file, JSON.stringify(data));
  const record = row(id, dir, registry, lookup);
  const expected = [...owners.keys()].filter(k => k !== 'item_new').sort();
  assert.deepEqual(record[2].split(','), expected);
  assert.match(record[5], /off_roster=battle.names:off_roster_ability/);
  const ledger = [columns.join('\t'), record.join('\t')].join('\n');
  function read(owner, text = ledger, registrations = lookup) {
    return selectRows(text, registry, new Set([owner]), dir, registrations);
  }
  assert.deepEqual(read('off_roster'), {ids: [id], changed: []});
  const table = path.join(dir, 'deps.tsv');
  archived.save(table, ledger);
  assert.equal(archived.read(table), ledger);
  assert.throws(() => archived.save(table, ledger), /metadata exists/);
  fs.writeFileSync(table, ledger.replace('off_roster', 'other'));
  assert.throws(() => archived.read(table), /table or extractor changed/);
  fs.writeFileSync(table, ledger);
  fs.writeFileSync(table + '.meta.json', '{}');
  assert.throws(() => archived.read(table), /table or extractor changed/);
  fs.unlinkSync(table + '.meta.json');
  assert.throws(() => archived.read(table), /ENOENT/);
  const negative = '1234567891';
  const raw = read('off_roster');
  assert.deepEqual(archived.includeEvidence(raw, [negative, id], [[id, 'test']]), raw);
  assert.deepEqual(archived.includeEvidence(raw, [negative, id], [[negative, 'absence'], [negative, 'detail']]),
    {ids:[negative, id], changed:[], evidence:{[negative]:'absence'}});
  assert.throws(() => archived.includeEvidence(raw, [id], [[negative, 'missing']]), /unregistered test/);
  assert.throws(() => read('item_new'), /unknown sample impact/);
  assert.throws(() => read('actor', columns.join('\t')), /unknown sample impact/);
  assert.throws(() => read('caster', ledger + '\n' + record.join('\t')), /invalid sample/);
  assert.throws(() => read('actor', ledger.replace('\tabc\t', '\txyz\t')), /invalid sample/);
  assert.throws(() => read('actor', ledger, {...lookup, fingerprint: 'stale'}), /ownership changed/);
  data.itemKeys = ['new'];
  data.battle.names = [];
  fs.writeFileSync(file, JSON.stringify(data));
  // Both the removed and newly observed dependencies must still be tested.
  for (const owner of ['off_roster', 'item_transferred', 'item_new']) {
    assert.deepEqual(read(owner), {ids: [id], changed: [id]});
  }
  fs.writeFileSync(file, '{');
  assert.throws(() => read('actor'), SyntaxError);
  fs.unlinkSync(file);
  assert.deepEqual(read('off_roster').ids, [id]);
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-dependencies-'));
try {
  check(dir);
  console.log('PASS independent roster, off-roster sources, substitutions, stale and mutated inputs');
} finally {
  fs.rmSync(dir, {recursive: true, force: true});
}
