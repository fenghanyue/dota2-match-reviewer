'use strict';
const assert=require('node:assert/strict');
function begin({d,known}){
 function scene({s,t,team}){
  for(const cue of s.legion||[]){
   for(const slot of [cue.actor,cue.target])if(slot!=null)
    assert.ok(known(slot,t,team),d.id+' hidden Legion participant at '+t);
  }
 }
 return {scene};
}
module.exports={begin,
 fields:["legion"]
};
