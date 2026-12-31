'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {belongsTo, findKeys} = require('./selectors.cjs');
const {scope} = require('./scope.cjs');
const {root} = require('./catalog.cjs');

function measures(full) {
  return ['samples', 'units', 'extra'].map(group => {
    const regular = group === 'samples' && full;
    return {
      stage: 'measure', script: 'scripts/measure-battle.cjs', samples: group, variant: group,
      args: [...(regular ? ['--full'] : []), '{out}', '{dir}'],
      select: 'involved', env: {REPLAY_BOUNDARY_VISION: regular ? '0' : '1'}
    };
  });
}

function plan(catalog, options, selected = scope(catalog, options)) {
  const impact = {...selected};
  const {suites, byId, history, groups} = catalog;
  const tests = [...suites, ...measures(impact.full && !options.ids.length)];
  const classes = [...catalog.java].filter(([, id]) => impact.full || impact.owners.includes(id));
  if (classes.length) {
    const checks = classes.map(([name]) => name);
    const aggregate = impact.full && catalog.ownerRunner && options.root === root;
    tests.push({
      stage: 'offline', variant: 'owners', command: 'bash', script: 'scripts/test-parser.sh',
      args: aggregate ? [catalog.ownerRunner] : checks, checks,
      owners: [...new Set(classes.map(([, id]) => id))]
    });
  }
  if (options.stages.includes('library')) {
    const owners = options.legacySuite ? [] : impact.owners;
    const available = owners.length ? owners : [...catalog.android.keys()];
    const checks = available.flatMap(id => (catalog.android.get(id) || []).map(file => id + '/' + file));
    if (options.libraryChecks && !checks.length) throw Error('No Android checks registered for ' + owners.join(', '));
    const source = options.libraryChecks ? {} :
      {samples: 'all', select: options.legacySuite ? undefined : 'involved'};
    tests.push({
      ...source, stage: 'library', command: 'bash', script: 'android/test/run-library.sh', checks,
      args: [...owners.flatMap(owner => ['--owner', owner]), ...options.libraryChecks ? [] : ['{files}']]
    });
  }
  tests.push({stage: 'bytes', script: 'byte-comparison', samples: 'all', each: true});
  const jobs = [], names = new Set(), active = new Set(impact.ids);
  const predicates = [...new Set(tests.flatMap(test => test.when?.keys || []))];
  const observed = new Map();
  const matches = (test, id) => {
    if (test.when?.groups?.includes(byId.get(id).group)) return true;
    if (!test.when?.keys) return true;
    const file = path.join(options.replays, id + '.json');
    // Missing inputs must surface as missing, never as an empty selection.
    if (!fs.existsSync(file)) return true;
    if (!observed.has(id)) {
      observed.set(id, findKeys(file, predicates));
    }
    return test.when.keys.some(key => observed.get(id).has(key));
  };
  const register = (test, ids) => {
    if (!options.legacySuite && impact.owners.length) {
      if (test.select === 'owners') {
        const flags = impact.owners.flatMap(owner => ['--owner', owner]);
        test = {...test, args: [...flags, ...test.args || []]};
      }
      if (test.select === 'player') {
        test = {...test, env: {...test.env, PLAYER_TEST_OWNERS: impact.owners.join(',')}};
      }
    }
    const basename = path.basename(test.script, path.extname(test.script));
    const key = [test.stage, basename, test.module, test.variant, test.each ? ids[0] : null].filter(Boolean).join('-');
    assert.match(key, /^[\w.-]+$/);
    assert(!names.has(key), 'duplicate test ' + key);
    names.add(key);
    const old = test.legacy === 'map-upgrade' ? ids : (history.get(test.legacy) || []).map(r => r.id);
    assert(!test.legacy || old.length, 'unregistered legacy data ' + key);
    if (impact.owners.length) {
      // Extra fixtures complete this assertion only. They must never turn
      // into independent interactions for unrelated tests in the same plan.
      for (const id of ids) if (!active.has(id)) {
        const extra = impact.groupInputs ||= {};
        (extra[id] ||= []).push(key);
      }
    }
    jobs.push({...test, key, ids, old});
  };
  for (const stage of options.stages) for (const test of tests) {
    if (stage !== test.stage || (impact.modules && !impact.modules.includes(test.module))) continue;
    if (options.only.length && !options.only.includes(path.basename(test.script))) continue;
    const direct = impact.owners.some(owner => belongsTo(test, catalog, owner));
    if (test.offlineSlices && !options.legacySuite && impact.owners.length) {
      const needed = impact.owners.some(id => fs.existsSync(path.join(catalog.owners.get(id).owner, 'slices.cjs')) ||
        suites.some(t => t.fixtureRank && t.owners?.includes(id)));
      if (!needed) continue;
    }
    if (!test.samples) {
      if (impact.full || impact.modules || direct || (!test.owners && !test.module)) register(test, []);
      continue;
    }
    let ids = Array.isArray(test.samples) ? test.samples : groups[test.samples];
    if (test.samples === 'traces') {
      ids = [...require('./trace.cjs').byReplay(impact.owners).keys()].sort();
      if (!ids.length) continue;
    }
    assert(ids?.length && ids.every(id => byId.has(id)), 'unknown samples for ' + test.script);
    assert.equal(new Set(ids).size, ids.length, 'duplicate samples for ' + test.script);
    if (options.ids.length && !ids.some(id => options.ids.includes(id))) continue;
    const declared = direct && Array.isArray(test.samples);
    const needed = id => impact.full || impact.modules || active.has(id) || declared ||
      test.samples === 'traces' || (test.replayEvidence && impact.evidence?.[id]);
    if (test.stage !== 'library' && !direct && !ids.some(needed)) continue;
    if (test.each || test.select === 'involved') {
      ids = ids.filter(id => needed(id) && (!options.ids.length || options.ids.includes(id)));
    }
    if (test.each) {
      for (const id of ids) if (matches(test, id)) register(test, [id]);
    } else if (ids.length) register(test, ids);
  }
  if (!jobs.length) throw Error('No applicable tests. Check the selected stage, scripts and samples.');
  return {impact, jobs};
}

module.exports = {plan};
