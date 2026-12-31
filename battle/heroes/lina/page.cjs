'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const id='9166249993',cloak='9168299905',cancel='9168299983',extra='9167995867';
const cases=[
 [id,1127.133,'wave-first',8,[15000,14910],'lina_dragon_slave'],
 [id,1127.533,'wave-through',8,[15000,14910]],
 [id,1368.233,'ground-first',8,[15100,24100]],
 [id,1368.300,'ground-next',8,[15100,24100]],
 [id,1671.4,'warning',8,[23242,20037],'lina_light_strike_array'],
 [id,1671.733,'burst',8,[23242,20037]],
 [id,1672.85,'stunned',8,[23242,20037]],
 [id,1674.133,'released',8,[23242,20037]],
 [id,642,'beam',8,['lina','sniper'],'lina_laguna_blade'],
 [id,642.2,'settled',8,['lina','sniper']],
 [id,1766.34,'illusion-beam',8,[23040,21300]],
 [id,1766.533,'illusion-hit',8,[23040,21300]],
 [cloak,1983.134,'cloak-mid',8,'lina','lina_flame_cloak'],
 [cloak,1987.134,'cloak-end',8,'lina'],
 [cancel,1463.7,'no-wave',8,[17356,16979]]
];
if(process.argv.includes('--extra'))cases.splice(0,cases.length,
 [extra,3213,'blocked',8,['lina','windrunner']],
 [extra,3996.13,'reflected',8,['lina','antimage']],
 [extra,3996.35,'returned',8,['lina','antimage']]);
capture(cases).catch(e=>{console.error(e);process.exitCode=1});
