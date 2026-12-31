'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const match='9166249949',double='9169339972',pair=['razor','phantom_assassin'];
capture(process.argv[4]==='--refresher'?[
 ['9168772455',3307.8,'storm-overlap',8,'razor','razor_eye_of_the_storm'],
 ['9168772455',3332.334,'storm-second',8,'razor']
]:[
 [match,52.9,'link-active',8,pair,'razor_static_link'],
 [match,53.333,'link-ended',8,pair],
 [match,136.8,'field-out',8,'razor','razor_plasma_field'],
 [match,137.9,'field-back',8,'razor'],
 [match,548.4,'storm-active',8,'razor','razor_eye_of_the_storm'],
 [match,570.4,'storm-ended',8,'razor'],
 [double,2540.233,'double-first',8,'razor'],
 [double,2541.3,'double-cross',8,'razor'],
 [double,2541.7,'double-return',8,'razor'],
 [double,2542.367,'double-last',8,'razor'],
 [double,2542.5,'double-one',8,'razor'],
 [double,2543.267,'double-end',8,'razor']
]).catch(e=>{console.error(e);process.exitCode=1});
