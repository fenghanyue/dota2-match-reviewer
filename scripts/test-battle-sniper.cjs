'use strict';
const checks=require('../battle/heroes/sniper/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
