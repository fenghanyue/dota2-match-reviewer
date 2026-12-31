// A player test owns its fixture and drives the real page or view model.
// The assertions belong to the source that owns the corresponding mechanic.
// The existing command line runs every registered check by default.
'use strict';
const path = require('node:path');
const fs = require('node:fs');

function open(group, script) {
  const suite = path.basename(script, '.cjs');
  const file = path.resolve(__dirname, 'battle-tests/modules/player-' + group + '.json');
  const descriptor = JSON.parse(fs.readFileSync(file, 'utf8')).tests.find(
    entry => entry.script === 'scripts/' + suite + '.cjs'
  );
  if (!descriptor) throw Error('Missing player suite ' + suite);
  const owners = [...(descriptor.owners || []), ...(descriptor.events || [])];
  const filter = process.env.PLAYER_TEST_OWNERS?.split(',') || [];
  const focused = owners.filter(id => filter.includes(id));
  // A shared replay can also be selected by another subscriber. Keep the
  // existing acceptance checks for that sample when there is no direct owner.
  const selected = focused.length ? focused : owners;
  const checks = [];
  for (const id of selected) {
    if (!/^[a-z0-9_]+$/.test(id)) throw Error('Invalid owner ' + id);
    const paths = ['heroes', 'items', 'units', 'events'].map(kind =>
      path.resolve(__dirname, '../battle', kind, id, 'player.cjs')
    );
    const files = paths.filter(p => fs.existsSync(p));
    if (files.length !== 1) throw Error('Expected one player acceptance file for ' + id);
    const rules = require(files[0])[suite];
    if (!rules) throw Error('Missing ' + suite + ' rules for ' + id);
    checks.push({id, rules});
  }
  function run(name, fixture) {
    for (const {id, rules} of checks) {
      if (!Object.hasOwn(rules, name)) continue;
      const result = rules[name](fixture);
      if (result?.then) throw Error('Unexpected async acceptance rule ' + id + ' ' + name);
    }
  }
  async function runAsync(name, fixture) {
    for (const {rules} of checks) {
      if (Object.hasOwn(rules, name)) await rules[name](fixture);
    }
  }
  function labels(name) {
    const values = Object.create(null);
    for (const {id, rules} of checks)
      for (const [key, value] of Object.entries(rules[name] || {})) {
        if (Object.hasOwn(values, key) && values[key] !== value) throw Error('Conflicting fixture label ' + id + ' ' + key);
        values[key] = value;
      }
    return values;
  }
  // The mobile test is an isolated HTML document served locally. Ship
  // only the selected test methods to its existing browser-side runner.
  function browserRules() {
    const groups = checks.map(
      ({rules}) =>
        '{' +
        Object.values(rules)
          .map(fn => {
            if (typeof fn !== 'function') throw Error('Expected browser test method');
            return fn.toString();
          })
          .join(',') +
        '}'
    );
    return '(name,input)=>{for(const rules of [' + groups.join(',') + '])if(Object.hasOwn(rules,name))rules[name](input)}';
  }
  return {run, runAsync, labels, browserRules};
}
module.exports = {open};
