#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {catalog, root} = require('./battle-tests/catalog.cjs');
const {plan} = require('./battle-tests/plan.cjs');
const {run} = require('./battle-tests/execute.cjs');

function parse(args) {
  const string = {type: 'string'}, flag = {type: 'boolean'}, list = {...string, multiple: true, default: []};
  const {values: v} = parseArgs({args, options: {
    root: string, out: string, replays: string, legacy: string, raw: string, baseline: string, module: list,
    owner: list, changed: list, stage: list, only: list, id: list,
    'legacy-suite': flag, list: flag, plan: flag, full: flag, synthetic: flag, help: flag
  }});
  if (v.help) {
    console.log(`node scripts/run-battle-tests.cjs --out DIR [--stage STAGE ...]
  --full | --owner ID ... | --changed PATH ... | --module MODULE ...
  Repeat --module or --stage to select the union. Each test runs once.
  --replays DIR  exported <id>.json files
  --legacy DIR   prior <suite>/<id>.json exports
  --raw DIR      evidence collected by scripts/collect-battle-evidence.py
  --baseline DIR compare each export byte for byte with its prior export
  --root DIR --legacy-suite   run the original suite against a prior checkout
  --stage offline | real | raw | page | measure | historical | bytes | library
  --stage library --owner ID   run Android owner checks alone or with --replays
  --list         inventory with commands, filter by --module or --owner
  --plan         emit the dependency plan without running the scripts
  --only FILE.cjs | --id MATCH   diagnostic selection, retains asserted groups`);
    return;
  }
  if (v.module.length && (v.owner.length || v.changed.length)) throw Error('Choose a module or an impact selection');
  if (v.list && (v.plan || v.changed.length || v.only.length || v.id.length || v.out || v.full)) {
    throw Error('--list accepts --module or --owner filters. Use --plan for execution selection.');
  }
  const stages = new Set(v.stage);
  if (v.synthetic || (v.module.length || v.list) && !stages.size) stages.add('offline');
  if (!stages.size) for (const name of ['offline', 'real', 'raw', 'page', 'measure']) stages.add(name);
  if (v.baseline) stages.add('bytes');
  for (const name of stages) {
    if (!['offline', 'real', 'raw', 'page', 'measure', 'historical', 'bytes', 'library'].includes(name)) {
      throw Error('Unknown stage ' + name);
    }
  }
  if (v.full && (v.owner.length || v.changed.length || v.module.length || v.only.length || v.id.length)) {
    throw Error('--full cannot be combined with a subset selection');
  }
  if (!v.list && !v.plan && !v.out) throw Error('Use --out with an empty result directory');
  const libraryChecks = stages.has('library') && !v.replays && !v['legacy-suite'] &&
    v.owner.length > 0 && !v.changed.length && !v.id.length;
  if ([...stages].some(s => s !== 'offline' && !(libraryChecks && s === 'library')) && !v.replays) throw Error('Set --replays to the exported JSON directory');
  if (stages.has('bytes') && !v.baseline) throw Error('Set --baseline for byte comparison');
  const replays = path.resolve(v.replays || '.');
  const modules = [...new Set(v.module)];
  return {stages: [...stages], libraryChecks, root: path.resolve(v.root || root), replays, modules,
    module: modules.length === 1 ? modules[0] : undefined,
    raw: path.resolve(v.raw || path.join(replays, '../raw')), legacy: path.resolve(v.legacy || path.join(replays, '../legacy')),
    out: v.out && path.resolve(v.out), baseline: v.baseline && path.resolve(v.baseline),
    owners: v.owner, changed: v.changed, ids: v.id, only: v.only, legacySuite: !!v['legacy-suite'], plan: !!v.plan, list: !!v.list};
}

function main(args) {
  const options = parse(args);
  if (!options) return;
  const registry = catalog(options);
  if (options.list) {
    const {describe} = require('./battle-tests/describe.cjs');
    return process.stdout.write(JSON.stringify(describe(registry, options), null, 2) + '\n');
  }
  for (const id of options.ids) if (!registry.byId.has(id)) throw Error('Unknown sample ' + id);
  const result = {...plan(registry, options), options};
  const text = JSON.stringify(result, null, 2) + '\n';
  if (options.plan && !options.out) return process.stdout.write(text);
  fs.mkdirSync(options.out, {recursive: true});
  if (fs.readdirSync(options.out).length) throw Error('Expected an empty output directory ' + options.out);
  fs.writeFileSync(path.join(options.out, 'plan.json'), text, {flag: 'wx'});
  if (options.plan) return;
  const summary = run(result, options, registry);
  if (summary.failed || summary.missing) process.exitCode = summary.failed ? 1 : 2;
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {parse};
