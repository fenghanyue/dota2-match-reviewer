'use strict';
const checks=require('../battle/heroes/rattletrap/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
