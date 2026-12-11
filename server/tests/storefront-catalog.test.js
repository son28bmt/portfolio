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

test('published categories filter their own groups without changing fulfillment categories', () => {
  const vouchers = { id: 5, name: 'Phiếu quà tặng', storefrontSlug: 'phieu-qua-tang' };
  const empty = { id: 6, name: 'Mới', storefrontSlug: 'moi' };
  const products = [
    { ...card(1, 10000, 9800), category: vouchers },
    { ...card(2, 50000, 48000), category: vouchers },
    card(3, 10000, 9800),
    { id: 4, section: 'custom', name: 'Voucher', price: 10000, quantity: 1, category: vouchers },
  ];
  const groups = catalog(products);
  const result = paginateCatalog(groups, {}, { category: 'danh-muc/phieu-qua-tang', q: 'viettel' }, [vouchers, empty]);
  assert.deepEqual(result.categories.map(item => item.key), ['danh-muc/phieu-qua-tang', 'danh-muc/moi']);
  assert.equal(result.total, 1);
  assert.equal(result.items[0].category, 'cards');
  assert.equal(result.items[0].optionCount, 2);
  assert.equal(paginateCatalog(groups, {}, { category: 'cards' }).total, 1);
  assert.equal(paginateCatalog(groups, {}, {}).total, 3);
  assert.equal(paginateCatalog(groups, {}, { category: 'danh-muc/moi' }, [vouchers, empty]).total, 0);
  assert.throws(() => paginateCatalog(groups, {}, { category: 'danh-muc/khong-ton-tai' }), { status: 404 });
  assert.ok(groups.some(group => group.slug === 'voucher-p4' && group.category === 'accounts' && group.available));
});

test('a storefront area collects multiple child categories and offers the child names as filters', () => {
  const area = { id: 30, name: 'File số', slug: 'file-so' };
  const designs = { id: 31, name: 'Mẫu thiết kế', storefrontSlug: 'mau-thiet-ke', storefrontAreaId: area.id, storefrontArea: area };
  const assets = { id: 32, name: 'Tài nguyên', storefrontAreaId: area.id, storefrontArea: area };
  const designsProduct = { id: 1, name: 'Mẫu poster', price: 15000, quantity: 1, section: 'custom', category: designs };
  const assetsProduct = { id: 2, name: 'Bộ ảnh', price: 25000, quantity: 1, section: 'custom', category: assets };
  const groups = catalog([designsProduct, assetsProduct, { ...designsProduct, id: 3, category: undefined }]);
  const result = paginateCatalog(groups, {}, { category: 'khu/file-so' }, [designs], [area]);
  assert.deepEqual(result.categories, [{ key: 'khu/file-so', label: 'File số' }]);
  assert.deepEqual(result.facets, ['Mẫu thiết kế', 'Tài nguyên']);
  assert.equal(result.total, 2);
  assert.ok(result.items.every(item => item.category === 'accounts' && item.available));
  const child = paginateCatalog(groups, {}, { category: 'khu/file-so', facet: 'Tài nguyên' }, [designs], [area]);
  assert.deepEqual(child.items.map(item => item.slug), ['bo-anh-p2']);
  const previous = paginateCatalog(groups, {}, { category: 'danh-muc/mau-thiet-ke' }, [designs], [area]);
  assert.deepEqual(previous.redirect, { category: 'khu/file-so', facet: 'Mẫu thiết kế' });
  assert.equal(paginateCatalog(groups, {}, { category: 'accounts' }, [designs], [area]).total, 1);
});

test('area maintenance blocks only products in that area and respects source maintenance', () => {
  const first = { id: 30, name: 'File số', slug: 'file-so' };
  const second = { id: 40, name: 'Voucher', slug: 'voucher' };
  const item = (id, area) => ({
    id, name: `Test item ${id}`, price: 15000, quantity: 1, section: 'custom',
    category: { id, name: `Child ${id}`, storefrontArea: area },
  });
  const maintenance = { enabled: false, message: 'Đang cập nhật file' };
  const sections = { 'area:30': maintenance };
  const groups = catalog([item(1, first), item(2, second)], sections);
  const result = paginateCatalog(groups, sections, { category: 'khu/file-so' }, [], [first, second]);
  assert.deepEqual(result.sectionStatus, maintenance);
  assert.equal(result.items[0].available, false);
  assert.equal(result.items[0].maintenanceMessage, maintenance.message);
  assert.ok(result.categories.some(category => category.key === 'khu/file-so'));
  assert.equal(groups[1].available, true);
  assert.equal(catalog([item(2, second)], { custom: maintenance })[0].available, false);
});
