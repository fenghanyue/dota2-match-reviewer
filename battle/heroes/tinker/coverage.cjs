'use strict';
const assert=require('node:assert/strict');
function check({meta,mixed}){
 for(const {内部名:k} of mixed)if(!meta[k]?.[0])assert.equal(k,'tinker_keen_teleport');
}
module.exports={check};
