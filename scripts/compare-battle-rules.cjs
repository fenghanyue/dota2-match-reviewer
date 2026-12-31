// Compare two independent parses of the same DEM. Identity and public
// records are fixed. Each owner validates its own expected field deltas.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {specialists} = require('./battle-tests/specialists.cjs');
const columns = ['施放','区域','尺寸','波次','弹道段','位移','引导','命中','假腿属性','矢量','跟随',
  '躲避','预警','瞬发','曲线','分身状态','已关联弹道段','直线宽度','独立触发','持续连线','其中带移动消息','本人开关状态'];

function summarize(b, rules) {
  const lookup = new Map();
  const name = i => b.names[b.casts[i]?.[1]];
  function add(key, index, amount = 1) {
    if (!key) return;
    if (!lookup.has(key)) lookup.set(key, Array(columns.length).fill(0));
    lookup.get(key)[index] += amount;
  }
  const casts = rules.filter(rule => rule.cast);
  const links = rules.filter(rule => rule.link);
  for (const [i, row] of b.casts.entries()) {
    add(name(i), 0);
    for (const rule of casts) rule.cast(row, b.names, add);
  }
  for (const row of b.regions) {
    const key = name(row[2]), bits = row[9];
    add(key, 1);
    add(key, 2, +(row[6] > 0));
    add(key, 3, row[12].length / 4);
    add(key, 9, +!!(bits & 512));
    add(key, 10, +!!(bits & 32));
    add(key, 12, +!!((bits & 64) && row[10] > row[0]));
    add(key, 13, +!!(bits & 2048));
    add(key, 15, +!!(bits & 32768));
  }
  for (const row of b.flights) if (row[5]) {
    const key = b.names[row[2]];
    add(key, 4);
    add(key, 16, +(row[6] >= 0));
    if (row[5] === 1 && row[17] === 2) add(key, 14);
    if (row[5] === 2 && row[18] > 0 && row[19] > 0) add(key, 17);
    if (row[5] === 1 && row[15] === 2) add(key, 11);
  }
  for (const row of b.actions || []) if (row[5] >= 2) add(b.names[row[1]], 18);
  for (const row of b.connections || []) {
    add(name(row[2]), 19);
    add(name(row[2]), 20, +(row[8] > 0));
  }
  for (const row of b.moves) add(name(row[2]), 5);
  for (const row of b.channels) add(name(row[2]), 6);
  for (const row of b.hits) add(b.names[row[1]], 7);
  for (const row of b.links) for (const rule of links) rule.link(row, b.names, add);
  return lookup;
}

function compare(file, normal, disabled, only, registry) {
  const read = dir => JSON.parse(fs.readFileSync(path.join(dir, file)));
  const a = read(normal), b = read(disabled);
  for (const key of ['id','mapBuild','duration','startTick','endTick','events','objectives','teams','heroNames','scores','creeps']) {
    assert.deepEqual(a[key], b[key], file + ' ' + key + ' changed');
  }
  const casts = d => d.battle.casts.map(c => [c[0], d.battle.names[c[1]], ...c.slice(2,16)]);
  assert.deepEqual(casts(a), casts(b), file + ' cast identity or source changed');
  const globals = d => d.battle.globals.map(r => r.slice(0,6));
  assert.deepEqual(globals(a), globals(b), file + ' global changed');
  const rules = [...registry.byId.values()];
  const enabled = summarize(a.battle, rules), off = summarize(b.battle, rules), diff = [];
  const owner = registry.byId.get(registry.byKey.get(only));
  for (const key of [...new Set([...enabled.keys(), ...off.keys()])].sort()) {
    const x = enabled.get(key), y = off.get(key);
    for (const [i, field] of columns.entries()) {
      const before = y?.[i] || 0, after = x?.[i] || 0;
      if (before === after) continue;
      const special = owner?.difference?.(a, b, only, key, field, before, after);
      if (special) {
        diff.push(special);
        continue;
      }
      if (only !== '*') assert.equal(key, only, 'unrelated rule changed ' + key);
      diff.push([a.id, key, field, before, after, after - before]);
    }
  }
  console.log(a.id, a.battle.casts.length, 'casts unchanged,', diff.length, 'changed fields');
  return diff;
}

function main(args) {
  const {values, positionals} = parseArgs({args, allowPositionals:true, options:{
    owner:{type:'string', multiple:true, default:[]}, 'self-test':{type:'boolean'}
  }});
  if (values['self-test']) {
    const {byId} = specialists('rule-audit', values.owner);
    assert.ok(byId.size, 'No audit registered for ' + values.owner.join(','));
    for (const [id, rule] of byId) {
      rule.selfTest({summarize: data => summarize({
        casts:[], regions:[], flights:[], moves:[], channels:[], hits:[], links:[], ...data
      }, [rule])});
      console.log('PASS', id, 'rule comparison');
    }
    return;
  }
  const [normal, disabled, out, only = '*'] = positionals;
  if (!out) throw Error('node scripts/compare-battle-rules.cjs normal-dir disabled-dir report.tsv [disabled-name]');
  const registry = specialists('rule-audit');
  const files = fs.readdirSync(disabled).filter(f => /^\d+\.json$/.test(f)).sort();
  assert.ok(files.length);
  const rows = files.flatMap(file => compare(file, normal, disabled, only, registry));
  assert.ok(rows.length, 'no observable differences');
  for (const rule of registry.byId.values()) rule.verify?.(files, only, rows);
  const table = [['比赛','内部名','字段','停用','启用','差额'], ...rows];
  fs.writeFileSync(out, table.map(row => row.join('\t')).join('\n') + '\n');
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {compare, summarize};
