// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 380, label: 'battle heroes', match: '9165559999',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const shield=t=>at(t).mars.filter(m=>m.kind==='shield').length;
      if(shield(2145.1)||shield(2145.2)!==1||shield(2149.833)||shield(2148)!==1)return 'FAIL Bulwark';
    }
  },
  {
    phase: 'before', rank: 411, label: 'battle heroes', match: '9166189874',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const pins=t=>at(t).mars.filter(m=>m.kind==='pin').length;
      if(at(3106.2).flights.filter(f=>f.mars).length!==1||pins(3106.4)!==2||
         pins(3106.6)!==1||pins(3107.067)||pins(3106.4)!==2)return 'FAIL Spear of Mars';
    }
  }
];
