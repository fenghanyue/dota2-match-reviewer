'use strict';
// Runs the same three scripts as the WebView. No browser, network or npm packages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'web');
const sources = ['data.js','common.js','replay.js'].map(file =>
  new vm.Script(fs.readFileSync(path.join(root,file),'utf8'), {filename:file}));
const ids = new Set(Array.from(fs.readFileSync(path.join(root,'replay.html'),'utf8').matchAll(/id="(.*?)"/g), m=>m[1]));
const fakeHero = (mask,gear) => [16000,16000,500,800,80,100,2,mask,[gear],[]];
const testData = {
  id:'123456', duration:60, heroNames:['axe','sniper'], teams:[2,3],
  frames:[[0,0],[300,10],[301,10],[450,15],[600,20],[630,21],[1800,60]].map(
    ([tick,t]) => [tick,t,[fakeHero(15,'blink'),fakeHero(t===0?15:14,t===0?'boots':'black_king_bar')],[]]
  ),
  events:[
    [300,10,'ability','sniper',null,'sniper_assassinate',null,null,null,null,10],
    [330,11,'item','axe',null,'item_blink',null,null,null,null,5],
    [600,20,'death','sniper','axe'],
    [630,21,'death','axe','sniper'],
    [1500,50,'death','sniper','axe']
  ],
  scoreEvents:[[0,0,0,0],[600,20,0,1],[630,21,1,1],[1500,50,1,2]]
};

async function load(data,search) {
  const storage = new Map(), nodes = new Map(), errors = [];
  function node(key) {
    if (!nodes.has(key)) nodes.set(key, {
      classList:{toggle(){},add(){}},hidden:true,style:{setProperty(){}},
      setAttribute(k,v){this[k]=String(v)},querySelector(){return null},
      clientWidth:369, clientHeight:347, dataset:{}
    });
    return nodes.get(key);
  }
  const ctx = vm.createContext({
    URLSearchParams,location:{search},console:{warn:console.warn,error:(...args)=>errors.push(args)},
    setTimeout:()=>0,clearTimeout(){},
    document:{
      querySelector:node,querySelectorAll:()=>[],getElementById:id=>node('#'+id),addEventListener(){}
    },
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    fetch:async file=>({ok:file==='/data/replay.json',json:async()=>data})
  });
  for(const source of sources)await source.runInContext(ctx);
  assert.deepEqual(errors,[]);
  const read=code=>vm.runInContext(code,ctx);
  const click=id=>{
    assert(ids.has(id),id+' is present in replay.html');
    node('#'+id).onclick();
  };
  return {read,node,click};
}

(async()=>{
  const {read,node,click}=await load(testData,'?t=10&h=0&v=rad&filter=death&focus=0&tick=600');
  assert.equal(read('Review.progress(data).t'),10,'position saved immediately on open');
  assert.match(node('#skip').innerHTML,/1\/2/);
  assert.match(node('#dots').innerHTML,/data-pick="0"/);
  assert.doesNotMatch(node('#dots').innerHTML,/data-pick="1"/);
  read('who=1;render()');
  assert.match(node('#card').innerHTML,/上次露头 00:00/);
  assert.match(node('#card').innerHTML,/item-boots/);
  assert.doesNotMatch(node('#card').innerHTML,/black_king_bar/);
  click('events');
  assert.match(node('#sheet').innerHTML,/闪烁匕首/);
  assert.doesNotMatch(node('#sheet').innerHTML,/assassinate/);
  read("Review.closeSheet();setView('all')");
  assert.match(node('#card').innerHTML,/black_king_bar/);
  assert.match(node('#dots').innerHTML,/data-pick="1"/);
  assert.match(node('#dots').innerHTML,/<path |<circle /,'displaced map icons use leader lines');
  click('zoomMap');assert.equal(read('zoom>1'),true);
  read("setView('rad')");assert.equal(read('zoom'),1);
  click('prev');assert.equal(read('idx'),1,'previous frame at duplicate clock');
  click('next');assert.equal(read('idx'),2,'next frame at duplicate clock');
  click('forward');assert.equal(read('seekTime'),15);
  click('rewind');assert.equal(read('seekTime'),10);
  read('seek(21)');
  click('jump');
  assert.equal(read('seekTime'),10,'replay follows the selected event, not the nearest death');
  assert.equal(read('who'),0,'replay restores the selected hero');
  read('jumpEvent(1)');
  assert.equal(read('seekTime'),40);
  assert.match(node('#skip').innerHTML,/2\/2/);
  click('rangeToggle');
  assert.equal(node('#seek').min,25);assert.equal(node('#seek').max,55);
  read('seek(60)');
  assert.equal(node('#seek').min,30);assert.equal(node('#seek').max,60);
  click('rangeToggle');assert.equal(node('#seek').min,0);
  read("toggleClip('高地进场')");
  assert.equal(node('#bookmark')['aria-pressed'],'true');
  assert.equal(read('Review.clips(data)[0].v'),'rad');
  click('bookmark');assert.equal(read('Review.clips(data).length'),0);
  console.log('PASS event lock, fog, map pins, zoom, rewind, duplicate clocks, seek window and bookmarks');

  if(process.argv[2]){
    const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
    assert.equal(data.id,'9165034472');
    const real=await load(data,'?t=1847.5&h=2&v=all&filter=death&focus=2&tick=62416');
    assert.match(real.node('#skip').innerHTML,/6\/9/);
    assert.match(real.node('#jump').innerHTML,/重看阵亡.*30:49/);
    assert.equal(real.node('#rs').textContent,35);assert.equal(real.node('#ds').textContent,32);
    assert.match(real.node('#card').innerHTML,/1323 \/ 1840/);
    real.click('jump');assert.equal(real.read('seekTime'),1839.167);
    assert.equal(real.read('playlist.some(e=>e.aegis)'),false);
    console.log('PASS #9165034472 Juggernaut 6/9 at 30:47.5, selected death 30:49.167');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
