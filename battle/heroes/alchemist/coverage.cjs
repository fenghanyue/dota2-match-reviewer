'use strict';
const assert=require('node:assert/strict');
function check({sum,rawInnates,passives}){
 const alch=rawInnates.find(r=>r.比赛==='9166189874'&&r.内部名==='alchemist_goblins_greed');
 assert.deepEqual([alch.首次变化毫秒,alch.层数变化],['105400','489']);
 assert.equal(sum(passives.filter(r=>r.比赛===alch.比赛&&r.内部名===alch.内部名),'同一状态计数变化'),489);
}
module.exports={check};
