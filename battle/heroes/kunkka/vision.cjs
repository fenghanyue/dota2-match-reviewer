'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known}){
 function nativeFlight(f,{t,team}){
  if(f.key==='kunkka_ghostship'||f.key==='kunkka_tidal_wave'){
   const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t&&t<a[1]);
   assert.ok(r&&r[5]===2&&c&&c[0]<=t+70&&c[5]===r[7]&&c[2]===f.actor&&d.teams[f.actor]===team);
   assert.equal(f.target,-1);
   assert.ok(!f.targetHandle);
   if(f.key==='kunkka_ghostship')assert.equal(r[16],2000,d.id+' unwanted cannonball');
   return true;
  }
 }
 function area(z,{t,team}){
  if(z.key==='kunkka_torrent'&&z.warning||z.key==='kunkka_ghostship')
   assert.equal(d.teams[z.actor],team,d.id+' hidden Torrent warning or ship impact');
  if(z.key==='kunkka_x_marks_the_spot'){
   const c=b.casts[z.cast],zone=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from);
   assert.ok(zone&&zone[3]===c[7]&&known(c[3],z.from,team)&&known(c[3],t,team)&&
    (d.teams[c[3]]===team||visible(zone[8],team)),d.id+' hidden X anchor or target');
  }
 }
 function move(m,{t,team,side}){
  if(m.key==='kunkka_x_marks_the_spot'||m.key==='kunkka_tidal_wave'){
   const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+650);
   assert.ok(row&&known(m.actor,row[0],team)&&known(m.actor,t,team));
   if(m.ended)assert.ok(row[1]<=t&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[1],team));
   else assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
   return true;
  }
 }
 return {nativeFlight,area,move};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
