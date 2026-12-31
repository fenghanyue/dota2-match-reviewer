'use strict';
const checks=require('../battle/heroes/batrider/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
