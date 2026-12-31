// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 442, label: 'battle heroes', match: '9166999913',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const seats=t=>at(t).snowballs[0]?.passengers.length||0;
      if(seats(9.7)!==1||seats(9.9)!==2||seats(10.49)!==3||seats(11.1)||seats(10.49)!==3)
        return 'FAIL Snowball';
      if(!at(86.4).areas.some(a=>a.key==='tusk_ice_shards'&&a.stones.length===7))
        return 'FAIL Ice Shards';
    }
  }
];
