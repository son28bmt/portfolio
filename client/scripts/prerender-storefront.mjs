import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogPath, categoryMetadata, money, productMetadata, productPath, safeJsonLd, siteUrl, storeCategories, storeDescription, storefrontCategoryPrefix, storePath, toneNote, units } from '../src/pages/storefrontConfig.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const link = (href, label) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
const categories = Object.keys(storeCategories);

function render(template, { title, description, canonical, schema, image, noindex, content }) {
  const metadata = [
    `<title>${escapeHtml(title)}</title>`,
    description && `<meta data-rh="true" name="description" content="${escapeHtml(description)}">`,
    `<meta data-rh="true" name="robots" content="${noindex ? 'noindex, follow' : 'index, follow'}">`,
    canonical && `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}">`,
    `<meta data-rh="true" property="og:title" content="${escapeHtml(title)}">`,
    description && `<meta data-rh="true" property="og:description" content="${escapeHtml(description)}">`,
    canonical && `<meta data-rh="true" property="og:url" content="${escapeHtml(canonical)}">`,
    image && `<meta data-rh="true" property="og:image" content="${escapeHtml(image)}">`,
    schema && `<script data-rh="true" type="application/ld+json">${safeJsonLd(schema)}</script>`,
  ].filter(Boolean).join('\n');
  return template.replace(/<meta\s+(?:data-rh="true"\s+)?name="description"[^>]*>/i, '')
    .replace(/<title>[\s\S]*?<\/title>/i, () => metadata)
    .replace('<div id="root"></div>', () => `<div id="root"><main>${content}</main></div>`);
}

async function writePage(route, html) {
  const folder = path.resolve(dist, `.${route}`);
  if (!folder.startsWith(path.join(dist, 'cua-hang') + path.sep) && folder !== path.join(dist, 'cua-hang')) throw new Error(`Invalid storefront path ${route}`);
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, 'index.html'), html);
}

function renderCatalog(template, category, result) {
  const definition = categoryMetadata(category, result.categories);
  const heading = definition?.label || 'Cửa hàng số';
  const description = definition?.description || storeDescription;
  const section = result.sections[{ social: 'service', cards: 'card', topup: 'topup', accounts: 'custom' }[category]];
  const list = section?.enabled === false ? `<p>${escapeHtml(section.message)}</p>` : result.items.map(product => `
    <article><h2>${link(productPath(product.slug), product.name)}</h2>
    <p>${escapeHtml(product.price ? `${product.priceFrom ? 'Từ ' : ''}${money(product.price)}${units[product.pricingModel] || ''}` : 'Giá theo gói')}</p>
    <p>${escapeHtml(product.available ? toneNote(product) : product.enabled ? 'Tạm hết hàng' : 'Đang bảo trì')}</p></article>`).join('');
  const links = [link(storePath, 'Tất cả'), ...categories.filter(key => key !== 'topup' || result.hasTopup).map(key => link(catalogPath(key), storeCategories[key].label)),
    ...(result.categories || []).map(({ key, label }) => link(catalogPath(key), label))];
  const pageLinks = [result.page > 1 && link(catalogPath(category, result.page - 1), 'Trang trước'), result.page < result.totalPages && link(catalogPath(category, result.page + 1), 'Trang sau')].filter(Boolean).join(' ');
  return render(template, {
    title: definition ? `${heading} | Cửa hàng số` : 'Cửa hàng số | Nguyễn Quang Sơn', description,
    canonical: `${siteUrl}${catalogPath(category, result.page)}`,
    noindex: section?.enabled === false || (category.startsWith(storefrontCategoryPrefix) && !result.items.some(product => product.enabled)),
    content: `<h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p><nav>${links.join(' · ')}</nav>${list}${pageLinks ? `<nav>${pageLinks}</nav>` : ''}`,
  });
}

function renderProduct(template, product) {
  const options = product.options.map(option => `<li><strong>${escapeHtml(option.label)}</strong> · ${escapeHtml(money(option.price) + (units[option.pricingModel] || ''))}${option.available ? '' : ' · Tạm hết hàng'}</li>`).join('');
  return render(template, {
    ...productMetadata(product),
    content: `<article>${link(catalogPath(product.storefrontCategory?.key || product.category), product.storefrontCategory?.label || storeCategories[product.category].label)}<h1>${escapeHtml(product.name)}</h1>
    ${product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" width="200">` : ''}
    <p>${escapeHtml(toneNote(product))}</p><p>${escapeHtml(product.terms || (product.options.length === 1 ? product.options[0].description : ''))}</p><ul>${options}</ul></article>`,
  });
}

async function addToSitemap(routes) {
  const filename = path.join(dist, 'sitemap.xml');
  const sitemap = await readFile(filename, 'utf8');
  const entries = [...new Set(routes)].map(route => escapeHtml(`${siteUrl}${route}`)).filter(url => !sitemap.includes(`<loc>${url}</loc>`));
  const elements = entries.map(url => `  <url><loc>${url}</loc></url>`).join('\n');
  await writeFile(filename, sitemap.replace('</urlset>', () => `${elements}\n</urlset>`));
}

const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const snapshotFile = process.env.STOREFRONT_CATALOG_FILE;
const snapshot = snapshotFile ? JSON.parse(await readFile(snapshotFile, 'utf8')) : null;
const sitemapRoutes = [];

if (snapshot) {
  for (const [category, pages] of Object.entries(snapshot.catalogs)) {
    for (const result of pages) await writePage(catalogPath(category, result.page), renderCatalog(template, category, result));
    if (pages.some(page => page.items.some(product => product.enabled))) sitemapRoutes.push(catalogPath(category));
  }
  for (const product of snapshot.products) {
    await writePage(productPath(product.slug), renderProduct(template, product));
    sitemapRoutes.push(productPath(product.slug));
  }
  await addToSitemap(sitemapRoutes);
  console.log(`[storefront] Generated ${snapshot.products.length} product pages`);
} else {
  console.log('[storefront] Catalogue snapshot missing. Store routes will render from the API in the browser.');
}

await writePage(`${storePath}/tra-cuu`, render(template, { title: 'Tra cứu đơn | Cửa hàng số', noindex: true, content: '<h1>Tra cứu đơn</h1>' }));
