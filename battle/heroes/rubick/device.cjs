// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 186, label: 'hero cues', match: '9166249957',
    run: ({at}) => {
      for(const t of [2657.06,2657.8,2657.06]){
        const got=at(t).spellSteals;
        if(t===2657.8?got.length:got.length!==1||got[0].key!=='kunkka_ghostship')return 'FAIL Spell Steal '+t;
      }
    }
  }
];
