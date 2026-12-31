// Small deterministic tests for impact selection, legacy inputs and exit codes.
// The checkouts, streams and replay ids are independent of Dota mechanics.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {gzipSync} = require('node:zlib');
const {catalog, root} = require('./catalog.cjs');
const {parse} = require('../run-battle-tests.cjs');
const {plan} = require('./plan.cjs');
const {stageInputs, digest} = require('./inputs.cjs');

function registration() {
  const registry = catalog({legacySuite: true}), checkout = catalog();
  assert.deepEqual(['samples', 'units', 'extra'].map(k => registry.groups[k].length), [133, 14, 18]);
  const scripts = fs.readdirSync(path.join(root, 'scripts'))
    .filter(name => /^(test-battle(-.+)?|capture-.+)\.cjs$/.test(name) && name !== 'capture-battle-scenes.cjs');
  const boundaries = new Set(registry.suites.map(test => test.fixtureRank).filter(Boolean));
  for (let rank = 1; rank <= 47; rank++) assert(boundaries.has(rank), 'missing offline boundary case ' + rank);
  const slices = JSON.parse(fs.readFileSync(path.join(root, 'scripts/fixtures/battle/scenes.json')));
  assert.ok(slices.length >= 62, 'incomplete archived scenes');
  const included = new Set(checkout.suites.map(test => path.basename(test.script)));
  for (const script of scripts) assert(included.has(script), 'unregistered script ' + script);
  for (const suite of registry.suites) {
    for (const id of suite.owners || []) assert(registry.owners.has(id), 'unknown owner ' + id);
    assert(fs.existsSync(path.join(root, suite.script)), 'missing script ' + suite.script);
  }
  const offline = (...args) => plan(registry, parse(['--stage', 'offline', '--plan', ...args]));
  const owner = [...registry.owners.keys()].find(id =>
    registry.suites.some(test => test.stage === 'offline' && test.owners?.includes(id)));
  const isolated = offline('--owner', owner);
  assert(!isolated.impact.full);
  assert(isolated.jobs.some(job => job.owners?.includes(owner)));
  const kind = registry.owners.get(owner).kind;
  const changed = '--changed', dir = 'battle/' + kind + '/' + owner + '/';
  assert.deepEqual(offline(changed, dir + 'view.js').jobs, isolated.jobs);
  for (const file of ['parser/BattleExport.java', 'unknown.file', dir + 'manifest.json', dir + 'cases.json']) {
    assert(offline(changed, file).impact.full, file);
  }
  assert.throws(() => offline('--owner', 'unknown-owner'));
  assert.throws(() => offline('--owner', owner, '--full'));
  const second = [...registry.owners.keys()].find(id => id !== owner);
  registry.java = new Map([['AlphaTest', owner], ['BetaTest', second], ['AlphaAdditionalTest', owner]]);
  const java = jobs => jobs.filter(job => job.variant === 'owners');
  assert.deepEqual(java(offline('--full').jobs).map(job => job.args), [['AlphaTest', 'BetaTest', 'AlphaAdditionalTest']]);
  assert.deepEqual(java(offline('--owner', owner).jobs).map(job => job.args), [['AlphaTest', 'AlphaAdditionalTest']]);
  const current = plan(checkout, parse(['--stage', 'offline', '--full', '--plan']));
  assert.equal(new Set(current.jobs.map(job => job.key)).size, current.jobs.length);
  if (checkout.java.size) {
    const [batch] = java(current.jobs);
    assert.deepEqual(batch.args, ['BattleOwnerTest']);
    assert.deepEqual(batch.checks, [...checkout.java.keys()]);
    const [owner] = checkout.java.values();
    const single = plan(checkout, parse(['--stage', 'offline', '--owner', owner, '--plan']));
    const [batchForOwner] = java(single.jobs);
    assert.deepEqual(batchForOwner.args, [...checkout.java].filter(([, id]) => id === owner).map(([c]) => c));
    assert.deepEqual(batchForOwner.checks, batchForOwner.args);
  }
  const android = new Map([[owner, ['android/AlphaTest.java']], [second, ['android/BetaTest.java']]]);
  const library = (...args) => plan({...checkout, android}, parse(['--stage', 'library', '--plan', ...args])).jobs;
  const [constructed] = library('--owner', owner);
  assert.deepEqual(constructed.ids, []);
  assert.deepEqual(constructed.checks, [owner + '/android/AlphaTest.java']);
  assert.deepEqual(constructed.args, ['--owner', owner]);
  assert.equal(library('--owner', owner, '--owner', second)[0].checks.length, 2);
  const [replayed] = library('--full', '--replays', '.');
  assert.deepEqual(replayed.ids, checkout.groups.all);
  assert.deepEqual(replayed.args, ['{files}']);
  assert.deepEqual(library('--legacy-suite', '--owner', owner, '--replays', '.')[0].ids, checkout.groups.all);
  assert.throws(() => library('--legacy-suite', '--owner', owner));
  assert.throws(() => library('--full'));
  const player = {
    script: 'player.test', owners: [owner], stage: 'offline', module: 'sample-player', select: 'player',
    env: {KEEP_ME: 'unchanged'}, args: ['--input']
  };
  const {groups} = checkout;
  const modulesForPlayer = new Map(checkout.modules).set(player.module, {tests: [player]});
  const fake = {...checkout, modules: modulesForPlayer, suites: [
    player, {...player, stage: 'real', each: true, samples: groups.extra, args: ['{file}']},
    {...player, script: 'owner.test', module: undefined, select: 'owners'}
  ]};
  const selectedJobs = (...args) => plan(fake, parse(['--plan', '--stage', 'offline', ...args])).jobs;
  const [selected, ownersJob] = selectedJobs('--owner', owner);
  assert.deepEqual(selected.args, player.args);
  assert.deepEqual(selected.env, {KEEP_ME: 'unchanged', PLAYER_TEST_OWNERS: owner});
  assert.deepEqual(ownersJob.args, ['--owner', owner, '--input']);
  assert.deepEqual(selectedJobs('--full')[0].env, player.env);
  assert.deepEqual(selectedJobs('--module', player.module)[0].env, player.env);
  const realModule = selectedJobs('--module', player.module, '--stage', 'real', '--replays', '.');
  assert.deepEqual(realModule.slice(1).flatMap(test => test.ids), groups.extra);
  assert.deepEqual(realModule[1].args, ['{file}']);
  const {describe} = require('./describe.cjs');
  const [name] = checkout.modules.keys();
  const union = ['--module', player.module, '--module', name, '--module', player.module];
  const both = describe(fake, parse(['--list', ...union]));
  assert.deepEqual(both.modules.map(m => m.name), [name, player.module]);
  assert.deepEqual(both.owners, []);
  const combined = {...fake, suites: [...fake.suites, {...player, module: name}]};
  const optionsBoth = parse(['--plan', ...union, '--stage', 'real', '--stage', 'offline',
    '--stage', 'real', '--replays', '.']);
  assert.deepEqual(optionsBoth.stages, ['real', 'offline']);
  const multi = plan(combined, optionsBoth);
  assert.deepEqual(multi.impact.modules, [player.module, name]);
  assert.equal(multi.jobs.length, groups.extra.length + 2);
  assert.deepEqual(multi.jobs.slice(-2).map(job => job.module), [player.module, name]);
  assert.deepEqual(multi.jobs.slice(0, -2).flatMap(job => job.ids), groups.extra);
  assert.throws(() => selectedJobs('--module', 'absent', ...union), /Unknown test module/);
  assert.throws(() => describe(fake, parse(['--list', '--module', 'absent', ...union])), /Unknown test module/);
  assert.throws(() => parse(['--full', '--plan', ...union]), /subset/);
  const modules = describe(checkout, parse(['--list', '--module', name]));
  assert.deepEqual(modules.modules.map(m => m.name), [name]);
  assert.equal(modules.owners.length, 0);
  assert.ok(modules.modules[0].run.includes('--module ' + name));
  const details = describe(checkout, parse(['--list', '--owner', owner]));
  assert.deepEqual(details.owners.map(m => m.id), [owner]);
  assert.ok(details.owners[0].run.includes('--owner ' + owner));
  assert.equal(details.modules.length, 0);
  assert.throws(() => parse(['--list', '--owner', owner, '--module', name]));
  assert.throws(() => parse(['--list', '--plan']));
  for (const test of checkout.suites.filter(t => t.currentOnly && t.stage === 'offline')) {
    assert.ok(!registry.suites.some(old => old.script === test.script));
    for (const owner of test.owners) {
      const result = plan(checkout, parse(['--stage', 'offline', '--owner', owner, '--plan']));
      assert.ok(result.jobs.some(job => job.script === test.script), 'interaction not selected for ' + owner);
    }
  }
  const options = parse(['--stage', 'real', '--stage', 'measure', '--replays', '.', '--plan']);
  const all = plan(registry, options);
  assert.equal(all.jobs.filter(test => test.stage === 'measure' && test.args.includes('--full')).length, 1);
  const history = all.jobs.flatMap(test => test.old);
  assert.equal(history.length, [...registry.history.values()].flat().length);
  const group = all.jobs.find(test => test.stage === 'real' && test.ids.length > 2 && !test.select);
  const subset = plan(registry, {...options, ids: [group.ids[0]]});
  assert.deepEqual(subset.jobs.find(test => test.key === group.key).ids, group.ids);
  assert(!subset.jobs.some(test => test.args?.includes('--full')));
}

function evidence() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-input-'));
  try {
    const id = '1234567890';
    const catalog = {byId: new Map([[id, {sha256: 'sha'}]])};
    const dir = path.join(tmp, id), data = path.join(tmp, id + '.json');
    const test = {stage: 'raw', ids: [id], old: [], streams: ['row'], args: ['{file}', '{row}']};
    const options = {replays: tmp, raw: tmp};
    const stage = () => stageInputs(test, options, catalog, fs.mkdtempSync(path.join(tmp, 'step-')), tmp);
    assert.equal(stage().missing.length, 2);
    fs.mkdirSync(dir);
    fs.writeFileSync(data, '{"id":"9876543210"}');
    assert.throws(stage, /wrong replay/);
    fs.writeFileSync(data, JSON.stringify({id}));
    const stream = path.join(dir, 'row.gz');
    fs.writeFileSync(stream, gzipSync('proof'));
    const save = dem => fs.writeFileSync(path.join(dir, 'evidence.json'),
      JSON.stringify({id, dem, sha256: {'row.gz': digest(stream)}}));
    save('other');
    assert.throws(stage, /different DEM/);
    save('sha');
    const {args} = stage();
    assert.equal(args[0], data);
    assert.equal(fs.readFileSync(args[1], 'utf8'), 'proof');
    fs.writeFileSync(stream, gzipSync('shortened'));
    assert.throws(stage, /invalid audit stream/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
}
registration();
evidence();
console.log('PASS test inventory, impact selection, group sizes, altered and missing evidence');
