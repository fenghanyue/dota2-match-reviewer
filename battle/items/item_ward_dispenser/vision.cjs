'use strict';
const assert=require('node:assert/strict');
function begin({d}){
 function area(z,{t,team}){
  if(z.key==='item_ward_dispenser')assert.equal(d.teams[z.actor],team,d.id+' concealed object at '+t);
 }
 return {area};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+1450,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
