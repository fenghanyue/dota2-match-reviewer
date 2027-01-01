// Reproduce the timer-order regression without changing the production page.
// Compare complete frames first. Marker labels in this receipt then identify
// the two elements that exchanged positions in the DOM.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const hash = (v) =>
  createHash('sha256')
    .update(typeof v === 'string' ? v : JSON.stringify(v))
    .digest('hex');
const archived = () => JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname, 'labels.json.gz'))));
const id = '9168772455',
  inputHash = '360c09ef5b2baca24dfdaadf64d3c80140436349999ff35560e1eed7a32459e5';
const moments = [1101387, 1101386, 1101388, 1101420, 1101354, 1101387];
const modes = ['default', 'all'],
  sides = ['all', 'rad', 'dire'],
  zooms = [1, 2, 4, 8];

function check(records = archived()) {
  const {initial, corrected} = records;
  const replay = JSON.parse(fs.readFileSync(path.join(__dirname, 'replay.json'), 'utf8'));
  assert.deepEqual([replay.match, replay.inputSha256, replay.priority], [id, inputHash, 110]);
  const all = fs
    .readFileSync(path.join(__dirname, 'windows.jsonl'), 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line));
  const evidence = all.find((row) => row.match === id && row.priority === replay.priority);
  const active = evidence.rows.filter(([, start, end]) => start <= moments[0] && moments[0] < end);
  assert.deepEqual(
    active.map((r) => r[0]),
    [645, 662]
  );
  const reference = corrected.states[0].after;
  assert.deepEqual(
    reference.map(([key, t]) => [key, t.label, t.remaining]),
    replay.focus
  );
  assert.deepEqual(
    reference.map(([, t]) => [t.from, t.remaining + moments[0], t.key]),
    active.map((r) => r.slice(1, 4))
  );

  const changes = {};
  for (const [phase, data] of Object.entries({initial, corrected})) {
    assert.equal(data.id, id);
    assert.equal(data.sha256, inputHash);
    let i = 0,
      j = 0,
      diffs = 0;
    for (const mode of modes)
      for (const t of moments)
        for (const side of sides) {
          const state = data.states[j];
          const path = [mode, t, side].join('/');
          assert.deepEqual([state.mode, state.t, state.side], [mode, t, side], path);
          const ids = side === 'dire' ? [9] : [9, 1];
          assert.deepEqual(
            state.before.map(([, timer]) => timer.target),
            ids,
            path
          );
          assert.deepEqual(state.before, initial.states[j].before, path);
          for (const [key, timer] of state.before) {
            const storm = timer.target === 9;
            assert.equal(key, storm ? '9:modifier_razor_eye_of_the_storm' : '1:modifier_alchemist_chemical_rage');
            assert.equal(timer.key, storm ? 'razor_eye_of_the_storm' : 'alchemist_chemical_rage');
            assert.equal(timer.from, storm ? 1072767 : 1082233);
            assert.equal(timer.remaining, (storm ? 1102767 : 1112233) - t);
          }
          assert.deepEqual(state.after, phase === 'initial' ? [...state.before].reverse() : state.before, path);
          j++;
          for (const scale of zooms) {
            const row = data.rows[i],
              before = initial.rows[i++];
            assert.deepEqual([row.mode, row.t, row.side, row.scale], [mode, t, side, scale]);
            assert.equal(row.before, before.before, path);
            for (const key of ['before', 'after']) assert.match(row[key], /^[a-f0-9]{64}$/);
            const swapped = phase === 'initial' && scale === 1 && side !== 'dire';
            const [a, b] = row.labels;
            assert.deepEqual(a, before.labels[0]);
            assert.deepEqual(row.changed, swapped ? ['labels'] : []);
            if (swapped) {
              diffs++;
              assert.notEqual(row.before, row.after);
              assert.match(row.failure, /\.labels\.0\.2 offset /);
              assert.match(a[0].tag, /^风暴之眼 /);
              assert.match(a[1].tag, /^化学狂暴 /);
              assert.deepEqual(b, [a[1], a[0], ...a.slice(2)]);
            } else {
              assert.equal(row.failure, undefined);
              assert.equal(row.before, row.after);
              assert.deepEqual(a, b);
            }
          }
        }
    assert.equal(i, 144);
    assert.equal(j, 36);
    assert.equal(data.rows.length, i);
    assert.equal(data.states.length, j);
    assert.equal(data.frames, i);
    assert.equal(data.changes, diffs);
    assert.equal(diffs, phase === 'initial' ? 24 : 0);
    assert.deepEqual(data.fieldCounts, diffs ? {labels: diffs} : {});
    changes[phase] = diffs;
  }
  return {id, hash: inputHash, frames: corrected.frames, changes};
}

async function compare({baseline, input, after, historical}, records) {
  const repo = path.dirname(fs.realpathSync(path.resolve(__dirname, '../../../../../scripts')));
  const {page, compareFrame} = require(path.join(repo, 'scripts/compare-player.cjs'));
  const artwork = fs.readFileSync(path.join(repo, 'web/assets/catalog.json'), 'utf8');
  const load = (player, dir) => {
    const raw = fs.readFileSync(path.join(dir, id + '.json'), 'utf8');
    assert.equal(hash(raw), inputHash);
    return player.load(raw).battle;
  };
  const left = await page(baseline, artwork, false),
    right = await page(historical || repo, artwork, true);
  const a = load(left, input),
    b = load(right, after || input);
  const receipt = historical ? records.initial : records.corrected;
  let i = 0,
    j = 0;
  for (const mode of modes) {
    if (mode === 'all') {
      left.all();
      right.all();
    }
    for (const t of moments)
      for (const side of sides)
        for (const scale of zooms) {
          const where = [mode, t, side, scale].join('/');
          const f = left.paint(t / 1000, 1, side, scale),
            g = right.paint(t / 1000, 1, side, scale);
          if (scale === 1) {
            const timers = (model) => JSON.parse(JSON.stringify([...model.at(t / 1000, side).skillTimers]));
            const check = receipt.states[j++];
            assert.deepEqual(timers(a), check.before, where);
            assert.deepEqual(timers(b), check.after, where);
          }
          const row = receipt.rows[i++];
          if (row.failure)
            assert.throws(
              () => compareFrame(f, g, where),
              (e) => e.message === row.failure,
              where
            );
          else compareFrame(f, g, where);
          assert.equal(hash(f), row.before, where);
          assert.equal(hash(g), row.after, where);
          assert.deepEqual(
            Object.keys(f).filter((k) => hash(f[k]) !== hash(g[k])),
            row.changed,
            where
          );
          const labels = (x) =>
            JSON.parse(
              JSON.stringify(
                x.labels.map((r) => ({id: r[1], tag: (r[2] || '').match(/aria-label="([^"]+)"/)?.[1] || '', p: r[3]}))
              )
            );
          assert.deepEqual([labels(f), labels(g)], row.labels, where);
        }
  }
  return i;
}

async function main() {
  const options = Object.fromEntries(
    ['baseline', 'input', 'after', 'historical'].map((name) => [name, {type: 'string'}])
  );
  const {values} = parseArgs({options});
  const records = archived(),
    summary = check(records);
  if (Object.keys(values).length) {
    assert.ok(values.baseline && values.input, 'Use --baseline DIR --input DIR [--after DIR] [--historical DIR]');
    summary.replayed = await compare(values, records);
  }
  console.log(JSON.stringify(summary));
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = {check};
