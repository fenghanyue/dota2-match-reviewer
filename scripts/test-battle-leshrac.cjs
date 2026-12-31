'use strict';
const checks=require('../battle/heroes/leshrac/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
