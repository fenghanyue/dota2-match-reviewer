'use strict';
require('./build-player.cjs').ensure();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const dir = __dirname;
const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog-7.42.json')));
const manifestBytes = fs.readFileSync(path.join(dir, 'skills-coverage-7.42.json'));
const {patch, heroDetailsSha256, officialHeroPageAbilities, visibleWithNameFallback} = JSON.parse(manifestBytes);
const icons = JSON.parse(fs.readFileSync(path.join(dir, 'icon-lock-7.42.json')));
assert.equal(patch, catalog.patch);
assert.equal(crypto.createHash('sha256').update(manifestBytes).digest('hex'), catalog.provenance.abilityRoleAuditSha256);
assert.deepEqual(Object.keys(officialHeroPageAbilities), Object.keys(catalog.heroes));
assert.deepEqual(Object.keys(heroDetailsSha256), Object.keys(catalog.heroes));
const labelledFallback = new Set();
const details = new Map();
for (const [hero, abilities] of Object.entries(officialHeroPageAbilities)) {
  const [id, sha] = heroDetailsSha256[hero];
  assert.equal(catalog.heroes[hero].id, id);
  assert.match(sha, /^[0-9a-f]{64}$/);
  assert.ok(Object.keys(abilities).length >= 4, hero);
  for (const [key, tags] of Object.entries(abilities)) {
    const ability = catalog.abilities[key];
    assert.ok(ability?.name, key);
    assert.equal(Boolean(ability.innatePassive), tags.includes('innate-passive'), key);
    details.set(key, tags);
    if (!ability.innatePassive) {
      if (ability.icon) assert.ok(icons[ability.icon.replace(/^assets\//, '')], key);
      else labelledFallback.add(key);
    }
  }
}
assert.deepEqual([...labelledFallback].sort(), visibleWithNameFallback);
const src = fs.readFileSync(path.join(dir, '../web/data.js'), 'utf8');
const context = vm.createContext({
  URLSearchParams,
  location: {search: '?source=import'},
  fetch: async url => ({
    ok: true,
    json: async () => (url === 'assets/catalog.json' ? catalog : {heroNames: ['juggernaut'], frames: [[0, 0, []]]})
  })
});
const Replay = vm.runInContext(src + '\nReplay', context);
const row = (key, level = 1, cd = 0) => [key, level, cd];
const names = rows => Array.from(Replay.cooldownSlots(rows), r => r[0]);
const cases = require('./player-cases.cjs').open('data', __filename);
(async () => {
  await Replay.get();
  cases.run('visible', {Replay, names, row});
  assert.deepEqual(names([row('future_visible_spell')]), ['future_visible_spell']);
  assert.equal(Replay.cooldownSlots(undefined), undefined);
  console.log(
    'Skill bar metadata, visibility, passive/innate distinction, unbounded ordered slots, and image fallback passed; audited ' +
      Object.keys(officialHeroPageAbilities).length +
      ' official hero profiles.'
  );
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
