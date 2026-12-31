// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 242, label: 'split, wolves or songs', match: '9169723650',
    zoom: 8,
    run: ({at}) => {
      for(const [time,second] of [[1845.1,'good_vibrations'],[1846.1,'good_vibrations'],
                                   [1847.1,'double_time'],[1845.1,'good_vibrations']]){
        const pulses=at(time).songs;
        if(pulses.length!==1||pulses[0].keys.length!==2||
           !['fight_song',second].every(k=>pulses[0].keys.includes('largo_song_'+k)))
          return 'FAIL duet '+time;
      }
    }
  }
];
