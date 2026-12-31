// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 40, label: 'spikes and staff',
    file: 'aim.json', key: 'lion_impale', count: 7,
    run: ({sample:d}) => {
      const b=d.battle,c=b.casts[0],k=b.names[c[1]],m=BattleIndex.create(d,[],[],[]);
      m.p.overrides['skill:'+k]=true;
      const at=(ms,side='all')=>m.at(ms/1000,side);
      const cast=at(c[0]).casts[0];
      if(!cast||!!cast.aim!==(c[3]>=0))return 'FAIL target '+c[8];
        if(at(b.flights[0][0]+1).flights.length!==b.flights.length)return 'FAIL spikes '+c[8];
    }
  }
];
