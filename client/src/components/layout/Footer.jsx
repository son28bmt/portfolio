import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Mail, MessageSquare, BookOpen, ShoppingBag, Globe, Shield } from 'lucide-react';

const contactEmail = 'quangsonnguyen.dev@gmail.com';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/5 bg-surface pb-4 pt-6 sm:pt-8">
      <div className="site-frame">
        {/* Main Footer Content */}
        <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          
          {/* Column 1: Brand */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-primary uppercase tracking-tighter flex items-center gap-2">
                Nguyễn Quang Sơn
                <Globe className="w-5 h-5 text-secondary animate-pulse" />
              </h2>
              <p className="text-white/40 text-sm mt-4 leading-relaxed max-w-xs">
                Chia sẻ các kiến thức. Giúp bạn tiếp cận công nghệ dễ dàng.
              </p>
            </div>
            <div className="flex gap-4">
              <a 
                href="https://www.facebook.com/Wangsown203" 
                target="_blank" 
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:bg-primary/20 hover:text-primary transition-all duration-300"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a 
                href={`mailto:${contactEmail}`}
                aria-label="Gửi email liên hệ"
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:bg-secondary/20 hover:text-secondary transition-all duration-300"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-white/80">Liên kết nhanh</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/cua-hang" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                  <ShoppingBag className="w-3.5 h-3.5" /> Sản phẩm
                </Link>
              </li>
              <li>
                <Link to="/blog" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                  <BookOpen className="w-3.5 h-3.5" /> Blog
                </Link>
              </li>
              <li>
                <Link to="/huong-dan" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                  <BookOpen className="w-3.5 h-3.5" /> Hướng dẫn
                </Link>
              </li>
              <li>
                <Link to="/playground/chat" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                  <MessageSquare className="w-3.5 h-3.5" /> Hỏi đáp
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Support */}
          <div className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-white/80">Hỗ trợ</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/dieu-khoan" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                   Điều Khoản Sử Dụng
                </Link>
              </li>
              <li>
                <Link to="/lien-he" className="text-white/40 hover:text-white text-sm flex items-center gap-2 transition-colors">
                   Liên Hệ
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-widest text-white/80">Hỗ trợ mua hàng</h3>
            <Link to="/cua-hang/tra-cuu" className="block text-sm text-white/60 hover:text-white">Tra cứu đơn</Link>
            <Link to="/dieu-khoan" className="block text-sm text-white/60 hover:text-white">Giao hàng và hoàn tiền</Link>
          </div>
        </div>

        <address className="flex flex-wrap gap-x-6 gap-y-2 border-t border-white/5 pt-4 text-sm not-italic text-white/60">
          <span>
            Email liên hệ:{' '}
            <a href={`mailto:${contactEmail}`} className="break-all text-white/80 hover:underline">
              {contactEmail}
            </a>
          </span>
          <span>
            SĐT:{' '}
            <a href="tel:+84915582684" className="whitespace-nowrap text-white/80 hover:underline">
              0915 582 684
            </a>
          </span>
        </address>

        {/* Bottom Bar */}
        <div className="flex flex-col items-start justify-between gap-3 pt-4 md:flex-row md:items-center">
          <p className="text-[11px] font-bold text-white/20 uppercase tracking-widest">
            © {currentYear} Nguyễn Quang Sơn. Vibe with AI. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/dieu-khoan" className="text-[11px] font-bold text-white/20 hover:text-white/60 transition-colors uppercase tracking-widest">
              Điều khoản
            </Link>
            <Link to="/bao-mat" className="text-[11px] font-bold text-white/20 hover:text-white/60 transition-colors uppercase tracking-widest">
              Bảo mật
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
