const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = name => fs.readFileSync(path.join(__dirname,'../web',name+'.js'),'utf8');
const storage = () => {
  const map = new Map();
  return {getItem:k=>map.get(k)??null, setItem:(k,v)=>map.set(k,v), removeItem:k=>map.delete(k)};
};

function fixture() {
  const heroNames = ['axe','sven','lion','tiny','lich','tusk','pudge','zuus','sniper','juggernaut'];
  const frames = [0,120,245].map(t => [t*30,t,heroNames.map((_,i) =>
    [0,0,0,0,0,0,1+Math.floor(t/20),15,[['blink'],null],[],1000+t*i,500+t*i,4,2,5,90,3])]);
  return {id:'9191919101',duration:245,heroNames,frames,teams:[2,2,2,2,2,3,3,3,3,3],
    winner:3,scores:[4,9],events:[
      [90,3,'death','axe','tusk'],
      [3600,120,'death','sniper','sven'],
      [3600,120,'death','sniper','tiny'],
      [7230,241,'tower','sven','npc_dota_badguys_tower1_bot']
    ]};
}

async function setup(data, search, {sessionStorage=storage(), extra, resume, clip}={}) {
  const nodes = new Map(), clicks = [], calls = [];
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      hidden:true,innerHTML:'',scrollTop:0,style:{setProperty(){}},
      querySelector:node,focus(){},scrollIntoView(){},
      getBoundingClientRect:()=>({left:0,width:340}),setPointerCapture(){}
    });
    return nodes.get(selector);
  }
  const location = {search};
  const document = {
    querySelector:node,getElementById:id=>node('#'+id),
    addEventListener(type,fn) { if (type === 'click') clicks.push(fn); }
  };
  const ctx = vm.createContext({
    document,window:{addEventListener(){}},location,URLSearchParams,sessionStorage,localStorage:storage(),
    fetch:async url=>{
      calls.push(url);
      if (url.endsWith('catalog.json')) return {ok:false};
      return {ok:true,json:async()=>url.endsWith('summary.json') ? extra : data};
    }
  });
  for (const src of ['data','common','report-player','breakdown']) vm.runInContext(script(src),ctx);
  const review = vm.runInContext('Review',ctx);
  if (clip) review.toggleClip(data,clip);
  if (resume) review.save(data,resume);
  vm.runInContext(script('report'),ctx);
  await new Promise(resolve=>setImmediate(resolve));
  const click = a => {
    const button = {dataset:{a},closest:s=>s === 'button[data-a]' ? button : null};
    for (const fn of clicks) fn({target:button});
  };
  const query = () => new URL(location.href,'http://localhost/').searchParams;
  const html = () => node('#page').innerHTML;
  assert.ok(!html().includes('role="alert"'),html());
  return {click,query,html,node,calls,location,review,profile:vm.runInContext('ReportPlayers',ctx)};
}

(async () => {
  const d = fixture(), query = '?source=import&matchId='+d.id;
  const sessionStorage = storage();
  const tagged = await setup({...d,teamTags:['Alpha','Beta & co.']},query);
  assert.match(tagged.html(),/Beta &amp; co[.]/);
  const r = await setup(d,query,{sessionStorage,clip:{title:'<img src=x>',h:2,t:41,v:'rad'},resume:{t:37,h:1,v:'dire'}});
  assert.ok(!r.calls.includes('/data/summary.json'));
  assert.match(r.html(),/夜魇领先 6,125/);
  assert.match(r.html(),/&lt;img src=x&gt;/);
  assert.match(r.html(),/继续复盘 <time>00:37/);
  r.click('resume');
  assert.equal(r.query().get('v'),'dire');
  r.click('clip:0');
  assert.equal(r.query().get('t'),'41');
  r.click('tab:1');
  assert.match(r.html(),/闪烁匕首/);
  r.click('board:1');
  assert.match(r.html(),/GPM <strong class="num">—/);
  r.click('player:8');
  assert.match(r.node('#sheet').innerHTML,/击杀 4 次/);
  r.click('kill:8');
  assert.match(r.html(),/共 2 条/);
  r.node('.reportBody').scrollTop=125;
  r.click('event:1');
  assert.equal(r.query().get('matchId'),d.id);
  assert.equal(r.query().get('t'),'110');
  assert.equal(r.query().get('h'),'8');
  assert.equal(r.query().get('focus'),'8');
  assert.equal(r.query().get('filter'),'kill');
  assert.equal(r.query().get('eventId'),r.review.events(d)[2].eventId);
  const back = await setup(d,query,{sessionStorage});
  assert.match(back.html(),/共 2 条/);
  assert.equal(back.node('.reportBody').scrollTop,125);
  back.click('resetEvents');
  back.click('event:0');
  assert.equal(back.query().get('t'),'0');
  back.click('filter:kill');
  back.click('event:1');
  assert.equal(back.query().get('h'),'8','unfiltered kill follows the credited killer');
  back.click('filter:tower');
  assert.match(back.html(),/夜魇下路一塔/);
  back.click('event:0');
  assert.equal(back.query().get('t'),'241');
  back.click('tab:2');
  back.click('mode:2');
  back.click('chartHero:3');
  assert.match(back.html(),/aria-valuemax="245"/);
  back.node('#chartDetail').onpointerdown({target:{closest:()=>true},pointerId:1,clientX:180});
  assert.match(back.node('#chartDetail').innerHTML,/02:00/);
  back.click('compareHero:8');
  assert.match(back.html(),/>1,360<\/b>/,'Tiny at 120s');
  assert.match(back.html(),/>1,960<\/b><small>\+600<\/small>/,'Sniper at same clock');
  back.click('primaryHero:8');
  assert.match(back.html(),/>1,360<\/b><small>-600<\/small>/);
  back.click('primaryHero:3');
  back.click('onlyHero');
  assert.equal((back.html().match(/data-a="event:/g)||[]).length,1);
  back.click('onlyHero');
  back.click('goto');
  assert.equal(back.query().get('h'),'3');
  assert.equal(back.query().get('t'),'120');
  back.click('window');
  assert.match(back.html(),/01:00 – 03:00/);
  assert.equal((back.html().match(/data-a="event:/g)||[]).length,2);
  back.click('unwindow');
  assert.match(back.html(),/共 4 条/);
  const extra = {matchId:d.id,curves:[[[0,0],[240,-6000]]],players:[{hero:'axe',team:2,gpm:700}]};
  const built = await setup(d,'',{extra});
  assert.match(built.html(),/夜魇领先 6,125/);
  built.click('tab:1');
  built.click('board:1');
  assert.match(built.html(),/GPM <strong class="num">700/);
  const other = await setup({...d,id:'<script>',frames:[[0,0,[]]],events:[]},'',{extra});
  assert.match(other.html(),/&lt;script&gt;/);
  assert.doesNotMatch(other.html(),/<script>|NaN|undefined/);
  assert.match(other.html(),/暂无团队净资产差数据/);
  other.click('tab:3');
  assert.match(other.html(),/暂无可回看的事件/);
  back.click('profile:8:3');
  assert.match(back.node('#sheet').innerHTML,/duel:8:3/);
  back.click('duel:8:3');
  assert.equal((back.html().match(/data-a="event:/g)||[]).length,1);
  back.click('event:0');
  assert.equal(back.query().get('opponent'),'3');
  assert.equal(back.query().get('eventId'),back.review.events(d)[2].eventId);
  back.click('historyMode:8:1');
  assert.match(back.node('#sheet').innerHTML,/没有购买记录/);
  back.node('#sheet').scrollTop=55;
  back.click('at:8:120');
  const returned=await setup(d,query,{sessionStorage});
  assert.match(returned.node('#sheet').innerHTML,/没有购买记录/);
  assert.equal(returned.node('#sheet').scrollTop,55);
  back.click('profile:8:2');
  assert.match(back.node('#sheet').innerHTML,/旧录像/);
  const sample=process.argv[2]||path.join(__dirname,'../data/replay.json');
  if(fs.existsSync(sample)){
    const data=JSON.parse(fs.readFileSync(sample));
    if (String(data.id)==='9165034472' && data.killsByOpponent) {
      const s=await setup(data,'?source=import&matchId='+data.id);
      const players=s.profile.build(data,{},data.duration);
      const official=JSON.parse(fs.readFileSync(path.join(__dirname,'../samples/9165034472-summary.json')));
      for(const p of players){
        const ref=official.players.find(o=>o.hero===p.hero);
        assert.equal(p.gpm,ref.gpm);
        assert.equal(p.xpm,ref.xpm);
      }
      const sheet=()=>s.node('#sheet').innerHTML;
      s.click('board:3');
      assert.match(s.html(),/开雾 2/);
      s.click('sortStats');
      assert.ok(s.html().indexOf('player:3')<s.html().indexOf('player:1'));
      s.click('player:9');
      assert.match(sheet(),/背包/);
      s.click('profile:4:1');
      assert.match(sheet(),/at:4:860.133/);
      s.click('historyMode:4:1');
      assert.match(sheet(),/at:4:797.233/);
      s.click('at:4:797.233');
      assert.equal(s.query().get('h'),'4');
      assert.equal(s.query().get('t'),'797.233');
      s.click('profile:2:2');
      assert.match(sheet(),/赛前/);
      assert.match(sheet(),/属性提升/);
      s.click('profile:2:3');
      assert.match(sheet(),/次数取自赛后结算/);
      s.click('duel:2:5');
      s.click('filter:death');
      assert.equal((s.html().match(/data-a="event:/g)||[]).length,3);
      s.click('recap:0');
      assert.match(sheet(),/2,625/);
      s.click('resetEvents');
      s.click('filter:buyback');
      assert.match(s.html(),/共 5 条/);
      s.click('filter:gear');
      assert.match(s.html(),/共 181 条/);
      console.log('PASS sample rates, inventory, purchase/delivery, upgrades, support, matchups, death recap and buybacks');
    }
  }
  console.log('Report: stats, clips, resume, charts, events, routing, state restoration and missing data passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
