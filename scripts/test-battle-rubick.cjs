'use strict';
const checks=require('../battle/heroes/rubick/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
