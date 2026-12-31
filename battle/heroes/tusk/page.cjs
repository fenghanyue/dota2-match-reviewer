// node scripts/capture-battle-tusk.cjs <exports> docs/images/issue31/tusk
'use strict';
const a='9166999913',b='9169129975',c='9168899930',opening=['tusk','ringmaster'],wall=[8760,20120];
require('../../../scripts/capture-battle-scenes.cjs')([
 [a,9.5,'charge',8,opening,'tusk_snowball'],
 [a,9.7,'roll',8,opening],
 [a,9.99,'undying',8,opening],
 [a,10.49,'skywrath',8,opening],
 [a,11.067,'break',8,opening],
 [a,11.1,'exit',8,opening],
 [a,75.1,'collision',8,['slardar','lion']],
 [a,85.9,'flight',8,wall],
 [a,86.4,'wall',8,wall,'tusk_ice_shards'],
 [a,90.2,'thaw',8,wall],
 [a,568.4,'punch',8,'void_spirit','tusk_walrus_punch'],
 [a,569.2,'land',8,'void_spirit'],
 [a,2702.2,'creep',8,[9980,12600]],
 [b,1828.34,'close',8,[12304,19380]],
 [b,1837.21,'auto',8,'tusk'],
 [b,2180.9,'edge',8,[24300,17780]],
 [b,2272.05,'kick',8,['tusk','lycan'],'tusk_walrus_kick'],
 [b,2272.6,'impact',8,['tusk','lycan']],
 [c,2298.62,'pull',8,['tusk','nyx_assassin'],'tusk_drinking_buddies'],
 [c,2298.75,'meet',8,['tusk','nyx_assassin']],
 [c,2333.3,'buff',8,['tusk','nyx_assassin']],
]);
