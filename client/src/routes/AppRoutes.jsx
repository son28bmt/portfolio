import React, { lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion'; // eslint-disable-line no-unused-vars
import Home from '../pages/Home';
import Guides from '../pages/Guides';
import GuideDetail from '../pages/GuideDetail';
import Projects from '../pages/Projects';
import ProjectDetail from '../pages/ProjectDetail';
import Blog from '../pages/Blog';
import BlogDetail from '../pages/BlogDetail';
import Contact from '../pages/Contact';
import Playground from '../pages/Playground';
import Donate from '../pages/Donate';
import Terms from '../pages/Terms';
import Privacy from '../pages/Privacy';
import LayoutPostDetail from '../pages/LayoutPostDetail';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Account from '../pages/Account';
import { useAuth } from '../context/AuthContext';
import { catalogPath } from '../pages/storefrontConfig.js';

const Storefront = lazy(() => import('../pages/Storefront.jsx'));

const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3 }}
    className="w-full"
  >
    {children}
  </motion.div>
);

const ProtectedPage = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="py-20 text-center text-white/50">Đang tải dữ liệu tài khoản...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/dang-nhap" replace />;
  }

  return children;
};

const AppRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Home /></PageTransition>} />
        <Route path="/gioi-thieu" element={<Navigate to="/huong-dan" replace />} />
        <Route path="/huong-dan" element={<PageTransition><Guides /></PageTransition>} />
        <Route path="/huong-dan/:slug" element={<PageTransition><GuideDetail /></PageTransition>} />
        <Route path="/du-an" element={<PageTransition><Projects /></PageTransition>} />
        <Route path="/du-an/:id" element={<PageTransition><ProjectDetail /></PageTransition>} />
        <Route path="/blog" element={<PageTransition><Blog /></PageTransition>} />
        <Route path="/blog/:id" element={<PageTransition><BlogDetail /></PageTransition>} />
        <Route path="/bai-viet/:id" element={<PageTransition><LayoutPostDetail /></PageTransition>} />
        <Route path="/lien-he" element={<PageTransition><Contact /></PageTransition>} />
        {['all', 'social', 'cards', 'accounts', 'topup'].map(category => (
          <React.Fragment key={category}>
            <Route path={catalogPath(category)} element={<Suspense fallback={null}><Storefront category={category} /></Suspense>} />
            <Route path={`${catalogPath(category)}/trang/:pageNumber`} element={<Suspense fallback={null}><Storefront category={category} /></Suspense>} />
          </React.Fragment>
        ))}
        <Route path="/cua-hang/danh-muc/:categorySlug" element={<Suspense fallback={null}><Storefront /></Suspense>} />
        <Route path="/cua-hang/danh-muc/:categorySlug/trang/:pageNumber" element={<Suspense fallback={null}><Storefront /></Suspense>} />
        <Route path="/cua-hang/khu/:areaSlug" element={<Suspense fallback={null}><Storefront /></Suspense>} />
        <Route path="/cua-hang/khu/:areaSlug/trang/:pageNumber" element={<Suspense fallback={null}><Storefront /></Suspense>} />
        <Route path="/cua-hang/san-pham/:slug" element={<Suspense fallback={null}><Storefront view="product" /></Suspense>} />
        <Route path="/cua-hang/tra-cuu" element={<Suspense fallback={null}><Storefront view="track" /></Suspense>} />
        <Route path="/dang-nhap" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/dang-ky" element={<PageTransition><Register /></PageTransition>} />
        <Route
          path="/tai-khoan"
          element={
            <PageTransition>
              <ProtectedPage>
                <Account />
              </ProtectedPage>
            </PageTransition>
          }
        />
        <Route path="/donate" element={<PageTransition><Donate /></PageTransition>} />
        <Route path="/dieu-khoan" element={<PageTransition><Terms /></PageTransition>} />
        <Route path="/bao-mat" element={<PageTransition><Privacy /></PageTransition>} />
        <Route path="/playground/*" element={<PageTransition><Playground /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
};

export default AppRoutes;
