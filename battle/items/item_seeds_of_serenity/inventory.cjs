// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_seeds_of_serenity"));
  assert.equal(labels.itemChoice("item_seeds_of_serenity"), true);
  assert.equal(labels.equipmentPriority("seeds_of_serenity"), 2);
  assert.equal(labels.purchaseNote("seeds_of_serenity"), "");
  assert.equal(catalog.item("item_seeds_of_serenity"), "宁静种籽");
  assert.equal(catalog.asset("item", "seeds_of_serenity"), "assets/catalog/item-seeds_of_serenity.webp");
  assert.equal(legacy.item("seeds_of_serenity"), "seeds of serenity");
  assert.equal(legacy.asset("item", "item_seeds_of_serenity"), "assets/item-seeds_of_serenity.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
