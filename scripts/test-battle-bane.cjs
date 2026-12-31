'use strict';
const checks=require('../battle/heroes/bane/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
