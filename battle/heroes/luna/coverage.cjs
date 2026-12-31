'use strict';
const assert=require('node:assert/strict');
function check({games,shots}){
 for(const [id,m] of games){
  const launch=shots.get(id);
  assert.ok(+m.月刃追踪兵野<=+m.月刃,id);
  assert.ok(+launch.月刃发射>=+m.月刃追踪兵野,id);
 }
}
module.exports={check,
 effects:["luna_moon_glaive"]
};
