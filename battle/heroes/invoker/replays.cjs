'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({b,ref}){
  assert.equal(b.regions.filter(z=>ref(z)==='invoker_sun_strike').length,17);
  assert.equal(b.regions.filter(z=>ref(z)==='invoker_ice_wall'&&z[13]===2).length,29);
 }
};
