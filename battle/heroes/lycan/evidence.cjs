'use strict';
module.exports=[
 {
  order: 53,
  ids: ['9167647966'],
  check({d,b,casts,regions,field,count,unique}){
   const k='lycan_wolf_bite',wolves='lycan_summon_wolves';
   count(wolves,50);
   const units=regions(wolves).filter(z=>/^npc_dota_lycan_wolf[1-4]$/.test(b.names[z[25]]));
   field(wolves,'按等级识别的狼群完整句柄',unique(units.map(z=>z[3])),131);
   for(const [up,n] of [[false,19],[true,31]])field(wolves,up?'魔晶每次三只':'基础每次两只',
    casts(wolves).filter(c=>!!(c[10]&4)===up&&units.filter(z=>b.casts[z[2]]===c).length===(up?3:2)).length,n);
   count(k,2);
   field(k,'饿狼撕咬，神杖、点击指令和巨魔战将目标句柄',casts(k).filter(c=>
    (c[10]&2)&&d.heroNames[c[2]]==='lycan'&&d.heroNames[c[3]]==='troll_warlord'&&
    (c[16]&3)===3&&c[7]===12109288&&c[6]===5095737).length,2,2149967);
  }
 }
];
