'use strict';
const assert = require('node:assert/strict');

// Turning off Ancestral Spirit also removes its ownership check. An
// inherited item buff can then claim the spirit as a permanent summon.
// Count that separately only if the enabled run identifies the same
// entity and owner, with an actual active interval inside the false one.
function checkSpiritBinding(a,b,k,field,before,after){
 const spirit='elder_titan_ancestral_spirit';
 assert.ok(k.startsWith('item_')&&field==='区域'&&before>0&&after===0,'unrelated rule changed '+k);
 const regions=(d,key)=>d.battle.regions.filter(r=>d.battle.names[d.battle.casts[r[2]][1]]===key);
 const active=regions(a,spirit),claimed=regions(b,k);
 assert.equal(claimed.length,before);
 for(const row of claimed){
  const source=b.battle.casts[row[2]][5];
  assert.ok(source>0&&row[3]>0&&(row[9]&16)&&(row[9]&4096));
  assert.equal(row[1],Math.round(b.duration*1000)+1);
  assert.ok(row[7]>0&&row[1]-row[0]>row[7]);
  assert.ok(active.some(r=>r[3]===row[3]&&a.battle.casts[r[2]][5]===source&&
   a.battle.names[r[25]]==='npc_dota_elder_titan_ancestral_spirit'&&
   r[0]>=row[0]&&r[0]<r[1]&&r[1]<=row[1]),'unconfirmed spirit ownership '+k);
 }
}

function difference(a, b, only, key, field, before, after) {
  if (only !== 'elder_titan_ancestral_spirit' || key === only) return;
  checkSpiritBinding(a, b, key, field, before, after);
  return [a.id, only, '物品误挂游魂/' + key, before, after, after - before];
}

function selfTest() {
  const skill = 'elder_titan_ancestral_spirit';
  const buff = 'item_inherited';
  const active = [123, 128, 0, 555];
  active[25] = 1;
  const claim = [100, 1001, 0, 555, 0, 0, 0, 60, 0, 16 | 4096];
  const raw = (name, region) => ({id:'example', duration:1, battle:{
    casts:[[0,0,0,0,0,295]], names:[name,'npc_dota_elder_titan_ancestral_spirit'], regions:[region]
  }});
  const a = raw(skill, active);
  const compare = row => difference(a, raw(buff, row), skill, buff, '区域', 1, 0);
  assert.deepEqual(compare(claim), [a.id, skill, '物品误挂游魂/' + buff, 1, 0, -1]);
  for (const [column, value] of [[3,556], [1,1000], [7,0], [9,4096], [9,16]]) {
    const bad = claim.slice();
    bad[column] = value;
    assert.throws(() => compare(bad), assert.AssertionError);
  }
  assert.equal(difference(a, a, skill, skill, '区域', 1, 0), undefined);
  assert.equal(difference(a, a, 'other', buff, '区域', 1, 0), undefined);
  assert.throws(() => difference(a, a, skill, buff, '变化', 1, 0), assert.AssertionError);
}
module.exports = {difference, selfTest};
