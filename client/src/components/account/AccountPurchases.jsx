import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import AccountFeedback from './AccountFeedback';
import { formatVnd, panelClass } from './accountStyles';

const statusLabels = {
  pending: 'Đang chờ thanh toán',
  paid: 'Đã thanh toán',
  failed: 'Thất bại',
};

const AccountPurchases = ({ active }) => {
  const [purchases, setPurchases] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!active) return;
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
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-x-5 gap-y-1 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold">{item.product?.name || 'Sản phẩm'}</p>
                  <p className="mt-1 text-xs text-muted">{new Date(item.createdAt).toLocaleString('vi-VN')}</p>
                </div>
                <div className="ml-auto text-right">
                  <p className="font-semibold tabular-nums">{formatVnd(item.amount)}</p>
                  <p className="mt-1 text-xs text-muted">{statusLabels[item.status] || item.status}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : !error && (
          <div className="rounded-md border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
            <p role="status">{purchases ? 'Chưa có đơn hàng nào thanh toán bằng quỹ.' : 'Đang tải đơn hàng…'}</p>
            {purchases && <Link to="/cua-hang" className="mt-2 inline-block font-semibold text-blue-300 hover:underline">Xem cửa hàng</Link>}
          </div>
        )}
      </div>
    </section>
  );
};

export default AccountPurchases;
