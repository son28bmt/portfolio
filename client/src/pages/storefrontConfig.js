export const storePath = '/cua-hang';
export const siteUrl = 'https://nguyenquangson.id.vn';
export const storefrontCategoryPrefix = 'danh-muc/';
export const storefrontAreaPrefix = 'khu/';
const customCatalogPrefixes = [storefrontAreaPrefix, storefrontCategoryPrefix];
export const isCustomCatalog = (key) => customCatalogPrefixes.some(prefix => key?.startsWith(prefix));

export const storeCategories = {
  social: { path: 'dich-vu', label: 'Dịch vụ social', facet: 'Nền tảng', action: 'Xem gói', description: 'Xem các gói dịch vụ theo nền tảng, so sánh đơn giá, số lượng tối thiểu và yêu cầu của từng gói.' },
  cards: { path: 'card', label: 'Thẻ & mã số', facet: 'Nhà mạng / thương hiệu', action: 'Chọn mệnh giá', description: 'Chọn thẻ hoặc mã số theo nhà mạng, xem giá từng mệnh giá và thông tin nhận hàng.' },
  accounts: { path: 'account', label: 'Tài khoản & key', facet: 'Loại sản phẩm', action: 'Xem chi tiết', description: 'Xem giá, thời hạn và điều kiện nhận tài khoản, bản quyền hoặc key theo từng sản phẩm.' },
  topup: { path: 'topup', label: 'Nạp tiền nhanh', facet: 'Nhà mạng / dịch vụ', action: 'Chọn mệnh giá', description: 'Chọn nhà mạng hoặc dịch vụ, mệnh giá và nhập số điện thoại hoặc tài khoản cần nạp.' },
};

export const storeDescription = 'Tìm thẻ, mã số, gói dịch vụ số, tài khoản và key. Xem giá, so sánh gói và tra cứu đơn hàng tại Cửa hàng số.';
export const money = (amount) => `${Number(amount || 0).toLocaleString('vi-VN')} ₫`;
export const units = { per_1000: ' / 1.000 lượt', per_unit: ' / lượt' };

export function catalogPath(category, page = 1) {
  const prefix = customCatalogPrefixes.find(candidate => category?.startsWith(candidate));
  const path = prefix
    ? `${prefix}${encodeURIComponent(category.slice(prefix.length))}`
    : storeCategories[category]?.path;
  const suffix = path ? `/${path}` : '';
  return `${storePath}${suffix}${page > 1 ? `/trang/${page}` : ''}`;
}

export function categoryMetadata(key, categories = []) {
  if (!isCustomCatalog(key)) return storeCategories[key];
  const category = categories.find(category => category.key === key);
  return category && {
    label: category.label,
    facet: key.startsWith(storefrontAreaPrefix) ? 'Danh mục con' : 'Nhóm sản phẩm',
    description: `Xem sản phẩm, giá và thông tin mua hàng tại ${category.label}.`,
  };
}

export const productPath = (slug) => `${storePath}/san-pham/${encodeURIComponent(slug)}`;

export function priceFor(option, quantity) {
  if (option.pricingModel === 'per_1000') return Math.round(option.price * quantity / 1000);
  if (option.allowsQuantity && (option.pricingModel === 'per_unit' || option.faceValue)) return Math.round(option.price * quantity);
  return Math.round(option.price);
}

export function toneNote(product) {
  if (product.summary) return product.summary;
  if (product.category === 'social') return `${product.optionCount} gói${product.minimum > 1 ? ` · Từ ${product.minimum.toLocaleString('vi-VN')} lượt` : ''}`;
  if (product.category === 'topup') return `${product.optionCount} mệnh giá · Nạp vào tài khoản`;
  if (product.category === 'cards') return `${product.optionCount} mệnh giá · Nhận mã qua email`;
  return 'Nhận thông tin qua email';
}

export function productMetadata(product) {
  const canonical = `${siteUrl}${productPath(product.slug)}`;
  const title = `${product.seoTitle || product.name} | Cửa hàng số`;
  const description = (product.seoDescription || product.summary || `${product.name}. ${toneNote(product)}.`).slice(0, 180);
  const schema = product.category !== 'social' && product.category !== 'topup' && product.enabled && product.price > 0
    ? {
        '@context': 'https://schema.org', '@type': 'Product', name: product.name, description, url: canonical,
        ...(product.image ? { image: product.image } : {}),
        offers: product.optionCount === 1
          ? { '@type': 'Offer', url: canonical, priceCurrency: 'VND', price: product.price, availability: `https://schema.org/${product.available ? 'InStock' : 'OutOfStock'}` }
          : undefined,
      }
    : null;
  const options = product.options || [];
  if (schema && !schema.offers && options.length > 1) {
    const prices = options.filter(option => option.available).map(option => option.price);
    if (prices.length) schema.offers = { '@type': 'AggregateOffer', priceCurrency: 'VND', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length };
  }
  return { canonical, title, description, schema, image: product.image };
}

export const safeJsonLd = (schema) => JSON.stringify(schema).replace(/</g, '\\u003c');
