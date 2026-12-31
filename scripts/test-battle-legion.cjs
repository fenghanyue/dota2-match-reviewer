'use strict';
const checks=require('../battle/heroes/legion_commander/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
