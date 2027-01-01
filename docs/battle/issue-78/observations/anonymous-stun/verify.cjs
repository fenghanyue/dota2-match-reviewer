// Check the historical error *and* the repaired page. Successful old frames
// must still match the live page byte-for-byte in the comparison harness.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {gunzipSync} = require('node:zlib');

const id = '9168709901';
const sha = '7c1ef52cc49bf6e083a35b7706c9c27ae953fce3cf9aada861236e3c78f30d07';
const phases = ['old', 'current', 'reference', 'repaired'];
const sides = ['all', 'rad', 'dire'];
const modes = ['default', 'all'];
const scales = [1, 2, 4, 8];
const moments = [
  901948, 899866, 899867, 900000, 901947, 901948, 901949, 902168, 902366, 902367, 902368, 901948
];
const cast = 'alchemist_unstable_concoction_throw';
const detail = 'alchemist-stun';
const stun = 'modifier_stunned';
const start = 899867,
  end = 902367;
const link = [start, 8, 23, 3, 16777215, 59429, 5669198, 1836420, 54, end, end - start, 6849931, 14];
const error = "Cannot read properties of null (reading 'startsWith')";
const affected = (ms) => start <= ms && ms < end;
const hidden = (ms, side) => affected(ms) && side === 'dire';
const before = (phase) => ['old', 'current'].includes(phase);
const remaining = (ms) => Math.max(0.1, (end - ms) / 1000).toFixed(1);

function read(root) {
  const data = {};
  for (const phase of phases) {
    const load = (suffix) => JSON.parse(fs.readFileSync(path.join(root, phase + '-' + suffix + '.json')));
    data[phase] = {page: load('page'), frame: load(id)};
    if (phase === 'old' || phase === 'repaired') data[phase].pins = load('pins');
  }
  return data;
}
function archived() {
  return JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname, 'playback.json.gz'))));
}

function expectMark(ms, side) {
  if (!affected(ms) || side === 'rad') return [];
  const publicSource = side === 'all';
  return [
    {
      key: publicSource ? stun : null,
      skill: publicSource ? cast : null,
      rank: 1,
      label: publicSource ? '不稳定化合物 · 眩晕' : '眩晕',
      detail,
      remaining: remaining(ms)
    }
  ];
}

function expectDom(ms, side, mode) {
  if (side === 'rad') return [];
  const states = [];
  if (affected(ms)) {
    const timeout = remaining(ms);
    const cls = 'mapState mapStateIcon mapStateDetail';
    if (side === 'all') {
      states.push([
        8,
        cls + ' mapStateDetail-' + detail,
        '不稳定化合物 · 眩晕 · 剩余 ' + timeout + ' 秒',
        '投掷不稳定' + timeout,
        'assets/catalog/spell-' + cast + '.webp'
      ]);
    } else {
      states.push([8, cls, '眩晕 · 剩余 ' + timeout + ' 秒', '✦' + timeout, null]);
    }
  }
  if (mode === 'all') {
    if (ms <= 900000) states.push([8, 'mapState state5', '其他效果', '•+2', null]);
    else states.push([8, 'mapState state5', '隐身', '•+1', null]);
  }
  return states;
}

function checkPage(data) {
  const {old, current, reference, repaired} = data;
  const total = {};
  for (const phase of phases) {
    const {page} = data[phase];
    assert.deepEqual([page.id, page.input, page.phase], [id, sha, phase]);
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.packet, old.page.packet);
    assert.equal(page.browser, old.page.browser);
    const {heroes, clues, hit, hitKey, size} = page.packet;
    assert.deepEqual([heroes[3], heroes[8]], ['alchemist', 'mirana']);
    assert.deepEqual(clues[0], {i: 630, raw: link, keys: [stun, cast]});
    assert.deepEqual([hit[0], hit[2], hitKey], [901933, 1, 'item_chipped_vest']);
    assert.deepEqual(size, [357, 336]);
    let i = 0,
      failed = 0;
    for (const cfg of modes)
      for (const scale of scales)
        for (const side of sides)
          for (const ms of moments) {
            const row = page.rows[i],
              fixed = repaired.page.rows[i++];
            const tag = [phase, cfg, ms, scale, side].join('/');
            const {error: failure, dom, ...rest} = row;
            assert.deepEqual(
              [row.cfg, row.ms, row.scale, row.side, row.clock, row.map, row.zoom, row.actor],
              [cfg, ms, scale, side, ms, side, scale, scale === 1 ? 1 : 8],
              tag
            );
            const marks = new Map(row.marks).get(8) || [];
            assert.deepEqual(
              marks.filter((m) => m.detail === detail),
              expectMark(ms, side),
              tag
            );
            if (side === 'rad') assert.deepEqual(marks, [], tag);
            if (before(phase) && hidden(ms, side)) {
              const {error: unused, dom: ignored, ...target} = fixed;
              assert.deepEqual(rest, target, tag);
              assert.ok(failure && typeof failure === 'object', tag);
              assert.deepEqual([failure.name, failure.message], ['TypeError', error], tag);
              assert.match(failure.stack[0], /^    at art \(http:\/\/localhost\/battle-.*\.js:\d+:\d+\)$/);
              if (phase === 'old')
                assert.equal(failure.stack[0], '    at art (http://localhost/battle-view.js:79:21)');
              failed++;
            } else {
              assert.equal(failure, null, tag);
              assert.deepEqual(
                dom.filter((d) => d[0] === 8),
                expectDom(ms, side, cfg),
                tag
              );
              assert.deepEqual(row, fixed, tag);
            }
          }
    assert.equal(i, 288);
    assert.equal(page.rows.length, i);
    assert.equal(failed, before(phase) ? 72 : 0);
    total[phase] = {frames: i, failed};
  }
  assert.deepEqual(reference.page.rows, repaired.page.rows);
  assert.deepEqual(
    old.page.rows.map((r) => r.dom),
    current.page.rows.map((r) => r.dom)
  );
  return total;
}

// page.cjs groups by camera before executing repeated seeks. witness.cjs
// groups by seek time, exactly as scripts/compare-player.cjs does in a batch.
// The logical scene for each time/camera/POV must agree in both orders.
function checkFrames(data) {
  const total = {};
  for (const phase of phases) {
    const {frame, page} = data[phase];
    assert.deepEqual([frame.id, frame.input, frame.mode, frame.positions], [id, sha, phase, 356]);
    let i = 0,
      failed = 0;
    for (const mode of modes)
      for (const ms of moments)
        for (const scale of scales)
          for (const side of sides) {
            const row = frame.rows[i],
              fixed = data.repaired.frame.rows[i++];
            const tag = [phase, mode, ms, scale, side].join('/');
            const actual = page.rows.find(
              (r) => r.cfg === mode && r.ms === ms && r.scale === scale && r.side === side
            );
            assert.deepEqual(
              [row.mode, row.ms, row.scale, row.side, row.actor],
              [mode, ms, scale, side, scale === 1 ? 1 : 8],
              tag
            );
            assert.deepEqual(row.details, actual.marks, tag);
            assert.equal(row.source.length, 1);
            const {from, end: until, target, actor, kind, skill, mask, serial} = row.source[0];
            assert.deepEqual(
              [from, until, target, actor, kind, skill, mask, serial],
              [899.867, 902.367, 8, 'alchemist', stun, cast, 14, 59429],
              tag
            );
            assert.equal(row.source[0].visible, side !== 'rad', tag);
            assert.equal(row.source[0].known, side !== 'dire', tag);
            assert.deepEqual(row.source, fixed.source, tag);
            if (before(phase) && hidden(ms, side)) {
              assert.equal(row.error, 'TypeError: ' + error, tag);
              assert.match(row.stack[0], /^    at art \(battle-.*\.js:\d+:\d+\)$/);
              assert.equal(row.sha256, undefined, tag);
              assert.equal(row.labels, undefined, tag);
              failed++;
            } else {
              assert.equal(row.error, undefined, tag);
              assert.match(row.sha256, /^[a-f0-9]{64}$/);
              // Compare like histories exactly. An untouched old run and f5
              // have the same exceptions. The guarded old run and the corrected
              // release both have 288 complete frames. checkPins then accounts
              // for the full differences *between* those two histories.
              const peer = (before(phase) ? data.current : data.repaired).frame.rows[i - 1];
              assert.deepEqual(row, peer, tag);
            }
          }
    assert.equal(i, 288);
    assert.equal(frame.rows.length, i);
    assert.equal(failed, before(phase) ? 72 : 0);
    total[phase] = {frames: i, failed};
  }
  return total;
}
// A crash before updatePins leaves the previous set of focusable buttons
// mounted. Check the *actual* insertion order in both runs. Each new hero
// is mounted in incoming slot order, each surviving hero keeps its place.
function checkPins(data) {
  const history = {};
  for (const phase of ['old', 'repaired']) {
    let live = [],
      index = 0;
    const {frame, pins: receipts} = data[phase];
    const entries = new Map();
    for (const [n, row] of frame.rows.entries()) {
      if (row.error) continue;
      const item = receipts[index++];
      assert.equal(item.row, n);
      assert.equal(item.sha256, row.sha256);
      assert.match(item.body, /^[a-f0-9]{64}$/);
      const next = item.pins.map(([slot, hash]) => {
        assert.ok(Number.isInteger(slot) && slot >= 0 && slot < 10);
        assert.match(hash, /^[a-f0-9]{64}$/);
        return slot;
      });
      assert.equal(new Set(next).size, next.length);
      const expected = live.filter((k) => next.includes(k));
      for (let slot = 0; slot < 10; slot++) {
        if (next.includes(slot) && !live.includes(slot)) expected.push(slot);
      }
      assert.deepEqual(next, expected, phase + ' exact pin order at ' + n);
      live = expected;
      entries.set(n, item);
    }
    assert.equal(receipts.length, index);
    history[phase] = entries;
  }
  const reordered = [];
  for (const [n, original] of history.old) {
    const updated = history.repaired.get(n);
    assert.equal(original.body, updated.body);
    const bySlot = new Map(updated.pins);
    assert.equal(bySlot.size, original.pins.length);
    for (const [slot, hash] of original.pins) assert.equal(bySlot.get(slot), hash);
    if (original.sha256 === updated.sha256) {
      assert.deepEqual(original, updated);
      continue;
    }
    assert.notDeepEqual(original.pins, updated.pins);
    assert.equal(data.old.frame.rows[n].side, 'all');
    assert.ok(data.old.frame.rows[n - 1].error);
    reordered.push(n);
  }
  assert.equal(reordered.length, 57);
  return {afterError: reordered.length, indices: reordered};
}

function check(data = archived()) {
  return {
    id,
    sha256: sha,
    browser: data.old.page.browser,
    pages: checkPage(data),
    frames: checkFrames(data),
    pins: checkPins(data)
  };
}
module.exports = {check, checkPage, checkFrames, archived, read};
if (require.main === module) {
  const root = process.argv[2];
  const data = root ? read(root) : archived();
  console.log(JSON.stringify(check(data)));
}
