import { useEffect, useState } from 'react';
import { Copy, LoaderCircle, PackageCheck } from 'lucide-react';
import api from '../../services/api';
import AccountFeedback from './AccountFeedback';
import { formatVnd, purchaseStatusLabels } from './accountStyles';

const fulfillmentLabels = {
  pending: 'Chờ xử lý',
  processing: 'Đang xử lý',
  delivered: 'Đã giao hàng',
  failed: 'Giao hàng chưa thành công',
  manual_review: 'Đang kiểm tra',
};

const formatDate = (date) => new Date(date).toLocaleString('vi-VN');
const buttonClass = 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-surface-2';

export default function AccountPurchaseDetail({ orderId }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get(`/wallet/purchases/${encodeURIComponent(orderId)}`, { signal })
      .then(({ data }) => {
        if (!signal.aborted) setOrder(data);
      })
      .catch((requestError) => {
        if (!signal.aborted) setError(requestError.response?.data?.message || 'Chưa tải được chi tiết đơn hàng.');
      });
    return () => controller.abort();
  }, [orderId, attempt]);

  if (error) return <div className="space-y-3 p-4 sm:p-6">
    <AccountFeedback error={error} />
    <button type="button" className={buttonClass} onClick={() => {
      setError('');
      setAttempt((value) => value + 1);
    }}>Thử lại</button>
  </div>;

  if (!order) return <div role="status" className="flex min-h-44 flex-col items-center justify-center gap-3 p-4 text-sm text-muted">
    <LoaderCircle aria-hidden="true" className="size-8 text-accent motion-safe:animate-spin" />
    Đang tải chi tiết đơn hàng…
  </div>;

  return <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
    <div className="rounded-xl border border-border bg-surface-2 p-4">
      <p className="break-words text-sm font-semibold">{order.productName}</p>
      <p className="mt-1.5 text-2xl font-bold tabular-nums">{formatVnd(order.amount)}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className={`rounded-full px-2.5 py-1 ${order.status === 'paid' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-surface text-muted'}`}>
          {purchaseStatusLabels[order.status] || 'Chờ cập nhật thanh toán'}
        </span>
        {order.status === 'paid' && order.fulfillmentStatus && <span className="rounded-full bg-blue-500/15 px-2.5 py-1 text-blue-300">
          {fulfillmentLabels[order.fulfillmentStatus] || 'Chờ cập nhật giao hàng'}
        </span>}
      </div>
    </div>

    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-3 text-sm [&>dd]:break-words [&>dd]:text-right [&>dt]:text-muted">
      <dt>Mã đơn</dt><dd className="font-mono font-semibold">{order.paymentRef}</dd>
      {order.createdAt && <><dt>Ngày đặt</dt><dd>{formatDate(order.createdAt)}</dd></>}
      {order.paidAt && <><dt>Đã thanh toán lúc</dt><dd>{formatDate(order.paidAt)}</dd></>}
      <dt>Phương thức</dt><dd>Quỹ nội bộ</dd>
      {order.email && <><dt>Email nhận hàng</dt><dd>{order.email}</dd></>}
      {order.quantity && <><dt>Số lượng</dt><dd>{order.quantity.toLocaleString('vi-VN')}</dd></>}
      {order.target && <><dt>Đích nhận dịch vụ</dt><dd>{order.target}</dd></>}
    </dl>

    {order.deliveryText && <section aria-label="Thông tin nhận hàng" className="rounded-xl border border-border p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><PackageCheck size={17} aria-hidden="true" /> Thông tin nhận hàng</h3>
        <button type="button" className={buttonClass} onClick={async () => {
          try {
            await navigator.clipboard.writeText(order.deliveryText);
            setCopyMessage('Đã sao chép thông tin nhận hàng.');
          } catch {
            setCopyMessage('Bạn có thể chọn và sao chép thông tin bên dưới.');
          }
        }}><Copy size={15} aria-hidden="true" /> Sao chép</button>
      </div>
      {copyMessage && <p role="status" className="mt-2 text-xs text-muted">{copyMessage}</p>}
      <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-3 text-xs leading-relaxed">{order.deliveryText}</pre>
    </section>}
  </div>;
}
