'use strict';
const checks=require('../battle/heroes/earthshaker/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
