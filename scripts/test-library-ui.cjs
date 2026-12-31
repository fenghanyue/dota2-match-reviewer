'use strict';
require('./build-player.cjs').ensure();
// Exercise the shipped event handlers and markup without a browser or network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const catalog = JSON.parse(read('scripts/catalog-7.42.json'));
const html = read('web/library.html');

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}
function target() {
  const handlers = {};
  return {
    addEventListener(type, fn) { (handlers[type] ??= []).push(fn); },
    emit(type, event = {}) { for (const fn of handlers[type] || []) fn(event); }
  };
}
function documentMock() {
  const nodes = new Map();
  function register(markup) {
    for (const [,tag,id] of markup.matchAll(/(<\w+[^>]*\sid="([^"]+)"[^>]*>)/g)) {
      nodes.set(id, {
        ...target(), hidden:/\shidden\b/.test(tag), scrollTop:0, offsetTop:100,
        value:tag.match(/value="([^"]*)"/)?.[1] || '', textContent:'',
        classList:{add(){}}, querySelector:()=>null,
        set innerHTML(value) {this.content = value; register(value);},
        get innerHTML() {return this.content || '';}
      });
    }
  }
  register(html);
  return {...target(), getElementById:id => nodes.get(id)};
}
const basic = {
  teams:[2,3], winner:2, scores:[25,15], bytes:1048576,
  duration:1800, resume:0, teamTags:[null,null], leagueId:null
};
const mine = {...basic, id:'9100000001', importedAt:400, heroNames:['juggernaut','axe'],
  steamIds:[String(76561197960265728n+100000001n),null], kda:[[9,1,5],null]};
const pro = {...basic, id:'9100000002', importedAt:300, heroNames:['invoker','zuus'],
  leagueId:125, teamTags:['Team.A','Team.B'], duration:3300};
const watch = {...basic, id:'9100000003', importedAt:200, heroNames:['sniper','lich'], winner:3};
const league = {...basic, id:'9100000004', importedAt:100, heroNames:['bex','tiny'], leagueId:128};

async function test() {
  const document = documentMock(), el = document.getElementById;
  const matches = [], imports = [], requests = [], deletions = [];
  let canDelete = false, canParse = true, readFailure = false;
  const location = {search:''};
  const ctx = vm.createContext({
    ...target(), document, location, URLSearchParams, localStorage:storage(), sessionStorage:storage(),
    setTimeout:()=>1, clearTimeout(){},
    fetch:async url => {
      requests.push(url);
      return {ok:true, json:async()=>catalog};
    },
    DotaAndroid:{
      replayLibrary:()=>JSON.stringify(readFailure?{error:'unavailable'}:{matches,totalBytes:matches.length*basic.bytes}),
      canImportOriginalReplay:()=>canParse, canImportReplay:()=>true,
      downloadReplay:()=>imports.push('download'), importOriginalReplay:()=>imports.push('local'),
      importReplay:()=>imports.push('json'),
      deleteLibraryReplay(id) {
        deletions.push(id);
        const index = matches.findIndex(m => m.id === id);
        if (!canDelete || index < 0) return false;
        matches.splice(index,1);
        return true;
      }
    }
  });
  ctx.window = ctx;
  const run = name => vm.runInContext(read('web/'+name+'.js'),ctx,{filename:name+'.js'});
  run('data');
  run('common');
  const review = vm.runInContext('Review',ctx);
  ctx.localStorage.setItem('review.sample.'+watch.id+'.clips',JSON.stringify([{title:'旧内置片段',t:42,h:0,v:'all'}]));
  ctx.sessionStorage.setItem('review.library',JSON.stringify({query:'Lich',tab:1,filter:2,y:420}));
  run('library');
  await new Promise(resolve => setImmediate(resolve));
  const content = id => el(id).innerHTML;
  const records = () => content('records');
  const ids = () => Array.from(records().matchAll(/data-a="menu:([^"]+)"/g), m => m[1]);
  const search = value => {
    el('search').value = value;
    el('search').emit('input',{target:el('search')});
  };
  function click(action) {
    const visible = el('mask').hidden ? ['page','banner','tabs','categories','records'] : ['sheet'];
    assert.ok(visible.some(id => content(id).includes('data-a="'+action+'"')), 'missing action: '+action);
    const button = {
      dataset:{a:action},
      closest(selector) {
        return selector==='[data-a]' || selector==='[data-a="close"]' && action==='close' ? this : null;
      }
    };
    document.emit('click',{target:button});
  }
  function category(key,label) {
    click('menu:'+key);
    assert.ok(content('sheet').includes(label), 'expected '+label);
    click('close');
  }
  const refresh = () => ctx.emit('pageshow',{persisted:true});
  function guide() {
    assert.match(records(),/添加你的第一场录像/);
    for(const id of ['addEntry','banner','controls','storage'])assert.equal(el(id).hidden,true,id);
    assert.equal(el('search').value,'');
    assert.equal(el('lib').scrollTop,0);
    assert.deepEqual(ids(),[]);
  }
  guide();
  assert.match(records(),/添加后打开录像/);
  assert.deepEqual(requests,['assets/catalog.json']);
  assert.match(records(),/primary wide" data-a="download"[\s\S]*近期战绩/);
  for (const key of ['download','local','json'])click(key);
  assert.deepEqual(imports,['download','local','json']);
  assert.equal(ctx.reviewBack(),false);
  canParse=false;
  refresh();guide();
  assert.match(records(),/primary wide" data-a="json"/);
  assert.doesNotMatch(records(),/data-a="local"/);
  assert.match(records(),/仅保存文件/);
  canParse=true;
  readFailure=true;
  refresh();
  assert.match(records(),/读取录像库失败/);
  assert.doesNotMatch(records(),/第一场录像/);
  readFailure=false;
  matches.push(mine,pro,watch,league);
  click('retry');
  for (const id of ['addEntry','banner','controls','storage'])assert.equal(el(id).hidden,false,id);
  assert.deepEqual(ids(),[mine.id,pro.id,watch.id,league.id]);
  for(const body of [content('banner'),records()]){
    assert.ok(body.includes('data-a="open:'+mine.id+'"'));
    assert.ok(body.includes('data-a="resume:'+mine.id+'"'));
    assert.ok(body.includes('data-a="report:'+mine.id+'"'));
    assert.match(body,/看录像[\s\S]*看战报/);
  }
  click('open:'+watch.id);
  assert.match(location.href,/^replay\.html\?t=0&/);
  click('report:'+watch.id);
  assert.equal(location.href,'index.html?source=import&matchId='+watch.id);
  assert.equal(review.clips(watch).length,0);
  assert.doesNotMatch(records(),/内置|第一场录像/);
  click('add');click('local');
  assert.equal(imports.length,4);
  assert.match(el('storage').textContent,/4 场.*4\.0 MB/);
  category(watch.id,'观战录像');
  category(pro.id,'职业比赛');
  category(league.id,'赛事录像');

  assert.match(content('categories'),/全部[\s\S]*我的比赛[\s\S]*赛事录像/);
  click('filter:1');
  assert.equal(el('banner').hidden,true);
  assert.match(records(),/设置 Steam ID/);
  click('filter:0');
  click('settings');
  assert.doesNotMatch(content('sheet'),/导出内置|data-a="export"/);
  el('steam').value = 'abc';
  click('save');
  assert.equal(el('mask').hidden,false);
  assert.match(el('hint').textContent,/有效/);
  el('steam').value = '100000001，100000002';
  click('save');
  assert.equal(el('mask').hidden,true);
  assert.equal(review.me(mine),0);
  assert.match(content('banner'),/我的比赛[\s\S]*主宰[\s\S]*胜利[\s\S]*9 \/ 1 \/ 5/);
  for (const term of ['主宰','剑圣','Jugg','Juggernaut','#'+mine.id]) {
    search(term);
    assert.deepEqual(ids(),[mine.id],term);
  }
  search('team.b');
  assert.equal(el('banner').hidden,true);
  assert.deepEqual(ids(),[pro.id]);
  search('不存在的战队');
  assert.match(records(),/没有找到/);
  assert.doesNotMatch(records(),/第一场录像/);
  click('reset');
  assert.equal(el('banner').hidden,false);
  click('filter:1');
  assert.match(content('categories'),/filter:1" aria-pressed="true"/);
  assert.equal(el('banner').hidden,true);
  assert.deepEqual(ids(),[mine.id]);
  click('filter:2');
  assert.deepEqual(ids(),[pro.id,league.id]);
  assert.equal(ctx.reviewBack(),true);
  assert.equal(el('banner').hidden,false);
  click('sort');
  assert.doesNotMatch(content('sheet'),/filter:/);
  click('order:2');
  assert.equal(ids()[0],pro.id);
  click('menu:'+watch.id); click('identify:'+watch.id); click('mark:'+watch.id+':1');
  assert.equal(review.me(watch),1);
  category(watch.id,'我的比赛');

  review.save(watch,{t:270,h:1,v:'dire'});
  review.toggleClip(pro,{t:120,h:0,v:'all',title:'决赛片段'});
  review.toggleClip(watch,{t:225.5,h:1,v:'dire',title:'河道团战'});
  ctx.emit('pageshow',{persisted:true});
  assert.match(content('banner'),/上次复盘[\s\S]*04:30/);
  assert.match(records(),/继续 04:30/);
  review.rememberMode(watch,'report');
  ctx.sessionStorage.setItem('report:import:'+watch.id,'{"tab":2}');
  click('open:'+watch.id);
  assert.equal(location.href,'index.html?source=import&matchId='+watch.id);
  click('resume:'+watch.id);
  assert.match(location.href,/^replay\.html\?t=270&/);
  click('tab:1');
  assert.equal(el('banner').hidden,true);
  assert.match(records(),/全图视角/);
  const sorted=Array.from(records().matchAll(/data-a="clip:(\d+)"/g),m=>m[1]);
  click('sort'); click('order:1');
  assert.deepEqual(Array.from(records().matchAll(/data-a="clip:(\d+)"/g),m=>m[1]),sorted.reverse());
  search('河道');
  assert.doesNotMatch(records(),/决赛片段/);
  assert.match(records(),/河道团战[\s\S]*夜魇视角/);
  click(records().match(/data-a="(clip:\d+)"/)[1]);
  const url = new URL(location.href,'https://dota-replay.local/');
  assert.equal(url.pathname,'/replay.html');
  for (const [key,value] of Object.entries({matchId:watch.id,source:'import',t:'225.5',h:'1',v:'dire',from:'library'})) {
    assert.equal(url.searchParams.get(key),value,key);
  }
  click('clear'); click('tab:0');
  assert.equal(ids()[0],pro.id,'clip sorting does not affect the match list');
  const confirm = () => {
    click('menu:'+watch.id); click('delete:'+watch.id);
    assert.match(content('sheet'),/复盘进度和收藏片段/);
  };
  confirm();
  click('close');
  assert.deepEqual(deletions,[]);
  confirm();
  click('confirm:'+watch.id);
  assert.match(el('tip').textContent,/删除失败/);
  assert.equal(review.clips(watch).length,1);
  assert.equal(review.progress(watch).t,270);
  canDelete = true;
  click('confirm:'+watch.id);
  assert.deepEqual(deletions,[watch.id,watch.id]);
  assert.ok(!ids().includes(watch.id));
  assert.equal(review.me(watch),-1);
  assert.equal(review.progress(watch),null);
  assert.equal(review.lastMode(watch),'replay');
  assert.equal(ctx.sessionStorage.getItem('report:import:'+watch.id),null);
  assert.equal(review.clips(watch).length,0);
  assert.equal(review.me(mine),0);
  assert.match(el('storage').textContent,/3 场.*3\.0 MB/);
  click('tab:1');
  assert.doesNotMatch(records(),/河道团战/);
  assert.match(records(),/决赛片段/);
  const index = records().match(/data-a="clipmenu:(\d+)"/)[1];
  click('clipmenu:'+index); click('remove:'+index);
  assert.equal(review.clips(pro).length,0);
  assert.match(records(),/复盘时点收藏图标/);
  click('tab:0');
  for(const match of [pro,league,mine]){
    search(match.id);
    click('menu:'+match.id);click('delete:'+match.id);click('confirm:'+match.id);
    if(matches.length)assert.doesNotMatch(records(),/第一场录像/);
  }
  guide();
  matches.push(pro);
  refresh();
  assert.deepEqual(ids(),[pro.id]);
  assert.equal(el('controls').hidden,false);
  assert.deepEqual(requests,['assets/catalog.json']);
  console.log('PASS first import, legacy Android, retry, categories, settings, filters, clips and deleting the last match');
}
test().catch(error => {console.error(error);process.exitCode = 1;});
