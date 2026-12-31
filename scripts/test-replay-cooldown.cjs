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
  assert.equal((html.match(/<em>/g) || []).length, 3);
  element('#next').onclick();
  cases.run('next', {html: element('#card').innerHTML, has});
  element('#prev').onclick();
  cases.run('previous', {html: element('#card').innerHTML, has});
  assert.doesNotMatch(render('all', 1), /<em>/);
  assert.doesNotMatch(render('all', 1.5), /<em>/);
  for (const at of [0, 1.5]) assert.doesNotMatch(render('rad', at), /<em>/);
  if (process.argv[2]) {
    context.recording = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    vm.runInContext('data=Replay.expandFrames(recording);frames=data.frames;events=[];packState();', context);
    const frames = context.recording.frames;
    const tracks = [
      ['main', slot => slot < 6],
      ['backpack', slot => slot >= 6 && slot < 9],
      ['neutral', slot => slot === 16 || slot === 17]
    ];
    const keyAt = (r, slot) => (slot === 16 || slot === 17 ? r[19]?.[slot - 16] : r[8]?.[slot]);
    const coverage = [];
    for (const [type, pick] of tracks) {
      let found = false,
        reset = null,
        timeout = null;
      search: for (let i = 1; i < frames.length; i++)
        for (let j = 0; j < frames[i][2].length; j++) {
          const a = frames[i - 1][2][j],
            b = frames[i][2][j];
          if (!a || !b) continue;
          for (const [slot, val] of b[21] ?? []) {
            if (!pick(slot)) continue;
            const key = keyAt(b, slot);
            if (!key || keyAt(a, slot) !== key) continue;
            const prior = a[21]?.find(p => p[0] === slot)?.[1];
            if (!prior && val >= 10 && !reset)
              reset = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier: prior, later: val};
            if (!(prior > val && val > 0 && prior - val <= 6)) continue;
            vm.runInContext(`who=${j}`, context);
            const aHtml = render('all', frames[i - 1][1]),
              bHtml = render('all', frames[i][1]);
            assert(has(aHtml, key, (prior / 10).toFixed(1)), type + ' first');
            assert(has(bHtml, key, (val / 10).toFixed(1)), type + ' second');
            assert.doesNotMatch(
              render(context.recording.teams[j] === 2 ? 'dire' : 'rad', frames[i][1]),
              /<em>/,
              type + ' privacy'
            );
            coverage.push({type, key, at: frames[i][1], prior, val});
            found = true;
            break search;
          }
        }
      if (!found && type !== 'backpack' && type !== 'neutral') throw Error('Missing real countdown: ' + type);
      if (!found) console.log(type + ': no changing cooldown pair in this sample, synthetic UI still tested');
      for (let i = 1; i < frames.length && (!reset || !timeout); i++)
        for (let j = 0; j < frames[i][2].length; j++) {
          const a = frames[i - 1][2][j],
            b = frames[i][2][j];
          if (!a || !b) continue;
          const before = new Map(a[21] ?? []),
            after = new Map(b[21] ?? []);
          for (const slot of new Set([...before.keys(), ...after.keys()])) {
            if (!pick(slot)) continue;
            const key = keyAt(b, slot);
            if (!key || keyAt(a, slot) !== key) continue;
            const earlier = before.get(slot),
              later = after.get(slot);
            if (!earlier && later >= 10 && !reset)
              reset = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier, later};
            if (earlier > 0 && earlier <= 5 && !later && !timeout)
              timeout = {j, key, from: frames[i - 1][1], at: frames[i][1], earlier, later};
          }
        }
      if (type === 'main') assert(reset && timeout, type + ' real starts and resets need coverage');
      for (const period of [reset, timeout])
        if (period?.j !== undefined) {
          const {j, key, from, at, earlier, later} = period;
          vm.runInContext(`who=${j}`, context);
          if (earlier) assert(has(render('all', from), key, (earlier / 10).toFixed(1)), key + ' before expiry');
          if (later) assert(has(render('all', at), key, (later / 10).toFixed(1)), key + ' after activation');
          else assert(!has(render('all', at), key, (earlier / 10).toFixed(1)), key + ' after expiry');
        }
      if (reset) console.log(type + ' starts cooldown:', reset);
      if (timeout) console.log(type + ' reaches ready:', timeout);
    }
    console.log('Real DEM #' + context.recording.id + ' cooldown frame pairs:', coverage);
  }
  console.log('Actual replay page: item cooldown overlays, ready/unknown, seek and enemy privacy passed.');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
