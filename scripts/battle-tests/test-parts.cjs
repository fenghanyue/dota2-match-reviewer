// Deliberately use two unordered fixtures and independent values in every
// aggregate category. No special case can depend on a particular hero or item.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {parse} = require('../measure-battle-parts.cjs');
const {lock} = require('./parts/lock.cjs');
const {append} = require('./parts/merge.cjs');
const {snapshot, write, read} = require('./parts/store.cjs');
const {when} = require('./measure/helpers.cjs');

function inventory() {
  const roster = new Map([['unit',{games:0,blind:0,builds:new Set(),sample:''}]]);
  const definitions = new Map(), variants = new Map();
  function entry(k) {
    if (!definitions.has(k)) definitions.set(k, {k,origins:new Set(),builds:new Set(),games:new Set(),stats:{}});
    return definitions.get(k);
  }
  function form(row, name) {
    if (!variants.has(row.k)) variants.set(row.k, new Map());
    const forms = variants.get(row.k);
    if (!forms.has(name)) forms.set(name, {sample:'',total:0});
    return forms.get(name);
  }
  return {
    when,entry,form,roster,definitions,variants,cohorts:new Map(),outliers:new Map(),timing:new Map(),byKey:new Map(),
    summonRows:[],samples:[],edgeCases:[],unknown:[],switches:[],proofs:[],views:[],errors:[],innateRows:[],aimRows:[],mapChecks:[]
  };
}

function single(id, value, first) {
  const x = inventory();
  x.samples.push([id,'set','build']);
  x.views.push([id,'build',11]);
  x.roster.set('unit', {games:1,blind:+first,builds:new Set([id]),sample:id});
  x.variants.set('label', new Map([['base',{sample:id,total:value}],['empty',{total:0}]]));
  x.timing.set('signal', {name:'name',ability:'label',kind:'kind',sample:id,logs:value,startMax:value,
    ...first ? {} : {example:id}});
  x.cohorts.set('set', {heroes:new Set(['unit']),games:1,maxBytes:value,stats:{logs:value}});
  x.byKey.set('set', new Map([['label',{logs:value,worst:value}]]));
  x.innateRows.push([id,'set','count','','','','',value,500]);
  x.outliers.set(id, [id,value]);
  x.mapChecks.push([id,value]);
  return snapshot(x, {
    rows:new Map([['label',{logs:value,worst:value}]]),
    earliest:first ? new Map() : new Map([['label',.5]]),
    evidence:first ? new Map() : new Map([['label',.25]])
  });
}

function verify(dir) {
  const source = {node:process.version, prior:false, source:'current', files:{'site.js':'abc'}};
  lock(dir, source);
  lock(dir, source);
  assert.throws(() => lock(dir, {...source, files:{'site.js':'changed'}}), /site.js/);
  assert.throws(() => lock(dir, {...source, files:{}}), /site.js/);
  assert.throws(() => lock(dir, {...source, node:'other'}), /node/);
  const ctx = inventory();
  for (const [id, value] of [['0000000001',8],['0000000002',3]]) {
    const key = {id,source:'current'};
    const rows = single(id, value, value === 8);
    assert.equal(read(dir, key), undefined);
    write(dir, key, rows, {seconds:1});
    const {data} = read(dir, key);
    append(ctx, data);
    assert.throws(() => append(ctx, data), /duplicate match/);
    assert.throws(() => read(dir, {...key, source:'different'}), /changed input/);
    fs.appendFileSync(path.join(dir, id + '.v8.gz'), 'truncated');
    assert.throws(() => read(dir, key), /incomplete checkpoint/);
  }
  const [a, b] = ctx.samples.map(r=>r[0]);
  assert.deepEqual(ctx.mapChecks, [[a,8],[b,3]]);
  assert.equal(ctx.entry('count').stats.innateSpans, 11);
  assert.equal(ctx.entry('count').sample, when(a,.5));
  assert.equal(ctx.entry('label').sample, when(b,.5));
  assert.equal(ctx.entry('label').event, when(b,.25));
  assert.equal(ctx.entry('label').stats.worst, 8);
  assert.equal(ctx.byKey.get('set').get('label').worst, 8);
  assert.equal(ctx.byKey.get('set').get('label').logs, 11);
  assert.equal(ctx.roster.get('unit').games, 2);
  assert.equal(ctx.roster.get('unit').sample, a);
  assert.equal(ctx.cohorts.get('set').maxBytes, 8);
  assert.equal(ctx.cohorts.get('set').stats.logs, 11);
  assert.deepEqual(ctx.form(ctx.entry('label'),'base'), {sample:a,total:11});
  assert.equal(ctx.variants.get('label').size, 1);
  assert.equal(ctx.timing.get('signal').startMax, 8);
  assert.equal(ctx.timing.get('signal').example, b);
  assert.equal(ctx.timing.get('signal').logs, 11);
  const args = ['--parts',dir,'--replays',dir];
  for (const group of ['samples','units','extra']) {
    const base = [...args,'--group',group];
    const all = parse(base);
    const split = [1,2,3].flatMap(i=>parse([...base,'--shard',i+'/3']).ids).sort();
    assert.deepEqual(split, all.ids);
    assert.equal(all.full, group === 'samples');
    assert.throws(()=>parse([...base,'--merge',dir,'--id',all.ids[0]]));
    assert.throws(()=>parse([...base,'--shard','0/2']));
  }
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'measure-parts-'));
try {
  verify(tmp);
  console.log('PASS complete partition, original totals, ordered examples, stale and altered checkpoints');
} finally {
  fs.rmSync(tmp,{force:true,recursive:true});
}
