#!/usr/bin/env node
// Plan only. Derive the expected owners from the files on disk independently
// of the registry. Use the same option parsing and planning code as the CLI.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parse} = require('../../../scripts/run-battle-tests.cjs');
const {catalog, root} = require('../../../scripts/battle-tests/catalog.cjs');
const {plan} = require('../../../scripts/battle-tests/plan.cjs');

function sources() {
  const seen = new Set(), directories = [];
  for (const kind of ['heroes', 'items', 'units']) {
    const base = path.join(root, 'battle', kind);
    for (const id of fs.readdirSync(base).sort()) {
      const dir = path.join(base, id);
      if (!fs.existsSync(path.join(dir, 'manifest.json'))) continue;
      assert(!seen.has(id), id);
      seen.add(id);
      const files = fs.readdirSync(dir).sort();
      const library = path.join(dir, 'android');
      const java = files.filter(name => name.endsWith('Test.java')).map(name => name.slice(0,-5));
      const android = fs.existsSync(library) ? fs.readdirSync(library).sort()
        .filter(name => name.endsWith('Test.java')).map(name => id + '/android/' + name) : [];
      // A manifest-only directory can later receive a new private test. Check
      // that path in a plan without creating an empty implementation file.
      const test = ['index.js', 'inventory.cjs', 'test.cjs'].find(name => files.includes(name));
      directories.push({kind, id, java, android, inventory:files.includes('inventory.cjs'),
        privatePath:'battle/' + kind + '/' + id + '/' + (test || 'test.cjs'), existing:Boolean(test)});
    }
  }
  return directories;
}

function inspect({id, java, inventory}, {impact, jobs}) {
  assert.equal(impact.full, false, id);
  assert.deepEqual(impact.owners, [id], id);
  assert(jobs.length > 0, id);
  assert.equal(new Set(jobs.map(j => j.key)).size, jobs.length, id);
  const parser = jobs.filter(j => j.script === 'scripts/test-parser.sh' && j.variant === 'owners');
  assert.equal(parser.length, java.length ? 1 : 0, id);
  assert.deepEqual(parser[0]?.args || [], java, id);
  assert.deepEqual(parser[0]?.checks || [], java, id);
  let found = 0;
  for (const job of jobs) {
    assert.equal(job.stage, 'offline');
    if (job.script === 'scripts/test-battle-inventory.cjs') ++found;
    if (job.select === 'owners') assert.deepEqual(job.args.slice(0,2), ['--owner', id], job.key);
    if (job.select === 'player') assert.equal(job.env.PLAYER_TEST_OWNERS, id, job.key);
  }
  assert.equal(found, Number(inventory), id);
}

function verify() {
  const registry = catalog(), all = sources();
  const select = (...args) => plan(registry, parse(['--plan', ...args]));
  const rows = [['类型', '来源', '对照路径', '已有文件', '离线任务', '解析器类', 'Android 类', '物品栏']];
  assert.deepEqual([...registry.owners.keys()].sort(), all.map(row => row.id).sort());
  for (const row of all) {
    const {id, kind, privatePath, existing, java, android, inventory} = row;
    const direct = select('--stage', 'offline', '--owner', id);
    const changed = select('--stage', 'offline', '--changed', privatePath);
    assert.deepEqual(changed, direct, id);
    inspect(row, direct);
    if (android.length) {
      const {impact, jobs} = select('--stage', 'library', '--owner', id);
      assert.deepEqual(impact.owners, [id]);
      assert.equal(jobs.length, 1);
      assert.equal(jobs[0].script, 'android/test/run-library.sh');
      assert.deepEqual(jobs[0].args, ['--owner', id]);
      assert.deepEqual(jobs[0].checks, android);
    }
    rows.push([kind, id, privatePath, +existing, direct.jobs.length, java.length, android.length, +inventory]);
  }
  const full = select('--stage', 'offline', '--full');
  const parser = full.jobs.filter(j => j.script === 'scripts/test-parser.sh' && j.variant === 'owners');
  assert.equal(parser.length, 1);
  assert.deepEqual(parser[0].args, ['BattleOwnerTest']);
  assert.deepEqual(parser[0].checks, all.flatMap(row => row.java));
  assert.equal(registry.android.size, all.filter(row => row.android.length).length);
  for (const file of ['scripts/battle-tests/scope.cjs', 'battle/heroes/new_owner/index.js',
    'battle/heroes/' + all[0].id + '/manifest.json']) {
    const fallback = select('--stage', 'offline', '--changed', file);
    assert.equal(fallback.impact.full, true, file);
    assert.deepEqual(fallback.jobs, full.jobs, file);
  }
  const probe = all.find(row => row.java.length && row.inventory);
  const direct = select('--stage', 'offline', '--owner', probe.id);
  assert.throws(() => inspect({...probe, java:[]}, direct), assert.AssertionError);
  assert.throws(() => inspect({...probe, inventory:false}, direct), assert.AssertionError);
  assert.throws(() => inspect(probe, {...direct, jobs:[...direct.jobs, direct.jobs[0]]}), assert.AssertionError);
  return rows.map(row => row.join('\t') + '\n').join('');
}

if (require.main === module) process.stdout.write(verify());
module.exports = {inspect, verify};
