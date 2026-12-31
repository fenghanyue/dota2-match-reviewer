#!/usr/bin/env node
// Join two full executions of the original single-input Gyrocopter checks.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const reference = require('../../../../../battle/heroes/gyrocopter/history.json');
const lines = file => fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);

function read(legacy, current) {
  const ids = Object.keys(reference);
  assert.equal(legacy.length, ids.length);
  assert.equal(current.length, ids.length);
  return ids.map((id, i) => {
    const old = JSON.parse(legacy[i]);
    assert.deepEqual(old, {id, sha256:reference[id].e56506a6, ms:221250, missiles:old.missiles});
    assert(Number.isSafeInteger(old.missiles) && old.missiles >= 0);
    if (id === '9166249995') assert(old.missiles > 0);
    const match = /^(\d+) waves (\d+) hit rows (\d+) flak casts (\d+) vision (\[.*\])$/.exec(current[i]);
    assert.equal(match?.[1], id);
    const vision = JSON.parse(match[5]);
    assert.equal(vision.length, 10);
    assert.equal(vision[0], id);
    assert(vision[1].startsWith('dota_'));
    assert(vision.slice(2).every(n => Number.isSafeInteger(n) && n >= 0));
    assert(vision[2] > 0);
    assert(+match[2] > 0 && +match[4] > 0);
    return {id, legacy:old.missiles, waves:+match[2], hits:+match[3], flak:+match[4], vision};
  });
}

function table(before, current) {
  assert.deepEqual(current, before);
  const rows = [['比赛', '旧导弹', '波次', '命中', '高射火炮施法', '地图', '边界时刻', '日志',
    '全局', '定位', '标记', '遮挡', '提示', '隐藏']];
  for (const row of current) {
    rows.push([row.id, row.legacy, row.waves, row.hits, row.flak, ...row.vision.slice(1)]);
  }
  return rows.map(row => row.join('\t') + '\n').join('');
}

function main(args) {
  const string = {type:'string'};
  const {values} = parseArgs({args, options:{before:string, current:string}});
  const load = dir => read(lines(path.join(dir, 'legacy.jsonl')), lines(path.join(dir, 'real.log')));
  process.stdout.write(table(load(values.before), load(values.current)));
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {read, table};
