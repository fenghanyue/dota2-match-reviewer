'use strict';
const checks=require('../battle/heroes/terrorblade/checks.cjs');
module.exports=checks;
if(require.main===module)checks.runFromCli();
