// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_helm_of_the_dominator"));
  assert.equal(labels.itemChoice("item_helm_of_the_dominator"), true);
  assert.equal(labels.equipmentPriority("helm_of_the_dominator"), 2);
  assert.equal(labels.purchaseNote("helm_of_the_dominator"), "");
  assert.equal(catalog.item("item_helm_of_the_dominator"), "支配头盔");
  assert.equal(catalog.asset("item", "helm_of_the_dominator"), "assets/catalog/item-helm_of_the_dominator.webp");
  assert.equal(legacy.item("helm_of_the_dominator"), "helm of the dominator");
  assert.equal(legacy.asset("item", "item_helm_of_the_dominator"), "assets/item-helm_of_the_dominator.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
