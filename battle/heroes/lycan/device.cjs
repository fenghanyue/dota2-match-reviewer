// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 235, label: 'split, wolves or songs', match: '9167647966',
    zoom: 8,
    run: ({at}) => {
      const howl=at(1390.2).casts.find(c=>c.key==='lycan_howl');
      if(howl?.scope!=='全图')return 'FAIL Howl during Dark Ascension';
      for(const [time,count] of [[2157.4,1],[2158.3,2],[2176.2,1],[2183.2,0],[2158.3,2]]){
        if(at(time).wolfForms.filter(f=>!f.prep).length!==count)return 'FAIL wolf forms '+time;
      }
    }
  }
];
