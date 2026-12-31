// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 61, label: 'Auras', match: '9165034472',
    run: () => {
      const key='item_berserkers_sabatons';
      battle.p.overrides['item:'+key]=true;
      selectHero(data.heroNames.indexOf('legion_commander'));
      const on=t=>{seek(t);return document.querySelector('#card .toggleOn')};
      const mark=()=>battle.at(seekTime,view).toggles.some(c=>c.key===key);
      if(on(2714.466)||!on(2714.467)||mark())return 'FAIL switch start';
      if(!on(2715.917)||!mark())return 'FAIL switch after item cue';
      battle.p.overrides['item:'+key]=false;
      if(!on(data.duration)||mark())return 'FAIL switch filters';
      delete battle.p.overrides['item:'+key];
      if(on(2714)||mark())return 'FAIL switch rewind';
      return 'PASS Auras';
    }
  }
];
