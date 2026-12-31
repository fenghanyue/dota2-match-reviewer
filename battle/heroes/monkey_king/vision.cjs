'use strict';
function begin({d,b}){
 function beforeCast(item,c,t,team){
  if(!c||c[0]-t>70||!b.heroMarks||team!=null&&d.teams[c[2]]!==team)return false;
  const hero=d.heroNames[c[2]];
  const stolen=hero==='rubick'&&(c[10]&33)===1&&c[5]>0&&c[6]>0&&b.names[c[1]]===item.key;
  if(!stolen&&hero!=='monkey_king'&&!(hero==='morphling'&&item.key==='monkey_king_primal_spring'))return false;
  if(item.key==='monkey_king_primal_spring'&&item.elapsed!=null&&item.outcome==null)
   return b.channels.some(r=>r[2]===item.cast&&r.length>=11&&(!stolen||r[4]===c[6]&&r[8]===c[8])&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
  return item.key==='monkey_king_wukongs_command'&&item.from!=null&&
   b.regions.some(r=>r[2]===item.cast&&(r[9]&10)===10&&r[0]<=t&&t<r[1]&&r[14]<=t);
 }
 return {beforeCast};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
