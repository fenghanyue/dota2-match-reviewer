// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 60, label: 'Auras', match: '9165034472',
    run: () => {
      stop();setView('all');selectHero(data.heroNames.indexOf('invoker'));
      const heal=t=>{
        seek(t);
        return [...document.querySelectorAll('#card .statusIcon')].find(b=>JSON.parse(b.dataset.status).from===2022);
      };
      if(heal(2021.999)||!heal(2022)||heal(2022.5)?.querySelector('.statusTimer'))return 'FAIL aura start';
      if(!heal(2027.866)||heal(2027.867))return 'FAIL Healing Ward linger';
      heal(2026).click();
      const start=document.querySelector('#sheet [data-a="goto:2022"]');
      if(!start)return 'FAIL aura detail';
      start.click();if(seekTime!==2022)return 'FAIL aura seek';
    }
  }
];
