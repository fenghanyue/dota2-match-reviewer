// Constructed import, preserving the v1 player's exact draw at the listed boundaries.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_force_boots';
const times = [999,1000,1001,1199,1200,1201,1399,1400,1401,1799,1800,1801,2449,2450,2451,2849,2850,2851];
const steps = [...times, ...times.slice().reverse()].flatMap(ms => ['all', 'rad', 'dire'].map(side => [ms, side]));
function casts({at, raw}) {
  const shown = {key, item:true, actor:0, point:[12000,13000], aim:[12200,13000], origin:[12000,13000],
    at:1000, cast:0, bearer:'', toggle:0, trigger:false, switchWard:false};
  if (raw) Object.assign(shown, {stat:undefined, charges:undefined});
  const verify = (rows, ms, side) => {
    const cast = side === 'rad' && ms >= 1200 && ms < 1800 ? {...shown, aim:null} : shown;
    assert.deepEqual(structuredClone(rows), ms >= 1000 && ms < 2450 ? [cast] : []);
  };
  for (const [ms,side] of steps) verify(at(ms / 1000, side).casts, ms, side);
  assert.throws(() => verify([shown], 1200, 'rad'), assert.AssertionError);
  assert.throws(() => verify([{...shown, actor:1}], 1000), assert.AssertionError);
  assert.throws(() => verify([shown], 2450), assert.AssertionError);
}
function moves({at}) {
  const vector = {key, cast:0, origin:[12200,13000], actor:1, ally:false};
  const landing = {...vector, dest:[12800,13000], ended:true};
  const verify = (rows, ms, side) => {
    const shown = ms >= 1000 && ms < 2850 && side === 'all';
    const row = ms < 1400 ? {...vector, dest:[12200,13000], ended:false} : landing;
    assert.deepEqual(structuredClone(rows), shown ? [row] : []);
  };
  for (const [ms,side] of steps) verify(at(ms / 1000, side).moves, ms, side);
  assert.throws(() => verify([landing], 1400, 'rad'), assert.AssertionError);
  assert.throws(() => verify([landing], 1399, 'all'), assert.AssertionError);
  assert.throws(() => verify([{...landing, dest:[12799,13000]}], 1400, 'all'), assert.AssertionError);
}
module.exports = data => {
  data.battle.casts = [[1000,0,0,1,15,501,810,502,30,1,0,0,0,12000,13000,0]];
  data.battle.moves = [[1000,1400,0,1,12200,13000,12800,13000,15]];
  function filters({at,index}) {
    index.p.overrides['item:' + key] = false;
    assert.equal(at(1.2).casts.length, 0);
    assert.equal(at(1.2).moves.length, 0);
    index.p.overrides['item:' + key] = true;
    assert.equal(at(1.2).moves.length, 1);
  }
  return {filters, checks:[
    {id:key, key, layer:'casts', probe:{steps}, check:casts},
    {id:key, key, layer:'moves', probe:{steps}, check:moves}
  ]};
};
