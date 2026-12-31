'use strict';
const first='9168999782',second='9169723650',rune='9165935939';
const lick='largo_catchy_lick',frog='largo_frogstomp',music='largo_amphibian_rhapsody';
const blue='largo_song_double_time',green='largo_song_good_vibrations',red='largo_song_fight_song';
require('../../../scripts/capture-battle-scenes.cjs')([
 [first,38.47,'01-self',8,'largo'],
 [first,75.46,'02-enemy-out',8,['largo','morphling'],lick],
 [first,75.65,'03-enemy-contact',8,['largo','morphling']],
 [first,75.82,'04-enemy-back',8,['largo','morphling']],
 [first,408.47,'05-ally',8,['largo','bristleback']],
 [first,739.4,'06-warning',8,[12239,20733]],
 [first,739.6,'07-first-stomp',8,[12239,20733],frog],
 [first,739.82,'08-between',8,[12239,20733]],
 [first,744.6,'09-last-stomp',8,[12239,20733]],
 [first,747.65,'10-playing',8,'largo',music],
 [first,747.96,'11-blue',8,'largo',blue],
 [first,752.65,'12-no-beat',8,'largo'],
 [first,752.85,'13-off',8,[13667,20387]],
 [first,867.44,'14-green',8,'largo',green],
 [first,1198.32,'15-croak',8,['largo','hoodwink']],
 [second,259.99,'16-creep',8,[22270,10924]],
 [second,822.48,'17-neutral',8,'largo'],
 [second,1844.18,'18-red',8,'largo',red],
 [second,1845.25,'19-duet',8,'largo'],
 [second,1846.25,'20-duet-again',8,'largo'],
 [second,1847.25,'21-red-blue',8,'largo'],
 [second,1622.538,'22-roshan',8,'largo'],
 [rune,1082.82,'23-rune',8,[17774,14999]],
 [rune,1083.02,'24-pull',8,[17774,14999]],
 [rune,1083.14,'25-pickup',8,[17774,14999]]
]).catch(e=>{console.error(e);process.exitCode=1});
