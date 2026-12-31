'use strict';
const checks=require('../battle/heroes/tidehunter/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
