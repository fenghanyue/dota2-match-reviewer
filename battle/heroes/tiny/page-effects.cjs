'use strict';
const assert=require('node:assert/strict');
const match='9165841397',start=1481.965,impact=[start,'all',10089.031,13603.363,'radius-after'];
const key='tiny_avalanche',radius=s=>s.areas.find(a=>a.key===key&&a.impact)?.radius;
const frames=[
 [4,impact,s=>assert.equal(radius(s),370)],
 [6,impact,s=>assert.equal(s.captions.filter(text=>text==='山崩').length,1,'山崩 cast and area share one label')],
];
module.exports={match,start,frames,overrides:[key]};
