'use strict';
// node scripts/capture-battle-marci-enchantress-enigma.cjs <exports> <screenshots>
const marci='9166522960',ench='9167699894',friends='9166189874',enigma='9166749868',scepter='9168709901';
const cases=[
 [marci,204.22,'01-guard',6,['marci','magnataur'],'marci_bodyguard'],
 [marci,205.15,'02-throw',8,['marci','templar_assassin'],'marci_grapple'],
 [marci,205.45,'03-throw-impact',8,'marci'],
 [marci,975.33,'04-passenger',8,['marci','phantom_assassin'],'marci_companion_run'],
 [marci,1263.76,'05-stopped',8,'marci'],
 [marci,1334.74,'06-approach',8,['marci','witch_doctor']],
 [marci,1335.28,'07-bounce',8,['marci','witch_doctor']],
 [marci,1335.65,'08-landing',8,'marci','marci_unleash'],
 [marci,1336.40,'09-refresh',8,'marci'],
 ['9166249957',2656.47,'10-ally-throw',8,['marci','slardar']],
 ['9166159915',1035.8,'11-slow',8,'sand_king','enchantress_enchant'],
 [friends,982.6,'12-root',6,['enchantress','techies'],'enchantress_little_friends'],
 [friends,985,'13-swarm',6,['enchantress','techies']],
 [ench,1705.85,'14-hop',6,['enchantress','tiny'],'enchantress_bunny_hop'],
 [ench,1706.63,'15-impetus',6,['enchantress','tiny','lich']],
 [enigma,3.12,'16-first-stun',8,'rubick','enigma_malefice'],
 [enigma,3.85,'17-between-stuns',8,'rubick'],
 [enigma,7.12,'18-last-stun',8,'rubick'],
 [enigma,894.3,'19-midnight-pulse',6,[11546,17137],'enigma_midnight_pulse'],
 [enigma,1294.4,'20-two',6,[13892,20910],'enigma_black_hole'],
 [enigma,1296.43,'21-three',6,[13892,20910]],
 [enigma,1296.62,'22-interrupted',6,[13892,20910]],
 ['9167099938',1969.55,'23-same-tick',8,'enigma'],
 [scepter,2789.9,'24-four',5,[13162,13383]],
 [scepter,3079.15,'25-outer-pull',5,'enigma'],
 ['9166159915',2883.55,'26-immune',8,'tusk'],
 ['9166159915',2883.98,'27-slow-resumes',8,'tusk']
];
require('./capture-battle-scenes.cjs')(cases.filter(([id])=>!process.argv[4]||process.argv.slice(4).includes(id)))
 .catch(e=>{console.error(e);process.exitCode=1});
