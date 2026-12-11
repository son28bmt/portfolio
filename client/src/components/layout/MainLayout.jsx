import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import FloatingChat from '../common/FloatingChat';

const MainLayout = ({ children }) => {
  const { pathname } = useLocation();
  const isStorefront = pathname === '/cua-hang' || pathname.startsWith('/cua-hang/');

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="site-main flex-grow">
        <div className={`site-frame site-content${isStorefront ? ' storefront-content' : ''}`}>
          {children}
        </div>
      </main>
      <Footer />
      <FloatingChat />
    </div>
  );
};

export default MainLayout;
