// Constructed import, preserving the v1 player's exact draw at the listed boundaries.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_trusty_shovel';
const times = [999,1000,1001,1200,1739,1740,1741,1999,2000,2001,2439,2440,2441,2449,2450,2451];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function casts({at, raw}) {
  const shown = {key, item:true, actor:0, point:[12000,13000], aim:null, origin:[12000,13000],
    at:1000, cast:0, bearer:'', toggle:0, trigger:false, switchWard:false};
  if (raw) Object.assign(shown, {stat:undefined, charges:undefined});
  const verify = (rows, ms) => assert.deepEqual(structuredClone(rows), ms >= 1000 && ms < 2450 ? [shown] : []);
  for (const [ms,side] of steps) verify(at(ms / 1000, side).casts, ms);
  assert.throws(() => verify([{...shown, actor:1}], 1000), assert.AssertionError);
  assert.throws(() => verify([shown], 2450), assert.AssertionError);
}
function channels({at}) {
  const interrupted = {key, actor:0, cast:0, interrupted:true};
  const verify = (rows, ms, side) => {
    let expected = [];
    if (ms >= 1000 && ms < 1740) {
      const dest = side === 'dire' ? null : [12300,13200];
      expected = [{key, actor:0, cast:0, dest, elapsed:ms - 1000, normal:1000}];
    } else if (ms >= 1740 && ms < 2440) expected = [interrupted];
    assert.deepEqual(structuredClone(rows), expected);
  };
  for (const [ms,side] of steps) verify(at(ms / 1000, side).channels, ms, side);
  assert.throws(() => verify([interrupted], 1739, 'rad'), assert.AssertionError);
  assert.throws(() => verify([], 1740, 'all'), assert.AssertionError);
  assert.throws(() => verify([interrupted], 2440, 'dire'), assert.AssertionError);
}
module.exports = data => {
  data.battle.casts = [[1000,0,0,-1,15,501,810,0,30,1,0,0,0,12000,13000,0]];
  data.battle.channels = [[1000,1740,0,1000,810,12300,13200]];
  function filters({at,index}) {
    index.p.overrides['item:' + key] = false;
    assert.equal(at(1.2).casts.length, 0);
    assert.equal(at(1.2).channels.length, 0);
    index.p.overrides['item:' + key] = true;
    assert.equal(at(1.2).channels.length, 1);
  }
  return {filters, checks:[
    {id:key, key, layer:'casts', probe:{steps}, check:casts},
    {id:key, key, layer:'channels', probe:{steps}, check:channels}
  ]};
};
