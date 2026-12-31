// Trusted offline bundles, a fresh preferences store and an isolated model.
'use strict';
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const digest = (text) => createHash('sha256').update(text).digest('hex');

function load(folder, raw) {
  const player = require(path.join(folder, 'scripts/player-source.cjs'));
  const storage = new Map();
  const localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) };
  const context = vm.createContext({
    console,
    performance,
    URLSearchParams,
    location: { search: '' },
    localStorage,
    fetch: () => new Promise(() => {})
  });
  const hashes = {};
  for (const file of player.files('battle')) {
    const text = player.source(file);
    hashes[file] = digest(text);
    vm.runInContext(text, context, { filename: file });
  }
  context.fixture = JSON.parse(raw);
  const result = vm.runInContext(
    `
    ReplayProfile.start();
    view='all';seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);
    frames=data.frames;events=data.events;packState();highlights=Review.events(data);
    battle=BattleIndex.create(data,statuses,highlights,towers,battleSupplement);
    ({api:BattleIndex,data,index:battle,statuses,profile:ReplayProfile,
      registrations:[...BattleSources.descriptors()]})
  `,
    context
  );
  return { ...result, hashes };
}

module.exports = { load, digest };
