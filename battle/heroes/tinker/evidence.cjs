'use strict';
module.exports=[
 {
  order: 52,
  ids: ['9166999993'],
  check({b,casts,regions,flights,field,count,unique}){
   const march='tinker_march_of_the_machines',bots=flights(march);
   count(march,104);
   field(march,'按方向及生成边定位行进机械',bots.filter(f=>f[6]>=0&&f[5]===2&&f[16]===1800&&
    b.casts[f[6]][5]===f[7]&&Math.abs(Math.hypot(f[12],f[13])-400)<.5).length,14873);
   field(march,'含重叠行进时的独立施放数',unique(bots.map(f=>f[6])),104);
   const turret='tinker_deploy_turrets';
   field(turret,'独立炮塔实体',regions(turret).filter(z=>z[9]&16).length,39);
   field(turret,'炮塔导弹保留召唤者和炮塔',flights(turret).filter(f=>regions(turret)
    .some(z=>z[3]===f[7]&&z[2]===f[6]&&z[0]<=f[0]&&z[1]>=f[0])).length,62);
  }
 }
];
