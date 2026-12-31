// CLI discovery uses the same checked-in descriptors as execution. It never
// runs the subject under test, compiles classes, imports a DEM or writes logs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {root} = require('./catalog.cjs');
const {belongsTo} = require('./selectors.cjs');
const {scope} = require('./scope.cjs');

function example(selector, stages, output) {
  const flags = stages.map(name => '--stage ' + name);
  if (stages.some(s => s !== 'offline')) flags.push('--replays exports');
  if (stages.includes('raw')) flags.push('--raw raw');
  return ['node scripts/run-battle-tests.cjs', selector, ...flags, '--out results/' + output].join(' ');
}

function describe(registry, options) {
  const {owners, suites, modules, java, groups} = registry;
  if (options.module && !modules.has(options.module)) throw Error('Unknown test module ' + options.module);
  for (const id of options.owners) if (!owners.has(id)) throw Error('Unknown owner ' + id);
  const standalone = [], specialists = [], details = options.owners.length > 0;
  const projections = new Map();
  if (details && !options.legacySuite) {
    for (const [sample, rows] of require('./trace.cjs').byReplay(options.owners)) {
      for (const {id, key, layer} of rows) {
        if (!projections.has(id)) projections.set(id, []);
        projections.get(id).push({sample, key, layer});
      }
    }
  }
  if (!details) for (const [name, module] of modules) {
    if (options.module && options.module !== name) continue;
    const stages = [...new Set(module.tests.map(test => test.stage || 'offline'))];
    standalone.push({name, ...module, run: example('--module ' + name, stages, name)});
  }
  if (!options.module) for (const [id, {kind, owner, manifest}] of owners) {
    if (details && !options.owners.includes(id)) continue;
    const files = fs.readdirSync(owner).filter(file => /(?:\.cjs|Test\.java|^verify_\d{10}\.py|^cases\.json)$/.test(file)).sort();
    const library = registry.android.get(id);
    if (library) files.push(...library);
    const audit = path.join(owner, 'audit');
    if (!options.legacySuite && fs.existsSync(audit)) {
      files.push(...fs.readdirSync(audit).sort().map(name => 'audit/' + name));
    }
    const tests = suites.filter(t => belongsTo(t, registry, id));
    if (!details && !files.length && !tests.length) continue;
    const name = '--owner ' + id;
    const entry = {
      id, kind, directory: path.relative(root, owner).replaceAll('\\', '/'), files,
      run: example(name, ['offline'], id)
    };
    if (library) {
      entry.android = 'node scripts/run-battle-tests.cjs --stage library ' + name + ' --out results/' + id + '-library';
    }
    if (details) {
      entry.skills = manifest.skills;
      entry.eventTalents = manifest.eventTalents || [];
      entry.classes = [...java].filter(([, source]) => source === id).map(([name]) => name);
      entry.tests = tests;
      entry.traces = projections.get(id) || [];
      entry.samples = scope(registry, {...options, owners: [id], stages: ['real']});
      entry.replay = example(name, ['real', 'raw', 'page', 'measure'], id + '-replays');
    }
    specialists.push(entry);
  }
  return {
    samples: Object.fromEntries(Object.entries(groups).map(([name, ids]) => [name, ids.length])),
    modules: standalone, owners: specialists
  };
}
module.exports = {describe};
