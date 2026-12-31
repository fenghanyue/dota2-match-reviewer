'use strict';
const checks=require('../battle/heroes/lycan/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
