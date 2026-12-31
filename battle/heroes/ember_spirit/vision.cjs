'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function badge(m,target,options,{t,team}){
  const row=b.phases.find(r=>r[2]===target&&b.names[r[3]]===m.skill&&r[0]<=t&&t<r[1]);
  assert.ok(row&&(d.teams[target]===team||visible(row[10],team)&&known(target,row[0],team)));
  return true;
 }
 return {badge};
}
module.exports={begin,
 details:["flame-guard"]
};
