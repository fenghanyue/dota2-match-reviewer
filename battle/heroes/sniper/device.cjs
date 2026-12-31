// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 363, label: 'battle heroes', match: '9165034472',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const rain=t=>at(t).areas.filter(a=>a.key==='sniper_shrapnel');
      if(rain(519.5).length!==3||rain(529.467).length||rain(516).length!==2)return 'FAIL Shrapnel';
      if(at(418.933).crosshairs.length!==1||at(419.933).aimBars.length||at(1184).crosshairs.length)
        return 'FAIL Assassinate';
      setView('rad');
      if(at(418.933).crosshairs.length||at(418.933).aimBars.length!==1)return 'FAIL enemy crosshair';
    }
  }
];
