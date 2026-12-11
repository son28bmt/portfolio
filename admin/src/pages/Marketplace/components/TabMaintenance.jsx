import React, { useEffect, useState } from 'react';
import { Power, RefreshCw, Save, Wrench } from 'lucide-react';
import api from '../../../services/api';

const sectionMeta = [
  {
    key: 'service',
    label: 'Dịch vụ social',
    description: 'Tạm dừng khu Dịch vụ social và toàn bộ sản phẩm từ nguồn SMM.',
    tone: 'cyan',
  },
  {
    key: 'card',
    label: 'Thẻ & mã số',
    description: 'Tạm dừng khu Thẻ & mã số và toàn bộ sản phẩm từ nguồn mã số.',
    tone: 'fuchsia',
  },
  {
    key: 'topup',
    label: 'Nạp tiền nhanh',
    description: 'Tạm dừng khu Nạp tiền nhanh và toàn bộ sản phẩm nạp trực tiếp.',
    tone: 'amber',
  },
  {
    key: 'custom',
    label: 'Tài khoản & key',
    description: 'Tạm dừng khu Tài khoản & key và toàn bộ sản phẩm từ kho nội bộ.',
    tone: 'emerald',
  },
];

const toneClasses = {
  cyan: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200',
  fuchsia: 'border-fuchsia-400/20 bg-fuchsia-400/10 text-fuchsia-200',
  amber: 'border-amber-400/20 bg-amber-400/10 text-amber-200',
  emerald: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200',
};

const TabMaintenance = ({ setError, setNotice, refreshKey }) => {
  const [status, setStatus] = useState(null);
  const [changes, setChanges] = useState({});
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (saving) return;
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    api.get('/admin/section-status', { signal })
      .then(({ data }) => {
        if (!signal.aborted) setStatus(data);
      })
      .catch(error => {
        if (!signal.aborted) setError(error.response?.data?.message || 'Không thể tải trạng thái bảo trì.');
      })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refreshKey, reload, saving, setError]);

  const sections = [...sectionMeta, ...(status?.areas || []).map(area => ({
    key: area.statusKey,
    label: area.name,
    description: 'Áp dụng cho các sản phẩm thuộc khu bán hàng này.',
    tone: 'cyan',
  }))];
  const rows = sections.map(section => ({
    ...section,
    ...status?.sections?.[section.key],
    ...changes[section.key],
  }));
  const disabledCount = rows.filter(section => section.enabled === false).length;
  const hasChanges = rows.some(section => Object.hasOwn(changes, section.key));

  const updateSection = (key, patch) => {
    setChanges((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        ...patch,
      },
    }));
  };

  const saveStatus = async () => {
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { data } = await api.put('/admin/section-status', { sections: changes });
      setStatus(data);
      setChanges({});
      setNotice('Đã cập nhật trạng thái bảo trì của cửa hàng.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể lưu trạng thái bảo trì.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass animate-in fade-in zoom-in-95 space-y-5 rounded-[24px] p-6 duration-300">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-orange-200">
            <Wrench className="h-4 w-4" />
            Bảo trì cửa hàng
          </div>
          <h2 className="mt-4 text-xl font-bold">Tắt / mở từng khu bán hàng</h2>
          <p className="mt-2 max-w-3xl text-sm text-white/45">
            Khi một khu bị tắt, client sẽ hiện trạng thái đang bảo trì và backend sẽ chặn tạo đơn mới cho khu đó.
            Tra cứu đơn cũ và webhook thanh toán vẫn tiếp tục hoạt động.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => { setError(''); setReload(value => value + 1); }}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/85 hover:bg-white/10 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Tải lại
          </button>
          <button
            type="button"
            onClick={saveStatus}
            disabled={loading || saving || !hasChanges}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
          </button>
        </div>
      </div>

      {loading && !status && <p role="status" className="flex items-center gap-2 text-sm text-white/60">
        <RefreshCw className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" /> Đang tải các khu bán hàng…
      </p>}
      {status && <><div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-sm text-white/60">
          Hiện có{' '}
          <span className={disabledCount > 0 ? 'font-bold text-orange-300' : 'font-bold text-emerald-300'}>
            {disabledCount}
          </span>{' '}
          khu đang bảo trì.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {rows.map((section) => {
          const isEnabled = section.enabled !== false;

          return (
            <section key={section.key} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className={`inline-block max-w-full break-words rounded-xl border px-3 py-1 text-[11px] font-bold ${toneClasses[section.tone]}`}>
                    {section.label}
                  </span>
                  <p className="mt-4 text-sm text-white/45">{section.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSection(section.key, { enabled: !isEnabled })}
                  disabled={saving}
                  className={`inline-flex h-11 w-20 shrink-0 items-center rounded-full border p-1 transition-colors ${
                    isEnabled
                      ? 'justify-end border-emerald-400/20 bg-emerald-400/20 text-emerald-200'
                      : 'justify-start border-orange-400/20 bg-orange-400/20 text-orange-200'
                  }`}
                  aria-pressed={isEnabled}
                  aria-label={`Mở bán tại ${section.label}`}
                  title={isEnabled ? 'Đang mở bán' : 'Đang bảo trì'}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-background">
                    <Power className="h-4 w-4" />
                  </span>
                </button>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-black/10 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-white/40">Trạng thái</p>
                <p className={`mt-2 text-lg font-black ${isEnabled ? 'text-emerald-300' : 'text-orange-300'}`}>
                  {isEnabled ? 'Đang mở bán' : 'Đang bảo trì'}
                </p>
              </div>

              <label className="mt-4 block">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/40">
                  Thông báo hiện trên client
                </span>
                <textarea
                  value={section.message || ''}
                  disabled={saving}
                  onChange={(event) => updateSection(section.key, { message: event.target.value })}
                  className="custom-scrollbar mt-2 min-h-[110px] w-full rounded-xl border border-white/10 bg-black/10 px-4 py-3 text-sm text-white outline-none focus:border-primary"
                />
              </label>
            </section>
          );
        })}
      </div></>}
    </div>
  );
};

export default TabMaintenance;
