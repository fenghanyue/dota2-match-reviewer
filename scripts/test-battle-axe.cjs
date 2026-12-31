'use strict';
const checks=require('../battle/heroes/axe/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
