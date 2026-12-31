'use strict';
// Verify test registration without launching a browser or requiring replays.
// Scene expectations belong to their declaring owners, including interactions.
const assert = require('node:assert/strict');
const {catalog} = require('./catalog.cjs');
const {specialists} = require('./specialists.cjs');
const {install} = require('./page/observers.cjs');
const registry = catalog();
function suite(name) {
  return registry.suites.filter(t => t.stage === 'page' && t.script === 'scripts/capture-battle-' + name + '.cjs');
}
function match(tests, id, sample) {
  assert.ok(tests.some(test => test.owners.includes(id) && test.samples.includes(sample)),
    'missing page dependency ' + id + '/' + sample);
}
async function check() {
  let frames = 0;
  const readers = [];
  for (const [id, test] of specialists('page-31').byId) {
    for (const [owner, sample, rows] of test.matches) {
      assert.equal(owner, id);
      match(suite('31'), owner, sample);
      frames += rows.length;
    }
    readers.push(...test.readers.map(([, fn]) => fn));
    assert.equal(typeof test.verify, 'function');
  }
  for (const [id, test] of specialists('page-58').byId) {
    for (const [sample, , , owner] of test.cases) {
      assert.equal(owner, id);
      match(suite('58'), owner, sample);
      frames++;
    }
    readers.push(test.observe);
    assert.equal(typeof test.verify, 'function');
  }
  for (const [name, script, index] of [
    ['page-trio', 'alchemist-breaker-dragon', 1],
    ['page-linked', 'marci-enchantress-enigma', 0]
  ]) {
    for (const [id, test] of specialists(name).byId) {
      for (const row of test.cases) {
        match(suite(script), id, row[index]);
        frames++;
      }
    }
  }
  const page = {addInitScript({content}) {
    const ctx = {window: {}};
    require('node:vm').runInNewContext(content, ctx);
    const callbacks = ctx.window.battlePageObservers;
    assert.equal(callbacks.length, readers.length);
    assert.ok(Object.isFrozen(callbacks));
    for (const callback of callbacks) assert.equal(typeof callback, 'function');
  }};
  await install(page, readers);
  const original = registry.suites.filter(t => t.stage === 'page' && t.script === 'scripts/capture-battle.cjs');
  for (const [section, variant] of [['connection', 'connections'], ['target', 'targets']]) {
    const tests = original.filter(test => test.variant === variant);
    const {byId} = specialists('page-' + section);
    const clips = specialists(section === 'target' ? 'targets' : 'connection');
    for (const [id, rule] of clips.byId) {
      const files = rule.samples ? rule.samples.filter(([, , exposed]) => exposed).map(([, row]) => row[0]) : [rule.sample[0]];
      for (const sample of files) {
        match(tests, id, sample);
        assert.equal(typeof byId.get(id)?.capture, 'function');
        frames++;
      }
    }
  }
  for (const [id, rule] of specialists('page-effects').byId) {
    match(original.filter(test => test.variant === 'effects'), id, rule.match);
  }
  console.log('PASS', frames, 'page frames linked to owners, samples and browser observers');
}
check().catch(error => {console.error(error); process.exitCode = 1;});
