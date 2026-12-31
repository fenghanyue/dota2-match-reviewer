'use strict';
const checks=require('../battle/heroes/riki/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
