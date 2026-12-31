// node scripts/capture-battle-luna.cjs <exports> docs/images/issue31/luna [--extra]
'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const beam='luna_lucent_beam',orbit='luna_lunar_orbit',eclipse='luna_eclipse',glaive='luna_moon_glaive';
const axe='9165559999',overlap='9166639742',scepter='9168402863',talent='9169282064';
const lane=[13000,20750],chase=[13250,20700],river=[17500,17230],ground=[8550,14888],pudge=[15564,22367];
const triple='9168988955',group=[17530,13300];
const puck='9168562300',shift=[15720,15770],hit=[15060,15080],seer=[14620,12340];
const refreshed='9165893347',medusa=[10850,19350],shaker=[16970,11670];
const cases=process.argv.includes('--extra')?[
 [refreshed,2113.6,'medusa-first',8,medusa],
 [refreshed,2113.633,'medusa-second',8,medusa],
 [refreshed,3290.333,'pair-start',8,shaker],
 [refreshed,3290.367,'pair-impact',8,shaker,eclipse],
 [refreshed,3290.867,'pair-active',8,shaker,beam],
 [refreshed,3291.3,'pair-death',8,shaker],
 [refreshed,3293.5,'pair-tail',8,shaker],
 [refreshed,3296,'pair-end',8,shaker],
 [puck,1193.4,'puck-before',8,shift],
 [puck,1193.6,'puck-avoid',8,shift],
 [puck,1218.6,'puck-hit',8,hit,beam],
 [puck,1219.267,'puck-after',8,hit],
 [puck,3249.566,'seer-last',8,seer],
 [puck,3249.567,'seer-death',8,seer],
 [triple,2442.1,'triple-before',8,group],
 [triple,2442.134,'triple',8,group,beam],
 [triple,2442.267,'triple-two',8,group],
 [triple,2443.267,'triple-end',8,group],
 [scepter,1374.333,'ground',8,ground,eclipse],
 [scepter,1376,'ground-later',8,ground],
 [scepter,2082.8,'ally',8,pudge],
 [scepter,2085,'ally-later',8,pudge],
 [scepter,3167.3,'self',8,'luna'],
 [scepter,3684.3,'twin',8,[13950,18100]],
 [talent,3319.167,'multi',8,[13060,16100],beam],
 [talent,3320.3,'multi-end',8,[13060,16100]],
 [talent,3690.067,'block',8,[11100,11650]],
 [talent,3978.333,'multi-both',8,[22184,19700]],
 [talent,3978.534,'multi-release',8,[22184,19700]],
 [talent,4194.7,'unit',8,[16256,16117]],
 [talent,4195.5,'unit-later',8,[16256,16117]],
 ['9167910844',2085.933,'counter',8,['antimage','luna']],
 ['9167910844',2086.533,'counter-end',8,['antimage','luna']],
 ['9167910844',4200.867,'refresh',8,[9980,13050]],
 ['9167910844',4201.3,'double',8,[9980,13050]],
 ['9167910844',4204.4,'refresh-end',8,[9980,13050]]
]:[
 [axe,91.233,'glaive-default',8,'axe'],
 [axe,91.233,'glaive-all',8,'axe',glaive,'all'],
 [axe,519.033,'eclipse',8,lane,eclipse],
 [axe,519.867,'beam',8,lane,beam],
 [axe,520.467,'beam-end',8,lane],
 [axe,521.533,'eclipse-third',8,lane],
 [axe,522.167,'eclipse-last',8,lane],
 [axe,522.8,'eclipse-end',8,lane],
 [axe,999.8,'orbit',8,chase,orbit],
 [axe,1003.533,'orbit-beam',8,chase],
 [axe,1004.8,'orbit-end',8,chase],
 [axe,1242.3,'arena',8,['luna','axe','mars']],
 [overlap,1431.333,'overlap-start',8,river],
 [overlap,1433.2,'overlap',8,river,orbit],
 [overlap,1436.967,'overlap-end',8,river],
 ['9166799984',1480.832,'riki-last',8,[14480,21480]],
 ['9166799984',1480.833,'riki-death',8,[14480,21480]],
 ['9166799984',2417.467,'held',8,[12220,22420]],
 ['9166799984',2419.734,'held-end',8,[12220,22420]]
];
const selected=process.argv.find(a=>a.startsWith('--match='))?.slice(8);
capture(cases.filter(([id])=>!selected||id===selected)).catch(e=>{console.error(e);process.exitCode=1});
