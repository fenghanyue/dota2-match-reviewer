'use strict';
const checks=require('../battle/heroes/huskar/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
