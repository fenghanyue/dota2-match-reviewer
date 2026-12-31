'use strict';
const checks=require('../battle/heroes/dark_seer/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
