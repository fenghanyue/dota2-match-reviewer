'use strict';
const checks=require('../battle/heroes/weaver/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
