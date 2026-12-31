// Keep the original 26-match report and the directory priority order.
// Each source owns its match list, event selection, totals and acceptance.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {specialists} = require('./battle-tests/specialists.cjs');

function collect(dirs, sessions, read) {
  let matches = 0;
  for (const {id:hero, rule} of sessions) for (const id of rule.samples) {
    const data = read(dirs, id);
    const slot = data.heroNames.indexOf(hero);
    assert.equal(String(data.id), id);
    assert.ok(slot >= 0 && data.battle.version === 1);
    // The original report also counted a listed skill cast while another
    // report subject occupied this slot. Keep this evidence in joint runs.
    for (const session of sessions) session.rule.observe(data.battle, slot, session.counts);
    matches++;
  }
  const counts = {};
  for (const session of sessions) {
    session.rule.check(session.counts);
    Object.assign(counts, session.counts);
  }
  return {matches, counts};
}

function read(dirs, id) {
  const file = dirs.map(dir => path.join(dir, id + '.json')).find(p => fs.existsSync(p));
  assert.ok(file, 'Missing verified export ' + id);
  return JSON.parse(fs.readFileSync(file));
}

function main(args) {
  const {values, positionals} = parseArgs({args, allowPositionals:true, options:{
    owner:{type:'string', multiple:true, default:[]}, 'self-test':{type:'boolean'}
  }});
  const sessions = [...specialists('native-audit', values.owner).byId]
    .map(([id, rule]) => ({id, rule, counts:rule.start()}))
    .sort((a,b) => a.rule.rank - b.rule.rank);
  assert.ok(sessions.length, 'No native-cast audit registered for ' + values.owner.join(','));
  if (values['self-test']) {
    for (const {id, rule} of sessions) {
      rule.selfTest();
      console.log('PASS', id, rule.samples.length, 'registered matches');
    }
    return;
  }
  assert.ok(positionals.length, 'Supply one or more export directories');
  console.log(JSON.stringify(collect(positionals, sessions, read), null, 2));
}

if (require.main === module) main(process.argv.slice(2));
module.exports = {collect};
