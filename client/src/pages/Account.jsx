import { ArrowUpRight, LogOut, ShieldCheck, ShoppingBag, UserRound, WalletCards } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AccountProfile, AccountSecurity } from '../components/account/AccountSettings';
import AccountWallet from '../components/account/AccountWallet';
import AccountPurchases from '../components/account/AccountPurchases';
import { useAuth } from '../context/AuthContext';

const sections = [
  { id: 'ho-so', label: 'Hồ sơ', icon: UserRound },
  { id: 'bao-mat', label: 'Bảo mật', icon: ShieldCheck },
  { id: 'quy', label: 'Quỹ nội bộ', icon: WalletCards },
  { id: 'don-hang', label: 'Đơn hàng', icon: ShoppingBag },
];

const Account = () => {
  const { account, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const activeSection = sections.find(({ id }) => id === searchParams.get('muc')) || sections[0];
  const displayName = account?.fullName || account?.username || 'Tài khoản';
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('');

  return (
    <div className="site-page site-balanced [--site-page-half-width:32rem]">
      <header className="mb-[var(--site-page-gap)] flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <h1 className="site-title font-bold tracking-tight">Tài khoản</h1>
        <Link to="/cua-hang" className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-sm font-semibold text-muted hover:text-text">
          Cửa hàng <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid items-start gap-5 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-7">
        <aside className="rounded-lg border border-border bg-surface">
          <div className="flex items-center gap-3 border-b border-border p-4">
            <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-blue-500/25 bg-blue-500/10 text-sm font-bold uppercase text-blue-300">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold">{displayName}</p>
              {account?.username && <p className="mt-0.5 break-all text-xs text-muted">@{account.username}</p>}
            </div>
          </div>

          <nav aria-label="Các mục tài khoản" className="grid grid-cols-2 gap-1 p-2 md:grid-cols-1">
            {sections.map(({ id, label, icon }) => {
              const Icon = icon;
              const selected = id === activeSection.id;
              return (
                <Link
                  key={id}
                  to={id === sections[0].id ? '/tai-khoan' : `?muc=${id}`}
                  aria-current={selected ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                    selected ? 'bg-blue-500/15 text-blue-300' : 'text-muted hover:bg-surface-2 hover:text-text'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border p-2">
            <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-semibold text-muted hover:bg-red-500/10 hover:text-red-300">
              <LogOut aria-hidden="true" className="h-[18px] w-[18px] shrink-0" /> Đăng xuất
            </button>
          </div>
        </aside>

        <div key={account?.id} className="min-w-0">
          <div hidden={activeSection.id !== 'ho-so'}><AccountProfile /></div>
          <div hidden={activeSection.id !== 'bao-mat'}><AccountSecurity /></div>
          <div hidden={activeSection.id !== 'quy'}><AccountWallet active={activeSection.id === 'quy'} /></div>
          <div hidden={activeSection.id !== 'don-hang'}><AccountPurchases active={activeSection.id === 'don-hang'} /></div>
        </div>
      </div>
    </div>
  );
};

export default Account;
