'use strict';
const assert=require('node:assert/strict');
const scroll='item_tpscroll';
module.exports={
 samples:[
  [54,'9168919860',2919550,2923100,scroll],
  [55,'9165034472',1700780,1702300,scroll],
  [56,'9167449899',2220700,2224060,scroll],
  [57,'9166799960',1984950,1988460,scroll],
  [59,'9165149911',2575100,2576167,scroll],
  [60,'9168899930',3544250,3547934,scroll],
  [61,'9169799983',2671450,2672300,scroll]
 ],
 check({load,key,id,d,at,b,start}){
  if(key===scroll){
   const [h]=b.channels,[c]=b.casts;
   assert.equal(b.casts.length,1);
   const link=b.links.find(l=>b.names[l[2]]==='modifier_teleporting'&&l[6]===c[5]&&l[11]===c[6]);
   if(id==='9169799983'){
    assert.ok(!h&&!link);
    assert.ok(at(2671.5).casts.some(a=>a.key===scroll));
    assert.equal(at(2671.5).channels.length+at(2671.5).moves.length,0);
    return;
   }
   assert.ok(link);
   assert.equal(h[4],c[6]);
   assert.equal(at((h[0]-1)/1000).channels.length,0);
   assert.deepEqual([...at(h[0]/1000).channels[0].dest],h.slice(5,7));
   assert.ok(!at((h[1]-1)/1000).channels[0].interrupted);
   assert.equal(at((h[1]-1)/1000).moves.length,0);
   const enemy=d.teams[c[2]]===2?'dire':'rad';
   assert.ok(!at(h[0]/1000,enemy).channels.some(a=>a.dest));
   const endScene=at(h[1]/1000);
   if(h[7]===-2){
    assert.deepEqual(h.slice(8),[c[8],link[5]]);
    assert.equal(h[0],link[0]);
    assert.equal(c[5],link[7]);
    assert.ok(at(c[0]/1000).casts.some(a=>a.key===scroll));
    assert.ok(!at(c[0]/1000).channels.length);
    assert.equal(h[0]-c[0],id==='9167449899'?201:467);
   }
   if(id==='9165149911'||id==='9168899930'){
    assert.deepEqual(h.slice(7),[-3,c[8],link[5]]);
    assert.equal(h[0],Math.max(c[0],link[0]));
    assert.equal(h[1],Math.round(d.duration*1000)+1);
    assert.equal(link[9],-1);
    assert.ok(at(d.duration).channels[0]?.truncated);
    assert.equal(at(d.duration,enemy).channels.some(a=>a.dest),false);
    assert.equal(endScene.channels.length+endScene.moves.length,0);
    assert.ok(!at((h[1]-2)/1000).channels[0].truncated);
    if(id==='9168899930'){
     assert.equal(h[0]-c[0],100);
     assert.equal(at(c[0]/1000).channels.length,0);
    }
   }else if(id==='9168919860'||id==='9167449899'){
    if(id==='9167449899'){
     assert.deepEqual([link[0],h[0],h[1],h[3]],[2220934,2220934,2223934,3000]);
     assert.deepEqual(h.slice(7),[-2,76870,74913]);
    }else assert.deepEqual([link[0],h[0],h[1],h[3]],[2919600,2919700,2922600,3000]);
    assert.equal(endScene.channels.length,0,'completed TP was labelled early');
    assert.deepEqual([...endScene.moves[0].dest],b.moves[0].slice(6,8));
    assert.equal(at(h[1]/1000,enemy).moves.length,0);
   }else{
    if(id==='9166799960'){
     assert.deepEqual(h.slice(7),[-2,75538,101941]);
     assert.deepEqual([c[0],h[0],h[1],h[3]],[1985000,1985467,1988333,3000]);
    }
    assert.ok(endScene.channels[0].interrupted);
    assert.equal(endScene.moves.length,0);
    // A different hero or scroll, duplicate links or a later status
    // cannot identify this channel.
    const invalid=[l=>l[6]++,l=>l[11]++,l=>l[0]=h[1]+1,l=>l[10]++,(_,rows)=>rows.push([...link])];
    if(h[7]===-2)invalid.push(l=>l[5]++,l=>l[7]++,l=>l[0]--,(_,rows,data)=>data.channels[0][8]++);
    for(const modify of invalid){
     const copy=JSON.parse(JSON.stringify(d)),rows=copy.battle.links;
     modify(rows[b.links.indexOf(link)],rows,copy.battle);
     assert.equal(load(copy).at(h[1]/1000).channels.length,0);
    }
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
