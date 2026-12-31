'use strict';
const assert=require('node:assert/strict');
function check({map}){
 const disputed=map.find(r=>r.比赛==='9166909862'&&r.内部名==='sven_storm_bolt');
 assert.equal(+disputed.首发与候选不同,3);
 assert.equal(+disputed.已隐去存疑指向,3);
}
module.exports={check};
