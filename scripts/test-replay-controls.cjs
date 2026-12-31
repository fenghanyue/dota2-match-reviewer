'use strict';
// Runs the player scripts as the WebView. No browser, network or npm packages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'web');
const sources = require('./player-source.cjs').files('controls').map(file =>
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

async function load(data,search,android) {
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
    URLSearchParams,location:{search,replace(url){this.href=url}},DotaAndroid:android,console:{warn:console.warn,error:(...args)=>errors.push(args)},
    setTimeout:()=>0,clearTimeout(){},
    document:{
      querySelector:node,querySelectorAll:()=>[],getElementById:id=>node('#'+id),addEventListener(){}
    },
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    fetch:async file=>({ok:file===(android?'/import/'+data.id+'/replay.json':'/data/replay.json'),json:async()=>data})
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
  const stale=await load(testData,'?t=10&h=1',{});
  assert.equal(stale.read('location.href'),'library.html');
  assert.equal(stale.read('data'),null,'stale replay never starts or writes progress');
  const {read,node,click}=await load(testData,'?t=10&h=0&v=rad&filter=death&focus=0&tick=600');
  assert.equal(read('Review.progress(data).t'),10,'position saved immediately on open');
  assert.match(node('#skip').innerHTML,/1\/2/);
  assert.match(node('#dots').innerHTML,/data-pick="0"/);
  assert.doesNotMatch(node('#dots').innerHTML,/data-pick="1"/);
  assert.equal(node('#card').hidden,true);
  assert.equal(node('#roster').hidden,false);
  assert.match(node('#roster').innerHTML,/item-boots/);
  assert.doesNotMatch(node('#roster').innerHTML,/black_king_bar/);
  read('selectHero(1)');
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
  read('setZoom(12)');assert.equal(read('zoom'),8,'programmatic zoom stops at 8x');
  read('setZoom(.5)');assert.equal(read('zoom'),1);
  assert.equal(node('#zoomMap')['aria-label'],'放大地图');
  click('zoomMap');assert.equal(read('zoom'),2.6);
  read("setView('rad')");assert.equal(read('zoom'),1);
  click('prev');assert.equal(read('idx'),1,'previous frame at duplicate clock');
  click('next');assert.equal(read('idx'),2,'next frame at duplicate clock');
  click('forward');assert.equal(read('seekTime'),15);
  click('rewind');assert.equal(read('seekTime'),10);
  read('seek(21)');
  click('jump');
  assert.equal(read('seekTime'),10,'replay follows the selected event, not the nearest death');
  assert.equal(read('who'),1,'rewatch keeps a manually selected hero');
  read('jumpEvent(1)');
  assert.equal(read('who'),0,'moving within a filtered list follows its focus');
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
  read("setView('all')");
  assert.equal(node('#bookmark')['aria-pressed'],'false');
  click('bookmark');
  assert.match(node('#sheet').innerHTML,/全图视角/);
  read("toggleClip('全图对照')");
  assert.equal(read('Review.clips(data).length'),2);
  click('bookmark');
  assert.equal(read('Review.clips(data)[0].v'),'rad');
  read("setView('rad')");
  assert.equal(node('#bookmark')['aria-pressed'],'true');
  click('bookmark');assert.equal(read('Review.clips(data).length'),0);
  console.log('PASS event lock, fog, map pins, zoom, rewind, duplicate clocks, seek window and bookmarks');

  const replay=structuredClone(testData);
  replay.frames[0][2][1][9]=[['sniper_assassinate',1,33.1]];
  replay.respawnEvents=[[711,23.7,1,0,'buyback']];
  const gear=await load(replay,'?t=10&h=1&v=all&detail=1&filter=gear&eventId=gear-300-1-black_king_bar');
  assert.match(gear.node('#jump').innerHTML,/重看出装/);
  gear.read("setView('rad')");
  assert.doesNotMatch(gear.node('#jump').innerHTML,/重看出装|00:10/);
  assert.equal(gear.node('#skip').innerHTML,'');
  gear.read('seek(0)');
  assert.match(gear.node('#card').innerHTML,/sniper_assassinate/);
  assert.doesNotMatch(gear.node('#card').innerHTML,/33\.1|冷却/);
  gear.read("setView('dire')");
  assert.match(gear.node('#card').innerHTML,/冷却 33\.1/);
  gear.click('jump');
  assert.equal(gear.read('seekTime'),10,'gear jump uses the observed main-slot time');
  assert.match(gear.read('reportLink(true)'),/filter=gear/);

  const buy=await load(replay,'?t=23.7&v=rad&filter=buyback&focus=1&tick=711');
  assert.match(buy.node('#jump').innerHTML,/重看买活/);
  buy.click('events');
  assert.match(buy.node('#sheet').innerHTML,/买活/);
  buy.read('seek(0)');
  buy.click('jump');
  assert.equal(buy.read('seekTime'),23.7);

  // Two deaths at the same recorded tick must keep their distinct IDs
  // through rewatch, explicit event list navigation and Android back.
  const two={...testData,heroNames:['axe','sniper','lich'],teams:[2,3,2],
    events:[[600,20,'death','sniper','axe'],[600,20,'death','sniper','lich']]};
  const battle=await load(two,'?t=10&h=1&v=all&filter=kill&focus=1&opponent=2&eventId=600-1');
  assert.match(battle.node('#skip').innerHTML,/1\/1/);
  assert.equal(battle.read('Review.progress(data).opponent'),2);
  battle.click('jump');
  assert.equal(battle.read('who'),1);
  const url=()=>new URL(battle.read('location.href'),'https://dota-replay.local/').searchParams;
  battle.read('gotoReport(true)');
  assert.equal(url().get('eventId'),'600-1');
  assert.equal(url().get('tab'),'events');
  assert.equal(battle.read('reportLink(false)'),'index.html');
  battle.click('back');
  assert.equal(battle.read('location.href'),'library.html');
  battle.read('seek(50);gotoReport(true)');
  assert.equal(url().get('eventId'),null);
  assert.equal(url().get('t'),'50');
  console.log('PASS same-tick IDs, opponent, gear, buyback and enemy cooldown visibility');

  // A precise last observation may be newer than the previous displayed
  // frame. Do not let later ticks, final upgrades or a new view leak into it.
  const sample=structuredClone(testData);
  sample.aghanimUpgrades=[['active','active'],['active','active']];
  const legacy=await load(sample,'?t=10&v=all');
  assert.match(legacy.node('#roster').innerHTML,/神杖和魔晶状态未知/);
  assert.doesNotMatch(legacy.node('#roster').innerHTML,/神杖已生效|魔晶已生效/);
  sample.aghChanges=[[],[[0,'none','none'],[250,'active','none'],[301,'active','active']]];
  sample.ultChanges=[[],[[0,'unlearned'],[300,'ready'],[301,'mana'],[450,'cooldown']]];
  for(const [tick,,rows] of sample.frames){
    const row=rows[1];
    if(tick===0)row[7]=14;
    if(tick>=300){
      row[6]=7;
      row[18]=[[250,5,['magic_wand']],null];
      row[21]=[[0,570]];
    }
    if(tick>=450)row[7]=15;
  }
  const fog=await load(sample,'?t=0&v=rad');
  const unit=()=>fog.read('rosterUnit(1,frames[idx][2][1])');
  assert.match(unit(),/尚无可见记录/);
  assert.doesNotMatch(unit(),/item-boots|已生效|<b>2<\/b>/);
  fog.read("setView('dire')");
  assert.match(unit(),/lamp off.*未学习大招/);
  fog.read("seek(10);setView('rad')");
  assert.match(unit(),/<b>5<\/b>/);
  assert.match(unit(),/item-magic_wand/);
  assert.match(unit(),/神杖已生效/);
  assert.doesNotMatch(unit(),/魔晶已生效|black_king_bar|cooling|lamp blue/);
  fog.read("setView('all')");
  assert.match(unit(),/lamp blue/);
  assert.match(unit(),/魔晶已生效/);
  assert.match(unit(),/item-black_king_bar/);
  assert.match(unit(),/<em>57<\/em>/);
  fog.click('prev');
  assert.match(unit(),/lamp green/);
  assert.doesNotMatch(unit(),/魔晶已生效/);
  fog.read("seek(15);setView('rad')");
  assert.match(unit(),/<b>7<\/b>/);
  assert.match(unit(),/魔晶已生效/);
  assert.match(unit(),/item-black_king_bar/);
  assert.doesNotMatch(unit(),/cooling|大招冷却中/);
  fog.read("setView('all')");
  assert.match(unit(),/lamp off.*大招冷却中/);
  console.log('PASS unseen enemies, precise observation, duplicate clock, four ultimate states, enemy cooldowns, legacy data');

  if(process.argv[2]){
    const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
    assert.equal(data.id,'9165034472');
    const real=await load(data,'?source=import&matchId='+data.id+'&t=1847.5&h=2&v=all&detail=1&filter=death&focus=2&tick=62416',{});
    assert.match(real.node('#skip').innerHTML,/6\/9/);
    assert.match(real.node('#jump').innerHTML,/重看阵亡.*30:49/);
    assert.equal(real.node('#rs').textContent,35);assert.equal(real.node('#ds').textContent,32);
    assert.match(real.node('#card').innerHTML,/1323 \/ 1840/);
    real.click('jump');assert.equal(real.read('seekTime'),1839.167);
    assert.equal(real.read('playlist.some(e=>e.aegis)'),false);
    assert.equal(real.read('reportLink(false)'),'index.html?source=import&matchId=9165034472');
    real.click('back');
    assert.equal(real.read('location.href'),'library.html');
    // Real out-of-vision upgrades and reappearances in both directions.
    for(const [side,j,tick,seen,before,after] of [
      ['rad',8,8640,8822,/<b>1<\/b>/,/item-ward_sentry/],
      ['dire',1,19665,20070,/<b>4<\/b>/,/item-boots_of_elves/],
      ['rad',7,39330,40018,/神杖未生效/,/神杖已生效/],
      ['dire',0,79455,80512,/魔晶未生效/,/魔晶已生效 · 雷系/]
    ]){
      const at=t=>real.read('seek(frames.find(f=>f[0]==='+t+')[1])');
      const row=()=>real.node('#roster').innerHTML.split('data-pick="'+j+'"')[1].split('</button>')[0];
      real.read("selectHero(null);setView('"+side+"')");
      at(tick);
      assert.match(row(),before);assert.doesNotMatch(row(),after);
      if(j===8||j===1)assert.match(row(),j===8?/1 级/:/4 级/);
      real.read('selectHero('+j+')');
      assert.match(real.node('#card').innerHTML,/上次露头/);
      assert.doesNotMatch(real.node('#card').innerHTML,after);
      real.read("setView('all')");
      assert.match(real.node('#card').innerHTML,after);
      real.read("selectHero(null);setView('"+side+"')");
      at(seen);assert.match(row(),after);
      if(j===8||j===1)assert.match(row(),j===8?/2 级/:/5 级/);
      at(tick);assert.match(row(),before);assert.doesNotMatch(row(),after);
    }
    console.log('PASS #9165034472 both sides freeze inventory, level, Scepter and Wex Shard until reacquired');
    console.log('PASS #9165034472 Juggernaut 6/9 at 30:47.5, selected death 30:49.167');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
