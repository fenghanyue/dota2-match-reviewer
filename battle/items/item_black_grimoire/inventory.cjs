// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_black_grimoire"));
  assert.equal(labels.itemChoice("item_black_grimoire"), true);
  assert.equal(labels.equipmentPriority("black_grimoire"), 2);
  assert.equal(labels.purchaseNote("black_grimoire"), "");
  assert.equal(catalog.item("item_black_grimoire"), "Black Grimoire\n(Warlock)");
  assert.equal(catalog.asset("item", "black_grimoire"), "assets/catalog/item-black_grimoire.webp");
  assert.equal(legacy.item("black_grimoire"), "black grimoire");
  assert.equal(legacy.asset("item", "item_black_grimoire"), "assets/item-black_grimoire.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
