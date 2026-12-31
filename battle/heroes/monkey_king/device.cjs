// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 41, label: 'spikes and staff',
    file: 'aim.json', key: 'monkey_king_boundless_strike', count: 5,
    run: ({sample:d}) => {
      const b=d.battle,c=b.casts[0],k=b.names[c[1]],m=BattleIndex.create(d,[],[],[]);
      m.p.overrides['skill:'+k]=true;
      const at=(ms,side='all')=>m.at(ms/1000,side);
      const cast=at(c[0]).casts[0];
      if(!cast||!!cast.aim!==(c[3]>=0))return 'FAIL target '+c[8];
        const z=b.regions[0],t=z[0],team=d.teams[c[2]]===2?'rad':'dire';
        const a=at(t).areas[0];
        if(!a?.impact||a.axis?.[0]!==z[16]||a.axis[1]!==z[17]||a.radius!==z[6]||
           at(t-1).areas.length||at(t+275).areas.length||at(t,team).areas.length!==1||
           at(t,team==='rad'?'dire':'rad').areas.length)return 'FAIL staff '+c[8];
    }
  }
];
