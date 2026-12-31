// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 183, label: 'hero cues', match: '9166249957',
    run: ({at}) => {
      const ship='kunkka_ghostship',boats=t=>at(t).flights.filter(f=>f.key===ship);
      if(boats(1218.93).length!==2||boats(3484.55).filter(f=>f.stolen).length!==2)
        return 'FAIL Ghostship hulls';
    }
  },
  {
    phase: 'before', rank: 190, label: 'hero cues', match: '9166249957',
    run: ({at}) => {
      setView('dire');
      if(at(1585.8).areas.some(z=>z.key==='kunkka_torrent'&&!z.stolen))
        return 'FAIL enemy Torrent warning';
      setView('all');
    }
  }
];
