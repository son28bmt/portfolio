import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Turnstile } from '@marsidev/react-turnstile';
import { ArrowRight, Copy, LoaderCircle, QrCode, WalletCards } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { money, priceFor, storeCategories, storePath, toneNote, units } from './storefrontConfig.js';

const fulfillmentLabels = { pending: 'Chờ xử lý', processing: 'Đang xử lý', delivered: 'Đã giao', manual_review: 'Đang kiểm tra', failed: 'Giao hàng chưa thành công' };
const paymentLabels = { pending: 'Chờ thanh toán', paid: 'Đã thanh toán', canceled: 'Đã hủy', cancelled: 'Đã hủy', failed: 'Thanh toán thất bại' };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function CopyButton({ value, label }) {
  const [result, setResult] = useState('');
  return <>
    <button className="storefront-button" type="button" onClick={async () => {
      try {
        await navigator.clipboard.writeText(String(value));
        setResult('Đã sao chép');
      } catch {
        setResult('Bạn có thể bôi đen và sao chép thủ công.');
      }
    }}><Copy size={15} /> {label}</button>
    {result && <small role="status">{result}</small>}
  </>;
}

export function OrderSummary({ paymentRef, payment }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function checkOrder() {
      try {
        const { data } = await api.get(`/orders/${encodeURIComponent(paymentRef)}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setOrder(data);
        setError('');
        if (data.status === 'pending' || ['pending', 'processing', 'manual_review'].includes(data.fulfillmentStatus) && data.status === 'paid') {
          timer = window.setTimeout(checkOrder, 6000);
        }
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(requestError.response?.status === 404 ? 'Không tìm thấy đơn hàng.' : 'Chưa kiểm tra được trạng thái đơn.');
      }
    }
    checkOrder();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [paymentRef, retry]);

  const status = order?.status || (payment?.qr_url ? 'pending' : payment ? 'paid' : '');
  const delivery = order?.delivery?.text || payment?.deliveryText;
  const awaitingPayment = payment?.qr_url && status === 'pending';
  const transferContent = payment?.transfer_content || paymentRef;

  return <div className="storefront-order-status">
    {status && <p className="storefront-status" aria-live="polite">
      <strong>{paymentLabels[status] || status}</strong>
      {status === 'paid' && order?.fulfillmentStatus && <span>· {fulfillmentLabels[order.fulfillmentStatus] || order.fulfillmentStatus}</span>}
    </p>}
    {error ? <p className="storefront-status" role="alert">{error} <button className="storefront-button" type="button" onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>
      : !order && !payment && <p className="storefront-status" role="status"><LoaderCircle size={17} className="animate-spin" /> Đang tra cứu…</p>}
    {awaitingPayment && <>
      <img className="storefront-qr-image" src={payment.qr_url} alt="Mã VietQR thanh toán" width="240" height="240" />
      <dl className="storefront-order">
        <dt>Ngân hàng</dt><dd>{payment.bankLabel || payment.bankBin}</dd>
        <dt>Chủ tài khoản</dt><dd>{payment.accountName}</dd>
        <dt>Số tài khoản</dt><dd>{payment.accountNo}</dd>
        <dt>Số tiền</dt><dd className="storefront-price">{money(payment.amount)}</dd>
        <dt>Nội dung chuyển khoản</dt><dd><strong>{transferContent}</strong></dd>
      </dl>
      <CopyButton value={transferContent} label="Sao chép nội dung chuyển khoản" />
    </>}
    {order && !awaitingPayment && <dl className="storefront-order">
      <dt>Sản phẩm</dt><dd>{order.product?.name || 'Đơn hàng'}</dd>
      <dt>Mã đơn</dt><dd><strong>{paymentRef}</strong></dd>
      <dt>Tổng tiền</dt><dd className="storefront-price">{money(order.amount)}</dd>
      {order.email && <><dt>Email nhận hàng</dt><dd>{order.email}</dd></>}
    </dl>}
    {delivery && <div className="storefront-delivery"><p>Thông tin nhận hàng</p><pre>{delivery}</pre><CopyButton value={delivery} label="Sao chép" /></div>}
  </div>;
}

function CheckoutFields({ option, category, values, change }) {
  return <div className="storefront-fields">
    <label>Email nhận hàng<input required type="email" autoComplete="email" maxLength={255}
      placeholder="ban@example.com" value={values.email} onChange={event => change('email', event.target.value)} /></label>
    {option.needsTarget && <label>{category === 'topup' ? 'Số điện thoại hoặc tài khoản' : option.targetLabel || 'Link mục tiêu'}
      <input required type="text" inputMode={category === 'topup' ? 'text' : 'url'} maxLength={category === 'topup' ? 120 : 1000}
        value={values.targetLink} onChange={event => change('targetLink', event.target.value)} />
    </label>}
    {option.allowsQuantity && <label>Số lượng
      <input required type="number" inputMode="numeric" min={option.minimum} max={option.maximum || undefined} step="1"
        value={values.quantity} onChange={event => change('quantity', event.target.value)} />
    </label>}
    {option.needsComments && <label>{option.commentsLabel || 'Nội dung bình luận'}
      <textarea required rows={4} maxLength={4000} placeholder="Mỗi dòng một bình luận" value={values.comments} onChange={event => change('comments', event.target.value)} />
    </label>}
  </div>;
}

export default function StorefrontCheckout({ product, art, reload }) {
  const { isAuthenticated, account, refreshAccount } = useAuth();
  const profileEmail = account?.profile?.email || account?.user?.email || '';
  const wallet = account?.wallet;
  const [choice, setChoice] = useState(null);
  const [values, setValues] = useState({ email: profileEmail, targetLink: '', quantity: '', comments: '' });
  const [step, setStep] = useState('details');
  const [accounts, setAccounts] = useState([]);
  const [bankKey, setBankKey] = useState('');
  const [token, setToken] = useState('');
  const [pending, setPending] = useState(null);
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');
  const [paymentUnconfirmed, setPaymentUnconfirmed] = useState(false);
  const [turnstileError, setTurnstileError] = useState(false);
  const panel = useRef(null);
  const challenge = useRef(null);
  const submitting = useRef(false);
  const option = product.options.find(entry => entry.id === choice);
  const count = Number(values.quantity);
  const validCount = !option?.allowsQuantity || Number.isSafeInteger(count) && count >= option.minimum && (!option.maximum || count <= option.maximum);
  const total = option ? priceFor(option, count || 1) : 0;
  const ready = option?.available && validCount && Number.isSafeInteger(total) && total > 0 && emailPattern.test(values.email.trim())
    && (!option.needsTarget || values.targetLink.trim()) && (!option.needsComments || values.comments.trim());
  const walletEligible = isAuthenticated && emailPattern.test(profileEmail) && wallet?.status === 'active' && Number(wallet.balance) >= total;
  const local = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const siteKey = local ? '' : import.meta.env.VITE_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (step !== 'review') return undefined;
    const controller = new AbortController();
    api.get('/payment-accounts', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      const items = Array.isArray(data?.items) ? data.items : [];
      setAccounts(items);
      setBankKey(value => items.some(item => item.key === value) ? value : items[0]?.key || '');
    }).catch(() => {});
    return () => controller.abort();
  }, [step]);

  function moveTo(nextStep) {
    setStep(nextStep);
    setError('');
    window.requestAnimationFrame(() => {
      panel.current?.scrollIntoView({ block: 'start' });
      panel.current?.focus({ preventScroll: true });
    });
  }

  function selectOption(entry) {
    setChoice(entry.id);
    setValues(previous => ({ ...previous, quantity: entry.allowsQuantity ? String(Math.max(entry.minimum, Math.min(entry.defaultQuantity || entry.minimum, entry.maximum || Infinity))) : '', comments: entry.needsComments ? previous.comments : '', targetLink: entry.needsTarget ? previous.targetLink : '' }));
  }

  async function pay(method) {
    if (!ready || submitting.current || payment || paymentUnconfirmed || (method === 'wallet' ? !walletEligible : !local && !token)) return;
    submitting.current = true;
    setPending(method);
    setError('');
    const input = {
      quantity: option.allowsQuantity ? count : undefined,
      targetLink: option.needsTarget ? values.targetLink.trim() : undefined,
      comments: option.needsComments ? values.comments.trim() : undefined,
      expectedAmount: total,
    };
    try {
      const { data } = method === 'wallet'
        ? await api.post('/wallet/checkout', { productId: option.id, ...input })
        : await api.post('/orders', { product_id: option.id, email: values.email.trim(), bankKey, turnstileToken: token || undefined, ...input });
      setPayment({ ...data, paymentRef: data.payment_ref || data.paymentRef });
      moveTo('payment');
      if (method === 'wallet') refreshAccount().catch(() => {});
    } catch (requestError) {
      const status = requestError.response?.status;
      const uncertain = !status || status >= 500;
      setPaymentUnconfirmed(uncertain);
      setError(uncertain && method === 'wallet'
        ? 'Chưa xác nhận được kết quả thanh toán ví. Hãy kiểm tra lịch sử mua hàng trước khi đặt lại.'
        : requestError.response?.data?.message || 'Chưa xác nhận được kết quả tạo đơn.');
      if (method === 'qr') {
        setToken('');
        challenge.current?.reset();
      }
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  const category = storeCategories[product.category];
  const hasDenominations = product.category === 'cards' || product.category === 'topup';

  return <div className="storefront-detail">
    <header className="storefront-detail-summary">
      {product.image ? <img className="storefront-product-image" src={product.image} alt={product.name} /> : art}
      <div>
        <p className="storefront-label">{product.storefrontCategory?.label || category.label}</p>
        <h1>{product.name}</h1>
        <p>{toneNote(product)}</p>
        {product.terms && <dl><dt>Điều kiện sử dụng</dt><dd className="storefront-prose">{product.terms}</dd></dl>}
        {product.options.length === 1 && product.options[0].description && <dl>
          <dt>Thông tin sản phẩm</dt><dd className="storefront-prose">{product.options[0].description}</dd>
        </dl>}
      </div>
    </header>

    <section className="storefront-panel" tabIndex={-1} ref={panel} aria-labelledby="storefront-purchase-title">
      {!product.available ? <><h2 id="storefront-purchase-title">{product.enabled ? 'Tạm hết hàng' : 'Đang bảo trì'}</h2><p>{product.maintenanceMessage || 'Sản phẩm hiện chưa thể đặt mua.'}</p></>
        : step === 'details' ? <form onSubmit={event => { event.preventDefault(); if (ready) moveTo('review'); }}>
          <fieldset>
            <legend id="storefront-purchase-title">{hasDenominations ? 'Chọn mệnh giá' : 'Chọn gói'}</legend>
            <div className="storefront-options">
              {product.options.map(entry => <label key={entry.id} className="storefront-option">
                <input type="radio" name="product-option" disabled={!entry.available} checked={entry.id === choice} onChange={() => selectOption(entry)} />
                <span><strong>{entry.label}</strong><small>
                  {!entry.available ? 'Tạm hết hàng' : product.category === 'social' && `Tối thiểu ${entry.minimum.toLocaleString('vi-VN')} lượt${entry.maximum ? ` · Tối đa ${entry.maximum.toLocaleString('vi-VN')}` : ''}`}
                </small></span>
                <span>{entry.price > 0 ? `${money(entry.price)}${units[entry.pricingModel] || ''}` : 'Chưa có giá'}</span>
              </label>)}
            </div>
          </fieldset>
          {option && <>
            {product.options.length > 1 && option.description && <details className="storefront-option-terms" open><summary>Điều kiện gói đã chọn</summary><p className="storefront-prose">{option.description}</p></details>}
            <CheckoutFields option={option} category={product.category} values={values} change={(key, value) => setValues(previous => ({ ...previous, [key]: value }))} />
          </>}
          {ready && <div className="storefront-continue"><button className="storefront-primary" type="submit">Tiếp tục <ArrowRight size={18} /></button></div>}
        </form> : step === 'review' ? <>
          <h2 id="storefront-purchase-title">Xác nhận đơn</h2>
          <dl className="storefront-order">
            <dt>Sản phẩm</dt><dd>{product.name}</dd><dt>Gói đã chọn</dt><dd>{option.label}</dd>
            <dt>Email nhận hàng qua QR</dt><dd>{values.email.trim()}</dd>
            {option.needsTarget && <><dt>{product.category === 'topup' ? 'Số điện thoại / tài khoản' : 'Link mục tiêu'}</dt><dd>{values.targetLink.trim()}</dd></>}
            {option.allowsQuantity && <><dt>Số lượng</dt><dd>{count.toLocaleString('vi-VN')}</dd></>}
            <dt>Tổng tiền</dt><dd className="storefront-price">{money(total)}</dd>
          </dl>
          {accounts.length > 1 && <div className="storefront-fields"><label>Ngân hàng nhận tiền
            <select value={bankKey} onChange={event => setBankKey(event.target.value)} disabled={Boolean(pending)}>
              {accounts.map(item => <option key={item.key} value={item.key}>{item.label || item.accountNo}</option>)}
            </select>
          </label></div>}
          {walletEligible && <p className="storefront-payment-note">Thanh toán bằng ví sẽ giao hàng về <strong>{profileEmail}</strong>.</p>}
          <p className="storefront-payment-note">
            Xem <Link to="/dieu-khoan" target="_blank" rel="noopener" className="underline">điều khoản mua hàng và hoàn tiền</Link>{' '}
            trước khi xác nhận. Thông tin đơn dùng để thanh toán, giao hàng và hỗ trợ theo{' '}
            <Link to="/bao-mat" target="_blank" rel="noopener" className="underline">chính sách bảo mật</Link>.
          </p>
          {!local && siteKey && <Turnstile ref={challenge} siteKey={siteKey}
            onSuccess={value => { setToken(value); setTurnstileError(false); }} onExpire={() => setToken('')}
            onError={() => { setToken(''); setTurnstileError(true); }} options={{ theme: 'dark', size: 'flexible' }} />}
          {!local && !siteKey && <p className="storefront-payment-note">Thanh toán QR đang chờ cấu hình xác thực.</p>}
          {turnstileError && <p className="storefront-payment-note">Chưa xác thực được để tạo QR. <button type="button" onClick={() => challenge.current?.reset()}>Thử lại</button></p>}
          {error && <p className="storefront-error" role="alert">{error} {paymentUnconfirmed && isAuthenticated
            ? <Link to="/tai-khoan">Vào tài khoản</Link>
            : <button type="button" onClick={reload} disabled={Boolean(pending)}>Tải lại sản phẩm</button>}</p>}
          <div className="storefront-order-actions">
            <button type="button" className="storefront-button" disabled={Boolean(pending) || paymentUnconfirmed} onClick={() => moveTo('details')}>Chỉnh sửa</button>
            {walletEligible && <button type="button" className="storefront-button" disabled={Boolean(pending) || paymentUnconfirmed} onClick={() => pay('wallet')}>
              {pending === 'wallet' ? <LoaderCircle size={18} className="animate-spin" /> : <WalletCards size={18} />} Thanh toán ví</button>}
            <button type="button" className="storefront-primary" disabled={Boolean(pending) || paymentUnconfirmed || (!local && !token)} onClick={() => pay('qr')}>
              {pending === 'qr' ? <LoaderCircle size={18} className="animate-spin" /> : <QrCode size={18} />} Tạo mã QR</button>
          </div>
        </> : <>
          <h2 id="storefront-purchase-title">{payment.qr_url ? 'Thanh toán qua QR' : 'Đơn hàng đã tạo'}</h2>
          <OrderSummary paymentRef={payment.paymentRef} payment={payment} />
          <Link to={`${storePath}/tra-cuu`} state={{ paymentRef: payment.paymentRef }} className="storefront-back">Tra cứu đơn <ArrowRight size={17} /></Link>
        </>}
    </section>
  </div>;
}
