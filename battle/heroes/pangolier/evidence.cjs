'use strict';
module.exports=[
 {
  order: 41,
  ids: ['9167099856','9168599919'],
  check({id,b,casts,regions,field,count,unique}){
   const slash='pangolier_swashbuckle',crash='pangolier_shield_crash',first=id==='9167099856';
   const strokes=k=>regions(k).filter(z=>z[13]===3);
   const all=[...strokes(slash),...strokes(crash)];
   count(slash,first?100:87);
   field(slash,'移动和刺击的施放数',unique(strokes(slash).map(z=>z[2])),first?100:87);
   field(slash,'各次刺击粒子，允许中断',strokes(slash).length,first?400:346);
   field(slash,'天赋前 850',strokes(slash).filter(z=>Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-850)<2).length,first?96:84);
   field(slash,'含神杖衍生的 1050 刺击',all.filter(z=>Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1050)<2).length,first?568:798);
   field(slash,'控制点实测宽度',all.filter(z=>z[20]===z[21]&&z[6]===z[20]&&[155,215].includes(z[6])).length,first?664:882);
   field(crash,'每次强化盾击两轮四向刺击',casts(crash).filter(c=>c[10]&2).filter(c=>{
    const zs=strokes(crash).filter(z=>b.casts[z[2]]===c&&z[9]&256);
    return zs.length===8&&unique(zs.map(z=>z[0]))===2&&unique(zs.map(z=>z.slice(16,18).join(',')))>=4;
   }).length,first?33:67,strokes(crash)[0][0]);
  }
 }
];
