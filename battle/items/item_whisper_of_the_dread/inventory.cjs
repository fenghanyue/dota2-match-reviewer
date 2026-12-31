// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_whisper_of_the_dread"));
  assert.equal(labels.itemChoice("item_whisper_of_the_dread"), true);
  assert.equal(labels.equipmentPriority("whisper_of_the_dread"), 2);
  assert.equal(labels.purchaseNote("whisper_of_the_dread"), "");
  assert.equal(catalog.item("item_whisper_of_the_dread"), "邪道私语");
  assert.equal(catalog.asset("item", "whisper_of_the_dread"), "assets/catalog/item-whisper_of_the_dread.webp");
  assert.equal(legacy.item("whisper_of_the_dread"), "whisper of the dread");
  assert.equal(legacy.asset("item", "item_whisper_of_the_dread"), "assets/item-whisper_of_the_dread.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
