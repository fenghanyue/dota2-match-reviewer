// node scripts/capture-battle-mars.cjs <new exports> docs/images/issue31/mars [--extra]
'use strict';
const capture=require('../../../scripts/capture-battle-scenes.cjs');
const first='9166189874',lane='9165559999',back='9168079887',base='9166799960';
const pair=[12600,19370],three=[22265,11010],fight=[16950,13450],trail=[15100,15100],tree=[21890,11510];
const shield=[24480,16580],late=[15255,11535],tower=[17170,17055],high=[20420,19690];
const overlap='9165777206',rings=[15860,22670],morph=[22770,19460];
const cases=process.argv.includes('--extra')?[
 [overlap,2812.732,'rings-one',8,rings],
 [overlap,2812.816,'rings-form',8,rings],
 [overlap,2812.995,'rings-block',8,rings,'mars_arena_of_blood'],
 [overlap,2813.333,'rings-gap',8,rings],
 [overlap,2813.994,'rings-strike',8,rings],
 [overlap,2814.134,'rings-tail',8,rings],
 [overlap,2819.334,'rings-end',8,rings]
]:[
 [first,464.755,'tree-carry',8,tree],
 [first,464.969,'tree-pin',8,tree],
 [first,3106.032,'first-contact',8,pair],
 [first,3106.245,'two-carried',8,pair,'mars_spear'],
 [first,3106.475,'two-pinned',8,pair,'mars_arena_of_blood'],
 [first,3106.755,'one-pinned',8,pair],
 [first,3107.159,'released',8,pair],
 [first,3419.867,'drow-viper',8,[21000,20115]],
 [lane,854.425,'rebuke',8,three,'mars_gods_rebuke'],
 [lane,854.674,'rebuke-end',8,three],
 [lane,1242.125,'arena-carry',8,fight],
 [lane,1242.397,'arena-wall',8,fight],
 [lane,1242.994,'arena-rebuke',8,fight],
 [lane,1896.215,'before-burn',8,trail],
 [lane,1898.801,'burn-and-wall',8,trail,null,'all'],
 [lane,2146.225,'bulwark',8,'mars','mars_bulwark'],
 [lane,2149.834,'bulwark-end',8,'mars'],
 [lane,2303.561,'tower-carry',8,tower],
 [lane,2303.701,'tower-pin',8,tower],
 [lane,2472.660,'scepter-arena',8,late],
 [lane,2473.067,'scepter-end',8,late],
 [lane,2928.299,'wall-before',8,morph],
 [lane,2928.4,'wall-push',8,morph],
 [base,2314.173,'side-push',8,high],
 [base,2314.415,'high-ground',8,high],
 [back,1120.210,'back-start',8,shield],
 [back,1121.433,'back-moving',8,shield],
 [back,1874.367,'wisp-drow',8,[11390,18430]],
 ['9168349947',738.166,'shield-last',8,[19696,10338]],
 ['9168349947',738.167,'shield-death',8,[19696,10338]]
];
capture(cases).catch(e=>{console.error(e);process.exitCode=1});
