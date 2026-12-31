'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalog = require('./catalog-7.42.json');
const source = fs.readFileSync(path.join(__dirname, '../web/talents.js'), 'utf8');
const {patch, tree} = vm.runInNewContext(source + '\nTalentData');
assert.equal(patch, catalog.patch);
assert.equal(Object.keys(catalog.heroes).length, 128);
assert.equal(tree('unknown').length, 0);
assert.equal(tree('__proto__').length, 0);

const numbers = /\d+(?:\.\d+)?/g;
let filled = 0;
for (const hero of Object.keys(catalog.heroes)) {
  const rows = tree(hero),
    keys = new Set();
  assert.deepEqual(
    Array.from(rows, r => r[0]),
    [10, 15, 20, 25],
    hero
  );
  for (const [tier, left, right] of rows) {
    for (const {key, name} of [left, right]) {
      assert.ok(!keys.has(key), hero + ' duplicate ' + key);
      keys.add(key);
      assert.match(key, /^special_bonus_/);
      const template = catalog.abilities[key]?.name;
      assert.ok(template, hero + ' ' + tier + ' ' + key);
      assert.doesNotMatch(name, /[{}]|[+-][+-]/);
      const slots = template.match(/\{s:[^}]+\}/g) ?? [];
      filled += slots.length;
      assert.equal(name.replace(numbers, '#'), template.replace(/\{s:[^}]+\}/g, '#').replace(numbers, '#'), key);
    }
  }
  assert.equal(keys.size, 8);
}
assert.equal(filled, 990);
const cases = require('./player-cases.cjs').open('data', __filename);
cases.run('labels', {tree});
console.log('PASS 128 hero talent trees, 1024 choices, 990 verified numeric substitutions');

if (process.argv[2]) {
  const replay = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const picks = replay.skillUpgrades.filter(e => e[3].startsWith('special_bonus_') && e[3] !== 'special_bonus_attributes');
  const byHero = new Map();
  for (const [, , i, key] of picks) {
    const hero = replay.heroNames[i].replace(/^npc_dota_hero_/, '');
    const row = tree(hero).find(([, l, r]) => l.key === key || r.key === key);
    assert.ok(row, hero + ' ' + key);
    if (!byHero.has(hero)) byHero.set(hero, []);
    byHero.get(hero).push(row[0] + (row[1].key === key ? 'L' : 'R'));
  }
  if (String(replay.id) === '9165034472') {
    assert.equal(picks.length, 43);
    cases.run('picks', {byHero});
  }
  console.log('PASS', picks.length, 'recorded talents mapped to a tier and side');
}
