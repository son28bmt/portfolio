import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, FileText, FolderKanban,
  Headphones, Inbox, Plus, RefreshCw, ShoppingBag, WalletCards,
} from 'lucide-react';
import api from '../services/api';
import styles from './Dashboard.module.css';

const calendarZone = 'Asia/Ho_Chi_Minh';
const dayLabel = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: calendarZone });
const messageDate = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: calendarZone });
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
const number = new Intl.NumberFormat('vi-VN');
const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

const sources = [
  { key: 'orders', color: '#b77af4', label: 'Đơn hàng QR' },
  { key: 'wallet', color: '#51c9e6', label: 'Nạp quỹ' },
  { key: 'donate', color: '#eea373', label: 'Donate' },
];
const metrics = [
  { key: 'projects', title: 'Dự án', to: '/projects', icon: FolderKanban },
  { key: 'blogs', title: 'Bài blog', to: '/blog', icon: FileText },
  { key: 'messages', title: 'Tin nhắn liên hệ', to: '/messages', icon: Inbox },
];
const shortcuts = [
  { title: 'Tạo hướng dẫn', to: '/guides/editor', icon: BookOpen },
  { title: 'Thêm dự án', to: '/projects/add', icon: FolderKanban },
  { title: 'Quản lý cửa hàng', to: '/marketplace', icon: ShoppingBag },
  { title: 'Hỗ trợ trực tuyến', to: '/live-chat', icon: Headphones },
];

const totalForDay = (day) => day.orders + day.wallet + day.donate;
const periodTotal = (days) => days.reduce((total, day) => total + totalForDay(day), 0);
const showDay = (date) => dayLabel.format(new Date(date));

const useDashboardRequest = (url, refresh) => {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const settle = (data, error) => {
      if (signal.aborted) return;
      setResult((previous) => ({
        url, refresh, error,
        data: error && previous?.url === url ? previous.data : data,
      }));
    };
    api.get(url, { signal, silentError: true })
      .then(({ data }) => settle(data, false))
      .catch(() => settle(null, true));
    return () => controller.abort();
  }, [url, refresh]);

  const current = result?.url === url ? result : null;
  return {
    data: current?.data,
    pending: current?.refresh !== refresh,
    error: current?.refresh === refresh && current.error,
  };
};

const OverviewMetrics = ({ summary }) => (
  <div className={styles.metrics}>
    <section className={styles.featureMetric} aria-labelledby="dashboard-received">
      <WalletCards aria-hidden="true" className={styles.featureIcon} />
      <p id="dashboard-received">Tổng tiền đã nhận</p>
      <strong>{summary ? money.format(summary.finance?.totalReceived ?? 0) : '—'}</strong>
      <small>Lũy kế từ đơn QR, nạp quỹ và Donate</small>
    </section>
    {metrics.map(({ key, title, to, icon: Icon }) => (
      <Link className={styles.metric} to={to} key={key}>
        <span className={styles.metricTop}>
          <span className={styles.iconTile}><Icon aria-hidden="true" size={17} /></span>
          <ArrowUpRight aria-hidden="true" size={15} />
        </span>
        <span>{title}</span>
        <strong>{summary ? number.format(summary.stats?.[key] ?? 0) : '—'}</strong>
        {key === 'messages' && summary?.stats?.unreadMessages > 0 && (
          <small className={styles.unreadCount}>{number.format(summary.stats.unreadMessages)} chưa đọc</small>
        )}
      </Link>
    ))}
  </div>
);

const CashflowChart = ({ days }) => {
  const [activeDate, setActiveDate] = useState(null);
  const active = days.find((day) => day.date === activeDate)
    || days.findLast((day) => totalForDay(day) > 0) || days.at(-1);
  const peak = Math.max(...days.map(totalForDay));
  const magnitude = peak > 0 ? 10 ** Math.floor(Math.log10(peak)) : 1000;
  const scale = Math.max(magnitude, Math.ceil(peak / magnitude) * magnitude);
  const labelStep = days.length <= 7 ? 1 : 7;

  return (
    <>
      <div className={styles.chartMeta}>
        <div>
          <p>Đã nhận trong kỳ</p>
          <strong>{money.format(periodTotal(days))}</strong>
        </div>
        <div className={styles.chartSelection}>
          <p>{showDay(active.date)} · {number.format(active.transactions)} giao dịch</p>
          <b>{money.format(totalForDay(active))}</b>
        </div>
      </div>
      <div className={styles.chartViewport}>
        <div className={styles.chart} style={{ '--days': days.length }}>
          <div aria-hidden="true" className={styles.axis}>
            {[1, 0.75, 0.5, 0.25, 0].map((fraction) => <span key={fraction}>{compact.format(scale * fraction)}</span>)}
          </div>
          <div className={styles.columns}>
            {days.map((day, index) => (
              <button
                key={day.date}
                type="button"
                className={styles.day}
                aria-label={`${showDay(day.date)}, ${money.format(totalForDay(day))}, ${day.transactions} giao dịch`}
                aria-pressed={day.date === active.date}
                onPointerEnter={() => setActiveDate(day.date)}
                onFocus={() => setActiveDate(day.date)}
                onClick={() => setActiveDate(day.date)}
              >
                <span className={styles.stack} aria-hidden="true">
                  {totalForDay(day) > 0 ? sources.map(({ key, color }) => (
                    <span key={key} style={{ background: color, height: `${100 * day[key] / scale}%` }} />
                  )) : <span className={styles.zero} />}
                </span>
                {(index === days.length - 1 || (index % labelStep === 0 && index < days.length - labelStep)) && (
                  <span className={styles.tick} aria-hidden="true">{showDay(day.date)}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      {peak === 0 && <p className={styles.noActivity}>Chưa có giao dịch trong kỳ này.</p>}
    </>
  );
};

const Finance = ({ report, period, onPeriodChange }) => {
  const days = report.data?.days ?? [];
  const hasDays = days.length > 0;
  const total = periodTotal(days);
  return (
    <div className={styles.dashboardGrid}>
      <section className={styles.panel} aria-labelledby="dashboard-cashflow">
        <header className={styles.panelHeader}>
          <div>
            <h2 id="dashboard-cashflow">Dòng tiền theo ngày</h2>
            <p>{hasDays ? `${showDay(days[0].date)} – ${showDay(days.at(-1).date)} · VNĐ` : 'VNĐ'}</p>
          </div>
          <div className={styles.periods} role="group" aria-label="Khoảng thời gian">
            {[7, 30].map((days) => (
              <button key={days} type="button" aria-pressed={period === days} onClick={() => onPeriodChange(days)}>{days} ngày</button>
            ))}
          </div>
        </header>
        {report.error && <p role="alert" className={styles.error}>Không thể cập nhật dòng tiền. Bấm Làm mới để thử lại.</p>}
        {hasDays ? <CashflowChart key={period} days={days} /> : (
          <p className={styles.chartPlaceholder} role="status">
            {report.pending ? 'Đang tải biểu đồ…' : 'Chưa có dữ liệu biểu đồ.'}
          </p>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="dashboard-sources">
        <header className={styles.panelHeader}>
          <div>
            <h2 id="dashboard-sources">Nguồn tiền</h2>
            <p>Trong {period} ngày gần đây</p>
          </div>
        </header>
        <ul className={styles.sources}>
          {sources.map(({ key, color, label }) => {
            const amount = days.reduce((sum, day) => sum + day[key], 0);
            const share = total > 0 ? amount / total : 0;
            return (
              <li key={key}>
                <span className={styles.sourceLabel}><i aria-hidden="true" style={{ background: color }} />{label}</span>
                <div className={styles.sourceValue}><strong>{hasDays ? money.format(amount) : '—'}</strong><span>{hasDays ? percent.format(share) : '—'}</span></div>
                <div className={styles.track} aria-hidden="true"><span style={{ background: color, width: `${share * 100}%` }} /></div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};

const InboxPreview = ({ summary }) => {
  const messages = summary.data?.recentMessages ?? [];
  return (
    <section className={styles.panel} aria-labelledby="dashboard-inbox">
      <header className={styles.panelHeader}>
        <h2 id="dashboard-inbox">Tin nhắn gần đây</h2>
        <Link className={styles.textLink} to="/messages">Mở hộp thư <ArrowRight size={15} aria-hidden="true" /></Link>
      </header>
      {messages.length === 0 ? (
        <p className={styles.empty} role="status">
          {summary.pending ? 'Đang tải tin nhắn…' : summary.data ? 'Chưa có tin nhắn liên hệ.' : 'Chưa tải được tin nhắn.'}
        </p>
      ) : (
        <ul className={styles.messageList}>
          {messages.map((message) => {
            const name = message.name?.trim() || 'Khách';
            const receivedAt = new Date(message.createdAt);
            return (
              <li key={message.id}>
                <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]}</span>
                <div className={styles.messageText}><b>{name}</b><p>{message.message}</p></div>
                <div className={styles.messageMeta}>
                  {message.status === 'unread' && <span>Chưa đọc</span>}
                  {Number.isFinite(receivedAt.getTime()) && <time dateTime={receivedAt.toISOString()}>{messageDate.format(receivedAt)}</time>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

const Dashboard = () => {
  const [refresh, setRefresh] = useState(0);
  const [period, setPeriod] = useState(7);
  const summary = useDashboardRequest('/admin/dashboard/summary', refresh);
  const report = useDashboardRequest(`/admin/dashboard/cashflow?days=${period}`, refresh);
  const pending = summary.pending || report.pending;

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <p><CalendarDays size={15} aria-hidden="true" />{fullDate.format(new Date())}</p>
            <h1>Tổng quan</h1>
          </div>
          <div className={styles.headerActions}>
            <button type="button" onClick={() => setRefresh((version) => version + 1)} disabled={pending} className={styles.refresh}>
              <RefreshCw size={16} aria-hidden="true" className={pending ? styles.spinning : undefined} /> Làm mới
            </button>
            <Link className={styles.primary} to="/blog/add"><Plus size={17} aria-hidden="true" /> Viết bài</Link>
          </div>
        </header>
        {summary.error && <p role="alert" className={styles.error}>Không thể cập nhật số liệu tổng quan. Bấm Làm mới để thử lại.</p>}
        <OverviewMetrics summary={summary.data} />
        <Finance report={report} period={period} onPeriodChange={setPeriod} />
        <div className={styles.dashboardGrid}>
          <InboxPreview summary={summary} />
          <section className={styles.panel} aria-labelledby="dashboard-shortcuts">
            <header className={styles.panelHeader}><h2 id="dashboard-shortcuts">Thao tác nhanh</h2></header>
            <nav aria-labelledby="dashboard-shortcuts" className={styles.shortcuts}>
              {shortcuts.map(({ title, to, icon: Icon }) => (
                <Link key={to} to={to}>
                  <span className={styles.iconTile}><Icon size={17} aria-hidden="true" /></span>
                  {title}
                  <ArrowUpRight aria-hidden="true" size={15} className={styles.shortcutArrow} />
                </Link>
              ))}
            </nav>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
