// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'initial', rank: 0, label: '',
    run: ({enhanced,all}) => {
      if(enhanced&&data.id=='9165034472'&&(all[0]!==5||all[4]!==5))return 'FAIL '+all;
    }
  }
];
