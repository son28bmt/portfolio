import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion'; // eslint-disable-line no-unused-vars
import { Gift, QrCode, Clock3, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_AMOUNTS = [20000, 50000, 100000, 200000];

const STATUS_LABELS = {
  pending: 'Đang chờ thanh toán',
  paid: 'Thanh toán thành công',
  expired: 'Đơn đã hết hạn',
  failed: 'Thanh toán thất bại',
};

const statusClass = (status) => {
  if (status === 'paid') return 'text-green-300 bg-green-500/10 border-green-500/20';
  if (status === 'expired') return 'text-orange-300 bg-orange-500/10 border-orange-500/20';
  if (status === 'failed') return 'text-red-300 bg-red-500/10 border-red-500/20';
  return 'text-yellow-300 bg-yellow-500/10 border-yellow-500/20';
};

const formatVnd = (amount) =>
  Number(amount || 0).toLocaleString('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  });

const formatDateTime = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('vi-VN');
};

const Donate = () => {
  const { account, isAuthenticated } = useAuth();
  const accountDisplayName = useMemo(
    () => String(account?.fullName || account?.username || '').trim().replace(/\s+/g, ' ').slice(0, 120),
    [account?.fullName, account?.username],
  );
  const isAccountDonorLocked = Boolean(isAuthenticated && accountDisplayName);
  const [form, setForm] = useState({
    donorName: '',
    amount: '50000',
  });
  const effectiveDonorName = isAccountDonorLocked ? accountDisplayName : form.donorName;
  const [intent, setIntent] = useState(null);
  const [creating, setCreating] = useState(false);
  const [polling, setPolling] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!intent?.expiresAt || intent?.status !== 'pending') {
      setRemainingSeconds(0);
      return undefined;
    }

    const updateRemaining = () => {
      const now = Date.now();
      const expiredAtMs = new Date(intent.expiresAt).getTime();
      if (Number.isNaN(expiredAtMs)) {
        setRemainingSeconds(0);
        return;
      }
      const diffMs = Math.max(0, expiredAtMs - now);
      setRemainingSeconds(Math.ceil(diffMs / 1000));
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [intent?.expiresAt, intent?.status]);

  useEffect(() => {
    if (!intent?.orderCode || intent.status !== 'pending') return undefined;

    setPolling(true);
    let sse;
    let finished = false;
    let statusRequestInFlight = false;

    const applyStatus = (status, paidAt) => {
      if (finished || !['paid', 'expired', 'failed'].includes(status)) return;
      finished = true;
      if (sse) sse.close();
      setIntent((prev) => (prev ? { ...prev, status, paidAt: paidAt || prev.paidAt } : prev));
      setPolling(false);
      if (status === 'paid') {
        setNotice('');
        setError('');
      } else {
        setNotice(status === 'expired' ? 'Mã donate đã hết hạn.' : 'Giao dịch donate chưa thanh toán thành công.');
      }
    };

    const baseUrl = api.defaults.baseURL || 'https://api.nguyenquangson.id.vn/api';
    sse = new EventSource(`${baseUrl.replace(/\/+$/, '')}/donate/sse/donates/${encodeURIComponent(intent.orderCode)}`);

    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        applyStatus(data.status, data.paidAt);
      } catch {
        // ignore
      }
    };

    const checkPaymentStatus = async () => {
      if (finished || statusRequestInFlight) return;
      statusRequestInFlight = true;
      try {
        const { data } = await api.get(`/donate/intents/${encodeURIComponent(intent.orderCode)}/status`);
        applyStatus(data.status, data.paidAt);
      } catch {
        // Keep checking; the SSE stream may still deliver the update.
      } finally {
        statusRequestInFlight = false;
      }
    };

    const statusTimer = window.setInterval(checkPaymentStatus, 8000);
    checkPaymentStatus();

    return () => {
      finished = true;
      window.clearInterval(statusTimer);
      if (sse) sse.close();
      setPolling(false);
    };
  }, [intent?.orderCode, intent?.status]);

  const createIntent = async () => {
    setCreating(true);
    setError('');
    setNotice('');
    try {
      const cleanDonorName = String(effectiveDonorName || '').trim();
      const cleanAmount = Number(form.amount || 0);

      if (cleanAmount < 100) {
        setError('không đủ mua con tôm rồi bạn ơi. Tối thiểu là 3000 VND để mình có thể mua được gói mì tôm có tôm :D');
        return;
      }

      const payload = {
        donorName: cleanDonorName,
        amount: cleanAmount,
      };
      const { data } = await api.post('/donate/intents', payload);
      setIntent(data);
      setForm((prev) => ({
        ...prev,
        donorName: cleanDonorName,
        amount: String(cleanAmount),
      }));
    } catch (err) {
      console.error('Không thể tạo phiên donate:', err);
      setError(err?.response?.data?.message || 'Không thể tạo mã QR thanh toán.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateIntent = async (e) => {
    e.preventDefault();
    await createIntent();
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      setNotice('Đã copy nội dung chuyển khoản.');
    } catch {
      setError('Không thể copy. Vui lòng sao chép thủ công.');
    }
  };

  const handleStartNew = () => {
    setIntent(null);
    setError('');
    setNotice('');
  };

  const countdownText = useMemo(() => {
    if (!remainingSeconds || remainingSeconds <= 0) return '00:00';
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, [remainingSeconds]);

  return (
    <div className="site-page site-balanced space-y-[var(--site-page-gap)]">
      <div className="text-left">
        <h1 className="site-title mb-2 flex items-center gap-2.5 font-bold">
          Ủng hộ tác giả
          <Gift className="size-6 shrink-0 text-primary" />
        </h1>
        <p className="text-white/60 max-w-3xl">
          Bạn có thể mời mình một ly cà phê để ủng hộ chi phí duy trì website và các dự án.
        </p>
      </div>

      <div className="mx-auto w-full max-w-2xl">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="site-card glass rounded-xl space-y-4"
        >
          {!intent ? (
            <form onSubmit={handleCreateIntent} className="space-y-4">
              <h2 className="text-lg font-bold">Tạo mã QR donate</h2>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="donate-name" className="text-xs font-bold uppercase tracking-wider text-white/65">Tên hiển thị</label>
                  {isAccountDonorLocked && (
                    <span className="text-[11px] font-medium text-primary">Tự động theo tài khoản</span>
                  )}
                </div>
                <input
                  id="donate-name"
                  value={effectiveDonorName}
                  onChange={(e) => {
                    if (!isAccountDonorLocked) {
                      setForm((prev) => ({ ...prev, donorName: e.target.value }));
                    }
                  }}
                  readOnly={isAccountDonorLocked}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className={`w-full min-h-11 rounded-xl border px-3 py-2 text-base focus:outline-none sm:text-sm ${
                    isAccountDonorLocked
                      ? 'bg-white/[0.04] border-primary/30 text-white/90 cursor-not-allowed'
                      : 'bg-white/5 border-white/10 focus:border-primary'
                  }`}
                  maxLength={120}
                  required
                />
                {isAccountDonorLocked && (
                  <p className="text-[11px] text-white/45">
                    Tên người ủng hộ được lấy từ tài khoản của bạn.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="donate-amount" className="text-xs font-bold uppercase tracking-wider text-white/65">Số tiền (VND)</label>
                <input
                  id="donate-amount"
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                  placeholder="Nhập số tiền bạn muốn ủng hộ"
                  className="w-full min-h-11 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-base focus:border-primary focus:outline-none sm:text-sm"
                  min={1000}
                  step={1}
                  required
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTED_AMOUNTS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, amount: String(value) }))}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        Number(form.amount || 0) === value
                          ? 'border-primary/50 bg-primary/15 text-primary'
                          : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      {value.toLocaleString('vi-VN')}đ
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full min-h-11 rounded-xl bg-primary px-3 py-2.5 text-sm font-bold hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {creating ? 'Đang tạo QR...' : 'Tạo mã QR thanh toán'}
              </button>
            </form>
          ) : intent.status === 'paid' ? (
            <div className="space-y-3 rounded-2xl border border-green-500/20 bg-green-500/10 p-5">
              <div role="status" className="space-y-2">
                <h2 className="flex items-center gap-2 text-xl font-bold text-green-300">
                  <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
                  Cảm ơn bạn đã donate!
                </h2>
                <p className="text-sm text-white/70">Mình đã nhận được khoản ủng hộ của bạn.</p>
              </div>
              <button
                type="button"
                onClick={handleStartNew}
                className="min-h-10 rounded-xl border border-white/10 bg-white/5 px-3 text-sm font-semibold hover:bg-white/10"
              >
                Đóng
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold mb-2">Quét mã để donate</h2>
                  <div className={`inline-flex px-3 py-1 rounded-full border text-xs font-bold ${statusClass(intent.status)}`}>
                    {STATUS_LABELS[intent.status] || intent.status}
                  </div>
                </div>
                <button
                  onClick={handleStartNew}
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10"
                >
                  Tạo đơn mới
                </button>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                <p className="text-sm font-semibold text-white/80">Đổi số tiền nhanh</p>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
                  <input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                    placeholder="Nhập số tiền mới"
                    min={1000}
                    step={1}
                    className="bg-black/20 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={createIntent}
                    disabled={creating}
                    className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-sm font-bold transition-colors disabled:opacity-60"
                  >
                    {creating ? 'Đang tạo...' : 'Tạo lại QR'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_AMOUNTS.map((value) => (
                    <button
                      key={`intent-${value}`}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, amount: String(value) }))}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        Number(form.amount || 0) === value
                          ? 'border-primary/50 bg-primary/15 text-primary'
                          : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      {value.toLocaleString('vi-VN')}đ
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <QrCode className="w-4 h-4" />
                  Mã đơn: <span className="font-mono text-white">{intent.orderCode}</span>
                </div>
                <p className="text-lg font-black text-green-300">{formatVnd(intent.amount)}</p>

                {intent.qrImageUrl ? (
                  <img
                    src={intent.qrImageUrl}
                    alt="QR Donate"
                    className="w-full max-w-[320px] mx-auto rounded-2xl border border-white/10 bg-white p-2"
                  />
                ) : (
                  <div className="text-sm text-red-300">Không tạo được QR. Vui lòng kiểm tra cấu hình ngân hàng trên server.</div>
                )}

                <div className="grid grid-cols-1 gap-3 text-sm">
                  <div className="bg-black/20 border border-white/10 rounded-xl p-3">
                    <p className="text-xs text-white/40 mb-1">Nội dung chuyển khoản</p>
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-white">{intent.transferContent}</p>
                      <button
                        onClick={() => handleCopy(intent.transferContent)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10"
                        title="Copy nội dung"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-black/20 border border-white/10 rounded-xl p-3">
                    <p className="text-xs text-white/40 mb-1">Tài khoản nhận</p>
                    <p className="text-white">{intent.accountName}</p>
                    <p className="text-white/70 font-mono">{intent.accountNo} - {intent.bankBin}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-white/60">
                  <Clock3 className="w-4 h-4" />
                  {intent.status === 'pending'
                    ? `Mã còn hiệu lực: ${countdownText}`
                    : `Trạng thái cập nhật lúc: ${formatDateTime(intent.paidAt || intent.expiresAt)}`}
                </div>
              </div>
            </div>
          )}

          {polling && (
            <div className="text-xs text-primary bg-primary/10 border border-primary/20 rounded-xl p-3">
              Hệ thống đang chờ thanh toán...
            </div>
          )}

          {notice && (
            <div className="text-sm text-green-300 bg-green-500/10 border border-green-500/20 rounded-xl p-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {notice}
            </div>
          )}

          {error && (
            <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
};

export default Donate;
