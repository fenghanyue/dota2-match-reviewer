require('./build-player.cjs').ensure();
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

async function setup(data, search, {sessionStorage=storage(), extra, resume, clip, android}={}) {
  const nodes = new Map(), clicks = [], calls = [];
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      hidden:true,innerHTML:'',scrollTop:0,style:{setProperty(){}},
      querySelector:child=>node(selector+' '+child),focus(){},scrollIntoView(){},
      setAttribute(k,v){this[k]=String(v)},children:[],
      insertBefore(child,before){
        const old=this.children.indexOf(child);
        if(old>=0)this.children.splice(old,1);
        this.children.splice(before?this.children.indexOf(before):this.children.length,0,child);
      },
      getBoundingClientRect:()=>({left:0,width:340}),setPointerCapture(){}
    });
    return nodes.get(selector);
  }
  const location = {search,replace(url){this.href=url}};
  const document = {
    querySelector:node,getElementById:id=>node('#'+id),
    addEventListener(type,fn) { if (type === 'click') clicks.push(fn); }
  };
  const ctx = vm.createContext({
    document,window:{addEventListener(){}},location,URLSearchParams,sessionStorage,localStorage:storage(),DotaAndroid:android,
    fetch:async url=>{
      calls.push(url);
      if (url.endsWith('catalog.json')) return {ok:false};
      return {ok:true,json:async()=>url.endsWith('summary.json') ? extra : data};
    }
  });
  for (const src of ['data','common','talents','equipment','report-player','breakdown']) vm.runInContext(script(src),ctx);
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
  const stale=await setup(d,'',{android:{}});
  assert.equal(stale.location.href,'library.html');
  assert.deepEqual(stale.calls,[]);
  const local=await setup(d,query,{android:{}});
  local.click('manage');
  assert.match(local.node('#sheet').innerHTML,/返回录像库/);
  assert.doesNotMatch(local.node('#sheet').innerHTML,/内置|示例|导出原始录像/);
  assert.deepEqual(local.calls,['assets/catalog.json','/import/'+d.id+'/replay.json']);
  const roster={...d,mapBuild:'dota_v7054',playerNames:['<img src=x> & 🎯'],
    permanentBuffs:[[['aghanims_shard',1],['ultimate_scepter_2',1],['moon_shard',1]],[],[],[],[],[],
      [['flesh_heap',12]],[['int_stolen',21]],[['duel_damage',80],['unexpected',1]]],
    skillUpgrades:[[100,3,6,'pudge_meat_hook',1],[120,4,6,'special_bonus_unique_pudge_1',1]]};
  const decorated=await setup(roster,query);
  assert.match(decorated.html(),/&lt;img src=x&gt; &amp; 🎯/);
  decorated.click('board:0');
  assert.doesNotMatch(decorated.html(),/<img src=x>|unexpected/);
  for(const label of ['魔晶','已吸收神杖','已消耗银月之晶','窃取智力 +21','决斗攻击力 +80','腐肉堆积 12 层 · 力量 +36'])
    assert.ok(decorated.html().includes(label),label);
  decorated.click('player:0');
  assert.match(decorated.node('#sheet').innerHTML,/永久增益/);
  const noTalent=await setup({...roster,skillUpgrades:roster.skillUpgrades.slice(0,1)},query);
  noTalent.click('board:0');
  assert.match(noTalent.html(),/力量 \+24/);
  const unverified=await setup({...roster,mapBuild:'unknown'},query);
  unverified.click('board:0');
  assert.match(unverified.html(),/腐肉堆积 12 层/);
  assert.doesNotMatch(unverified.html(),/力量 \+/);
  const tagged = await setup({...d,teamTags:['Alpha','Beta & co.']},query);
  assert.match(tagged.html(),/Beta &amp; co[.]/);
  const r = await setup(d,query,{sessionStorage,clip:{title:'<img src=x>',h:2,t:41,v:'rad'},resume:{t:37,h:1,v:'dire'}});
  assert.ok(!r.calls.includes('/data/summary.json'));
  assert.match(r.html(),/夜魇领先 6,125/);
  assert.match(r.html(),/&lt;img src=x&gt;/);
  assert.ok(r.html().includes('data-mode="report" aria-current="page"'));
  assert.ok(r.html().includes('data-mode="replay" data-a="replay"'));
  assert.doesNotMatch(r.html(),/继续复盘|从头复盘|class="btm"|scoreBanner between compact/);
  assert.equal(r.review.lastMode(d),'report');
  r.click('tab:2');
  assert.match(r.html(),/aria-valuenow="245"/,'chart starts at final score independently of playback time');
  r.click('replay');
  assert.equal(r.query().get('t'),'37');
  assert.equal(r.query().has('detail'),false);
  assert.equal(r.query().get('v'),'dire');
  r.click('tab:0');
  r.click('clip:0');
  assert.equal(r.query().get('t'),'41');
  r.click('tab:1');
  assert.match(r.html(),/scoreBanner between compact/);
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
  assert.equal(r.query().get('detail'),'1');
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
  for (const mode of [0,1,2,3]){
    back.click('mode:'+mode);
    assert.doesNotMatch(back.html(),/附近事件|对比英雄|只看|data-a="event:|pick:compare/);
    assert.match(back.html(),/data-a="goto">.*看录像<\/button>/);
    const paths=back.html().match(/class="trendLine"/g);
    assert.equal(paths.length,mode<2?1:10);
  }
  back.click('mode:2');
  assert.match(back.html(),/aria-valuemax="245"/);
  const scrub=(view,x)=>view.node('#chartDetail').onpointerdown({target:{closest:()=>true},preventDefault(){},pointerId:1,clientX:x});
  scrub(back,180);
  assert.equal(back.node('#chartClock').textContent,'02:00');
  assert.equal(back.node('#rank3 b').textContent,'1,360');
  assert.equal(back.node('#rank8 b').textContent,'1,960');
  assert.equal(back.node('#rank8 .place').textContent,2);
  assert.equal(back.node('#chartRanks').children[0],back.node('#rank9'));
  back.click('track:3');
  assert.match(back.html(),/data-a="track:3" aria-pressed="true"/);
  assert.equal((back.html().match(/class="trendLine"/g)||[]).length,10);
  back.click('goto');
  assert.equal(back.query().get('h'),'3');
  assert.equal(back.query().get('t'),'120');
  back.node('.reportBody').scrollTop=80;
  back.click('home');
  assert.equal(back.location.href,'library.html');
  const afterHome=await setup(d,query,{sessionStorage,resume:{t:92,h:2,v:'rad',detail:true}});
  assert.match(afterHome.html(),/data-a="tab:2" aria-current="page"/);
  assert.match(afterHome.html(),/data-a="track:3" aria-pressed="true"/);
  assert.equal(afterHome.node('.reportBody').scrollTop,80);
  assert.match(afterHome.html(),/aria-valuenow="245"/);
  afterHome.click('replay');
  assert.equal(afterHome.query().get('t'),'92');
  assert.equal(afterHome.query().get('h'),'2');
  assert.equal(afterHome.query().get('detail'),'1');
  back.click('resetEvents');
  assert.match(back.html(),/共 4 条/);

  const race=fixture();
  race.teams=[2,3,2,3,2,3,2,3,2,3];
  race.frames[1][2][3][10]=5000;
  race.frames[1][2][2][6]=9;
  race.frames[1][2][4][6]=9;
  race.frames[1][2][8][6]=null;
  race.frames[1][2][0]=null;
  const ranks=await setup(race,query);
  function checkRankTeams(){
    assert.doesNotMatch(ranks.html(),/距第一/);
    const rows=Array.from(ranks.html().matchAll(/id="rank(\d+)"([\s\S]*?)<\/button>/g));
    assert.equal(rows.length,race.teams.length);
    for(const [,id,row] of rows){
      const team=race.teams[id]-2;
      assert.ok(row.includes(`aria-description="${team?'夜魇':'天辉'}"`));
      assert.ok(row.includes(`class="person ${team?'dire':'rad'}"`));
      assert.doesNotMatch(row,/<small|class="crest"/);
    }
  }
  ranks.click('personal:0');
  checkRankTeams();
  const color=html=>html.match(/id="rank3" style="--line:([^"]+)"/)[1];
  const tiny=color(ranks.html());
  scrub(ranks,180);
  assert.equal(ranks.node('#rank3 .place').textContent,1);
  assert.equal(ranks.node('#rank0 b').textContent,'—','missing hero never inherits an earlier value');
  assert.equal(ranks.node('#rank0 .place').textContent,10);
  ranks.click('mode:3');
  checkRankTeams();
  assert.equal(color(ranks.html()),tiny);
  assert.deepEqual(Array.from(ranks.html().matchAll(/id="rank(\d)"/g),m=>+m[1]),[4,2,9,7,6,5,3,1,0,8]);
  scrub(ranks,340);
  assert.equal(ranks.node('#rank9 .place').textContent,1,'same level sorted by XP');
  assert.equal(ranks.node('#rank4 .place').textContent,6);
  ranks.click('mode:2');
  assert.equal(color(ranks.html()),tiny);
  assert.ok(ranks.html().indexOf('id="rank9"')<ranks.html().indexOf('id="rank3"'));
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
      s.click('board:0');
      if(data.permanentBuffs){
        assert.equal((s.html().match(/class="permanent"/g)||[]).length,1);
        assert.equal((s.html().match(/class="aghLight on" data-kind="shard"/g)||[]).length,4);
        assert.equal((s.html().match(/class="aghLight on" data-kind="scepter"/g)||[]).length,5);
        assert.ok(!s.html().includes('正反补'));
        assert.ok(s.html().includes('决斗攻击力 +290'));
        assert.equal(players.filter(p=>p.nickname).length,10);
        for(const [filter,h,t] of [['roshan',2,1843.7],['aegis',4,1855.667],['barracks',7,2708.4]]){
          s.click('filter:'+filter);
          assert.ok(s.html().includes('共 2 条'));
          s.click('event:0');
          assert.equal(s.query().get('filter'),filter);
          assert.equal(s.query().get('h'),String(h));
          assert.equal(s.query().get('t'),String(t));
        }
      }else assert.ok(s.html().includes('重新解析'));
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
      assert.match(sheet(),/\+40% 剑舞吸血/);
      assert.doesNotMatch(sheet(),/\{s:/);
      s.click('board:5');
      const before=s.location.href;
      const talentRow=data.skillUpgrades.filter(e=>e[2]===2).findIndex(e=>e[3]==='special_bonus_unique_juggernaut_3');
      s.click('learn:2:'+talentRow);
      assert.equal(s.location.href,before);
      assert.match(sheet(),/10 级天赋 · 左侧 · 已选/);
      assert.match(sheet(),/剑心效果获得间隔/);
      assert.match(sheet(),/治疗守卫冷却/);
      assert.match(sheet(),/watchSkill:2:850.067/);
      s.click('watchSkill:2:850.067');
      assert.equal(s.query().get('t'),'850.067');
      assert.equal(s.query().get('h'),'2');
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
