// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'before', rank: 416, label: 'battle heroes', match: '9166249949',
    zoom: 8, resetView: true,
    run: ({at}) => {
      const link=t=>at(t).connections.some(m=>m.key==='razor_static_link');
      const field=t=>at(t).areas.find(m=>m.key==='razor_plasma_field');
      if(!link(52.9)||link(53.333)||!link(52.9))return 'FAIL Static Link';
      if(field(136.8)?.returning!==false||!field(137.9)?.returning)return 'FAIL Plasma Field';
      if(![...at(548.4).skillTimers.values()].some(m=>m.key==='razor_eye_of_the_storm'&&m.remaining===22000))
        return 'FAIL Eye of the Storm';
    }
  }
];
