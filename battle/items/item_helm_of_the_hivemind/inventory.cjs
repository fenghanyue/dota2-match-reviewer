// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_helm_of_the_hivemind"));
  assert.equal(labels.itemChoice("item_helm_of_the_hivemind"), true);
  assert.equal(labels.equipmentPriority("helm_of_the_hivemind"), 2);
  assert.equal(labels.purchaseNote("helm_of_the_hivemind"), "");
  assert.equal(catalog.item("item_helm_of_the_hivemind"), "虫巢思维头盔");
  assert.equal(catalog.asset("item", "helm_of_the_hivemind"), "assets/catalog/item-helm_of_the_hivemind.webp");
  assert.equal(legacy.item("helm_of_the_hivemind"), "helm of the hivemind");
  assert.equal(legacy.asset("item", "item_helm_of_the_hivemind"), "assets/item-helm_of_the_hivemind.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
