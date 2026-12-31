'use strict';
const checks=require('../battle/heroes/razor/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
