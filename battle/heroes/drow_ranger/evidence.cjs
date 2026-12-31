'use strict';
module.exports=[
 {
  order: 55,
  ids: ['9166189874'],
  check({actions,flights,channels,field,count,unique}){
   const frost='drow_ranger_frost_arrows',toggles=actions(frost);
   field(frost,'玩家指令与自动施法开启对应',toggles.filter(a=>a[5]===1).length,14,1322267);
   field(frost,'玩家指令与自动施法关闭对应',toggles.filter(a=>a[5]===0).length,13,1323400);
   const multi='drow_ranger_multishot',gust='drow_ranger_wave_of_silence';
   count(multi,53);
   field(multi,'引导状态起止，含同帧关闭',channels(multi).length,53);
   field(multi,'下达并同帧关闭，无飞行',channels(multi).filter(h=>h[0]===h[1]&&
    !flights(multi).some(f=>f[6]===h[2])).length,1,203033);
   field(multi,'饰品箭的独立施放数',unique(flights(multi).map(f=>f[6]).filter(i=>i>=0)),52);
   field(multi,'饰品箭方向与速度',flights(multi).filter(f=>f[6]>=0&&f[5]===2&&
     Math.abs(Math.hypot(f[12],f[13])-1300)<.5).length,693);
   count(gust,13);
   field(gust,'狂风直线速度及长度',flights(gust).filter(f=>f[6]>=0&&f[5]===2&&
     Math.abs(Math.hypot(f[12],f[13])-2000)<.5&&f[16]===900).length,13);
  }
 }
];
