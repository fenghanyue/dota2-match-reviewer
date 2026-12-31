'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,slot}){
  for(const side of ['rad','dire','all']){
   assert.ok(!at(1855.666,side).globals.some(g=>g.g==='aegis'));
   assert.ok(at(1855.667,side).globals.some(g=>g.g==='aegis'&&g.h===slot('dragon_knight')));
  }
  assert.equal(at(1843.7).ground.length,0);
  assert.equal(at(1843.8).ground.length,1);
  assert.equal(at(1843.8,'rad').ground.length,0);
  assert.equal(at(1861.4).globals.filter(g=>g.h===slot('dragon_knight')&&g.g==='shield').length,1);
  assert.ok(!at(1861.4).globals.some(g=>g.h===slot('dragon_knight')&&g.g==='death'));
 }
};
