function importOptions() {
  const canParse = D?.canImportOriginalReplay?.();
  const download = D?.downloadReplay && {
    icon: 'download',
    label: canParse ? '通过比赛 ID 下载' : '下载并保存原始录像',
    detail: canParse ? '输入比赛 ID 或官方录像链接' : '仅保存文件，需在电脑上解析',
    action: 'download'
  };
  const local = canParse && {
    icon: 'folder',
    label: '导入原始录像',
    detail: '选择 .dem、.dem.bz2 或 .zst 文件',
    action: 'local'
  };
  const json = D?.canImportReplay?.() && {
    icon: 'doc',
    label: '导入复盘数据',
    detail: '选择已解析的 JSON 文件',
    action: 'json'
  };
  return (canParse ? [download, local, json] : [json, download]).filter(Boolean);
}
const importRow = ({icon, label, detail, action}) => row(icon, label, detail, action);
function guide() {
  const [primary, ...others] = importOptions();
  if (!primary) return '<p class="empty">请在安卓版中添加你的第一场录像。</p>';
  const canParse = !!D?.canImportOriginalReplay?.();
  const hint = canParse ? '添加后打开录像，点顶部「战报」查看赛后数据。' : '请先在电脑上解析录像，再导入 JSON 文件。';
  return (
    `<section class="welcome panel" aria-labelledby="welcomeTitle">
   <h2 id="welcomeTitle">添加你的第一场录像</h2>
   <p>${hint}</p>
   ${btn(primary.label, primary.action, primary.icon, 'primary wide')}
   ${
     primary.action === 'download'
       ? `<div class="idHint">${I('info')}<div><b>在哪里找比赛 ID？</b>
    <p>打开 Dota 2 客户端，在个人资料的近期战绩中选择一场比赛，进入详情查看。</p></div></div>`
       : ''
   }
  </section>` +
    (others.length
      ? `<section class="imports">
   <h3>${canParse ? '从本机导入' : '其他选项'}</h3>
   <div class="panel">${others.map(importRow).join('')}</div></section>`
      : '')
  );
}
function add() {
  show('添加录像', importOptions().map(importRow).join('') || '<p class="footnote">请在安卓版中导入比赛。</p>');
}
function openImport(cmd, remember) {
  closeSheet();
  remember();
  return D[{local: 'importOriginalReplay', json: 'importReplay', download: 'downloadReplay'}[cmd]]();
}
