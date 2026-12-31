// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_veil_of_discord"));
  assert.equal(labels.itemChoice("item_veil_of_discord"), true);
  assert.equal(labels.equipmentPriority("veil_of_discord"), 2);
  assert.equal(labels.purchaseNote("veil_of_discord"), "");
  assert.equal(catalog.item("item_veil_of_discord"), "纷争面纱");
  assert.equal(catalog.asset("item", "veil_of_discord"), "assets/catalog/item-veil_of_discord.webp");
  assert.equal(legacy.item("veil_of_discord"), "veil of discord");
  assert.equal(legacy.asset("item", "item_veil_of_discord"), "assets/item-veil_of_discord.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
