// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 194, label: 'hero cues', match: '9166249957',
    run: ({at}) => {
      for(const [time,n] of [[3610.45,3],[3610.84,2],[3613.17,1],[3616.18,0],[3610.45,3]]){
        const s=at(time);
        if(s.grips.length!==n||[...s.baneStates.values()].filter(m=>m.type==='grip').length!==+!!n)
          return 'FAIL grip '+time;
      }
      if(!at(3933.17).baneTransfers.length)return 'FAIL Nightmare transfer';
    }
  }
];
