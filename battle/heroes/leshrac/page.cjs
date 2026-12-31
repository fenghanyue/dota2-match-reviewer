'use strict';
const split='9169526277',storm='9167599490',point=[14077,14118],hero='leshrac';
require('../../../scripts/capture-battle-scenes.cjs')([
 [split,2461.7,'01-windup',8,point],
 [split,2462.1,'02-warning',8,point,'leshrac_split_earth'],
 [split,2462.334,'03-troll',8,point],
 [split,2463.567,'04-cleared',8,point],
 [split,2467.334,'05-tide',8,point],
 [split,2469,'06-repeat',8,point,'dire'],
 [split,2472.334,'07-marci',8,point],
 [split,2472.61,'08-finished',8,point],
 [split,148.033,'09-creep',8,[22700,11980]],
 [storm,387.1,'10-on',8,hero,'leshrac_pulse_nova'],
 [storm,389.1,'11-off',8,hero],
 [storm,390.8,'12-again',8,hero],
 [storm,745.6,'13-edict',8,hero,'leshrac_diabolic_edict'],
 [storm,750.467,'14-death',8,[16166,16011]],
 [storm,753.333,'15-ended',8,[16166,16011]],
 [storm,1653.167,'16-viper',8,[hero,'viper'],'leshrac_lightning_storm'],
 [storm,1653.4,'17-lycan',8,['viper','lycan']],
 [storm,1653.667,'18-wyvern',8,['lycan','winter_wyvern']],
 [storm,2308.2,'19-aura',8,hero,'leshrac_greater_lightning_storm'],
 [storm,2308.667,'20-out',8,hero],
 [storm,2308.767,'21-back',8,hero],
 [storm,2310.267,'22-lich',8,[hero,'lich']]
]).catch(e=>{console.error(e);process.exitCode=1});
