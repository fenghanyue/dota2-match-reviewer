// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 72, label: 'Stances', match: '9165034472',
    file: 'stances.json', index: 2,
    run: ({sample:d}) => {
      const [key]=d.battle.names;
      const slots=new Map(d.heroNames.map((hero,i)=>[Replay.key(hero),i]));
      const {statuses:rows}=ReplayPanels.compileStatuses(d,d.frames??[],[],slots);
      const m=BattleIndex.create(d,rows,[],[]),actor=d.battle.casts[0][2];
      const team=d.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
      BattleIndex.select(m.p,'skill','all');
      const on=(t,side='all')=>m.at(t,side).toggles.some(x=>x.key===key&&x.actor===actor);
      const cue=(t,flag,side='all')=>m.at(t,side).casts.some(x=>x.key===key&&x.actor===actor&&x.toggle===flag);
      const [open,start,end]=[880.467,881.227,885.733];
      const state=rows[actor].find(s=>s.skill===key&&s.switchSerial!=null);
      if(!state||state.from!==open||state.end!==end)return 'FAIL state '+key;
        if(on(start)||on(end-.001,team)||on(end)||on(start,enemy))return 'FAIL hidden toggle '+key;
        if(!cue(open,8,team)||!cue(end,16,team))return 'FAIL switch cue '+key;
        if(cue(open,8,enemy)||cue(end,16,enemy))return 'FAIL private cue '+key;
    }
  }
];
