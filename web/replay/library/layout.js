function topOfList() {
  const banner = $('banner');
  $('lib').scrollTop = Math.min($('lib').scrollTop, banner.offsetTop + banner.offsetHeight);
}
function drawLibraryPage() {
  $('page').innerHTML = `<div id="lib" class="scroll library"><header class="titleRow">
   <h1 class="group">${logo}录像库</h1><div class="group">${btn('设置', 'settings', 'settings', 'settings')}<span id="addEntry" hidden>${btn('添加录像', 'add', 'plus', 'primary add')}</span></div></header>
   <div id="banner"></div><div id="controls" hidden><div class="find">${I('search')}
   <input id="search" placeholder="搜索比赛 ID、英雄或战队" aria-label="搜索比赛 ID、英雄或战队" type="text" enterkeyhint="search">
   ${ico('close', 'clear', '清空搜索').replace('<button', '<button id="clear" hidden')}</div><div id="tabs"></div>
   <div id="categories" role="group" aria-label="比赛类型"></div></div>
   <div id="records"><p class="empty" role="status">正在读取录像…</p></div><p id="storage" hidden></p></div>`;
}
