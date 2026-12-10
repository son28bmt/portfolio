const assert = require('node:assert/strict');
const { test } = require('node:test');
const { buildStorefrontCatalog, paginateCatalog } = require('../src/services/storefront-catalog');

const resolveSection = (product) => product.section;
const catalog = (products, sections = {}) => buildStorefrontCatalog(products, sections, resolveSection);
const card = (id, value, price) => ({
  id, section: 'card', name: `Viettel ${value}`, price, sourceType: 'supplier_api',
  sourceConfig: { serviceCode: `VTT-${value}`, serviceName: 'Viettel', productSlug: 'viettel', cardValue: value },
});
const social = (id, name, pricingModel = 'per_1000') => ({
  id, section: 'service', name, price: 19000, sourceType: 'supplier_api',
  sourceConfig: { serviceId: String(id), minQuantity: 100, pricingModel },
});

test('groups card denominations and matches a search without Vietnamese diacritics', () => {
  const groups = catalog([card(1, 50000, 48000), card(2, 10000, 9800)]);
  const result = paginateCatalog(groups, {}, { q: 'the viettel 50k' });
  assert.equal(result.total, 1);
  assert.equal(result.items[0].slug, 'the-viettel');
  assert.equal(result.items[0].price, 9800);
  assert.equal(result.items[0].priceFrom, true);
  assert.deepEqual(groups[0].options.map(({ id, faceValue }) => [id, faceValue]), [[2, 10000], [1, 50000]]);
  assert.equal('options' in result.items[0], false);
});

test('groups only matching social actions and subjects and avoids misleading prices for different units', () => {
  const groups = catalog([
    social(1, 'Facebook lượt thích bài viết'), social(2, 'Facebook post likes', 'per_unit'),
    social(3, 'Facebook lượt thích livestream'), social(4, 'Facebook post comments'),
  ]);
  assert.equal(groups.length, 3);
  const likes = groups.find(group => group.slug === 'thich-bai-viet-facebook');
  assert.equal(likes.options.length, 2);
  assert.equal(likes.price, null);
  assert.equal(likes.options[0].minimum, 100);
});

test('honors maintenance and returns 24 groups per page with available stock first', () => {
  const products = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1, name: `Key ${index + 1}`, price: 50000, section: 'custom', quantity: index ? 1 : 0,
    sourceType: 'local_stock', sourceConfig: {},
  }));
  const topup = { ...card(30, 50000, 50000), section: 'topup', sourceConfig: { serviceCode: 'viettel', topupAmount: 50000 } };
  const sections = { topup: { enabled: false } };
  const groups = catalog([...products, topup], sections);
  const first = paginateCatalog(groups, sections, {});
  assert.equal(first.total, 25);
  assert.equal(first.items.length, 24);
  assert.equal(first.hasTopup, false);
  assert.ok(first.items.every(({ available }) => available));
  const last = paginateCatalog(groups, sections, { page: 2 });
  assert.equal(last.items[0].available, false);
});
