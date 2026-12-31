#!/usr/bin/env node
// Constructed imports for archived item behaviour without a verified use in this corpus.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {inspectPlayer, inspectPage} = require('./driver.cjs');
const root = path.resolve(__dirname, '../../../..');
const {fixture} = require(path.join(root, 'scripts/battle-tests/records.cjs'));
const {catalog} = require(path.join(root, 'scripts/battle-tests/catalog.cjs'));

function recording(key) {
  const data = fixture([
    'sniper', 'lion', 'pudge', 'dazzle', 'juggernaut', 'axe', 'viper', 'windrunner', 'zuus', 'mirana'
  ], [key]);
  data.frames.push([1800, 18, structuredClone(data.frames[2][2])]);
  return Object.assign(data, {
    teams:[2,3,2,2,2,2,3,3,3,3], schema:1, summary:data.teams.map(() => []),
    towerSpec:[], scores:[0,0], scoreEvents:[], itemKeys:[], purchases:[], skillKeys:[],
    frameStep:0.5, tickMs:1000 / 30
  });
}

async function run(args) {
  const {values} = parseArgs({args, options:{
    owner:{type:'string', multiple:true}, mode:{type:'string'}, baseline:{type:'string'}
  }});
  const names = fs.readdirSync(__dirname).filter(id =>
    fs.existsSync(path.join(__dirname, id, 'construct.cjs'))).sort();
  const owners = values.owner || names;
  assert(owners.length && new Set(owners).size === owners.length && owners.every(name => names.includes(name)));
  const source = values.baseline ? path.resolve(values.baseline) : root;
  const modes = values.mode ? [values.mode] : ['player', 'page'];
  assert(modes.every(mode => ['player','page'].includes(mode)));
  const registered = catalog().owners;
  for (const owner of owners) {
    const spec = registered.get(owner);
    assert(spec?.manifest.skills.includes(owner));
    const data = recording(owner);
    const {checks, filters} = require(path.join(__dirname, owner, 'construct.cjs'))(data);
    assert(checks.length && checks.every(test => test.id === owner && test.key === owner));
    const input = JSON.stringify(data);
    const sha256 = createHash('sha256').update(input).digest('hex');
    for (const mode of modes) {
      let pageDraws = [];
      if (mode === 'player') {
        const index = inspectPlayer(source, JSON.parse(input), checks);
        filters(index);
      } else {
        const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-import-'));
        const file = path.join(temp, data.id + '.json');
        try {
          fs.writeFileSync(file, input);
          pageDraws = await inspectPage(source, file, data.id, checks);
        } finally {
          fs.rmSync(temp, {recursive:true, force:true});
        }
      }
      for (const [i, test] of checks.entries()) {
        console.log(JSON.stringify({
          owner, key:test.key, layer:test.layer, mode, sha256, source:values.baseline ? 'baseline' : 'current',
          steps:test.probe.steps.length, pageDraws:pageDraws[i] || 0
        }));
      }
    }
  }
}
run(process.argv.slice(2)).catch(error => { console.error(error); process.exitCode = 1; });
