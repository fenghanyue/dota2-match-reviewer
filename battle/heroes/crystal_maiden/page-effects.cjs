'use strict';
const assert=require('node:assert/strict');
const match='9165841397',start=1481.965,impact=[start,'all',10089.031,13603.363,'radius-after'];
const key='crystal_maiden_crystal_nova',radius=s=>s.areas.find(a=>a.key===key&&a.impact)?.radius;
const frames=[
 [5,impact,s=>assert.equal(radius(s),425)],
 [7,impact,s=>assert.equal(s.captions.filter(text=>text==='冰霜新星').length,1,'冰霜新星 cast and area share one label')],
 [9,[492.965,'rad',9949.922,18976.87],s=>assert.equal(radius(s),425)],
 [10,[492.965,'dire',9949.922,18976.87],s=>assert.equal(radius(s),undefined)]
];
module.exports={match,start,frames,overrides:[key]};
