'use strict';
require('./build-player.cjs').ensure();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8');
async function resolve(catalog) {
  const calls = [];
  const context = vm.createContext({
    URLSearchParams,
    location: {search: '?source=import'},
    fetch: async resource => {
      calls.push(resource);
      if (resource === 'assets/catalog.json') return {ok: !!catalog, json: async () => catalog};
      return {ok: true, json: async () => ({heroNames: ['bex'], frames: [[0, 0, []]]})};
    }
  });
  const replay = vm.runInContext(source + '\nReplay', context);
  await replay.get();
  assert.deepEqual(calls, ['assets/catalog.json', '/import/replay.json']);
  return replay;
}
const cases = require('./player-cases.cjs').open('data', __filename);
(async () => {
  const art = await resolve({
    heroes: {
      bex: {name: '贝格至友', icon: 'assets/hero-bex.png'},
      beastmaster: {name: '兽王', icon: 'assets/heroes/beastmaster.webp'}
    },
    items: {
      arcane_boots: {name: '奥术鞋', icon: 'assets/item-arcane_boots.png'},
      legacy_item: {name: '测试装备', icon: null}
    },
    abilities: {
      beastmaster_wild_axes: {name: '野性之斧', icon: 'assets/ability-beastmaster_wild_axes.webp'},
      unsafe: {name: '异常技能', icon: 'https://example.com/unsafe.png'},
      parent: {name: '测试', icon: 'assets/../data/report.png'}
    },
    aliases: {hero: {bex_and_bogg: 'bex'}, item: {old_boots: 'arcane_boots'}, ability: {wild_axes: 'beastmaster_wild_axes'}}
  });
  cases.run('aliases', {art});
  assert.equal(art.asset('item', 'legacy_item'), null);
  assert.equal(art.asset('spell', 'unsafe'), null);
  assert.equal(art.asset('spell', 'parent'), null);
  assert.match(art.img('item', 'legacy_item'), /missing-art.*测试装备/);
  assert.match(art.img('item', 'strange_pickup'), /missing-art.*strange pickup/);
  assert.match(art.img('item', null), /empty-art.*空装备栏/);
  assert.match(art.emptyArt('item', '', true), /unknown-art.*状态未知/);
  assert.doesNotMatch(art.minimapIcon('unknown_hero'), /minimap\//);
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog-7.42.json'), 'utf8'));
  const actual = await resolve(catalog);
  for (const id of Object.keys(catalog.heroes)) {
    assert.ok(actual.minimapIcon('npc_dota_hero_' + id).includes('src="assets/minimap/' + id + '.png"'), id);
    assert.ok(!actual.img('hero', id).includes('assets/minimap/'), id + ' roster keeps its portrait');
  }
  cases.run('equipment', {actual});
  assert.equal(actual.neutralIcons(undefined, true), '');
  assert.equal(actual.neutralIcons([null, null], true), '');
  for (const mapBuild of ['dota_v7053', 'dota_v7054', 'dota_v7055', 'dota_v7056', 'dota_v7057']) {
    const map = art.replayMap({mapBuild}, false);
    assert.equal(map.image, 'assets/map.jpg');
    assert.equal(map.tiles, 'assets/map742/');
    assert.deepEqual(Array.from(map.project(16648, 16854)), [50, 50]);
  }
  assert.equal(art.replayMap({id: '9165234123', patch: '7.42c'}, false), null);
  assert.equal(art.replayMap({mapBuild: 'dota_v7058'}, false), null);
  assert.equal(art.replayMap({mapBuild: 'dota_v70540', patch: '7.42'}, false), null);
  assert.equal(art.replayMap({mapBuild: 'dota_v9999'}, true), null);
  assert.equal(art.replayMap({}, false), null);
  assert.equal(art.replayMap({}, true).label, '7.42 底图');
  await require('./test-map-tiles.cjs')();
  cases.run('runes', {actual});
  const silhouettes = new Set();
  function distinct(html, mod) {
    const silhouette = html.match(/<path d="([^"]+)"/)?.[1];
    assert.ok(silhouette && !silhouettes.has(silhouette), mod);
    silhouettes.add(silhouette);
  }
  cases.run('glyphs', {actual, distinct});
  cases.run('official', {actual});
  const old = await resolve(null);
  cases.run('legacy', {old});
  console.log('Artwork catalog, canonical names, safe local paths, and three UI fallback states passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
