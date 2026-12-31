'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,slot,b,by,match}){
  {
   const k='sniper_assassinate',n=29;
   assert.equal(new Set(b.flights.filter(f=>b.names[f[2]]===k).map(f=>f[6])).size,n,k);
  }
  const shrapnel='sniper_shrapnel';
  assert.equal(by(at(1845.967).casts,shrapnel).length,1);
  assert.ok(by(at(1846.4).areas,shrapnel)[0].warning);
  assert.equal(by(at(1847.2).areas,shrapnel)[0].warning,false);
  const scene=at(1848.565);
  {
   const k=shrapnel,x=14057.79,y=18171.82,radius=475;
   const [z]=by(scene.areas,k);assert.ok(z,k);assert.equal(z.radius,radius);
   match(z.point[0],x,.03);match(z.point[1],y,.03);
  }
  const shot='sniper_assassinate';
  assert.equal(by(at(1850.967).casts,shot).length,1);assert.equal(by(at(1850.999).flights,shot).length,0);
  assert.equal(by(at(1851).flights,shot).length,1);
  const moving=by(at(1851.3).flights,shot)[0];assert.ok(moving);assert.notDeepEqual(moving.head,moving.tail);
  assert.equal(by(at(1851.6).flights,shot).length,0);
  assert.ok(by(at(1851.6).hits,shot).some(h=>h.target===slot('invoker')));
  for(const speed of [.25,1,2]){
   for(let t=1838;t<1858;t+=.08*speed)at(t);
   at(2478,'dire');at(2478,'rad');at(2477);at(1851.9);at(1843.5);
   assert.deepEqual(by(at(1851.3).flights,shot)[0].head,moving.head);
  }
 }
};
