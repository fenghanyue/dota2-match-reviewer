function settings() {
  show(
    '设置',
    `<label for="steam">我的 Steam ID</label>
   <p class="footnote">输入 17 位 Steam ID 或 Dota 2 好友 ID，多个账号用逗号分隔。账号只保存在本机，用来标出你玩的英雄。</p>
   <input class="field" autocomplete="off" autocapitalize="off" spellcheck="false" id="steam" maxlength="256" placeholder="Steam ID 或好友 ID" value="${esc(Review.accounts().join(', '))}">
   <p class="footnote" id="hint">旧录像缺少账号信息时，点比赛右上角的「…」手动指定英雄或重新解析。清空并保存可移除账号。</p>
   ${btn('保存', 'save', 'check', 'primary wide')}`
  );
}
function identify(m) {
  const choices = [0, 1]
    .map(
      j =>
        `<p class="${tone(j)}">${team(m, j)}</p><div class="picks">${m.heroNames
          .map((h, i) =>
            side(m, i) === j
              ? `<button data-a="mark:${m.id}:${i}" aria-pressed="${m.mine === i}">${face(m, i)}<span>${hero(m, i)}</span></button>`
              : ''
          )
          .join('')}</div>`
    )
    .join('');
  show('我玩的英雄', choices + btn('清除手动标记，按账号识别', 'mark:' + m.id + ':-1', '', 'wide'));
}
function renameAccount(refresh) {
  try {
    Review.setAccounts($('steam').value.split(/[,，\s、]+/));
  } catch (e) {
    $('hint').textContent = e.message;
    $('hint').classList.add('dire');
    return;
  }
  closeSheet();
  refresh();
  toast('已保存');
  return;
}
