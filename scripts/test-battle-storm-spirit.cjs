'use strict';
const checks=require('../battle/heroes/storm_spirit/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
