// Constructed import, preserving the v1 player's exact draw at the listed boundaries.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_seer_stone';
const times = [999,1000,1001,1499,1500,2449,2450,2451,2999,3000,3001];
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
function areas({at}) {
  const field = {
    key, actor:0, cast:0, owner:810, point:[12400,13100], radius:800, replica:null, bearer:null,
    warning:false, shape:0, unit:false, unitKey:null, axis:null, secondary:false, thread:false,
    reflected:false, formation:null, normal:2000, from:1000
  };
  const verify = (rows, ms, side) => {
    const shown = ms >= 1000 && ms < 3000 && side !== 'dire';
    const area = {...field, phase:(ms - 1000) / 1000};
    assert.deepEqual(structuredClone(rows), shown ? [area] : []);
  };
  for (const [ms,side] of steps) verify(at(ms / 1000, side).areas, ms, side);
  const sample = {...field, phase:0.5};
  assert.throws(() => verify([{...sample, radius:799}], 1500, 'all'), assert.AssertionError);
  assert.throws(() => verify([sample], 1500, 'dire'), assert.AssertionError);
  assert.throws(() => verify([sample,sample], 1500, 'rad'), assert.AssertionError);
}
module.exports = data => {
  data.battle.casts = [[1000,0,0,-1,15,501,810,0,30,1,0,0,0,12000,13000,0]];
  data.battle.regions = [[1000,3000,0,810,12400,13100,800,2000,13,8,1000,[],[],0,1000,0,0,0,1000]];
  function filters({at,index}) {
    index.p.overrides['item:' + key] = false;
    assert.equal(at(1.2).casts.length, 0);
    assert.equal(at(1.2).areas.length, 0);
    index.p.overrides['item:' + key] = true;
    assert.equal(at(1.2).areas.length, 1);
  }
  return {filters, checks:[
    {id:key, key, layer:'casts', probe:{steps}, check:casts},
    {id:key, key, layer:'areas', probe:{steps}, check:areas}
  ]};
};
