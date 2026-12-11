import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  Layers3,
  PackageSearch,
  Smartphone,
} from 'lucide-react';
import useMarketplaceSectionStatus from '../hooks/useMarketplaceSectionStatus';

const storeLanes = [
  {
    key: 'service',
    title: 'Dịch vụ số',
    description: 'Mua dịch vụ mạng xã hội, thanh toán qua QR hoặc quỹ và theo dõi đơn trên web.',
    href: '/cua-hang/dich-vu',
    cta: 'Vào khu dịch vụ',
    icon: Layers3,
  },
  {
    key: 'topup',
    title: 'Nạp tiền nhanh',
    description: 'Nạp điện thoại, data hoặc tiền game trực tiếp vào số thuê bao hay tài khoản.',
    href: '/cua-hang/topup',
    cta: 'Vào khu nạp tiền',
    icon: Smartphone,
  },
  {
    key: 'card',
    title: 'Card và mã số',
    description: 'Mua thẻ và giftcode. Nhận mã sau khi thanh toán và tra cứu lại khi cần.',
    href: '/cua-hang/card',
    cta: 'Vào khu card',
    icon: CreditCard,
  },
  {
    key: 'custom',
    title: 'Account & key',
    description: 'Tài khoản, key, file và công cụ từ kho nội bộ, giao tự động.',
    href: '/cua-hang/account',
    cta: 'Vào khu account',
    icon: PackageSearch,
  },
];

const MarketplaceHome = () => {
  const { getSection } = useMarketplaceSectionStatus();

  return (
    <div className="site-page mx-auto max-w-6xl">
      <header className="mb-[var(--site-page-gap)]">
        <h1 className="site-title font-semibold tracking-tight text-text">Cửa hàng số</h1>
      </header>

      <section aria-label="Các khu mua sắm" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {storeLanes.map((lane) => {
          const Icon = lane.icon;
          const status = getSection(lane.key);
          const isMaintenance = status.enabled === false;

          return (
            <article
              key={lane.title}
              className="site-card flex min-w-0 flex-col rounded-lg border border-border bg-surface transition-colors hover:border-border-hover"
            >
              <div className="flex items-center justify-between gap-3">
                <Icon aria-hidden="true" className="h-5 w-5 text-muted" />
                <span className="inline-flex items-center gap-2 text-xs text-muted">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${isMaintenance ? 'bg-warning' : 'bg-success'}`}
                  />
                  <span className={isMaintenance ? 'text-warning' : 'text-success'}>
                    {isMaintenance ? 'Đang bảo trì' : 'Đang hoạt động'}
                  </span>
                </span>
              </div>

              <div className="mt-3 flex-1">
                <h2 className="text-lg font-semibold leading-tight text-text">{lane.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {isMaintenance ? status.message : lane.description}
                </p>

              </div>

              {!isMaintenance && (
                <Link
                  to={lane.href}
                  className="mt-4 inline-flex min-h-11 items-center justify-between gap-2 rounded-md border border-border px-3 text-sm font-medium text-text transition-colors hover:border-border-hover hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {lane.cta}
                  <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted" />
                </Link>
              )}
            </article>
          );
        })}
      </section>

    </div>
  );
};

export default MarketplaceHome;
