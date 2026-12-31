// Keep the original report invocation. Each source owns its copied-skill facts.
'use strict';
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {specialists} = require('./battle-tests/specialists.cjs');

async function main(args) {
  const {values, positionals} = parseArgs({args, allowPositionals:true, options:{
    owner:{type:'string', multiple:true, default:[]}, 'self-test':{type:'boolean'}
  }});
  if (values['self-test']) {
    const {byId} = specialists('stolen-audit', values.owner);
    assert.ok(byId.size, 'No transfer checks for ' + values.owner.join(','));
    for (const [id, rule] of byId) {
      rule.selfTest();
      console.log('PASS', id, 'transfer evidence');
    }
    return;
  }
  const [dir,out] = positionals;
  assert.ok(dir && out && !values.owner.length,
    'Usage: node scripts/audit-stolen-casts.cjs <compact exports> <report directory>');
  const {report} = require('../battle/heroes/rubick/audit/steals.cjs');
  const {abilities} = require('./catalog-7.42.json');
  const {load} = require('./battle-tests/player.cjs');
  await report(dir, out, {sources:specialists('stolen-audit').bind(), abilities, load});
}
if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
