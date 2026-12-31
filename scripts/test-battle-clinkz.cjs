'use strict';
const checks=require('../battle/heroes/clinkz/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
