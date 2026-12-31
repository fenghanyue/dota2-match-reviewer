'use strict';
// node scripts/capture-battle-marci-enchantress-enigma.cjs <exports> <screenshots>
const {specialists}=require('./battle-tests/specialists.cjs');
const groups=[...specialists('page-linked').byId.values()].sort((a,b)=>a.rank-b.rank);
const cases=groups.flatMap(test=>test.cases);
require('./capture-battle-scenes.cjs')(cases.filter(([id])=>!process.argv[4]||process.argv.slice(4).includes(id)))
 .catch(e=>{console.error(e);process.exitCode=1});
