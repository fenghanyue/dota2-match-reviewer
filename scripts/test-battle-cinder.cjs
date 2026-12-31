'use strict';
const checks=require('../battle/heroes/brewmaster/checks-cinder.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
