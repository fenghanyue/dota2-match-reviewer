const player = require('./player-source.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load the same renderer the Android WebView uses without starting playback.
const web = path.resolve(__dirname, '../web');
const ctx = vm.createContext({
  location: {search: ''},
  URLSearchParams,
  fetch: async target => ({
    ok: true,
    json: async () =>
      target === 'assets/catalog.json'
        ? JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog-7.42.json'), 'utf8'))
        : {frames: [[0, 0, []]], heroNames: ['juggernaut']}
  })
});
vm.runInContext(fs.readFileSync(path.join(web, 'data.js'), 'utf8'), ctx);
const replay = player.replay(false);
vm.runInContext(replay, ctx);
const cases = require('./player-cases.cjs').open('data', __filename);
(async () => {
  await vm.runInContext('Replay.get()', ctx);
  const render = (values, group = 'item') => vm.runInContext('icons(values,group)', Object.assign(ctx, {values, group}));
  const mixed = render([null, 'boots', null, ['magic_wand', null, null], null, 'new_unknown_item']);
  assert.equal((mixed.match(/<button /g) || []).length, 3);
  cases.run('labels', {mixed, render});
  assert.match(mixed, /class="replay-art missing-art"/);
  assert.doesNotMatch(mixed, /状态未知/);
  assert.equal((mixed.match(/空栏位/g) || []).length, 3);
  assert.equal((render([null, null, [null, null, null]]).match(/空栏位/g) || []).length, 3);
  assert.match(render([]), /无装备/);
  assert.match(render(undefined), /状态未知/);
  assert.match(render(null), /状态未知/);
  console.log('Replay equipment: empty slots preserved, occupied order and missing art retained, unknown data separate');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
