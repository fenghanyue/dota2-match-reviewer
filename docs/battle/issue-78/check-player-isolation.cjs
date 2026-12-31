// Extra isolation evidence for #78. Run each registered player test in its
// own Node process and inspect exactly which source-local rules it loaded.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {parseArgs} = require('node:util');
const root = path.dirname(fs.realpathSync(path.resolve(__dirname, '../../../scripts')));
const read = file => fs.readFileSync(file, 'utf8');
const relative = file => path.relative(root, file).split(path.sep).join('/');

function watch() {
  // The child writes only its require cache evidence to a dedicated pipe.
  process.once('exit', () => {
    const loaded = Object.keys(require.cache)
      .map(relative)
      .filter(name => /^battle\/[^/]+\/[^/]+\/player\.cjs$/.test(name));
    fs.writeSync(3, JSON.stringify(loaded));
  });
}

function registered({stage, owner}) {
  const directory = path.join(root, 'scripts/battle-tests/modules');
  const result = [];
  for (const file of fs
    .readdirSync(directory)
    .filter(name => /^player-.*\.json$/.test(name))
    .sort()) {
    for (const test of JSON.parse(read(path.join(directory, file))).tests) {
      if (test.select !== 'player') continue;
      const kind = test.stage || 'offline';
      if (stage !== 'all' && stage !== kind) continue;
      assert.ok(['offline', 'real', 'page'].includes(kind));
      assert.deepEqual(test.args || [], kind === 'offline' ? [] : ['{file}']);
      if (kind !== 'offline') assert.ok(test.each && test.samples?.length);
      for (const id of [...(test.owners || []), ...(test.events || [])]) {
        if (owner && id !== owner) continue;
        assert.match(id, /^[a-z0-9_]+$/);
        const entries = ['heroes', 'items', 'units', 'events']
          .map(d => 'battle/' + d + '/' + id + '/player.cjs')
          .filter(name => fs.existsSync(path.join(root, name)));
        assert.equal(entries.length, 1, id);
        for (const sample of test.samples || [null]) {
          result.push({stage: kind, script: test.script, owner: id, sample, loaded: entries});
        }
      }
    }
  }
  assert.ok(result.length, 'No player rule selected');
  return result;
}

function run(row, replays) {
  const args = ['--require', __filename, row.script];
  if (row.sample) {
    assert.ok(replays, 'Use --replays DIR for real or page checks');
    args.push(path.resolve(replays, row.sample + '.json'));
  }
  const child = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe', 'pipe'],
    encoding: 'utf8',
    env: {...process.env, PLAYER_TEST_OWNERS: row.owner, PLAYER_ISOLATION_PROBE: '1'}
  });
  if (child.error) throw child.error;
  if (child.status !== 0) throw Error(JSON.stringify(row) + '\n' + child.stdout + '\n' + child.stderr);
  const loaded = JSON.parse(child.output[3]);
  assert.deepEqual(loaded, row.loaded, row.script + ' ' + row.owner);
  return {...row, loaded};
}

function verifySelection(rows, plan = registered({stage: 'all'})) {
  const key = r => JSON.stringify([r.stage, r.script, r.owner, r.sample]);
  const todo = new Map(plan.map(row => [key(row), row]));
  assert.equal(todo.size, plan.length);
  for (const row of rows) {
    assert.deepEqual(row, todo.get(key(row)), key(row));
    todo.delete(key(row));
  }
  assert.equal(todo.size, 0, 'Missing observations');
  return totals(plan);
}

function totals(plan) {
  const count = rows => ({owners: new Set(rows.map(r => r.owner)).size, checks: rows.length});
  const summary = count(plan);
  for (const stage of ['offline', 'real', 'page']) summary[stage] = count(plan.filter(r => r.stage === stage));
  return summary;
}

function main() {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {
      stage: {type: 'string', default: 'all'},
      owner: {type: 'string'},
      replays: {type: 'string'},
      read: {type: 'boolean'}
    }
  });
  const plan = registered(values);
  if (values.read) {
    const rows = positionals.flatMap(file =>
      read(file)
        .trim()
        .split(/\r?\n/)
        .map(line => JSON.parse(line))
    );
    verifySelection(rows, plan);
  } else {
    assert.equal(positionals.length, 0, 'Pipe the output to a new JSONL file');
    for (const row of plan) process.stdout.write(JSON.stringify(run(row, values.replays)) + '\n');
  }
  console.error(JSON.stringify(totals(plan)));
}

if (process.env.PLAYER_ISOLATION_PROBE === '1') watch();
else if (require.main === module) main();
module.exports = {verifySelection};
