// The historical script keeps the accumulator in module scope. Expose its
// finished per-match maps only after the final assertion, on one pinned source.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createRequire} = require('node:module');
const {createHash} = require('node:crypto');
const {digest} = require('../inputs.cjs');
const original = '20b8c2c396e797abe2e40f1c495a8c07b2eac7bc72daf27b33e411a5a2958c43';
const tables = ['roster','definitions','variants','outliers','summonRows','samples','edgeCases',
  'unknown','switches','proofs','views','errors','cohorts','byKey','innateRows','aimRows','timing','mapChecks'];

function legacy(file) {
  assert.equal(digest(file), original, 'expected scripts/measure-battle.cjs at 13d3fb0');
  const text = fs.readFileSync(file, 'utf8');
  const close = text.indexOf('\n}\n\nconst status=', text.indexOf('function inspect(file,full)'));
  assert.ok(close > text.indexOf("errors.push([id,'size',text.length])"));
  const program = text.slice(0, close) + '\n return {rows,earliest,evidence};' + text.slice(close) +
    '\nregister(); return {inspect,generate,entry,form,when,' + tables.join(',') + '};';
  const make = vm.compileFunction(program, ['require','module','__filename','__dirname'], {filename: file});
  const local = createRequire(file);
  return () => make(local, {}, file, path.dirname(file));
}

function subject(root, prior) {
  const dir = path.join(root, 'scripts'), file = path.join(dir, 'measure-battle.cjs');
  if (prior) return legacy(file);
  const files = name => path.join(dir, 'battle-tests', 'measure', name + '.cjs');
  const {createInventory} = require(files('inventory'));
  const {inspect} = require(files('inspect'));
  const {generate} = require(files('write'));
  const {when} = require(files('helpers'));
  return () => {
    const ctx = createInventory();
    return {...ctx, when,
      inspect: (file, full) => inspect(file, full, ctx),
      generate: (dir, full) => generate(dir, full, ctx)};
  };
}

// Include the evaluated JS, independent test rules and version inputs. A
// changed checkout cannot silently consume another build's checkpoints.
function inventory(root, prior) {
  const files = new Set(['scripts/measure-battle.cjs', 'scripts/fixtures/battle/samples.csv',
    'scripts/fixtures/battle/baseline-19.csv']);
  for (const name of ['catalog', 'battle-behavior', 'items-coverage', 'skills-coverage']) {
    files.add('scripts/' + name + '-7.42.json');
  }
  if (prior) for (const name of ['BattleRules','BattleExport']) files.add('parser/' + name + '.java');
  function include(dir, pattern) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (pattern.test(file)) files.add(dir + '/' + file);
    }
  }
  include('web', /\.js$/);
  include('scripts', /^(?:battle-(?:mechanics|timing|innates|evidence)|check-battle-vision|test-battle|player-source)\.cjs$/);
  if (!prior) {
    files.delete('scripts/test-battle.cjs');
    files.add('scripts/fixtures/battle/coverage-13d3fb0.json');
    include('web', /(?:\/(?:manifest|metadata|layout)\.json|^replay\.html)$/);
    include('scripts', /^(?:build-player(?:-lock)?|bundle-(?:battle-.+|labels))\.cjs$/);
    include('scripts/battle-tests', /^(?:(?:measure|vision)\/.*|player|specialists|event-keys|records)\.cjs$/);
    include('battle', /\/(?:(?:manifest|metadata)\.json|(?:mechanics|vision|measure|evidence)\.cjs|[^/]+\.js)$/);
  }
  const hash = createHash('sha256').update(process.version);
  const entries = {};
  for (const file of [...files].sort()) {
    entries[file] = digest(path.join(root, file));
    hash.update(file + '\0' + entries[file]);
  }
  return {node: process.version, prior, source: hash.digest('hex'), files: entries};
}
const identity = (root, prior) => inventory(root, prior).source;
module.exports = {subject, identity, inventory, tables};
