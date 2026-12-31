'use strict';
const assert=require('node:assert/strict');
function check({itemHistory}){
 assert.equal(itemHistory.get('item_helm_of_the_overlord').末次移出补丁,'7.42');
}
module.exports={check};
