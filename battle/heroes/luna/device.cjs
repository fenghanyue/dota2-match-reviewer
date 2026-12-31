// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 371, label: 'battle heroes', match: '9165559999',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const bounce=()=>at(91.233).flights.filter(f=>f.key==='luna_moon_glaive').length;
      if(bounce())return 'FAIL passive filter';
      BattleIndex.select(battle.p,'skill','all');
      if(!bounce())return 'FAIL passive playback';
      BattleIndex.select(battle.p,'skill','default');
      const stun=t=>[...at(t).badges.values()].flat().filter(m=>m.detail==='luna-stun').length;
      const beam=t=>at(t).hits.filter(h=>h.luna).map(h=>h.key).join();
      if(beam(519.1)!=='luna_eclipse'||stun(519.1)||beam(519.9)!=='luna_lucent_beam'||
         stun(519.9)!==1||stun(520.467)||beam(521.6)!=='luna_eclipse')return 'FAIL Lucent Beam';
    }
  },
  {
    phase: 'before', rank: 384, label: 'battle heroes', match: '9166639742',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const circles=t=>at(t).areas.filter(a=>a.luna).map(a=>a.key).sort().join();
      if(circles(1431.6)!=='luna_eclipse'||circles(1433)!=='luna_eclipse,luna_lunar_orbit'||
         circles(1436.967)!=='luna_lunar_orbit')return 'FAIL lunar circles';
    }
  },
  {
    phase: 'after', rank: 10, label: 'Glaives', match: '9169723650',
    // 12 局中弹射最密集的 6 秒，播放后再执行两轮连续拖动。
    repeat: {
      window: 2360.334, passes: 2, expected: 28,
      fail: 'Glaive segments changed after seek pass ', report: 'Glaives 100 seeks pass ',
      count: () => {
        for(let i=0;i<100;i++)seek(endTime()*i/100);
        seek(2360.334);
        const segments=window.glaiveSegments();
        return JSON.stringify(segments)===window.initialGlaives?segments.length:-1;
      },
      restore: () => {
        Object.assign(battle.p,JSON.parse(window.glaivePrefs));
        delete window.glaivePrefs;
        delete window.glaiveSegments;
        delete window.initialGlaives;
        setZoom(1);
      }
    },
    run: () => {
      stop();setView('all');seek(2360.334);setZoom(8);
      const [x,y]=pos(21664,20816);
      manualCamera=true;follow=false;panX=.5-x/100*zoom;panY=.5-y/100*zoom;
      window.glaivePrefs=JSON.stringify(battle.p);
      for(const g of Object.keys(BattleIndex.groupKeys))BattleIndex.select(battle.p,g,'all');
      battle.p.layers.attacks=true;
      renderMap();
      const key='luna_moon_glaive',n=data.battle.flights.filter(f=>
        data.battle.names[f[2]]===key&&f[0]>=2360334&&f[0]<2366334).length;
      if(n!==313||zoom!==8||!battle.p.layers.flights||!BattleIndex.chosen(battle.p,'skill',key))
        return 'FAIL Glaives '+n;
      window.glaiveSegments=()=>battle.at(seekTime,view).flights.filter(f=>f.key===key)
        .map(f=>[f.from,f.handle,f.target,f.targetHandle].join('/')).sort();
      const segments=window.glaiveSegments();
      if(segments.length!==28||new Set(segments).size!==28)return 'FAIL Glaives '+segments;
      window.initialGlaives=JSON.stringify(segments);
      return 'PASS Glaives 8x all '+n+' bounces visible='+segments.length;
    }
  }
];
