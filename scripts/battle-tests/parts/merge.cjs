'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {keyFor, read} = require('./store.cjs');

function counters(target, source, maximum = () => false) {
  for (const [key, value] of Object.entries(source)) {
    assert.equal(typeof value, 'number', 'unexpected statistic ' + key);
    target[key] = maximum(key) ? Math.max(target[key] || 0, value) : (target[key] || 0) + value;
  }
  return target;
}

function timings(target, source) {
  for (const [id, row] of source) {
    const {name, ability, kind, sample, example, ...numbers} = row;
    if (!target.has(id)) target.set(id, {name, ability, kind, sample});
    const sum = target.get(id);
    counters(sum, numbers, key => key.endsWith('Max'));
    if (example && !sum.example) sum.example = example;
  }
}

// Reproduce filename order. In particular, the first absolute event replaces
// an earlier filename-only example. A later innate count alone never does.
function definitions(ctx, data, id, build) {
  for (const [,,key,,,,,spans,first] of data.innateRows) {
    const row = ctx.entry(key);
    row.origins.add('DEM'); row.builds.add(build); row.games.add(id);
    if (!row.sample) row.sample = ctx.when(id, first / 1000);
    counters(row.stats, {innateSpans: spans});
  }
  for (const [key, values] of data.rows) {
    const row = ctx.entry(key);
    row.origins.add('DEM'); row.builds.add(build); row.games.add(id);
    if (!row.sample || !row.sample.includes('@') && data.earliest.has(key)) {
      row.sample = data.earliest.has(key) ? ctx.when(id, data.earliest.get(key)) : id;
    }
    if (!row.event && data.evidence.has(key)) row.event = ctx.when(id, data.evidence.get(key));
    counters(row.stats, values, field => field === 'worst');
    row.stats.worst ||= 0;
  }
  for (const [key, forms] of data.variants) for (const [name, stats] of forms) {
    const {sample, ...numbers} = stats;
    const row = ctx.form(ctx.entry(key), name);
    if (!row.sample) row.sample = sample;
    counters(row, numbers);
  }
}

function cohorts(ctx, data) {
  for (const [group, values] of data.byKey) {
    if (!ctx.byKey.has(group)) ctx.byKey.set(group, new Map());
    const totals = ctx.byKey.get(group);
    for (const [key, row] of values) {
      if (!totals.has(key)) totals.set(key, Object.create(null));
      counters(totals.get(key), row, field => field === 'worst');
    }
  }
  for (const [group, {heroes, games, maxBytes, stats}] of data.cohorts) {
    if (!ctx.cohorts.has(group)) ctx.cohorts.set(group, {heroes:new Set(), games:0, maxBytes:0, stats:{}});
    const target = ctx.cohorts.get(group);
    target.games += games;
    target.maxBytes = Math.max(target.maxBytes, maxBytes);
    for (const hero of heroes) target.heroes.add(hero);
    counters(target.stats, stats);
  }
}

function append(ctx, data) {
  const [id,,build] = data.samples[0];
  assert.ok(!ctx.samples.some(row => row[0] === id), 'duplicate match ' + id);
  for (const [name, source] of data.roster) {
    const hero = ctx.roster.get(name);
    hero.games += source.games;
    hero.blind += source.blind;
    for (const version of source.builds) hero.builds.add(version);
    if (!hero.sample) hero.sample = source.sample;
  }
  definitions(ctx, data, id, build);
  timings(ctx.timing, data.timing);
  cohorts(ctx, data);
  for (const [key, value] of data.outliers) {
    assert.ok(!ctx.outliers.has(key), 'duplicate outlier ' + key);
    ctx.outliers.set(key, value);
  }
  for (const field of ['summonRows','samples','edgeCases','unknown','switches','proofs','views',
    'errors','innateRows','aimRows','mapChecks']) {
    for (const row of data[field]) ctx[field].push(row);
  }
}

function merge(options, ctx) {
  const {ids, parts, output, replays} = options;
  assert(!fs.existsSync(output) || !fs.readdirSync(output).length, 'expected empty report directory');
  for (const id of ids) {
    const file = path.join(replays, id + '.json');
    const result = read(parts, keyFor(options, id, file));
    assert.ok(result, 'missing checkpoint ' + id);
    append(ctx, result.data);
  }
  assert.deepEqual(ctx.samples.map(row => row[0]), ids);
  ctx.generate(output, options.full);
}
module.exports = {append, merge};
