'use strict';
const assert=require('node:assert/strict');
function check({itemHistory}){
 assert.equal(itemHistory.get('item_chipped_vest').中立级别,'1');
}
module.exports={check};
