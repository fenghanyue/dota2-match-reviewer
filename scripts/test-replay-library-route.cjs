require('./build-player.cjs').ensure();
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8');
const id = '9165234123';

function setup(search, bodyId=id, status=200, android=true) {
 const calls = [];
 const replay = {id:bodyId,frames:[[1,0,[]]],heroNames:[]};
 const ctx = vm.createContext({
  URLSearchParams,location:{search,replace(url){this.href=url}},DotaAndroid:android?{}:undefined,
  fetch:async(url)=>{
   calls.push(url);
   return url.startsWith('/assets')||url.startsWith('assets')
    ? {ok:false,status:404}
    : {ok:status===200,status,json:async()=>replay};
  },
 });
 vm.runInContext(source,ctx);
 return {R:vm.runInContext('Replay',ctx),calls,location:ctx.location};
}

(async()=>{
 const selected=setup('?source=import&matchId='+id);
 assert.equal((await selected.R.get()).id,id);
 assert.deepEqual(selected.calls,['assets/catalog.json','/import/'+id+'/replay.json']);
 assert.equal(selected.R.url(3),'replay.html?t=3&source=import&matchId='+id);
 assert.equal(selected.R.backUrl,'index.html?source=import&matchId='+id);
 assert.equal(selected.R.reportUrl(id),selected.R.backUrl);

 const legacy=setup('?source=import');
 await legacy.R.get();
 assert.equal(legacy.calls.at(-1),'/import/replay.json');
 assert.equal(legacy.R.backUrl,'index.html?source=import');

 for(const search of ['', '?t=13&h=2', '?tab=events', '?source=data', '?matchId='+id]){
  const stale=setup(search);
  assert.equal(await stale.R.get(),null);
  assert.equal(stale.location.href,'library.html');
  assert.deepEqual(stale.calls,[],'retired Android route must not fetch a replay');
 }
 assert.equal(selected.R.reportUrl(null),'library.html');
 const preview=setup('',id,200,false);
 await preview.R.get();
 assert.equal(preview.calls.at(-1),'/data/replay.json');
 assert.equal(preview.R.url(3),'replay.html?t=3');

 for(const search of ['?source=import&matchId=','?source=import&matchId=0','?source=import&matchId=0123','?source=import&matchId=12345678901234567890','?source=import&matchId=../']){
  const bad=setup(search);
  await assert.rejects(bad.R.get(),/比赛 ID 无效/);
  assert.equal(bad.calls.length,0);
 }

 const missing=setup('?source=import&matchId='+id,id,404);
 await assert.rejects(missing.R.get(),/404/);
 assert.equal(missing.calls.at(-1),'/import/'+id+'/replay.json');
 assert.ok(!missing.calls.includes('/data/replay.json'));

 const wrong=setup('?source=import&matchId='+id,'9165034472');
 await assert.rejects(wrong.R.get(),/与所选比赛不一致/);

 console.log('Replay library: exact import, legacy import, retired routes, desktop preview, invalid and missing IDs passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
