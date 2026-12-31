// Rebuild locally from the checked-out modules. Keep input and output hashes
// separate: a source edit during a build must never validate stale bundles.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {withWriter, busy} = require('./build-player-lock.cjs');
const root = path.resolve(__dirname, '..');
const steps = [
  'bundle-battle-catalog.cjs',
  'bundle-battle-index.cjs',
  'bundle-battle-view.cjs',
  'bundle-battle-styles.cjs'
].filter(s => fs.existsSync(path.join(__dirname, s)));
const outputs = ['battle-catalog.js', 'battle-index.js'];
if (steps.includes('bundle-battle-view.cjs'))
  outputs.push(
    'battle-draw.js',
    'report-player.js',
    'library.js',
    'equipment.js',
    'breakdown.js',
    'report.js',
    'data.js',
    'common.js',
    'battle-status.js',
    'player-controls.js'
  );
if (steps.includes('bundle-battle-styles.cjs')) outputs.push(...require('./bundle-battle-styles.cjs').sheets);
const stamp = path.join(root, '.battle-player-cache');

function digest(files) {
  const h = crypto.createHash('sha256');
  for (const file of files) {
    const data = fs.readFileSync(path.resolve(root, file));
    h.update(file).update('\0').update(String(data.length)).update('\0').update(data);
  }
  return h.digest('hex');
}
function sourcesDigest() {
  const inputs = [...steps, 'build-player.cjs', 'build-player-lock.cjs', 'bundle-labels.cjs'].map(
    file => 'scripts/' + file
  );
  function visit(dir) {
    if (!fs.existsSync(path.resolve(root, dir))) return;
    const files = fs.readdirSync(path.resolve(root, dir), {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const entry of files) {
      const file = dir + '/' + entry.name;
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile()) {
        // Ownership, labels and scene layout affect the browser bundle.
        // Replay assertions and parser-only signal lists do not.
        const manifest = entry.name === 'manifest.json' || entry.name === 'metadata.json';
        if (file.endsWith('.js') || file.endsWith('.css') || manifest || file === 'web/battle/layout.json') inputs.push(file);
      }
    }
  }
  for (const dir of ['battle', 'web/battle', 'web/battle-view', 'web/replay']) visit(dir);
  return digest(inputs);
}
function outputsDigest() {
  return digest(outputs.map(out => 'web/' + out));
}
function current() {
  try {
    const stored = fs.readFileSync(stamp, 'utf8');
    const input = sourcesDigest();
    return stored === input + ':' + outputsDigest() && input;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}
function run(check = false) {
  for (const file of steps) {
    const args = [path.resolve(__dirname, file)];
    if (check) args.push('--check');
    execFileSync(process.execPath, args, {cwd: root, stdio: 'inherit'});
  }
}
function build(force, check) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const cached = !force && current();
    if (cached && !check) return;
    let before;
    try {
      before = cached || sourcesDigest();
      if (!cached) run();
      if (check) run(true);
      const outputs = outputsDigest();
      if (before !== sourcesDigest()) continue;
      const tmp = stamp + '.' + process.pid;
      fs.writeFileSync(tmp, before + ':' + outputs);
      fs.renameSync(tmp, stamp);
      return;
    } catch (error) {
      // A source may have been renamed or edited while a bundler was reading it.
      // Keep a genuine build error intact when the checkout is stable.
      if (attempt < 5) {
        if (error.code === 'ENOENT') continue;
        try {
          if (before && before !== sourcesDigest()) continue;
        } catch (retry) {
          if (retry.code === 'ENOENT') continue;
          throw retry;
        }
      }
      throw error;
    }
  }
  throw Error('Player sources changed during six consecutive builds; no new cache stamp was published');
}
function ensure(force = false, check = false) {
  if (!force && !check && !busy() && current() && !busy()) return;
  withWriter(() => build(force, check));
}
if (require.main === module) ensure(!process.argv.includes('--if-needed'), process.argv.includes('--check'));
module.exports = {ensure};
