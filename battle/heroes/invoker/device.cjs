// Test APK only. Executed by the installed player's WebView.
'use strict';
module.exports = [
  {
    phase: 'after', rank: 50, label: 'Invoker', match: '9165034472',
    run: () => {
      stop();setView('all');selectHero(data.heroNames.indexOf('invoker'));
      const orbs=t=>{
        seek(t);
        return [...document.querySelectorAll('#card .orb small')].map(e=>e.textContent).join('');
      };
      const last=()=>document.querySelector('#card .lastInvoke');
      if(orbs(0)!=='火火火'||orbs(46.599)!=='火火火'||orbs(46.6)!=='火火冰')return 'FAIL opening orbs';
      seek(47.599);if(last())return 'FAIL early invocation';
      seek(47.6);
      if(!last()?.textContent.includes('熔炉精灵')||
         !document.querySelector('#card .skills [aria-label^="熔炉精灵"]'))return 'FAIL invoked slot';
      if(orbs(2494.267)!=='冰雷火'||!last()?.ariaLabel.includes('冰冰雷 · 幽灵漫步'))return 'FAIL packet order';
      setView('dire');if(last())return 'FAIL enemy invocation';
      setView('rad');seek(2494.8);last().click();
      const jump=document.querySelector('#sheet [data-a="goto:2494.267"]');
      if(!jump)return 'FAIL invoke detail';
      jump.click();
      if(seekTime!==2494.267||orbs(0)!=='火火火'||last())return 'FAIL rewind';
      return 'PASS Invoker';
    }
  }
];
