import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, CreditCard, KeyRound,
  LayoutGrid, LoaderCircle, PackageSearch, Search, Smartphone, X, Zap,
} from 'lucide-react';
import api from '../services/api';
import StorefrontCheckout, { OrderSummary } from './StorefrontCheckout';
import { catalogPath, categoryMetadata, isCustomCatalog, money, productMetadata, productPath, safeJsonLd, siteUrl, storeCategories, storeDescription, storefrontAreaPrefix, storefrontCategoryPrefix, storePath, toneNote, units } from './storefrontConfig.js';
import './Storefront.css';

const categoryIcons = { all: LayoutGrid, social: Zap, cards: CreditCard, accounts: KeyRound, topup: Smartphone };

function useStoreRequest(path, delay = 0) {
  const [response, setResponse] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get(path, { signal: controller.signal });
        if (!controller.signal.aborted) setResponse({ path, retry, data });
      } catch (error) {
        if (!controller.signal.aborted) setResponse({ path, retry, error });
      }
    }, delay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [path, delay, retry]);

  const current = response?.path === path && response.retry === retry ? response : null;
  return { ...current, previous: response?.data, loading: !current, reload: () => setRetry(value => value + 1) };
}

function StoreMeta({ title, description, canonical, schema, image, noindex = false }) {
  return (
    <Helmet>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow'} />
      {canonical && <link rel="canonical" href={canonical} />}
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {canonical && <meta property="og:url" content={canonical} />}
      {image && <meta property="og:image" content={image} />}
      {schema && <script type="application/ld+json">{safeJsonLd(schema)}</script>}
    </Helmet>
  );
}

function ProductArt({ product }) {
  const Icon = categoryIcons[product.category];
  return (
    <div className={`storefront-art tone-${product.tone}`} aria-hidden="true">
      <Icon size={16} />
      <span className="storefront-art-brand">{product.brand}</span>
    </div>
  );
}

function RequestState({ loading, error, reload, emptyText }) {
  if (loading) return <p className="storefront-empty storefront-status" role="status"><LoaderCircle size={17} className="animate-spin" /> Đang tải…</p>;
  if (error) return <div className="storefront-empty storefront-status" role="alert">
    <span>{error.response?.status === 404 ? error.response.data?.message || 'Không tìm thấy sản phẩm.' : 'Chưa tải được dữ liệu cửa hàng.'}</span>
    {error.response?.status !== 404 && <button className="storefront-button" onClick={reload}>Thử lại</button>}
  </div>;
  return <p className="storefront-empty">{emptyText}</p>;
}

function CatalogPagination({ category, page, totalPages, search }) {
  if (totalPages <= 1) return null;
  const numbers = [...new Set([1, page - 1, page, page + 1, totalPages])].filter(number => number > 0 && number <= totalPages).sort((a, b) => a - b);
  const toPage = number => ({ pathname: catalogPath(category, number), search });

  return <nav className="storefront-pagination" aria-label="Phân trang sản phẩm">
    {page > 1 && <Link to={toPage(page - 1)} aria-label="Trang trước"><ChevronLeft size={18} /></Link>}
    {numbers.map((number, index) => (
      <span className="storefront-page-number" key={number}>
        {number - numbers[index - 1] > 1 && <span aria-hidden="true">…</span>}
        <Link to={toPage(number)} aria-current={number === page ? 'page' : undefined}>{number}</Link>
      </span>
    ))}
    {page < totalPages && <Link to={toPage(page + 1)} aria-label="Trang sau"><ChevronRight size={18} /></Link>}
  </nav>;
}

function Catalog({ category: defaultCategory = 'all' }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { pageNumber, categorySlug, areaSlug } = useParams();
  const category = areaSlug ? `${storefrontAreaPrefix}${areaSlug}` : categorySlug ? `${storefrontCategoryPrefix}${categorySlug}` : defaultCategory;
  const page = Number(pageNumber) || 1;
  const facet = params.get('nhom') || '';
  const query = params.get('q') || '';
  const apiParams = new URLSearchParams({ category, page, facet, q: query });
  const request = useStoreRequest(`/catalog?${apiParams}`, query ? 200 : 0);
  const result = request.data;
  const lastResult = result || request.previous;
  const publishedCategories = lastResult?.categories || [];
  const metadata = categoryMetadata(category, publishedCategories);
  const sections = lastResult?.sections;
  const hasTopup = lastResult?.hasTopup;
  const sectionKey = { social: 'service', cards: 'card', accounts: 'custom', topup: 'topup' }[category];
  const section = result?.sectionStatus || sections?.[sectionKey];
  const categories = hasTopup || category === 'topup' ? Object.keys(categoryIcons) : Object.keys(categoryIcons).filter(key => key !== 'topup');
  const search = params.toString();
  const title = metadata ? `${metadata.label} | Cửa hàng số` : 'Cửa hàng số | Nguyễn Quang Sơn';
  const currentPage = result?.page || page;

  function categoryLink(key) {
    const filters = new URLSearchParams();
    if (query) filters.set('q', query);
    return { pathname: catalogPath(key), search: filters.toString() };
  }

  function update(key, value, replace = false) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (page > 1) navigate({ pathname: catalogPath(category), search: next.toString() }, { replace });
    else setParams(next, { replace });
  }

  if (result?.redirect) {
    const next = new URLSearchParams(params);
    next.set('nhom', result.redirect.facet);
    return <Navigate to={{ pathname: catalogPath(result.redirect.category), search: next.toString() }} replace />;
  }

  if (pageNumber && (!Number.isSafeInteger(page) || page < 2 || String(page) !== pageNumber || (result && page !== result.page))) {
    return <Navigate to={{ pathname: catalogPath(category, result?.page || 1), search }} replace />;
  }

  return (
    <>
      <StoreMeta title={title} description={metadata?.description || storeDescription}
        canonical={`${siteUrl}${catalogPath(category, currentPage)}`}
        noindex={Boolean(query || facet || request.error || section?.enabled === false || (isCustomCatalog(category) && result && !result.items.some(product => product.enabled)))} />
      <header className="storefront-hero">
        <h1>{metadata?.label || 'Cửa hàng số'}</h1>
        <div className="storefront-search" role="search">
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Tìm sản phẩm" placeholder="Tìm thẻ Viettel, dịch vụ TikTok, VPN…" maxLength={120}
            value={query} onChange={event => update('q', event.target.value, true)} />
          {query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => update('q', '', true)}><X size={18} /></button>}
        </div>
        <Link to={`${storePath}/tra-cuu`} className="storefront-button"><PackageSearch size={16} /> Tra cứu đơn</Link>
      </header>

      <div className="storefront-filters">
        <nav aria-label="Danh mục cửa hàng" className="storefront-categories">
          {categories.map(key => {
            const Icon = categoryIcons[key];
            return <Link to={categoryLink(key)} aria-current={key === category ? 'page' : undefined} key={key}>
              <Icon size={15} aria-hidden="true" />{storeCategories[key]?.label || 'Tất cả'}
            </Link>;
          })}
          {publishedCategories.map(({ key, label }) => (
            <Link to={categoryLink(key)} aria-current={key === category ? 'page' : undefined} key={key}>{label}</Link>
          ))}
        </nav>

        {metadata && section?.enabled !== false && (lastResult?.facets?.length > 0 || facet) && (
          <label className="storefront-facet">
            {metadata.facet}
            <select value={facet} onChange={event => update('nhom', event.target.value)}>
              <option value="">Tất cả</option>
              {[...new Set([...(lastResult?.facets || []), ...(facet ? [facet] : [])])].map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
        )}
      </div>

      <section aria-labelledby="storefront-results" className="storefront-results" aria-busy={request.loading}>
        <div className="storefront-results-top">
          <div><h2 id="storefront-results">{query.trim() ? 'Kết quả tìm kiếm' : category === 'all' ? 'Tất cả sản phẩm' : 'Sản phẩm'}</h2>
            {result && <span aria-live="polite">{result.total.toLocaleString('vi-VN')} sản phẩm</span>}</div>
          {sections?.topup?.enabled === false && category !== 'topup' && <p><Smartphone size={15} /> Nạp tiền đang bảo trì</p>}
        </div>
        {section?.enabled === false ? <p className="storefront-empty">{section.message}</p> : result?.items?.length ? (
          <div className="storefront-grid">
            {result.items.map(product => (
              <article className="storefront-card" key={product.slug}>
                <ProductArt product={product} />
                <div className="storefront-card-content">
                  {category === 'all' && <span className="storefront-card-category">{product.storefrontCategory?.label || storeCategories[product.category].label}</span>}
                  <h3 title={product.name}>{product.name}</h3>
                  <p className="storefront-price">{product.price ? <>
                    {product.priceFrom && <small>Từ </small>}{money(product.price)}<small>{units[product.pricingModel]}</small>
                  </> : 'Giá theo gói'}</p>
                  <p className="storefront-note">{product.available ? toneNote(product) : product.enabled ? 'Tạm hết hàng' : 'Đang bảo trì'}</p>
                  <Link className="storefront-card-link" to={productPath(product.slug)} state={{ catalog: `${catalogPath(category, currentPage)}${search ? `?${search}` : ''}` }}
                    aria-label={`${product.available ? storeCategories[product.category].action : 'Xem chi tiết'} — ${product.name}`}>
                    {product.available ? storeCategories[product.category].action : 'Xem chi tiết'}<ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : <RequestState {...request} emptyText={query || facet ? 'Không tìm thấy sản phẩm. Thử từ khóa ngắn hơn hoặc đổi bộ lọc.' : 'Danh mục này chưa có sản phẩm.'} />}
        {result && section?.enabled !== false && <CatalogPagination category={category} page={currentPage} totalPages={result.totalPages} search={search} />}
      </section>
    </>
  );
}

function ProductDetails() {
  const { slug } = useParams();
  const { state } = useLocation();
  const request = useStoreRequest(`/catalog/${encodeURIComponent(slug)}`);
  const product = request.data;
  if (product && product.slug !== slug) return <Navigate to={productPath(product.slug)} replace />;
  if (!product) return <>
    {request.error && <StoreMeta title="Sản phẩm | Cửa hàng số" noindex />}
    <Link to={storePath} className="storefront-back"><ArrowLeft size={17} /> Về cửa hàng</Link>
    <RequestState {...request} />
  </>;

  const label = product.storefrontCategory?.label || storeCategories[product.category].label;
  const category = product.storefrontCategory?.key || product.category;
  return <>
    <StoreMeta {...productMetadata(product)} />
    <Link to={state?.catalog || catalogPath(category)} className="storefront-back"><ArrowLeft size={17} /> {state?.catalog ? 'Về danh sách' : label}</Link>
    <StorefrontCheckout product={product} art={<ProductArt product={product} />} reload={request.reload} />
  </>;
}

function TrackOrder() {
  const { state } = useLocation();
  const [code, setCode] = useState(state?.paymentRef || '');
  const [searchedCode, setSearchedCode] = useState(code.trim().toUpperCase());
  const [lookup, setLookup] = useState(0);

  return <>
    <StoreMeta title="Tra cứu đơn | Cửa hàng số" noindex />
    <Link to={storePath} className="storefront-back"><ArrowLeft size={17} /> Về cửa hàng</Link>
    <section className="storefront-panel storefront-track">
      <h1>Tra cứu đơn</h1>
      <p>Nhập mã thanh toán hoặc mã giao dịch trong đơn của bạn.</p>
      <form className="storefront-fields" onSubmit={event => {
        event.preventDefault();
        setSearchedCode(code.trim().toUpperCase());
        setLookup(value => value + 1);
      }}>
        <label>Mã đơn hàng<input autoCapitalize="characters" autoComplete="off" maxLength={80} value={code} required onChange={event => setCode(event.target.value)} /></label>
        <button className="storefront-primary" type="submit"><Search size={18} /> Tra cứu</button>
      </form>
      {searchedCode && <OrderSummary key={lookup} paymentRef={searchedCode} />}
    </section>
  </>;
}

export default function Storefront({ category, view }) {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <div className={view ? 'storefront storefront-narrow' : 'storefront site-balanced'}>{view === 'product' ? <ProductDetails /> : view === 'track' ? <TrackOrder /> : <Catalog category={category} />}</div>;
}
