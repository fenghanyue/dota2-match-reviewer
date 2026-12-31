'use strict';
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path');
const files = require('./player-source.cjs')
  .files('panels')
  .map(f => fs.readFileSync(path.join(__dirname, '../web', f), 'utf8'));
const elements = new Map();
const element = selector => {
  if (!elements.has(selector)) elements.set(selector, {classList: {toggle() {}, add() {}}});
  return elements.get(selector);
};
const context = vm.createContext({
  URLSearchParams,
  clearInterval,
  location: {search: '?source=import'},
  document: {querySelector: element, querySelectorAll: () => []},
  fetch: async resource => ({
    ok: resource === '/import/replay.json',
    json: async () => ({
      id: 'fixture',
      duration: 10,
      heroNames: ['sniper'],
      teams: [3],
      frames: [
        [
          0,
          0,
          [[8000, 8000, 1, 1, 1, 1, 1, 15, ['boots', null, null, null, null, null, 'blink', null, 'branches'], []]],
          []
        ],
        [15, 0.5, [[8000, 8000, 1, 1, 1, 1, 1, 15, ['blink', null, null, null, null, null, null, 'boots', null], []]], []]
      ]
    })
  })
});
function render(view, at) {
  vm.runInContext(`detail=true;view=${JSON.stringify(view)};seek(${at});`, context);
  return element('#card').innerHTML;
}
function backpack(html) {
  return html.split('class="backpack-gear"')[1]?.split(/class="(?:neutral-gear|agh-pair)/)[0];
}
function inGearRow(html) {
  return html.includes('<div class="slotrow other"><div class="backpack-gear">');
}
const cases = require('./player-cases.cjs').open('controls', __filename);
(async () => {
  for (const source of files) await vm.runInContext(source, context);
  let html = render('all', 0),
    pack = backpack(html);
  assert.doesNotMatch(html, /data-a="details"|>详情</);
  assert.ok(inGearRow(html), 'backpack starts the secondary gear row');
  cases.run('before', {pack, html});
  assert.equal((pack.match(/class="slot "/g) || []).length, 2);
  html = render('dire', 0.5);
  pack = backpack(html);
  cases.run('after', {pack, html});
  assert.equal(backpack(render('rad', 0.5)), undefined);
  cases.run('previous', {backpack, render});
  vm.runInContext('frames[0][2][0][8].length=6', context);
  assert.equal(backpack(render('all', 0)), undefined);
  if (process.argv[2]) {
    context.recording = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    vm.runInContext(
      "data=Replay.expandFrames(recording);frames=data.frames;events=[];who=data.heroNames.indexOf('sniper');packState();",
      context
    );
    const select = name => vm.runInContext('who=data.heroNames.indexOf(' + JSON.stringify(name) + ')', context);
    cases.run('replay', {backpack, render, inGearRow, element, select});
  }
  console.log('Replay page: backpack slot order/holes, seek/move, enemy privacy, and legacy six-slot input passed.');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
