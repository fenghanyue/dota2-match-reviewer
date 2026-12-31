// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 449, label: 'battle heroes', match: '9169591966',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const wards=t=>at(t).plagueWards.filter(w=>[2247982,11029025,14241151,16681164].includes(w.handle));
      if(wards(2037.65).length!==2||wards(2037.89).length!==4||wards(2077.7).length||wards(2037.89).length!==4)
        return 'FAIL Shard wards';
    }
  },
  {
    phase: 'before', rank: 454, label: 'battle heroes', match: '9169499895',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const lines=at(2779.21).plagueLines;
      if(lines.length!==6||lines.some(l=>l.source!==4770041)||at(2779.76).plagues.size!==6||
         !at(2783.36).plagueLines.some(l=>l.source===3278972&&l.handle===4457979)||
         at(2788.5).plagueLines.length||at(2779.21).plagueLines.length!==6)return 'FAIL Plague spread';
    }
  }
];
