// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_helm_of_the_undying"));
  assert.equal(labels.itemChoice("item_helm_of_the_undying"), true);
  assert.equal(labels.equipmentPriority("helm_of_the_undying"), 2);
  assert.equal(labels.purchaseNote("helm_of_the_undying"), "");
  assert.equal(catalog.item("item_helm_of_the_undying"), "不朽尸王的头盔");
  assert.equal(catalog.asset("item", "helm_of_the_undying"), "assets/catalog/item-helm_of_the_undying.webp");
  assert.equal(legacy.item("helm_of_the_undying"), "helm of the undying");
  assert.equal(legacy.asset("item", "item_helm_of_the_undying"), "assets/item-helm_of_the_undying.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
