'use strict';
const checks=require('../battle/heroes/lone_druid/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
