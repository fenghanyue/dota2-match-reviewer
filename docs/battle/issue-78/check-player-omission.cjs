// Compare an isolated player missing the seven sources in the parser drill.
// Full menus must differ by the exact, independently registered static choices.
// Active controls, frame output and all other menu bytes must match.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {page, schedule, compareFrame, validateProfile} = require('../../../scripts/compare-player.cjs');
const {same} = require('../../../scripts/compare-battle-index.cjs');
const {resolver, dependencies} = require('../../../scripts/battle-tests/dependencies.cjs');
const {catalog} = require('../../../scripts/battle-tests/catalog.cjs');
const drill = require('./results/removed-with-invoker.json');
const root = path.dirname(fs.realpathSync(path.resolve(__dirname, '../../../scripts')));
const read = file => fs.readFileSync(file, 'utf8');
const digest = text => createHash('sha256').update(text).digest('hex');

function exclusions(dir) {
  const expected = {global: [], item: [], skill: [], state: []};
  const ids = new Set(drill.excluded);
  const registries = new Set();
  for (const group of ['heroes', 'items', 'units']) {
    for (const owner of fs.readdirSync(path.join(root, 'battle', group))) {
      const name = path.join('battle', group, owner);
      const has = (d, file) => fs.existsSync(path.join(d, name, file));
      if (!has(root, 'manifest.json')) continue;
      assert.ok(!registries.has(owner));
      registries.add(owner);
      assert.equal(has(dir, 'manifest.json'), !ids.has(owner), name);
      if (!ids.has(owner)) continue;
      assert.ok(!fs.existsSync(path.join(dir, name)), name);
      if (group === 'items') expected.item.push(owner);
      if (has(root, 'metadata.json')) {
        const source = JSON.parse(read(path.join(root, name, 'metadata.json')));
        expected.state.push(...Object.keys(source.effects || {}));
      }
    }
  }
  assert.equal(registries.size, drill.registered + ids.size);
  assert.deepEqual(
    fs.readdirSync(path.join(root, 'battle/events')).sort(),
    fs.readdirSync(path.join(dir, 'battle/events')).sort()
  );
  for (const id of ids) assert.ok(registries.has(id), id);
  assert.equal(expected.item.length, 2);
  assert.equal(expected.state.length, 16);
  return expected;
}

function menuDifference(before, after, removed, scope) {
  const [html, quick] = before;
  assert.equal(after[1], quick, scope + ' quick buttons');
  const pending = new Set(removed);
  assert.equal(pending.size, removed.length);
  const retained = html.replace(
    /<button class="mapCheck" data-choice="([^"]+)"[^>]*>[\s\S]*?<\/button>/g,
    (button, key) => {
      if (!removed.includes(key)) return button;
      assert.ok(pending.delete(key), scope + ' duplicate ' + key);
      return '';
    }
  );
  assert.equal(pending.size, 0, scope + ' missing ' + [...pending].join(', '));
  assert.equal(html === after[0], removed.length === 0, scope + ' changed catalog');
  if (retained !== after[0]) {
    let offset = 0;
    while (retained[offset] === after[0][offset]) offset++;
    const peek = s => JSON.stringify(s.slice(Math.max(0, offset - 22), offset + 55));
    throw Error(scope + ' retained byte sequence differs at ' + offset + ' ' + peek(retained) + ' ' + peek(after[0]));
  }
  return {
    scope,
    removed: removed.length,
    full: digest(html),
    retained: digest(retained),
    after: digest(after[0]),
    quick: digest(quick)
  };
}

function verifyControls() {
  const a = '<button class="mapCheck" data-choice="a" aria-pressed="true"><span>A</span></button>';
  const b = '<button class="mapCheck" data-choice="b" aria-pressed="false"><span>B</span></button>';
  const full = [a + b, 'quick'],
    retained = [b, 'quick'];
  assert.equal(menuDifference(full, retained, ['a'], 'control').removed, 1);
  for (const [left, right, keys] of [
    [full, retained, ['b']],
    [full, full, ['a']],
    [full, [b, 'lost'], ['a']],
    [[a + a + b, 'quick'], retained, ['a']],
    [full, [b.replace('false', 'true'), 'quick'], ['a']]
  ]) {
    assert.throws(() => menuDifference(left, right, keys, 'invalid controls'));
  }
}

async function compare(dir, replays) {
  verifyControls();
  const expected = exclusions(dir);
  const raw = fs.readFileSync(path.join(replays, drill.id + '.json'));
  assert.equal(raw.length, drill.bytes);
  assert.equal(digest(raw), drill.sha256);
  const artwork = read(path.join(root, 'web/assets/catalog.json'));
  assert.equal(artwork, read(path.join(dir, 'web/assets/catalog.json')));
  const whole = await page(root, artwork, false);
  const reduced = await page(dir, artwork, true);
  const left = whole.load(raw.toString()),
    right = reduced.load(raw.toString());
  assert.equal(String(left.data.id), drill.id);
  same(left.state, right.state, 'record');
  for (const part of [left, right]) {
    for (const id of drill.excluded) assert.ok(!part.battle.active.has(id), id + ' participated');
  }
  const shots = schedule(left.data);
  const menus = [];
  const stats = {positions: shots.length, frames: 0, statusPanels: 0, canvasOps: 0, canvasLabels: 0, mapPins: 0};
  for (const mode of ['default', 'all']) {
    if (mode === 'all') {
      whole.all();
      reduced.all();
    }
    const time = mode === 'default' ? 0 : left.data.duration;
    for (const side of ['all', 'rad', 'dire']) {
      for (const [group, keys] of Object.entries(expected)) {
        menus.push(
          menuDifference(
            whole.menu(group, side, time),
            reduced.menu(group, side, time),
            keys,
            [mode, side, group].join('/')
          )
        );
      }
    }
    const points =
      mode === 'default'
        ? [
            [0, 0],
            [left.data.duration / 2, 0],
            [left.data.duration, 0]
          ]
        : shots;
    for (const [at, actor] of points) {
      for (const scale of [1, 2, 4, 8]) {
        for (const side of ['all', 'rad', 'dire']) {
          const a = whole.paint(at, actor, side, scale),
            b = reduced.paint(at, actor, side, scale);
          compareFrame(a, b, [mode, at, actor, scale, side].join('/'));
          stats.frames++;
          stats.statusPanels += a.status.length;
          stats.canvasOps += a.ops.length;
          stats.canvasLabels += a.labels.length;
          stats.mapPins += a.pins.length;
        }
      }
    }
  }
  stats.menus = menus.length;
  const trace = reduced.trace(),
    sources = catalog();
  assert.equal(trace.active.length + trace.inactive.length, 848 - drill.excluded.length);
  for (const id of drill.excluded) {
    assert.ok(!trace.active.includes(id) && !trace.inactive.includes(id), id + ' still registered');
  }
  validateProfile(trace, stats, right.battle, dependencies(left.data, sources, resolver(sources)));
  const [header, values] = read(path.join(__dirname, 'player-omitted.tsv'))
    .trim()
    .split(/\r?\n/)
    .map(s => s.split('\t'));
  for (const [key, value] of Object.entries(stats)) assert.equal(String(value), values[header.indexOf(key)], key);
  return {id: drill.id, sha256: drill.sha256, excluded: drill.excluded, expected, stats, menus};
}

if (require.main === module) {
  const [subset, replays] = process.argv.slice(2);
  assert.ok(subset && replays, 'Supply isolated checkout and replay directory');
  compare(path.resolve(subset), path.resolve(replays)).then(r => console.log(JSON.stringify(r, null, 2)));
}
module.exports = {exclusions, menuDifference, compare};
