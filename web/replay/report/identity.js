function reportIdentity(players, mine) {
  const face = i => img('hero', players[i]?.hero, i === mine ? 'face mine' : 'face');
  const heroName = i => esc(name(players[i]?.hero));
  function person(i, level = false, color = false, showName = false) {
    const nick = showName && players[i].nickname;
    return `<span class="person ${color ? side(players[i].side) : ''}">${face(i)}<span>${heroName(i)}${nick ? '<bdi class="nick">' + esc(nick) + '</bdi>' : ''}</span>
    ${level ? '<small>Lv.' + num(players[i].level) + '</small>' : ''}</span>`;
  }
  return {face, heroName, person};
}
