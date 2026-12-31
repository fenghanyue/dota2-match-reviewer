// Build WebView assertions for the instrumentation APK only. Each owner
// supplies executable checks, real replay ids, expected counts and order.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../..');
const quote = JSON.stringify;
const call = (fn, args = '') => '(' + fn.toString() + ')(' + args + ')';

function registrations() {
  const rules = [], seen = new Set();
  for (const kind of ['heroes', 'items', 'units', 'events']) {
    const dir = path.join(root, 'battle', kind);
    if (!fs.existsSync(dir)) continue;
    for (const owner of fs.readdirSync(dir).sort()) {
      const file = path.join(dir, owner, 'device.cjs');
      if (!fs.existsSync(file)) continue;
      for (const rule of require(file)) {
        const {phase, rank, run, match, label} = rule;
        assert.ok(['initial', 'before', 'after'].includes(phase), file);
        assert.ok(Number.isInteger(rank) && rank >= 0 && !seen.has(phase + rank), file + ' order');
        seen.add(phase + rank);
        assert.equal(typeof run, 'function', file);
        assert.equal(typeof label, 'string', file);
        if (match) assert.match(match, /^\d{10}$/, file);
        if (rule.file) assert.match(rule.file, /^[a-z-]+\.json$/, file);
        rules.push({...rule, owner});
      }
    }
  }
  return rules.sort((a, b) => a.rank - b.rank);
}

// Keep original fixture order. Each row has one declared recipient and
// every recipient must see its expected number of rows.
function fixtureBody(group, samples) {
  if (group[0].object) {
    assert.equal(group.length, 1);
    assert.ok(samples && !Array.isArray(samples));
    return 'return ' + call(group[0].run, '{sample:samples}') + ';';
  }
  assert.ok(Array.isArray(samples));
  const handlers = group.map(rule => rule.run.toString());
  const keyed = group[0].key !== undefined;
  const counts = group.map(rule => keyed ? rule.count : 1);
  const keys = group.map(rule => rule.key);
  if (keyed) {
    assert.ok(keys.every(Boolean) && new Set(keys).size === keys.length);
    assert.ok(counts.every(n => Number.isInteger(n) && n > 0));
  } else group.forEach((rule, i) => assert.equal(rule.index, i, rule.file + ' order'));
  const length = counts.reduce((a, b) => a + b, 0);
  assert.equal(samples.length, length, group[0].file);
  const select = keyed ? quote(keys) + '.indexOf(sample.battle.names[sample.battle.casts[0][1]])' : 'i';
  return `
    if(samples.length!==${length})return 'FAIL fixture count';
    const remaining=${quote(counts)},checks=[${handlers.join(',\n')}];
    for(const [i,sample] of samples.entries()){
      const index=${select};
      if(index<0||--remaining[index]<0)return 'FAIL fixture order or count '+i;
      const result=checks[index]({sample});
      if(result!==undefined)return result;
    }
    if(remaining.some(n=>n!==0))return 'FAIL fixture count';
  `;
}

function buildGroup(group, input) {
  const first = group[0];
  const {phase, match, label, file, zoom, resetView, reportCount, repeat} = first;
  const test = {match, label, file, owners: group.map(r => r.owner)};
  const steps = [];
  for (const row of group) {
    for (const key of ['phase', 'match', 'label', 'file', 'zoom', 'resetView', 'reportCount']) {
      assert.equal(row[key], first[key], 'inconsistent batch ' + label);
    }
  }
  let suffix = '';
  if (phase === 'before') {
    steps.push("stop();setView('all');");
    if (zoom) steps.push('setZoom(' + Number(zoom) + ');');
    steps.push('const at=t=>{seek(t);return battle.at(seekTime,view)};');
    suffix = "+' '+data.id";
  }
  if (file) {
    steps.push('const samples=JSON.parse(raw);');
    steps.push(fixtureBody(group, JSON.parse(input)));
    if (reportCount) suffix = "+' '+samples.length";
  } else {
    for (const rule of group) {
      const expression = call(rule.run, phase === 'before' ? '{at}' : '');
      steps.push('{const result=' + expression + ';if(result!==undefined)return result;}');
    }
  }
  if (resetView) steps.push("setView('all');");
  if (zoom) steps.push('setZoom(1);');
  steps.push('return ' + quote('PASS ' + label) + suffix + ';');
  test.script = (file ? '(raw=>{' : '(()=>{') + steps.join('\n') + (file ? '})(' : '})()');
  new vm.Script(test.script + (file ? quote(input) + ')' : ''));
  if (repeat) {
    assert.equal(group.length, 1);
    test.repeat = {...repeat, count: call(repeat.count), restore: call(repeat.restore)};
    new vm.Script(test.repeat.count);
    new vm.Script(test.repeat.restore);
  }
  return test;
}

function build(out, rules = registrations()) {
  const result = {initial: '', before: [], after: []};
  const batches = new Map();
  for (const rule of rules) {
    if (rule.phase === 'initial') {
      result.initial += '{const error=' + call(rule.run, '{enhanced,all}') + ';if(error!==undefined)return error;}';
      continue;
    }
    const key = quote([rule.phase, rule.match, rule.label]);
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(rule);
  }
  new vm.Script('(()=>{' + result.initial + '})()');
  for (const group of batches.values()) {
    const {phase, file} = group[0];
    let data;
    if (file) {
      data = fs.readFileSync(path.join(root, 'scripts/fixtures/battle', file), 'utf8');
      if (out) fs.writeFileSync(path.join(out, file), data);
    }
    result[phase].push(buildGroup(group, data));
  }
  for (const name of ['tiles.js', 'units.js']) {
    const source = fs.readFileSync(path.join(__dirname, name), 'utf8');
    new vm.Script(source);
    if (out) fs.writeFileSync(path.join(out, name), source);
  }
  if (out) fs.writeFileSync(path.join(out, 'device-checks.json'), quote(result) + '\n');
  return result;
}

if (require.main === module) {
  const out = process.argv[2];
  if (!out) throw Error('Missing instrumentation assets directory');
  build(out);
}
module.exports = {build, registrations};
