// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 20, label: 'connections',
    file: 'connections.json', index: 0, reportCount: true,
    run: ({sample}) => {
      const [skill,t,handle,end]=['spirit_breaker_charge_of_darkness',573600,13535363,575933];
      const d=sample.replay,m=BattleIndex.create(d,[],[],[]);
      const team=d.teams[d.battle.casts[0][2]]===2?'rad':'dire';
      BattleIndex.select(m.p,'skill','all');
      const lines=(ms,side='all')=>m.at(ms/1000,side).connections;
      const [a]=lines(t);
      if(a?.key!==skill||a.handle!==handle||lines(t).length!==1)return 'FAIL '+skill;
      if(lines(end).length||lines(t,team)[0]?.handle!==handle||
         lines(t,team==='rad'?'dire':'rad').length)return 'FAIL visibility '+skill;
      const unit=m.unitsAt(t).find(u=>u.handle===handle);
      if(!unit||unit.x!==a.dest[0]||unit.y!==a.dest[1])return 'FAIL endpoint '+skill;
      if(lines(t-1).some(r=>r.handle===handle))return 'FAIL early charge';
      m.p.layers[unit.kind<4?'lanes':'neutrals']=false;
      if(lines(t).length)return 'FAIL hidden unit '+skill;
    }
  }
];
