// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 431, label: 'battle heroes', match: '9166249993',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const strike=t=>at(t).areas.find(a=>a.key==='lina_light_strike_array');
      const beam=t=>at(t).areas.some(a=>a.key==='lina_laguna_blade');
      if(!at(1127.533).flights.some(f=>f.key==='lina_dragon_slave'&&f.cone[3]<f.cone[2]))
        return 'FAIL Dragon Slave';
      if(!strike(1671.4)?.warning||strike(1671.733)?.warning!==false||
         [...at(1671.8).badges.values()].flat().filter(m=>m.detail==='lina-stun').length!==2)
        return 'FAIL Light Strike Array';
      if(!beam(642)||!at(642.2).hits.some(h=>h.key==='lina_laguna_blade'&&h.amount===254)||!beam(642))
        return 'FAIL Laguna Blade';
    }
  }
];
