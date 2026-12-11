const { writeFile } = require('node:fs/promises');
const { sequelize } = require('../src/config/db');
const { listPublicProducts, listPublishedStorefrontCategories, listStorefrontAreas } = require('../src/services/marketplace.service');
const { getMarketplaceSectionStatus, resolveSectionKeyForProduct } = require('../src/services/marketplace-section-status.service');
const { buildStorefrontCatalog, paginateCatalog, storefrontArea, storefrontCategory, storefrontSummary } = require('../src/services/storefront-catalog');

async function exportStorefront(filename) {
  if (!filename) throw new Error('Missing storefront snapshot path');
  const [rows, sections, categories, areas] = await Promise.all([
    listPublicProducts(), getMarketplaceSectionStatus(), listPublishedStorefrontCategories(), listStorefrontAreas(),
  ]);
  const groups = buildStorefrontCatalog(rows, sections, resolveSectionKeyForProduct);
  const catalogs = {};
  const publishedKeys = [...areas.map(storefrontArea), ...categories.filter(item => !item.storefrontAreaId).map(storefrontCategory)].map(item => item.key);
  for (const category of ['all', 'cards', 'social', 'accounts', 'topup', ...publishedKeys]) {
    const first = paginateCatalog(groups, sections, { category }, categories, areas);
    catalogs[category] = [first, ...Array.from({ length: first.totalPages - 1 }, (_, index) =>
      paginateCatalog(groups, sections, { category, page: index + 2 }, categories, areas))];
  }
  const products = groups.filter(group => group.enabled).map(group => ({ ...storefrontSummary(group), options: group.options }));
  await writeFile(filename, JSON.stringify({ catalogs, products }), 'utf8');
}

if (require.main === module) {
  exportStorefront(process.argv[2]).catch(error => {
    console.error(`[storefront] ${error.message}`);
    process.exitCode = 1;
  }).finally(() => sequelize.close());
}
