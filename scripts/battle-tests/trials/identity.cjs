// Compare a job only within a single round, checkout, source snapshot,
// runtime configuration and ordered list of content-addressed inputs.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {digest} = require('../inputs.cjs');

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  }
  return value;
}
const sha = data => createHash('sha256').update(JSON.stringify(canonical(data))).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', {flag:'wx'});

function tree(directory, accept = () => true) {
  const files = {};
  function visit(base) {
    for (const item of fs.readdirSync(path.join(directory, base), {withFileTypes:true})) {
      const key = path.join(base, item.name);
      if (!accept(key, item)) continue;
      if (item.isDirectory()) visit(key);
      else {
        assert(item.isFile(), 'not a regular file: ' + key);
        files[key] = digest(path.join(directory, key));
      }
    }
  }
  visit('');
  return files;
}

// The scheduler itself is recorded separately. Domain tests, fixtures, UI,
// generated assets and the datasets read by the assertions are all included.
function sources(root) {
  const build = path.join(root, 'scripts/build-player.cjs');
  if (fs.existsSync(build)) require(build).ensure();
  const snapshot = {driver:{}};
  for (const name of ['inputs.cjs','execute.cjs','pairs.cjs','cpu.cjs','build-cache.cjs']) {
    snapshot.driver[name] = digest(path.resolve(__dirname, '..', name));
  }
  for (const dir of ['battle','web','scripts','parser','docs/battle']) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    snapshot[dir] = tree(base, (key, entry) => {
      if (['__pycache__','.git','node_modules'].includes(entry.name)) return false;
      if (dir === 'docs/battle') return !key.startsWith('issue-78') && (entry.isDirectory() || !key.endsWith('.md'));
      if (dir === 'parser') return entry.isDirectory() || key.endsWith('.py');
      if (dir === 'battle') return !key.endsWith('.java');
      if (dir !== 'scripts') return true;
      if (key.startsWith('fixtures/battle/dependencies.tsv')) return false;
      if (/^battle-tests\/(?:trials|performance|regression|parts|modules)(?:\/|$)/.test(key)) return false;
      return entry.isDirectory() || !/\.(?:java|class|pyc)$/.test(key);
    });
  }
  return snapshot;
}

function runtime() {
  const proc = file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : null;
  const cpus = proc('/proc/self/status')?.match(/^Cpus_allowed_list:\s*(.+)$/m)?.[1];
  const keys = [
    'NODE_PATH','NODE_OPTIONS','LANG','LC_ALL','TZ','PYTHONHASHSEED','PYTHONPATH',
    'CHROME_BIN','CHROMIUM_PATH','PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH',
    'REPLAY_BOUNDARY_VISION','PLAYER_TEST_OWNERS','MATCH58','BASELINE58','STILL_ONLY',
    'IO_SHOTS','IO_SPIRIT_DIR','OMP_NUM_THREADS','UNIT_VIDEO','PLAYWRIGHT_MODULE',
    'CENTAUR_RIDE_ID','CENTAUR_RIDE_TIME','REPLAY_ASSET_ROOT','REPLAY_AUDIT_VERBOSE'
  ];
  const browser = process.env.CHROME_BIN || process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  const python = execFileSync('python3', ['-c','import sys;print(sys.executable)'], {encoding:'utf8'}).trim();
  const ffmpeg = (process.env.PATH || '').split(path.delimiter).map(d => path.join(d, 'ffmpeg'))
    .find(file => fs.existsSync(file) && fs.statSync(file).isFile());
  const executables = {};
  for (const file of [process.execPath, python, ffmpeg, browser, '/usr/lib/chromium/chromium']) {
    if (file && fs.existsSync(file)) executables[file] = digest(file);
  }
  const libraries = {};
  for (const name of ['playwright','playwright-core']) {
    let file;
    try { file = require.resolve(name + '/package.json'); } catch { continue; }
    libraries[name] = {
      version:read(file).version, file, digest:digest(file),
      code:sha(tree(path.dirname(file), (key, entry) => !['.local-browsers','node_modules'].includes(entry.name)))
    };
  }
  const conditions = {
    os:[os.platform(), os.arch(), os.release()], model:os.cpus()[0]?.model,
    cores:os.availableParallelism(), quota:proc('/sys/fs/cgroup/cpu.max'),
    memory:proc('/sys/fs/cgroup/memory.max'), node:process.version, executables, libraries,
    env:Object.fromEntries(keys.map(key => [key, process.env[key] ?? null]))
  };
  return {conditions, affinity:cpus || null};
}

function subject(options) {
  const root = options.root, files = sources(root), environment = runtime();
  const identity = {
    root, legacySuite:options.legacySuite, sources:sha(files), environment:sha(environment.conditions)
  };
  return {files, environment, identity};
}

function inputPaths(job) {
  const keys = [];
  for (const id of job.ids) {
    keys.push('replays/' + id + '.json');
    if (job.stream || job.streams) {
      keys.push('raw/' + id + '/evidence.json');
      for (const stream of job.streams || [job.stream]) keys.push('raw/' + id + '/' + stream + '.gz');
    }
  }
  for (const id of job.old) keys.push('legacy/' + job.legacy + '/' + id + '.json');
  for (const key of keys) assert.match(key, /^(?:replays|raw|legacy)\/[a-zA-Z0-9_./-]+$/);
  return keys;
}

function locate(key, options) {
  const [root, ...rest] = key.split('/');
  const file = path.resolve(options[root], ...rest);
  assert(file.startsWith(options[root] + path.sep), 'outside input tree');
  return file;
}

function inputs(jobs, options) {
  const files = {};
  for (const key of new Set(jobs.flatMap(inputPaths))) {
    const file = locate(key, options);
    files[key] = fs.existsSync(file) ? digest(file) : null;
  }
  return files;
}

function fingerprint(job, round, identity, files) {
  const evidence = inputPaths(job).map(key => {
    assert(Object.hasOwn(files, key), 'missing evidence key ' + key);
    return [key, files[key]];
  });
  return sha({schema:1, round, identity, job, evidence});
}
module.exports = {read, write, sha, tree, subject, inputs, locate, inputPaths, fingerprint};
