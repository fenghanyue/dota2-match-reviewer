'use strict';
const checks=require('../battle/heroes/windrunner/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
