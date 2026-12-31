'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const id='9165249190',mid='9167099869',gap='9165841397',hero='riki';
const cases=[
 [id,106.96,'blink-enemy',8,hero,'riki_blink_strike'],
 [id,195.3,'blink-lane',8,hero],
 [id,346.3,'blink-ally',8,hero],
 [id,454.767,'fade-refresh',8,hero,'riki_backstab'],
 [id,460.367,'fade-break',8,hero],
 [id,471.4,'fade-again',8,hero],
 [id,575.1,'sentry-invisible',8,hero,'dire'],
 [id,575.3,'sentry-break',8,hero,'dire'],
 [id,855.81,'smoke-axe',8,[21508,12131],'riki_smoke_screen'],
 [id,858.8,'smoke-shaman',8,[21508,12131]],
 [id,1254.1,'smoke-shard',8,[10071,20805]],
 [mid,1054.1,'tricks-first',8,[18387,19550],'riki_tricks_of_the_trade'],
 [mid,1054.733,'tricks-second',8,[18387,19550]],
 [mid,1055.367,'tricks-last',8,[18387,19550]],
 [mid,1055.433,'tricks-smoke',8,[18387,19550]],
 [mid,1055.467,'tricks-cancel',8,[18387,19550]],
 [gap,1254.1,'before-tricks',8,[12399,17321]],
 [gap,1255.4,'recovered-area',8,[12399,17321]],
 [gap,1256.5,'after-tricks',8,[12399,17321]]
];
if(process.argv.includes('--host'))cases.splice(0,cases.length,
 ['9169097400',3034.2,'tricks-host',8,'skywrath_mage'],
 ['9169097400',3034.834,'tricks-exit',8,'skywrath_mage']);
capture(cases).catch(e=>{console.error(e);process.exitCode=1});
