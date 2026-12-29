'use strict';
const main='9165034472',shard='9166522850',shot='sniper_assassinate',rain='sniper_shrapnel',bomb='sniper_concussive_grenade';
const invoker=['sniper','invoker'],techies=['sniper','techies'],rainfall=[11527,21072],duel=['sniper','faceless_void'];
require('./capture-battle-scenes.cjs')([
 [main,418.933,'01-lock',8,invoker,shot],
 [main,420.2,'02-flight',8,invoker,shot],
 [main,420.467,'03-hit',8,invoker,shot],
 [main,514.8,'04-warning',8,rainfall,rain],
 [main,516,'05-overlap',8,rainfall,rain],
 [main,519.5,'05b-triple',8,[11708,20945],rain],
 [main,520.067,'06-first-end',8,rainfall,rain],
 [main,525.533,'07-second-end',8,rainfall,rain],
 [main,1167.517,'08-scepter',6,techies,shot],
 [main,1168.7,'09-stun',8,'techies',shot],
 [main,1183.9,'10-interrupt',8,techies,shot],
 [main,1184,'11-death',8,[17415,17042]],
 [shard,1086.72,'12-throw',8,duel,bomb],
 [shard,1086.99,'13-blast',8,duel,bomb],
 [shard,1087.2,'14-land',8,duel,bomb],
 [shard,1088.2,'15-disarmed',8,'faceless_void',bomb],
 [shard,1089.767,'16-free',8,'faceless_void'],
 [shard,1311.5,'16b-cancel',6,['sniper','zuus'],shot],
 [shard,1311.933,'16c-alive',6,['sniper','zuus']],
 [shard,3090.4,'16d-three',8,[22098,21735],rain],
 ['9169499976',2388.16,'17-pair',8,['sniper','antimage','obsidian_destroyer'],bomb],
 ['9169499895',2772.23,'18-meepo',8,['sniper','meepo'],bomb],
]);
