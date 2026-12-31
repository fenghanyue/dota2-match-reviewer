'use strict';
require('../../../scripts/capture-battle-scenes.cjs')([
 ['9166599844',1979.12,'01-vanish',8,[23130,16219]],
 ['9166599844',1980.10,'02-return',8,'phantom_lancer'],
 ['9166599844',1980.64,'03-rush',8,'phantom_lancer'],
 ['9166599844',1981.34,'04-lance',8,'phantom_lancer'],
 ['9166599844',1981.50,'05-kill',8,'phantom_lancer'],
 ['9166639742',1265.35,'06-luna',8,'luna'],
 ['9166799960',1706.9,'07-invisible',8,'phantom_lancer'],
 ['9166799960',1710.91,'08-break',8,[19180,14241]],
 ['9166799960',1706.9,'09-radiant',8,[19105,13959],'rad'],
 ['9166799960',1706.9,'10-dire',8,[19105,13959],'dire']
]).catch(e=>{console.error(e);process.exitCode=1});
