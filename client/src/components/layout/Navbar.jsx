import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion'; // eslint-disable-line no-unused-vars
import { Menu, UserCircle2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { pathname } = useLocation();
  const { account, isAuthenticated, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const navLinks = [
    { name: 'Trang chủ', path: '/' },
    { name: 'Hướng dẫn', path: '/huong-dan' },
    { name: 'Dự án', path: '/du-an' },
    { name: 'Blog', path: '/blog' },
    { name: 'Cửa hàng', path: '/cua-hang' },
    { name: 'Liên hệ', path: '/lien-he' },
    { name: 'Donate', path: '/donate' },
    { name: 'Playground', path: '/playground' },
  ];

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Close menu on route change
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Handle escape key and auto-close when resizing to desktop screen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isLinkActive = (linkPath) => {
    if (linkPath === '/') return pathname === '/';
    if (linkPath === '/playground') {
      return pathname === '/playground' || pathname.startsWith('/playground/');
    }
    return pathname === linkPath || pathname.startsWith(`${linkPath}/`);
  };

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="site-nav glass fixed inset-x-0 top-0 z-50 flex items-center"
      >
        <div className="container mx-auto flex items-center justify-between px-3 sm:px-4 lg:px-6">
          <Link
            to="/"
            className="text-gradient z-50 shrink-0 whitespace-nowrap font-display text-base font-bold sm:text-lg xl:text-xl"
          >
            Nguyen Quang Son
          </Link>

          {/* Desktop Navigation (>= lg: 1024px) */}
          <div className="hidden items-center gap-3 lg:flex xl:gap-6 2xl:gap-8">
            <ul className="flex items-center gap-2 xl:gap-4 2xl:gap-6">
              {navLinks.map((link) => (
                <li key={link.path} className="shrink-0">
                  <Link
                    to={link.path}
                    className={`relative whitespace-nowrap text-xs font-medium transition-colors hover:text-primary xl:text-sm ${
                      isLinkActive(link.path) ? 'text-primary' : 'text-white/70'
                    }`}
                  >
                    {link.name}
                    {isLinkActive(link.path) && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 right-0 -bottom-1 h-0.5 bg-primary"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            {isAuthenticated ? (
              <div className="flex shrink-0 items-center gap-2 xl:gap-3">
                <Link
                  to="/tai-khoan"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 xl:gap-2 xl:px-4 xl:py-2 xl:text-sm"
                >
                  <UserCircle2 className="h-3.5 w-3.5 shrink-0 text-secondary xl:h-4 xl:w-4" />
                  <span className="max-w-[85px] truncate xl:max-w-[130px]">
                    {account?.fullName || account?.username || 'Tài khoản'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap xl:px-4 xl:py-2 xl:text-sm"
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2 xl:gap-3">
                <Link
                  to="/dang-nhap"
                  className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/75 transition-colors hover:bg-white/10 whitespace-nowrap xl:px-4 xl:py-2 xl:text-sm"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/dang-ky"
                  className="shrink-0 rounded-full bg-primary px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary/90 whitespace-nowrap xl:px-4 xl:py-2 xl:text-sm"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Right Controls (< lg) */}
          <div className="z-50 flex items-center gap-2 lg:hidden">
            {isAuthenticated && (
              <Link
                to="/tai-khoan"
                className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10"
                aria-label="Tài khoản"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-secondary" />
                <span className="hidden max-w-[80px] truncate min-[400px]:inline sm:max-w-[120px]">
                  {account?.fullName || account?.username || 'Tài khoản'}
                </span>
              </Link>
            )}

            <button
              className="grid size-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white transition-colors hover:bg-white/10"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Menu Drawer (< lg) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="site-nav-drawer fixed inset-x-0 bottom-0 z-40 overflow-y-auto bg-background/95 backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto flex max-w-md flex-col px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <ul className="grid grid-cols-2 gap-2">
                {navLinks.map((link, i) => (
                  <motion.li
                    key={link.path}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Link
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-white/5 hover:text-primary ${
                        isLinkActive(link.path) ? 'bg-primary/10 text-primary' : 'text-white'
                      }`}
                    >
                      {link.name}
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/tai-khoan"
                      onClick={() => setIsOpen(false)}
                      className="flex min-w-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      <UserCircle2 className="h-5 w-5 text-secondary" />
                      <span className="truncate">
                        {account?.fullName || account?.username || 'Tài khoản'}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        logout();
                      }}
                      className="rounded-xl border border-red-500/20 bg-red-500/10 px-2 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dang-nhap"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-2 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      to="/dang-ky"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center rounded-xl bg-primary px-2 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
                    >
                      Đăng ký
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
