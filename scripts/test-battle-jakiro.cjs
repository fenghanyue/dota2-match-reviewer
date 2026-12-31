'use strict';
const checks=require('../battle/heroes/jakiro/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
