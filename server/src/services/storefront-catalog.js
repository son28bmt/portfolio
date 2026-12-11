const { resolveProductMaintenance, storefrontAreaStatusKey } = require('./marketplace-section-status.service');

const categorySections = { cards: 'card', social: 'service', accounts: 'custom', topup: 'topup' };
const sectionCategories = Object.fromEntries(Object.entries(categorySections).map(([category, section]) => [section, category]));

const brands = [
  ['Viettel', 'rose', /\bviettel\b/], ['MobiFone', 'sky', /\b(?:mobifone|mobi)\b/],
  ['VinaPhone', 'indigo', /\b(?:vinaphone|vina)\b/], ['Vietnamobile', 'amber', /\bvietnamobile\b/],
  ['Garena', 'red', /\bgarena\b/], ['Zing', 'amber', /\bzing\b/], ['Steam', 'indigo', /\bsteam\b/],
  ['Facebook', 'blue', /\b(?:facebook|fb)\b/], ['TikTok', 'violet', /\b(?:tiktok|tik tok)\b/],
  ['YouTube', 'red', /\b(?:youtube|you tube|yt)\b/], ['Instagram', 'rose', /\b(?:instagram|insta)\b/],
  ['Telegram', 'sky', /\btelegram\b/], ['Threads', 'violet', /\bthreads\b/], ['X', 'blue', /\b(?:twitter|tweet)\b/],
  ['Discord', 'indigo', /\bdiscord\b/], ['LinkedIn', 'sky', /\blinkedin\b/], ['Zalo', 'blue', /\bzalo\b/],
  ['Reddit', 'red', /\breddit\b/], ['Spotify', 'teal', /\bspotify\b/], ['Twitch', 'violet', /\btwitch\b/],
  ['Shopee', 'amber', /\bshopee\b/], ['HMA', 'amber', /\b(?:hma|hidemyass)\b/],
];

const normalize = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd');
const slugify = (value) => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100).replace(/-$/, '');
const clean = (value, max) => String(value || '').trim().slice(0, max);
const safeImage = (value) => /^https:\/\//i.test(value || '') ? clean(value, 1000) : '';
const formatVnd = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`;
const storefrontCategoryPrefix = 'danh-muc/';
const storefrontAreaPrefix = 'khu/';
const storefrontCategory = (category) => category?.storefrontSlug
  ? { key: `${storefrontCategoryPrefix}${category.storefrontSlug}`, label: category.name }
  : null;
const storefrontArea = (area) => ({ key: `${storefrontAreaPrefix}${area.slug}`, label: area.name });

function storefrontFields(value = {}) {
  return {
    displayName: clean(value?.displayName, 160),
    groupKey: slugify(value?.groupKey),
    facet: clean(value?.facet, 100),
    summary: clean(value?.summary, 300),
    terms: clean(value?.terms, 2500),
    image: safeImage(value?.image),
    seoTitle: clean(value?.seoTitle, 100),
    seoDescription: clean(value?.seoDescription, 180),
  };
}

function socialIntent(name) {
  const text = normalize(name);
  const intents = [
    ['thich', 'Lượt thích', /\b(?:likes?|luot thich|reaction|cam xuc)\b/],
    ['xem', 'Lượt xem', /\b(?:views?|luot xem)\b/],
    ['theo-doi', 'Lượt theo dõi', /\b(?:followers?|follows?|luot theo doi|subscribers?|dang ky)\b/],
    ['binh-luan', 'Bình luận', /\b(?:comments?|binh luan)\b/],
    ['chia-se', 'Lượt chia sẻ', /\b(?:shares?|luot chia se)\b/],
  ].filter(([, , pattern]) => pattern.test(text));
  if (intents.length !== 1) return null;

  const subjects = [
    ['livestream', 'livestream', /\b(?:livestream|live stream|phat truc tiep)\b/],
    ['story', 'story', /\b(?:stor(?:y|ies)|tin 24h)\b/],
    ['reel', 'reel', /\breels?\b/],
    ['video', 'video', /\b(?:videos?|clips?)\b/],
    ['bai-viet', 'bài viết', /\b(?:posts?|bai viet)\b/],
    ['trang', 'trang', /\b(?:pages?|fanpage|trang)\b/],
    ['kenh', 'kênh', /\b(?:channels?|kenh)\b/],
    ['ho-so', 'hồ sơ', /\b(?:profile|ho so|ca nhan)\b/],
  ].filter(([, , pattern]) => pattern.test(text));
  if (subjects.length !== 1) return null;
  const [[action, label]] = intents;
  const [[subject, subjectLabel]] = subjects;
  return { key: `${action}-${subject}`, label: `${label} ${subjectLabel}` };
}

function classify(product, config, fields, category, groupPrefix) {
  const candidates = [config.serviceName, product.name, config.categoryName, product.category?.name];
  const match = candidates.map(normalize).map(text => brands.find(([, , pattern]) => pattern.test(text))).find(Boolean);
  const fallback = category === 'social' ? 'Khác' : product.category?.name || 'Khác';
  const brand = match?.[0] || (['cards', 'topup'].includes(category) ? config.serviceName || fallback : fallback);
  const facet = fields.facet || (['social', 'cards', 'topup'].includes(category) ? brand : product.category?.name) || 'Khác';
  const appearance = { brand, facet, tone: match?.[1] || (category === 'accounts' ? 'teal' : 'indigo') };

  if (fields.groupKey) return { ...appearance, slug: `${groupPrefix}${category}-${fields.groupKey}`, name: fields.displayName || product.name };
  if ((category === 'cards' || category === 'topup') && config.serviceCode) {
    const service = slugify(config.productSlug || config.serviceCode) || `p${product.id}`;
    const serviceName = config.serviceName || product.category?.name || brand;
    const prefix = category === 'cards' ? 'Thẻ' : 'Nạp';
    const label = /^(the|nap)\s/.test(normalize(serviceName)) ? serviceName : `${prefix} ${serviceName}`;
    return { ...appearance, slug: `${groupPrefix}${normalize(prefix)}-${service.replace(/^(the|nap)-/, '')}`, name: fields.displayName || label };
  }
  const intent = category === 'social' && match && (socialIntent(product.name) || socialIntent(`${product.name} ${config.categoryName || product.category?.name || ''}`));
  if (intent) return { ...appearance, slug: `${groupPrefix}${intent.key}-${slugify(brand)}`, name: fields.displayName || `${intent.label} ${brand}` };
  return { ...appearance, slug: `${slugify(fields.displayName || product.name) || 'san-pham'}-p${product.id}`, name: fields.displayName || product.name };
}

const faceValueFor = (config, category) => Number(category === 'topup' ? config.topupAmount || config.cardValue : config.cardValue) || 0;

function toOption(product, config, category, enabled) {
  const price = Number(product.price);
  const supplier = product.sourceType === 'supplier_api';
  const faceValue = faceValueFor(config, category);
  const configured = category === 'social' ? config.serviceId : config.serviceCode && faceValue;
  const active = configured && config.providerActive !== false && config.isAvailable !== false && config.providerAvailable !== false;
  const isSocial = category === 'social';
  const pricingModel = isSocial ? config.pricingModel || 'per_1000' : 'fixed';
  return {
    id: product.id,
    label: faceValue ? formatVnd(faceValue) : product.name,
    description: clean(product.description, 3000),
    price,
    faceValue,
    pricingModel,
    available: enabled && Number.isFinite(price) && price > 0 && (supplier ? active : Number(product.quantity) > 0),
    minimum: isSocial ? Number(config.minQuantity) || 1 : 1,
    maximum: isSocial ? Number(config.maxQuantity) || null : null,
    defaultQuantity: Number(config.defaultQuantity) || null,
    allowsQuantity: isSocial || (category === 'cards' && Boolean(config.allowsQuantity)),
    needsTarget: category === 'topup' || (isSocial && config.requiresTargetLink !== false && !config.fixedTarget),
    needsComments: isSocial && Boolean(config.requiresComments && !config.fixedComments),
    targetLabel: isSocial ? clean(config.targetLabel, 120) : '',
    commentsLabel: isSocial ? clean(config.commentsLabel, 120) : '',
  };
}

function buildStorefrontCatalog(products, sections, resolveSection) {
  const groups = new Map();
  for (const product of products) {
    const config = product.sourceConfig || {};
    const fields = storefrontFields(config.storefront);
    const section = resolveSection(product);
    const category = sectionCategories[section];
    const area = product.category?.storefrontArea;
    const maintenance = resolveProductMaintenance(sections, section, area?.id);
    const enabled = !maintenance;
    const publishedCategory = area ? storefrontArea(area) : storefrontCategory(product.category);
    const groupPrefix = publishedCategory ? `dm-${product.category.id}-` : '';
    const identity = classify(product, config, fields, category, groupPrefix);
    const key = identity.slug;
    const group = groups.get(key) || {
      ...identity, ...fields, category, section, enabled, storefrontCategory: publishedCategory,
      maintenanceMessage: maintenance?.message || '',
      ...(area && { facet: product.category.name }),
      image: fields.image || safeImage(config.imageUrl), options: [], search: [],
    };
    if (fields.displayName && !group.displayName) group.name = fields.displayName;
    if (fields.image && !group.hasCustomImage) group.image = fields.image;
    group.hasCustomImage ||= Boolean(fields.image);
    for (const field of ['displayName', 'summary', 'terms', 'seoTitle', 'seoDescription']) {
      if (!group[field] && fields[field]) group[field] = fields[field];
    }
    group.options.push(toOption(product, config, category, enabled));
    group.search.push(product.name, product.category?.name);
    groups.set(key, group);
  }

  return [...groups.values()].map(group => {
    group.options.sort((a, b) => (a.faceValue || a.price) - (b.faceValue || b.price) || String(a.id).localeCompare(String(b.id), 'en', { numeric: true }));
    const available = group.options.filter(option => option.available);
    const priced = (available.length ? available : group.options).filter(option => option.price > 0);
    const best = priced.reduce((lowest, option) => !lowest || option.price < lowest.price ? option : lowest, null);
    const multipleUnits = group.category === 'social' && priced.some(option => option.pricingModel !== best?.pricingModel);
    const values = group.options.flatMap(({ faceValue }) => faceValue ? [faceValue, `${faceValue / 1000}k`] : []);
    return {
      ...group,
      available: available.length > 0,
      price: multipleUnits ? null : best?.price ?? null,
      pricingModel: best?.pricingModel || 'fixed',
      minimum: best?.minimum || null,
      priceFrom: !multipleUnits && priced.some(option => option.price !== best?.price),
      optionCount: group.options.length,
      search: normalize([group.name, group.brand, group.facet, group.summary, ...group.search, ...values].join(' ')),
    };
  });
}

function storefrontSummary({ options, search, displayName, groupKey, hasCustomImage, ...group }) {
  return group;
}

function paginateCatalog(groups, sections, query, publishedCategories = [], areas = []) {
  const category = typeof query.category === 'string' ? query.category : '';
  const categoryList = [
    ...areas.map(storefrontArea),
    ...publishedCategories.filter(item => !item.storefrontAreaId).map(storefrontCategory).filter(Boolean),
  ];
  const isArea = category.startsWith(storefrontAreaPrefix);
  const isPublishedCategory = category.startsWith(storefrontCategoryPrefix) || isArea;
  if (isPublishedCategory && !categoryList.some(item => item.key === category)) {
    const moved = publishedCategories.find(item => storefrontCategory(item)?.key === category);
    const parent = moved && areas.find(area => String(area.id) === String(moved.storefrontAreaId));
    if (parent) return { redirect: { category: storefrontArea(parent).key, facet: moved.name } };
    throw Object.assign(new Error(isArea ? 'Không tìm thấy khu bán hàng.' : 'Không tìm thấy danh mục.'), { status: 404 });
  }
  const facet = clean(query.facet, isArea ? 255 : 100);
  const terms = normalize(clean(query.q, 120)).split(/\s+/).filter(Boolean);
  const visible = groups.filter(group => {
    if (group.category === 'topup' && !group.enabled) return false;
    if (isPublishedCategory) return group.storefrontCategory?.key === category;
    return !Object.hasOwn(categorySections, category) || (group.category === category && !group.storefrontCategory);
  });
  const facets = [...new Set(visible.map(group => group.facet))].sort((a, b) => a.localeCompare(b, 'vi'));
  const rank = group => terms.filter(term => normalize(group.name).includes(term)).length;
  const matches = visible.filter(group => (!facet || group.facet === facet) && terms.every(term => group.search.includes(term)))
    .sort((a, b) => rank(b) - rank(a) || Number(b.available) - Number(a.available) || a.name.localeCompare(b.name, 'vi') || a.slug.localeCompare(b.slug));
  const size = 24;
  const totalPages = Math.max(1, Math.ceil(matches.length / size));
  const inputPage = Number(query.page || 1);
  const page = Number.isSafeInteger(inputPage) && inputPage > 0 ? Math.min(inputPage, totalPages) : 1;
  const hasTopup = groups.some(group => group.category === 'topup' && group.enabled && !group.storefrontCategory);
  const area = isArea && areas.find(item => storefrontArea(item).key === category);
  const statusKey = area ? storefrontAreaStatusKey(area.id) : categorySections[category];
  const sectionStatus = sections[statusKey] || null;
  return {
    items: matches.slice((page - 1) * size, page * size).map(storefrontSummary),
    page, totalPages, total: matches.length, facets, sections, sectionStatus, categories: categoryList, hasTopup,
  };
}

module.exports = { buildStorefrontCatalog, paginateCatalog, slugify, storefrontArea, storefrontCategory, storefrontFields, storefrontSummary };
