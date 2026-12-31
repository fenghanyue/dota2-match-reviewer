// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 389, label: 'battle heroes', match: '9167618065',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const marks=(t,k)=>at(t).magnus.filter(m=>m.kind===k&&!m.ended);
      if(marks(2175.1,'ring')[0]?.count!==4||marks(2176.5,'carry').length!==3||
         marks(2177.5,'carry').length||marks(2176.5,'carry').length!==3)return 'FAIL Skewer';
    }
  },
  {
    phase: 'before', rank: 394, label: 'battle heroes', match: '9166828402',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const wave=t=>at(t).flights.find(f=>f.magnusWave);
      if(wave(2865.3)?.returning!==false||!wave(2866.4)?.returning||wave(2866.8))
        return 'FAIL Shockwave';
    }
  },
  {
    phase: 'before', rank: 399, label: 'battle heroes', match: '9167119976',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const axe=(t,key)=>at(t).magnus.some(m=>m.kind===key&&!m.ended&&data.heroNames[m.target]==='axe');
      if(!axe(1427.967,'toss')||axe(1428.133,'toss')||!axe(1428.133,'carry')||
         !axe(1428.2,'stun')||axe(1428.9,'stun')||!axe(1428.9,'carry')||axe(1429.367,'carry'))
        return 'FAIL Horn Toss to Skewer';
    }
  },
  {
    phase: 'before', rank: 405, label: 'battle heroes', match: '9166522960',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const carried=t=>at(t).magnus.filter(m=>m.kind==='carry'&&!m.ended);
      if(carried(1425.034).length!==1||carried(1426.4).length!==1||carried(1426.733).length||
         carried(1523.267).length||!at(1523.267).magnus.some(m=>m.kind==='touch'))
        return 'FAIL Shard Skewer';
    }
  }
];
