'use strict';
const checks=require('../battle/heroes/kez/checks-falcon.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
