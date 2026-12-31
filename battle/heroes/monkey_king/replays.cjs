'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9168341861'({run,key}){
  const count=(hero,key,t)=>run('seekTime='+t+';view="all";statuses[data.heroNames.indexOf("'+hero+
    '")].find(s=>s.kind.endsWith("'+key+'")&&s.from<=seekTime&&seekTime<s.end)?.stacks.filter(x=>x[0]<=seekTime).at(-1)?.[1]');
  assert.equal(count('slark','quadruple_tap_counter',68.9),2,'recorded strike refreshes counter');
  assert.equal(count('slark','quadruple_tap_counter',70.1),undefined);
  assert.equal(count('monkey_king','quadruple_tap_bonuses',101.333),4,'same-packet charge precedes add');
  assert.equal(count('monkey_king','quadruple_tap_bonuses',104.233),3);
 }
};
