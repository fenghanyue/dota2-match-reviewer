'use strict';
const checks=require('../battle/heroes/undying/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
