// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 209, label: 'hero cues', match: '9169039960',
    run: ({at}) => {
      for(const [time,burn] of [[165.16,false],[166.15,true]]){
        const marks=[...at(time).brewStates.values()];
        if(marks.length!==2||marks.some(m=>m.burning!==burn))return 'FAIL brew '+time;
      }
      if(at(697.82).brewSpirits[0]?.units.length!==3||at(712.067).brewSpirits.length)
        return 'FAIL Primal Split';
    }
  }
];
