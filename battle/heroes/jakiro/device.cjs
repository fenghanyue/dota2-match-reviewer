// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 202, label: 'hero cues', match: '9170099995',
    run: ({at}) => {
      const s=at(1329.7);
      for(const k of ['jakiro_ice_path','jakiro_macropyre'])
        if(!s.areas.some(z=>z.key===k&&z.axis))return 'FAIL '+k;
      if([...s.badges.values()].flat().filter(m=>m.detail==='jakiro-stun').length!==4)
        return 'FAIL Ice Path targets';
    }
  }
];
