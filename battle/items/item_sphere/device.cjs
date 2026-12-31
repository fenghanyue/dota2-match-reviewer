// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 30, label: 'Linken block',
    file: 'blocks.json', object: true,
    run: ({sample}) => {
      const d=sample.replay,m=BattleIndex.create(d,[],[],[]);
      const count=(t,side='all')=>m.at(t/1000,side).actions.filter(a=>a.key==='item_sphere'&&a.type===2).length;
      if(count(2749133)||count(2749134)!==1||count(2749893)!==1||count(2749894))return 'FAIL block interval';
      if(count(2749200,'dire')||count(2749200,'rad')!==1)return 'FAIL block privacy';
      if(m.at(2749.2,'all').connections.length)return 'FAIL blocked charge';
      m.p.layers.items=false;
      if(count(2749200))return 'FAIL hidden item';
      return 'PASS Linken block';
    }
  }
];
