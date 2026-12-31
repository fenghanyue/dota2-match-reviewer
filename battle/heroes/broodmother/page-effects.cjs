'use strict';
const assert=require('node:assert/strict');
const match='9165539324',start=4760.95;
const threads=frame=>frame.areas.filter(a=>a.thread&&a.axis).length;
const frames=[
 [1,[4765.15,'all',20400,19582,'snare-all'],s=>assert.equal(threads(s),1)],
 [2,[4765.15,'dire',20400,19582,'snare-dire'],s=>assert.equal(threads(s),0)],
 [3,[4704.4,'all',22980,18900],s=>{
  assert.equal(threads(s),2);
  assert.equal(s.captions.filter(text=>text==='蛛纱陷阱').length,2,'different casts need separate labels');
 }]
];
module.exports={match,start,frames};
