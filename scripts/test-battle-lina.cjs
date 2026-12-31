'use strict';
const checks=require('../battle/heroes/lina/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
