'use strict';
const a='9166249957',b='9166799954',grip=[19000,21650],sleep=[18500,21900],ally='techies';
require('../../../scripts/capture-battle-scenes.cjs')([
 [a,3610.136,'01-grip-body',8,grip],
 [a,3610.45,'02-grip-three',8,grip],
 [a,3610.84,'03-grip-two',8,grip],
 [a,3613.17,'04-grip-last',8,grip],
 [a,3616.18,'05-grip-end',8,grip],
 [a,3929.3,'06-sleep-shield',8,sleep],
 [a,3932.94,'07-sleep-before',8,sleep],
 [a,3933.17,'08-sleep-transfer',8,sleep],
 [a,3934.16,'09-sleep-after',8,sleep],
 [a,3935.27,'10-wake',8,sleep],
 [a,4056.8,'11-ally-shield',8,ally],
 [a,4057.61,'12-ally-walk',8,ally],
 [a,4062.63,'13-ally-wake',8,ally],
 [a,2402.91,'14-marci',8,'marci'],
 [a,2405.617,'15-stolen',8,['marci',ally]],
 [a,2408.71,'16-stolen-end',8,'marci'],
 [a,3100.21,'20-bane-attack',8,'slardar'],
 [b,781.345,'17-self',8,'bane'],
 [b,781.61,'18-self-end',8,'bane'],
 [b,936.7,'19-still',8,'ogre_magi']
]);
