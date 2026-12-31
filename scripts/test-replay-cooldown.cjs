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
const makeHero = (cd, mask = 15) => [
  8000,
  8000,
  1,
  1,
  1,
  1,
  1,
  mask,
  [null, 'blink', null, null, null, null, null, 'black_king_bar', null],
  [],
  null,
  null,
  0,
  0,
  0,
  0,
  0,
  null,
  null,
  ['pogo_stick', 'enhancement_alert'],
  ['tpscroll', 2],
  cd
];
const context = vm.createContext({
  URLSearchParams,
  clearInterval,
  location: {search: '?source=import'},
  document: {querySelector: element, querySelectorAll: () => []},
  fetch: async resource => ({
    ok: resource === '/import/replay.json',
    json: async () => ({
      id: 'fixture',
      duration: 2,
      heroNames: ['sniper'],
      teams: [3],
      frames: [
        [
          0,
          0,
          [
            makeHero([
              [1, 33],
              [7, 245],
              [15, 799],
              [16, 341]
            ])
          ],
          []
        ],
        [
          15,
          0.5,
          [
            makeHero([
              [1, 28],
              [7, 240],
              [15, 794],
              [16, 336]
            ])
          ],
          []
        ],
        [30, 1, [makeHero([])], []],
        [45, 1.5, [makeHero(undefined, 4)], []]
      ]
    })
  })
});
const render = (view, at) => {
  vm.runInContext(`detail=true;view=${JSON.stringify(view)};seek(${at});`, context);
  return element('#card').innerHTML;
};
const has = (html, key, time) =>
  new RegExp(
    'src="assets/item-' +
      key +
      '\\.png"(?:(?!</button>)[^])*</span>(?:(?!</button>)[^])*?<em>' +
      time.replace('.', '\\.') +
      '</em></button>'
  ).test(html);
const cases = require('./player-cases.cjs').open('controls', __filename);
(async () => {
  for (const source of files) await vm.runInContext(source, context);
  let html = render('all', 0);
  cases.run('synthetic', {html, has});
  cases.run('counterCount', {html});
  element('#next').onclick();
  cases.run('next', {html: element('#card').innerHTML, has});
  element('#prev').onclick();
  cases.run('previous', {html: element('#card').innerHTML, has});
  assert.doesNotMatch(render('all', 1), /<em>/);
  assert.doesNotMatch(render('all', 1.5), /<em>/);
  for (const at of [0, 1.5]) assert.doesNotMatch(render('rad', at), /<em>/);
  // Give each item's constructed checks a fresh recording. The fixture
  // defines the slot, displayed value, transitions and the observer's side.
  cases.run('constructed', {
    has,
    open(input) {
      context.fixture = input;
      vm.runInContext('data=Replay.expandFrames(fixture);frames=data.frames;events=[];who=0;packState();', context);
      return render;
    }
  });
  if (process.argv[2]) {
    context.recording = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    vm.runInContext('data=Replay.expandFrames(recording);frames=data.frames;events=[];packState();', context);
    const fixture = {
      recording: context.recording,
      select: slot => vm.runInContext('who=' + slot, context),
      has,
      render
    };
    cases.run('observations', fixture);
    cases.run('recording', fixture);
  }
  console.log('Actual replay page: item cooldown overlays, ready/unknown, seek and enemy privacy passed.');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
