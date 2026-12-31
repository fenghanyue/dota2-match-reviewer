// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 173, label: 'hero cues', match: '9169469888',
    run: ({at}) => {
      const swap=at(1547.38).sunders[0];
      if(swap?.source?.health?.join()!=='37,100'||swap?.dest?.health?.join()!=='100,36')
        return 'FAIL Sunder';
      if(at(1553.56).replicas.length||at(1750.4).replicas.filter(q=>q.meta).length!==3)
        return 'FAIL reflection / images';
      setView('rad');
      if(at(1547.38).sunders.length)return 'FAIL hidden Sunder';
      setView('all');
    }
  }
];
