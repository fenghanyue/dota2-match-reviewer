'use strict';
const assert=require('node:assert/strict');
function begin({d}){
 function area(z,{t,team}){
  if(z.key==='broodmother_sticky_snare')assert.equal(d.teams[z.actor],team,d.id+' concealed object at '+t);
 }
 return {area};
}
module.exports={begin
};
