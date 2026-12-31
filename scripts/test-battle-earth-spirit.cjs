'use strict';
const checks=require('../battle/heroes/earth_spirit/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
