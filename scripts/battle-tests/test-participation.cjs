// A private group can read a replay without propagating that replay to the
// rest of the suite. A missing member must still fail the entire group.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {resolver} = require('./dependencies.cjs');
const {columns, row, selectRows, classify} = require('./participation.cjs');
const {plan} = require('./plan.cjs');
const {stageInputs} = require('./inputs.cjs');

function check(dir) {
  const [present, diagnostic, extra, negative] = ['1234567890','1234567891','1234567892','1234567893'];
  const all = [present, diagnostic, extra, negative], owners = new Map(), keys = new Map();
  for (const id of ['actor','caster','unused']) {
    const owner = path.join(dir, id);
    fs.mkdirSync(owner);
    const manifest = {id, skills:[id + '_skill']};
    owners.set(id, {kind:'heroes', owner, manifest});
    for (const key of [id, ...manifest.skills]) keys.set(key, new Set([id]));
    const spec = JSON.stringify({aliases:[id + '_alternate']});
    fs.writeFileSync(path.join(owner, 'index.js'), 'register("' + id + '",' + spec + ');');
  }
  const registry = {
    groups:{all}, byId:new Map(all.map(id => [id, {sha256:'demo'}])), keys, owners,
    java:new Map(), history:new Map(), suites:[]
  };
  const lookup = resolver(registry);
  const sample = (id, key = '', names = []) => ({
    id, heroNames:['actor'], battle:{names, diagnostics:{unassigned:[['trackingNoSpell', key, 'actor', 321, 1]]}}
  });
  const data = sample(diagnostic, 'caster_unregistered');
  const retained = data => classify(data, registry, lookup).active.has('caster');
  assert(!retained(data));
  assert(retained(sample(diagnostic, 'caster_unregistered', ['caster_skill'])));
  assert(retained(sample(diagnostic, 'caster_unregistered', ['caster_unregistered'])));
  assert(retained({...data, skillKeys:['caster_skill']}));
  for (const name of ['caster_skill','caster_skill_derived','caster_alternate']) {
    assert(retained(sample(diagnostic, name)));
  }
  const write = item => fs.writeFileSync(path.join(dir, item.id + '.json'), JSON.stringify(item));
  write(sample(present, '', ['caster_skill']));
  write(data);
  write(sample(extra));
  write(sample(negative));
  const table = [columns.join('\t'), ...all.map(id => row(id, dir, registry, lookup).join('\t'))].join('\n') + '\n';
  const select = (...ids) => selectRows(table, registry, new Set(ids), dir, lookup);
  const impact = select('caster');
  assert.deepEqual(impact.ids, [present]);
  assert.deepEqual(impact.diagnosticOnly, {[diagnostic]:['caster']});
  assert.deepEqual(select('actor', 'caster').ids, all);
  assert.throws(() => select('unused'), /unknown sample impact/);
  assert.throws(() => selectRows(table.replace(/\tcaster\n/, '\tactor\n'), registry, new Set(['caster']), dir, lookup),
    /missing diagnostic evidence/);
  // A changed export may add actual participation, or drop a reference. The
  // latter cannot erase archived coverage. A changed diagnostic alone is inert.
  write(sample(present));
  write(sample(diagnostic, 'caster_unregistered', ['caster_skill']));
  write(sample(extra, 'caster_unregistered'));
  assert.deepEqual(select('caster').ids, [present, diagnostic]);
  const suite = (script, samples, options = {}) => ({
    stage:'real', script:script+'.cjs', samples, owners:['actor'], args:['{files}'], ...options
  });
  registry.suites.push(
    suite('sum', [present, diagnostic], {owners:['caster']}),
    suite('other', [diagnostic, extra]),
    suite('negative', [negative], {each:true, owners:['caster']}),
    suite('independent', [present, extra], {select:'involved'}),
    suite('private', [present, extra], {select:'involved', owners:['caster']}),
    suite('events', 'all', {each:true, replayEvidence:true})
  );
  const options = {stages:['real'], ids:[], only:[], replays:dir, legacy:dir};
  const result = plan(registry, options, {...impact, full:false, owners:['caster'], evidence:{[negative]:'absence'}});
  const ids = key => result.jobs.filter(j => j.script === key + '.cjs').flatMap(j => j.ids);
  assert.deepEqual(ids('sum'), [present, diagnostic]);
  assert.deepEqual(ids('other'), []);
  assert.deepEqual(ids('negative'), [negative]);
  assert.deepEqual(ids('independent'), [present]);
  assert.deepEqual(ids('private'), [present, extra]);
  assert.deepEqual(ids('events'), [present, negative]);
  assert.deepEqual(result.impact.ids, [present]);
  assert.deepEqual(result.impact.groupInputs[diagnostic], ['real-sum']);
  fs.unlinkSync(path.join(dir, diagnostic + '.json'));
  const job = result.jobs.find(j => j.script === 'sum.cjs');
  const stage = stageInputs(job, options, registry, fs.mkdtempSync(path.join(dir, 'step-')), dir);
  assert.deepEqual(stage.missing, [path.join(dir, diagnostic + '.json')]);
  const full = plan(registry, options, {full:true, owners:[], ids:all});
  assert.deepEqual(full.jobs.find(j => j.script === 'other.cjs').ids, [diagnostic, extra]);
  assert.deepEqual(full.jobs.find(j => j.script === 'independent.cjs').ids, [present, extra]);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'battle-participation-'));
try {
  check(dir);
  console.log('PASS participation, aliases, edited exports, full denominators, missing peers and independent cases');
} finally {
  fs.rmSync(dir, {recursive:true, force:true});
}
