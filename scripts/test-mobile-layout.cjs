// Run after exporting the replay and fetching web/assets:
// node scripts/test-mobile-layout.cjs data/replay.json
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const execFile = require('node:util').promisify(require('node:child_process').execFile);

// Run inside Chrome. The frame keeps the exact viewport even if the host
// browser enforces a minimum window width or reserves space for its toolbar.
async function checkLayout() {
  const frame = document.querySelector('iframe');
  const result = document.querySelector('pre');
  const find = selector => frame.contentDocument.querySelector(selector);
  const check = (ok, message) => { if (!ok) throw Error(message); };
  async function ready(selector) {
    result.textContent = 'Waiting for '+selector;
    for (let i=0; i<320; i++) {
      if (find(selector)) {
        await frame.contentDocument.fonts.ready;
        return;
      }
      await new Promise(resolve => setTimeout(resolve,25));
    }
    throw Error(result.textContent+' — '+frame.contentDocument.body.innerText.slice(0,180));
  }
  function visible(selector) {
    const el = find(selector);
    check(el, 'Missing '+selector);
    const r = el.getBoundingClientRect();
    check(r.width>0 && r.height>0 && r.top>=-1 && r.left>=-1 && r.right<=361 && r.bottom<=801,
      selector+' outside 360×800 '+JSON.stringify(r));
    return r;
  }
  function stack(...selectors) {
    let bottom=0;
    for (const selector of selectors) {
      const r = visible(selector);
      check(r.top+1>=bottom,selector+' overlaps previous section by '+(bottom-r.top)+'px');
      bottom=r.bottom;
    }
  }
  function controls(selector, minWidth=28, minHeight=28) {
    const buttons = frame.contentDocument.querySelectorAll(selector);
    check(buttons.length, 'Missing '+selector);
    let right=0;
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      const hit = frame.contentDocument.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      check(r.left+1>=right && r.right<=361 && r.top>=0 && r.bottom<=801 &&
        r.width>=minWidth && r.height>=minHeight && b.contains(hit),
        'Overlapping or inaccessible '+b.outerHTML.slice(0,95)+' '+JSON.stringify(r));
      right=r.right;
    }
  }

  await ready('.welcome');
  stack('.titleRow','.welcome','.imports');
  for(const key of ['download','local','json']) controls('[data-a="'+key+'"]',44,44);
  for(const id of ['controls','addEntry','storage','banner'])check(find('#'+id).hidden,id+' visible before import');
  find('[data-a="local"]').click();
  await ready('.record .mainlink');
  check(!find('.welcome'),'Onboarding still visible after import');
  stack('.titleRow','.resume','#controls','.record');
  controls('#tabs button');
  controls('#categories button');
  controls('.titleRow button');
  check(find('.rosters').querySelectorAll('.pick').length===10, 'Library roster incomplete');
  find('[data-a="settings"]').click();
  visible('#steam');
  find('[data-a="close"]').click();
  find('.record .mainlink').click();
  await ready('.tabs button');
  check(frame.contentWindow.innerWidth===360 && frame.contentWindow.innerHeight===800,'Wrong viewport');
  const panels = ['.miniGraph','.boardline','#trend','.evt','#breakdown .seg'];
  for (const [i,selector] of panels.entries()) {
    result.textContent = 'Checking '+selector;
    find('[data-a="tab:'+i+'"]').click();
    stack('.reportHead','.tabs',...(i===3?['.evtHead']:[]),'.reportBody','.btm');
    controls('.tabs button');
    controls('.btm button');
    visible(selector);
    const body = find('.reportBody');
    check(body.scrollWidth<=body.clientWidth+1,selector+' causes horizontal overflow');
    if (i===3) {
      controls('.chipbar button:nth-child(-n+5)');
      controls('.chipbar button:nth-child(n+6)');
      for(const key of ['roshan','aegis','barracks']){
        find('[data-a="filter:'+key+'"]').click();
        if(find('.evt'))visible('.evt');
      }
      find('[data-a="filter:all"]').click();
    }
    if (i===2) for(const mode of [0,1,2,3]){
      find('[data-a="mode:'+mode+'"]').click();
      visible('#trend');
      visible('[data-a="goto"]');
      check(!find('#chartDetail .evt, [data-a="pick:compare"], [data-a="onlyHero"]'), 'Unexpected chart filters');
      if(mode<2)continue;
      const list=find('#chartRanks'),svg=find('#trend');
      check(list.children.length===10&&svg.querySelectorAll('.trendLine').length===10,'Incomplete rankings');
      const colors=new Map(Array.from(list.children,b=>[b.id,b.style.getPropertyValue('--line')]));
      const lastTime=Number(svg.getAttribute('aria-valuenow'));
      svg.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
      check(Number(svg.getAttribute('aria-valuenow'))<lastTime,'Chart cursor failed to move');
      let previous=Infinity;
      for(const row of list.children){
        const v=Number(row.querySelector('b').textContent.replace(/,/g,''));
        check(v<=previous&&colors.get(row.id)===row.style.getPropertyValue('--line'),'Unstable chart order or color');
        previous=v;
      }
      check(body.scrollWidth<=body.clientWidth+1,'Rankings wider than screen');
    }
  }

  find('[data-a="tab:2"]').click();
  find('[data-a="mode:4"]').click();
  controls('[data-a^="mode:"]');
  visible('.eqHead');
  const rail=find('.eqRail');
  check(rail.querySelectorAll('.eqHero').length===10,'missing timeline rows');
  const pinned=visible('.eqHero').left;
  rail.scrollLeft=rail.scrollWidth;
  check(Math.abs(visible('.eqHero').left-pinned)<1,'timeline heroes moved');
  check(!find('[data-a="eq:fit"],[data-a="eq:in"],[data-a="eq:out"]'),'zoom controls still visible');
  const width=rail.scrollWidth;
  const labels=()=>Array.from(find('.eqAxis').querySelectorAll('span')).slice(0,5).map(e=>e.textContent).join(' ');
  check(labels()==='0′ 3′ 6′ 9′ 12′','equipment clock ticks');
  rail.scrollLeft=0;
  const pile=find('.eqPoint.stacked');
  check(pile.querySelectorAll('.replay-art').length===2&&!pile.querySelector('b'),'stack artwork');
  pile.click();
  check(find('.eqJump').textContent.includes('看这波')&&find('.eqDetail+.eqDetail'),'equipment tap should open records');
  find('[data-a="close"]').click();
  find('[data-a="eq:all"]').click();
  check(rail.scrollWidth===width,'toggling consumables shifted the clock');
  find('[data-a="tab:1"]').click();
  controls('[data-a^="board:"]');
  find('[data-a="board:0"]').click();
  const gear=find('.gear');
  check(gear.querySelectorAll('.gearBag .replay-art').length===3,'missing backpack slots');
  check(gear.querySelectorAll('.aghLight').length===2&&!gear.textContent.includes('正反补'),'missing upgrades');
  check(gear.scrollWidth<=gear.clientWidth+1,'inventory overflow');
  find('[data-a="board:4"]').click();
  visible('.routePoint');
  const route=find('.skillRoute .eqRail'),x=visible('.eqHero').left;
  check(route.scrollWidth===width&&labels()==='0′ 3′ 6′ 9′ 12′','skill clock differs from equipment');
  route.scrollLeft=route.scrollWidth;
  check(Math.abs(visible('.eqHero').left-x)<1,'skill portraits moved');
  find('.routePoint>.talent:not(.attr)').click();
  check(find('#sheet .otherTalent')&&find('#sheet .eqJump'),'missing selected or alternate talent');
  find('[data-a="close"]').click();
  find('[data-a="board:5"]').click();
  visible('.talentTree');
  check(frame.contentDocument.querySelectorAll('.talentTree').length===10,'missing talent trees');
  find('[data-a="tree:5"]').click();
  visible('#talents-5 .treeHead');
  find('#talents-5 .talentPick.later').click();
  check(find('#sheet .learnDetail').textContent.includes('后补'),'later talent details missing');
  find('[data-a="close"]').click();
  check(find('.reportBody').scrollWidth<=find('.reportBody').clientWidth+1,'board overflow');
  for (const id of [1,2,3]){
    find('[data-a="board:'+id+'"]').click();
    controls('.statChoices button',44,40);
    visible('.statRow');
  }
  find('.statRow').click();
  controls('.profileMenu button');
  for(const id of [1,2,3]){
    find('[data-a="profile:0:'+id+'"]').click();
    visible(id===3?'.versus':'.buildStep');
  }
  find('[data-a="close"]').click();
  find('[data-a="tab:3"]').click();
  // Exercise real navigation and load the full controls for a selected event.
  find('.evt').click();
  await ready('#roster [data-pick]');
  stack('.viewer .top','#views','.map','#roster','#card','.ctrl');
  stack('.controlHead','.scrub','.toolbar');
  controls('.toolbar button');
  const map = visible('.map');
  check(map.width>200 && map.height>200, 'Map collapsed');
  check(find('#play').getAttribute('aria-label')==='播放','Event did not start paused');
  check(!find('#card [data-a="details"]'),'Duplicate hero sheet');
  check(find('#dots .marker img[src^="assets/minimap/"]'),'Missing minimap icons');
  check(!find('#roster img[src^="assets/minimap/"]'),'Roster portraits changed');
  visible('#jump');
  visible('#rangeToggle');
  visible('#play');
  visible('#events');
  result.textContent = 'First import, library, report ×5 and replay at 360×800. Map '+Math.round(map.width)+'×'+Math.round(map.height)+
    ', toolbar bottom '+Math.round(visible('.toolbar').bottom)+'px.';
  result.id = 'passed';
}

function serve(replay) {
  const web = path.resolve(__dirname,'../web');
  const {id,heroNames,teams,kda,scores,winner,duration} = JSON.parse(fs.readFileSync(replay,'utf8'));
  const card = JSON.stringify({id,heroNames,teams,kda,scores,winner,duration}).replace(/</g,'\\u003c');
  // Simulate returning to the library after the native picker imported this replay.
  const bridge = `<script>
    const matches=[];
    window.DotaAndroid={
      replayLibrary:()=>JSON.stringify({matches,totalBytes:0}),
      canImportReplay:()=>true, canImportOriginalReplay:()=>true, downloadReplay(){},
      importOriginalReplay(){
        matches.push(${card});
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      }
    };
  </script>`;
  const files = new Map([['/import/'+id+'/replay.json',replay]]);
  for (const file of ['index.html','replay.html','art.css','common.css','report.css','replay.css',
    'library.html','library.css','landscape.webp','library.js',
    'data.js','common.js','report.js','report-player.js','report-player.css','talents.js','equipment.js','equipment.css','breakdown.js','breakdown.css','replay.js']) files.set('/'+file,path.join(web,file));
  const types = {html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',
    jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml'};
  return http.createServer((req,res) => {
    const url = req.url.split('?')[0];
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'");
    if (url==='/library.html') {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return res.end(fs.readFileSync(files.get(url),'utf8').replace('<script src="data.js">',s=>bridge+s));
    }
    if (url==='/') {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return res.end(`<!doctype html><meta charset="utf-8">
        <iframe width="360" height="800" style="border:0" src="/library.html"></iframe>
        <pre>Starting</pre>
        <script>(${checkLayout})().catch(e=>document.querySelector('pre').textContent=e.stack)</script>`);
    }
    const file = /^\/assets\/(?:[\w-]+\/)*[\w-]+\.(?:json|png|webp|jpe?g|svg)$/.test(url)
      ? path.join(web,url) : files.get(url);
    if (!file) return res.writeHead(404).end();
    res.setHeader('Content-Type',types[path.extname(file).slice(1)]);
    fs.createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);
  });
}

async function run() {
  const replay = path.resolve(process.argv[2] || 'data/replay.json');
  fs.accessSync(replay,fs.constants.R_OK);
  const server = serve(replay);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'dota-layout-'));
  try {
    await new Promise((resolve,reject) => {
      server.once('error',reject);
      server.listen(0,'127.0.0.1',resolve);
    });
    const {stdout} = await execFile(process.env.CHROME_BIN || 'google-chrome', [
      '--headless','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
      '--no-first-run','--hide-scrollbars','--user-data-dir='+dir,'--window-size=800,1000',
      '--virtual-time-budget=30000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'
    ],{timeout:90000});
    const message = stdout.match(/<pre[^>]*>([\s\S]*?)<\/pre>/)?.[1];
    if (!stdout.includes('<pre id="passed">')) throw Error(message || 'Chrome returned no test result');
    console.log(message);
  } finally {
    server.close();
    server.closeAllConnections();
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
