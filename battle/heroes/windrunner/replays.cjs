'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,slot,b,ref,marks,by}){
  const arrows='windrunner_shackleshot',shackle='modifier_windrunner_shackle_shot';
  const voidId=slot('faceless_void');
  {
   const k='windrunner_powershot',n=57;
   assert.equal(b.channels.filter(r=>ref(r)===k).length,n,k);
  }
  {
   const k=arrows,n=35;
   assert.equal(new Set(b.flights.filter(f=>b.names[f[2]]===k).map(f=>f[6])).size,n,k);
  }
  // The target arrow is not a retrospective list of every resulting stun.
  const aimed=by(at(50.967).casts,arrows);
  assert.equal(aimed.length,1);assert.ok(aimed[0].aim);
  assert.equal(b.casts[aimed[0].cast][3],slot('legion_commander'));
  assert.deepEqual(marks(at(51.532),shackle),[]);
  assert.deepEqual(marks(at(51.533),shackle),[slot('legion_commander'),slot('zuus')].sort());
  assert.deepEqual(marks(at(53.3),shackle),[]);
  assert.ok(by(at(151.267).hits,'windrunner_powershot').some(r=>r.target===slot('zuus')));
  assert.deepEqual(marks(at(1851.333),shackle),[voidId]);
  assert.ok(marks(at(1851.434),'modifier_stunned').includes(voidId));
  assert.ok(!marks(at(1853.833),'modifier_stunned').includes(voidId));
  assert.ok(!marks(at(1854.6),shackle).includes(voidId));
 }
};
