'use strict';
const checks=require('../battle/items/item_eldwurms_edda/wyvern.cjs');
if(require.main===module)checks.main(...process.argv.slice(2));
module.exports={measure:checks.measure};
