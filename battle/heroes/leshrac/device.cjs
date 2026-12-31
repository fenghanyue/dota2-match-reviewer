// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 228, label: 'split, wolves or songs', match: '9169526277',
    zoom: 8,
    run: ({at}) => {
      for(const [time,radius] of [[2462.1,369],[2465,414],[2471,459],[2473,0],[2465,414]]){
        const warnings=at(time).splitEarth.filter(z=>z.warning);
        if(warnings.length!==Number(!!radius)||radius&&warnings[0].radius!==radius)
          return 'FAIL Split Earth warning '+time;
      }
    }
  }
];
