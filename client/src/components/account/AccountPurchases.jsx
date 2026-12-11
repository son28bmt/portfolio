import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, LoaderCircle, ReceiptText, X } from 'lucide-react';
import api from '../../services/api';
import AccountFeedback from './AccountFeedback';
import AccountPurchaseDetail from './AccountPurchaseDetail';
import { formatVnd, panelClass, purchaseStatusLabels } from './accountStyles';

const AccountPurchases = ({ active }) => {
  const [purchases, setPurchases] = useState(null);
  const [error, setError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!active) {
      dialogRef.current?.close();
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;

    api.get('/wallet/purchases', { params: { limit: 10, page: 1 }, signal })
      .then(({ data }) => {
        if (signal.aborted) return;
        setPurchases(Array.isArray(data?.items) ? data.items : []);
        setError('');
      })
      .catch((requestError) => {
        if (!signal.aborted) setError(requestError?.response?.data?.message || 'Không thể tải đơn hàng.');
      });
    return () => controller.abort();
  }, [active]);

  return (
    <section aria-labelledby="account-purchases-title" className={panelClass}>
      <h2 id="account-purchases-title" className="text-xl font-bold sm:text-2xl">Đơn hàng gần đây</h2>
      <p className="mt-1 text-sm text-muted">Đơn hàng thanh toán bằng quỹ nội bộ.</p>
      <div className="mt-4">
        <AccountFeedback error={error} />
        {purchases?.length ? (
          <ul className="divide-y divide-border">
            {purchases.map((item) => (
              <li key={item.id} className="py-1.5">
                <button type="button" aria-haspopup="dialog"
                  className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-lg px-2 py-3 text-left text-sm transition-colors hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:px-3"
                  onClick={() => {
                    setSelectedOrderId(item.id);
                    dialogRef.current.showModal();
                  }}>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{item.product?.name || 'Sản phẩm'}</span>
                    <span className="mt-1 block text-xs text-muted">{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold tabular-nums">{formatVnd(item.amount)}</span>
                    <span className="mt-1 block text-xs text-muted">{purchaseStatusLabels[item.status] || 'Chờ cập nhật'}</span>
                  </span>
                  <span className="col-span-2 inline-flex items-center justify-end gap-1 text-xs font-semibold text-blue-300 group-hover:text-blue-200">
                    Xem chi tiết <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : !error && (
          <div className="rounded-md border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
            <p role="status" className="flex items-center justify-center gap-2">
              {!purchases && <LoaderCircle size={16} aria-hidden="true" className="text-accent motion-safe:animate-spin" />}
              {purchases ? 'Chưa có đơn hàng nào thanh toán bằng quỹ.' : 'Đang tải đơn hàng…'}
            </p>
            {purchases && <Link to="/cua-hang" className="mt-2 inline-block font-semibold text-blue-300 hover:underline">Xem cửa hàng</Link>}
          </div>
        )}
      </div>
      <dialog ref={dialogRef} aria-labelledby="account-purchase-detail-title"
        onClose={() => { if (!dialogRef.current?.open) setSelectedOrderId(null); }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-text shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface p-3 sm:px-6">
          <h2 id="account-purchase-detail-title" className="flex items-center gap-2 text-lg font-bold">
            <ReceiptText size={20} aria-hidden="true" className="shrink-0 text-blue-300" /> Chi tiết đơn hàng
          </h2>
          <button type="button" aria-label="Đóng chi tiết đơn hàng" onClick={() => dialogRef.current.close()}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-text">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {selectedOrderId !== null && <AccountPurchaseDetail key={selectedOrderId} orderId={selectedOrderId} />}
      </dialog>
    </section>
  );
};

export default AccountPurchases;
