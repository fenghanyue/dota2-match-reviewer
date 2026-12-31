// Compare the full set of observed cleave talent hit windows with a trusted
// pre-refactor player. Keep the fixed release acceptance in cleave-hits.cjs.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {same} = require('../../../scripts/compare-battle-index.cjs');
const key = 'special_bonus_cleave_40';

function compare(id, raw, legacy) {
  const before = legacy(JSON.parse(raw)), after = load(JSON.parse(raw));
  const game = after.run('data');
  assert.equal(String(game.id), id);
  assert.equal(after.run('BattleIndex.owner')(key), 'elder_titan');
  const hits = game.battle.hits.filter(row => game.battle.names[row[1]] === key);
  assert(hits.length, id + ' missing cleave hits');
  const times = new Set();
  for (const hit of hits)
    for (let ms = -1; ms <= 360; ms++) times.add(hit[0] + ms);
  // Several victims may share a timestamp. Compare the full ordered list
  // once at each millisecond, then seek backwards and repeat each impact.
  const queries = [...times];
  for (const hit of hits)
    for (const ms of [360, 359, 180, 1, 0, -1, 0]) queries.push(hit[0] + ms);
  const marks = (player, t, side) => player.index.at(t / 1000, side).hits.filter(row => row.key === key);
  const sequence = createHash('sha256'), displayed = {};
  for (const mode of ['default', 'all', 'none', 'ultimate']) {
    for (const player of [before, after]) player.index.p.skillMode = mode;
    for (const side of ['all', 'rad', 'dire']) {
      const label = mode + '-' + side;
      displayed[label] = 0;
      for (const t of queries) {
        const prior = marks(before, t, side), current = marks(after, t, side);
        same(prior, current, id + ' ' + label + ' ' + t);
        sequence.update(JSON.stringify([label, t, prior]) + '\n');
        displayed[label] += prior.length;
      }
    }
  }
  assert(displayed['all-all'] > 0, id + ' no all-view samples');
  return {
    id, sha256: createHash('sha256').update(raw).digest('hex'),
    upgrades: game.skillUpgrades.filter(row => row[3] === key), hits,
    uniqueTimes: times.size, repeatedTimes: queries.length - times.size,
    comparisons: queries.length * Object.keys(displayed).length,
    displayed, sequenceSha256: sequence.digest('hex')
  };
}

function main() {
  const {values, positionals: ids} = parseArgs({allowPositionals: true, options: {
    baseline: {type: 'string'}, input: {type: 'string'}, out: {type: 'string'}
  }});
  assert(values.baseline && values.input && values.out?.endsWith('.jsonl'),
    'Supply --baseline DIR --input DIR --out FILE.jsonl ID1 ID2 ID3');
  assert(ids.length === 3 && new Set(ids).size === 3 && ids.every(id => /^\d{10}$/.test(id)));
  const legacy = require(path.resolve(values.baseline, 'scripts/test-battle.cjs')).load;
  const result = [];
  for (const id of ids.sort()) {
    const raw = fs.readFileSync(path.join(values.input, id + '.json'));
    result.push(compare(id, raw, legacy));
    global.gc?.();
  }
  assert.equal(result.reduce((n, r) => n + r.hits.length, 0), 19);
  assert.equal(result.reduce((n, r) => n + r.upgrades.length, 0), 3);
  fs.writeFileSync(values.out, result.map(row => JSON.stringify(row) + '\n').join(''));
  console.log('PASS 3 talent picks, 19 hits,', result.reduce((n, r) => n + r.comparisons, 0), 'queries');
}
if (require.main === module) main();
module.exports = {compare};
