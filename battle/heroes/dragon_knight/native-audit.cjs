// Match set and native cast evidence for the published 7.42 audit.
'use strict';
const assert = require('node:assert/strict');
const samples = [
  '9165034472', '9168599941',
];
const skills = [
  'dragon_knight_breathe_fire',
  'dragon_knight_dragon_tail',
  'dragon_knight_elder_dragon_form',
  'dragon_knight_fireball',
];

function start() {
  return Object.fromEntries(skills.map(key => [key, {
    cast:0, trigger:0, phase:0, flight:0, region:0, segments:0, selfHits:0
  }]));
}

function observe(b, slot, counts) {
  const names = b.names;
  const key = index => names[b.casts[index]?.[1]];
  const eligible = index => b.casts[index]?.[2] === slot && !(b.casts[index][10] & (1 | 32));
  for (const [i, cast] of b.casts.entries()) {
    if (eligible(i) && counts[key(i)]) counts[key(i)][cast[10] & 256 ? 'trigger' : 'cast']++;
  }
  for (const row of b.phases || []) {
    if (row[2] === slot && counts[names[row[3]]]) counts[names[row[3]]].phase++;
  }
  for (const row of b.flights) {
    if (eligible(row[6]) && counts[key(row[6])]) counts[key(row[6])].flight++;
  }
  for (const row of b.regions) {
    if (eligible(row[2]) && counts[key(row[2])]) counts[key(row[2])].region++;
  }
  for (const row of b.connections || []) {
    if (eligible(row[2]) && counts[key(row[2])]) counts[key(row[2])].segments++;
  }
}

function check(counts) {
  assert.equal(counts.dragon_knight_breathe_fire.cast, 119, 'dragon_knight_breathe_fire native casts');
  assert.equal(counts.dragon_knight_dragon_tail.cast, 54, 'dragon_knight_dragon_tail native casts');
  assert.equal(counts.dragon_knight_elder_dragon_form.cast, 32, 'dragon_knight_elder_dragon_form native casts');
  assert.equal(counts.dragon_knight_fireball.cast, 68, 'dragon_knight_fireball native casts');
  assert.equal(counts.dragon_knight_breathe_fire.flight, 119);
  assert.equal(counts.dragon_knight_dragon_tail.flight, 34);
}

function selfTest() {
  const counts = start();
  const casts = [[0,0,0], [0,1,0], [0,2,0], [0,3,0], [0,0,1], [0,0,0]];
  casts[1][10] = 1;
  casts[3][10] = 256;
  casts[5][10] = 32;
  observe({names:skills, casts, regions:[], flights:[
    [0,0,0,0,0,0,0], [0,0,0,0,0,0,1], [0,0,0,0,0,0,4],
    [0,0,0,0,0,0,5], [0,0,0,0,0,0,-1]
  ]}, 0, counts);
  assert.equal(counts.dragon_knight_breathe_fire.flight, 1);
  assert.equal(counts.dragon_knight_dragon_tail.flight, 0);
  assert.equal(counts.dragon_knight_elder_dragon_form.cast, 1);
  assert.throws(() => check(counts), assert.AssertionError);
}

module.exports = {rank:2, samples, start, observe, check, selfTest};
