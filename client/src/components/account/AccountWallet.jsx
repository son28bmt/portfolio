import { useEffect, useState } from 'react';
import { Copy, WalletCards } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import AccountFeedback from './AccountFeedback';
import { formatVnd, inputClass, panelClass, primaryButtonClass } from './accountStyles';

const topupLabels = {
  pending: 'Đang chờ chuyển khoản',
  paid: 'Nạp quỹ thành công',
  expired: 'Lệnh nạp đã hết hạn',
  failed: 'Lệnh nạp không thành công',
};

const ledgerLabels = { topup: 'Nạp quỹ', purchase: 'Thanh toán đơn hàng' };

const TopupDetails = ({ intent, onDismiss, onCopy }) => {
  const { topup, transferContent, qrImageUrl, accountName, accountNo, bankBin } = intent;
  const pending = topup.status === 'pending';
  const title = topupLabels[topup.status] || 'Lệnh nạp quỹ';

  return (
    <div className="mt-5 rounded-md border border-border bg-surface-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p role="status" className={`font-semibold ${topup.status === 'paid' ? 'text-green-300' : 'text-text'}`}>{title}</p>
          <p className="mt-1 text-sm tabular-nums text-muted">{formatVnd(topup.amount)}</p>
        </div>
        {!pending && (
          <button type="button" onClick={onDismiss} className="rounded-md border border-border px-3 py-1.5 text-sm text-muted hover:border-border-hover hover:text-text">
            Ẩn lệnh này
          </button>
        )}
      </div>
      {pending ? (
        <div className="mt-4 grid items-start gap-4 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
          <img src={qrImageUrl} alt="Mã QR chuyển khoản nạp quỹ" className="mx-auto w-36 rounded-md bg-white p-2" />
          <dl className="min-w-0 space-y-3 text-sm">
            <div>
              <dt className="text-muted">Tài khoản nhận</dt>
              <dd className="mt-1 break-words font-semibold">{accountName}</dd>
              <dd className="mt-0.5 break-all font-mono">{accountNo} · {bankBin}</dd>
            </div>
            <div>
              <dt className="text-muted">Nội dung chuyển khoản</dt>
              <dd className="mt-1 flex items-center justify-between gap-2">
                <span className="break-all font-mono">{transferContent}</span>
                <button type="button" onClick={() => onCopy(transferContent)} aria-label="Sao chép nội dung chuyển khoản" className="shrink-0 rounded-md border border-border p-2 hover:border-border-hover">
                  <Copy aria-hidden="true" className="h-4 w-4" />
                </button>
              </dd>
            </div>
          </dl>
          <p className="text-sm text-amber-200 sm:col-span-2">Chỉ chuyển khoản một lần cho mỗi mã nạp.</p>
        </div>
      ) : (
        <>
          <p className="mt-3 break-all font-mono text-sm text-muted">{transferContent}</p>
          {topup.status !== 'paid' && <p className="mt-2 text-sm text-muted">Tạo lệnh mới trước khi chuyển khoản.</p>}
        </>
      )}
    </div>
  );
};

const AccountWallet = ({ active }) => {
  const { account, refreshAccount } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [walletError, setWalletError] = useState('');
  const [topupAmount, setTopupAmount] = useState('100000');
  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [bankKey, setBankKey] = useState('');
  const [intent, setIntent] = useState(null);
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState({});
  const selectedBankKey = paymentAccounts.find(({ key }) => key === bankKey)?.key || paymentAccounts[0]?.key || '';
  const topupId = intent?.topup?.id;
  const status = intent?.topup?.status;
  const paidTopupId = status === 'paid' ? topupId : null;

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([
      api.get('/wallet/me', { signal }),
      api.get('/wallet/ledger', { params: { limit: 10 }, signal }),
    ]).then(([walletRes, ledgerRes]) => {
      if (signal.aborted) return;
      setWallet(walletRes.data?.wallet);
      setLedger(Array.isArray(ledgerRes.data?.items) ? ledgerRes.data.items : []);
      setWalletError('');
    }).catch((error) => {
      if (!signal.aborted) setWalletError(error?.response?.data?.message || 'Không thể tải dữ liệu quỹ.');
    });

    api.get('/payment-accounts', { signal }).then(({ data }) => {
      if (!signal.aborted) setPaymentAccounts(Array.isArray(data?.items) ? data.items : []);
    }).catch(() => {});

    return () => controller.abort();
  }, [active, paidTopupId]);

  useEffect(() => {
    if (!topupId || status !== 'pending') return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;

    const checkStatus = async () => {
      try {
        const { data } = await api.get(`/wallet/topups/${topupId}/status`, { signal });
        if (signal.aborted) return;
        if (data.status !== 'pending') {
          setIntent((previous) => previous?.topup?.id === topupId ? { ...previous, topup: data } : previous);
          if (data.status === 'paid') {
            refreshAccount().catch(() => {});
          }
          return;
        }
      } catch {
        if (signal.aborted) return;
      }
      timer = window.setTimeout(checkStatus, 5000);
    };

    timer = window.setTimeout(checkStatus, 5000);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshAccount, status, topupId]);

  const createTopup = async (event) => {
    event.preventDefault();
    setCreating(true);
    setFeedback({});
    try {
      const { data } = await api.post('/wallet/topups', {
        amount: Number(topupAmount),
        bankKey: selectedBankKey,
      });
      setIntent(data);
    } catch (error) {
      setFeedback({ error: error?.response?.data?.message || 'Không thể tạo lệnh nạp quỹ.' });
    } finally {
      setCreating(false);
    }
  };

  const copyTransferContent = async (value) => {
    try {
      await navigator.clipboard.writeText(String(value || ''));
      setFeedback({ notice: 'Đã sao chép nội dung chuyển khoản.' });
    } catch {
      setFeedback({ error: 'Không thể sao chép tự động. Vui lòng sao chép thủ công.' });
    }
  };

  return (
    <div className="space-y-5">
      <section aria-labelledby="account-wallet-title" className={panelClass}>
        <h2 id="account-wallet-title" className="text-xl font-bold sm:text-2xl">Quỹ nội bộ</h2>
        <div className="mt-4 flex items-start justify-between gap-4 rounded-md border border-blue-500/20 bg-blue-500/10 p-4">
          <div className="min-w-0">
            <p className="text-sm text-muted">Số dư khả dụng</p>
            <p className="mt-1 break-words text-3xl font-bold tabular-nums">{formatVnd(wallet?.balance ?? account?.wallet?.balance)}</p>
            <p className="mt-2 text-xs text-muted">Dùng để thanh toán trong cửa hàng. Quỹ không hỗ trợ rút tiền mặt.</p>
          </div>
          <WalletCards aria-hidden="true" className="h-5 w-5 shrink-0 text-blue-300" />
        </div>

        <h3 className="mt-6 text-base font-semibold">Nạp quỹ</h3>
        <form onSubmit={createTopup} className="mt-3 space-y-3">
          <fieldset disabled={creating} className="flex flex-wrap items-end gap-3">
            <label className="min-w-[8rem] flex-1 space-y-2 text-sm font-medium">
              <span className="block">Số tiền nạp (₫)</span>
              <input type="number" min="1" step="1" required value={topupAmount} onChange={(event) => setTopupAmount(event.target.value)} className={inputClass} />
            </label>
            {paymentAccounts.length > 1 && (
              <label className="min-w-[8rem] flex-1 space-y-2 text-sm font-medium">
                <span className="block">Ngân hàng nhận</span>
                <select value={selectedBankKey} onChange={(event) => setBankKey(event.target.value)} className={inputClass}>
                  {paymentAccounts.map(({ key, label, accountNo }) => <option key={key} value={key}>{label || accountNo}</option>)}
                </select>
              </label>
            )}
            <button type="submit" className={primaryButtonClass}>{creating ? 'Đang tạo…' : 'Tạo mã QR'}</button>
          </fieldset>
          <AccountFeedback {...feedback} />
        </form>
        {intent?.topup && (
          <TopupDetails
            intent={intent}
            onCopy={copyTransferContent}
            onDismiss={() => {
              setIntent(null);
              setFeedback({});
            }}
          />
        )}
      </section>

      <section aria-labelledby="account-ledger-title" className={panelClass}>
        <h2 id="account-ledger-title" className="text-lg font-bold">Giao dịch quỹ gần đây</h2>
        <div className="mt-3">
          <AccountFeedback error={walletError} />
          {ledger?.length ? (
            <ul className="divide-y divide-border">
              {ledger.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold">{ledgerLabels[entry.type] || entry.type}</p>
                    <p className="mt-1 text-xs text-muted">{new Date(entry.createdAt).toLocaleString('vi-VN')}</p>
                  </div>
                  <div className="ml-auto text-right tabular-nums">
                    <p className={`font-semibold ${entry.direction === 'credit' ? 'text-green-300' : 'text-text'}`}>
                      {entry.direction === 'credit' ? '+' : '−'}{formatVnd(entry.amount)}
                    </p>
                    <p className="mt-1 text-xs text-muted">Số dư {formatVnd(entry.balanceBefore)} → {formatVnd(entry.balanceAfter)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : !walletError && (
            <p role="status" className="py-4 text-sm text-muted">{ledger ? 'Chưa có giao dịch quỹ.' : 'Đang tải giao dịch…'}</p>
          )}
        </div>
      </section>
    </div>
  );
};

export default AccountWallet;
