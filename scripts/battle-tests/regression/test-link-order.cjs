// Offline transport test. Synthetic providers publish two cues per row.
// No game rules or current owner list are needed to run it.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const directory = path.resolve(__dirname, '../../../web/battle');
const script = new vm.Script(
  ['timeline', 'dispatch'].map(name => fs.readFileSync(path.join(directory, name + '.js'), 'utf8')).join('\n') +
  '\n({BattleDispatch, BattleTimeline})'
);

const row = (key, from, end) => Object.freeze([from,0,0,0,0,0,0,0,key,end]);
const a = row('alpha', 400, 2400);
const b = row('beta', 400, 2100);
const repeated = row('beta', 200, 900);
// The same reference appears twice. The last row has the same values as b
// and a separate identity. The original order differs from timestamp order.
const links = Object.freeze([b, a, repeated, a, row('beta', 400, 2100)]);

function fixture(active, inject) {
  const providers = new Map();
  for (const id of active) {
    providers.set(id, {
      open({index, rows}) {
        assert(Object.isFrozen(rows.linkEntries));
        assert.equal(rows.linkEntries.length, rows.links.length);
        for (const [i, r] of rows.linkEntries) {
          assert.equal(links[i], r);
          assert.equal(r[8], id);
          for (const priority of [110, 60]) for (const kind of ['first', 'next']) {
            const args = ['statuses', priority, kind, r, r[0], r[9], {priority, i}, 'links', i];
            if (inject) inject(args, id);
            index.before(...args);
          }
        }
        function paint(event, frame) {
          frame.events.push([event.extra.priority, event.extra.i, event.kind, event.source]);
        }
        return {paint:{first:paint, next:paint}};
      }
    });
  }
  const BattleSources = {
    owner:key => key,
    definition:id => providers.get(id),
    registered:id => providers.has(id),
    involved:() => new Set(active),
    overlayOrder:() => null
  };
  const {BattleDispatch, BattleTimeline} = script.runInNewContext({BattleSources});
  const dispatch = BattleDispatch.open({
    data:{}, b:{links}, publicEvents:[], statuses:[], cfg:key => key, timeline:new BattleTimeline.Intervals()
  });
  dispatch.run({policy:() => ({})});
  return t => {
    const frame = {t, events:[]};
    dispatch.scene(frame);
    return frame.events;
  };
}
const orders = [['alpha','beta'], ['beta','alpha']];
const times = [400,199,200,399,401,899,900,2099,2100,2399,2400,400,900,200,400];
for (const active of orders) {
  const at = fixture(active);
  for (const t of times) {
    const expected = [];
    for (const priority of [60,110]) links.forEach((r, i) => {
      if (r[0] <= t && t < r[9]) for (const kind of ['first','next']) expected.push([priority, i, kind, r[8]]);
    });
    assert.deepEqual(at(t), expected, active.join(',') + ' at ' + t);
  }
}
for (const change of [
  args => { args[8] = 999; },
  args => { args[8] = 0.5; },
  args => { args[3] = [...args[3]]; },
  args => { args[7] = 'missing'; }
]) assert.throws(() => fixture(orders[0], change), /数据来源或行号不一致/);
assert.throws(() => fixture(orders[0], args => { args.length = 7; }), /跨来源事件/);
assert.throws(() => fixture(orders[0], (args, id) => {
  if (id === 'alpha') args.length = 7;
}), /跨来源事件/);

console.log('PASS two producer orders, two priorities, 30 seeks, duplicate rows, multiple cues, 6 rejection cases');
