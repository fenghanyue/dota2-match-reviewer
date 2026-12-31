'use strict';
const assert=require('node:assert/strict');
const match='9165841397',start=1481.965,impact=[start,'all',10089.031,13603.363,'radius-after'];
const frames=[
 [8,impact,s=>assert.equal(s.captions.filter(text=>text==='烟幕').length,1,'烟幕 cast and area share one label')],
];
module.exports={match,start,frames};
