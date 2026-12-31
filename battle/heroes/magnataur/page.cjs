'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const wave='9166828402',horn='9167119976',shard='9166522960',rp='9167618065';
const bristle=[20135,18150],axe=[18180,17335],sky=[12800,15210],center=[18830,22110],carry=[18830,22560];
const repeat='9165893347',base=[10000,12520];
const twoPulls=[12030,12180],blink='9169282064',turn=[21680,21200];
const cases=process.argv.includes('--extra')?[
 [repeat,4216.7,'wave-first',8,twoPulls],
 [repeat,4216.867,'wave-second-turn',8,twoPulls],
 [repeat,4217.034,'wave-second',8,twoPulls],
 [repeat,4217.5,'wave-leaves',8,twoPulls],
 [repeat,5325.033,'rp-pair-first',8,base],
 [repeat,5327.333,'rp-pair-before',8,base],
 [repeat,5327.334,'rp-pair-impact',8,base],
 [repeat,5327.935,'rp-pair-after',8,base],
 [blink,4297.1,'wave-before-blink',8,turn],
 [blink,4297.367,'wave-blink',8,turn],
 [blink,4297.767,'wave-after-blink',8,turn]
]:[
 [wave,912.1,'fog-seen',8,[12450,17250],'rad'],
 [wave,912.933,'fog-lost',8,[12450,17250],'rad'],
 [wave,1822,'rp-purge',8,[14760,16470]],
 [wave,2865.334,'wave-pull',8,bristle,'magnataur_shockwave'],
 [wave,2865.9,'wave-turn',8,bristle],
 [wave,2866.5,'wave-return',8,bristle],
 [wave,2866.8,'wave-end',8,bristle],
 [horn,1427.967,'toss',8,axe,'magnataur_horn_toss'],
 [horn,1428.367,'toss-skewer',8,axe],
 [horn,1428.933,'toss-stun-end',8,axe],
 [horn,1429.367,'toss-stop',8,[18900,17430]],
 [horn,1921.1,'toss-two',8,[22680,16250]],
 [shard,950.6,'rp-empty',8,[11890,20840]],
 [shard,1425.4,'shard-start',8,sky,'magnataur_skewer'],
 [shard,1426.433,'shard-through',8,sky],
 [shard,1426.733,'shard-stop',8,sky],
 [shard,1523.334,'contact',8,[13380,15050]],
 [rp,1302.067,'empower-default',8,[10220,20480]],
 [rp,1302.067,'empower-all',8,[10220,20480],'magnataur_empower','all'],
 [rp,2174.866,'rp-before',8,center],
 [rp,2174.967,'rp-four',8,center,'magnataur_reverse_polarity'],
 [rp,2175.5,'rp-stuns',8,center],
 [rp,2176.267,'rp-first',8,center],
 [rp,2176.35,'rp-contact',8,center],
 [rp,2176.967,'rp-three',8,carry],
 [rp,2177.434,'rp-stop',8,carry],
 [rp,2177.9,'rp-wave',8,[18830,22910]],
 [rp,2178.4,'rp-end',8,[18830,22910]]
];
capture(cases).catch(e=>{console.error(e);process.exitCode=1});
