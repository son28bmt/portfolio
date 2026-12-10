import React, { useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  FileText,
  LayoutTemplate,
  FolderKanban,
  Gift,
  Headphones,
  LayoutDashboard,
  Landmark,
  LogOut,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  Settings,
  X,
  UsersRound,
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const closeButton = useRef(null);

  useEffect(() => {
    if (isOpen) closeButton.current?.focus();
  }, [isOpen]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/login');
  };

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Headphones, label: 'Hỗ trợ trực tuyến', path: '/live-chat' },
    { icon: FolderKanban, label: 'Dự án', path: '/projects' },
    { icon: FileText, label: 'Blog', path: '/blog' },
    { icon: LayoutTemplate, label: 'Bài viết bố cục', path: '/layout-posts' },
    { icon: FileText, label: 'Hướng dẫn', path: '/guides' },
    { icon: Bot, label: 'Blog tự động', path: '/blog/automation' },
    { icon: MessageSquare, label: 'Tin nhắn', path: '/messages' },
    { icon: UsersRound, label: 'Người dùng', path: '/users' },
    { icon: Landmark, label: 'Ngân hàng', path: '/payment/banks' },
    { icon: Gift, label: 'Donate', path: '/donate' },
    { icon: ShoppingBag, label: 'Chợ số', path: '/marketplace' },
    { icon: Settings, label: 'Cấu hình AI', path: '/ai-settings' },
  ];

  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] shrink-0 flex-col border-r border-white/5 bg-surface p-4 transition-transform motion-reduce:transition-none lg:static lg:visible lg:max-w-none lg:translate-x-0 lg:p-6 lg:shadow-none
      ${isOpen ? 'visible translate-x-0 shadow-2xl' : 'invisible -translate-x-full'}`}
      onKeyDown={(event) => { if (isOpen && event.key === 'Escape') onClose(); }}
    >
      <button
        ref={closeButton}
        type="button"
        aria-label="Đóng menu quản trị"
        onClick={onClose}
        className="absolute right-3 top-3 grid size-11 place-items-center rounded-lg text-white/60 hover:bg-white/5 hover:text-white lg:hidden"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="mb-5 mt-2 flex shrink-0 items-center gap-3 px-2 lg:mb-8 lg:mt-0">
        <Sparkles className="h-6 w-6 text-primary" />
        <span className="text-lg font-bold">Admin Panel</span>
      </div>

      <nav aria-label="Điều hướng quản trị" className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => onClose?.()}
            className={({ isActive }) => `
              flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors
              ${
                isActive
                  ? 'border border-primary/20 bg-primary/10 text-primary'
                  : 'text-white/40 hover:bg-white/5 hover:text-white'
              }
            `}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        className="mt-2 flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-400/10"
      >
        <LogOut className="h-5 w-5" />
        Đăng xuất
      </button>
    </aside>
  );
};

export default Sidebar;
