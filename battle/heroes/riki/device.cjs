// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 424, label: 'battle heroes', match: '9167099869',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const during=at(1055.433),after=at(1055.467),skill='riki_tricks_of_the_trade';
      if(!during.channels.some(x=>x.key===skill)||!during.areas.some(x=>x.key===skill)||
         !after.areas.some(x=>x.key==='riki_smoke_screen')||after.areas.some(x=>x.key===skill)||
         after.channels.some(x=>x.key===skill)||!at(1054.733).hits.some(h=>h.at===1054733&&h.key===skill))
        return 'FAIL Tricks of the Trade';
    }
  }
];
