'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9169518298'({model,at,run,b,marks}){
  const hole='enigma_black_hole';
  const counts=[[620.5,2],[621,3],[624.399,3],[624.4,2],[624.5,0],[624.533,0]];
  for(const [s,n] of counts)assert.equal(at(s).cards.find(c=>c.key===hole)?.count??0,n);
  // Lone Druid died 100 ms before area end. Three removals, two live badges.
  assert.ok(b.globals.some(g=>g[0]===624400&&g[2]===model.slot('lone_druid')));
  assert.equal(run('statuses').flat().filter(s=>s.kind==='modifier_enigma_black_hole_pull'&&s.end===624.533).length,3);
  assert.equal(marks(at(624.5),'modifier_enigma_black_hole_pull').length,2);
  assert.equal(marks(at(624.533),'modifier_enigma_black_hole_pull').length,0);
 }
};
