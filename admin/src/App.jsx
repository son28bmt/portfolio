import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import GuideList from './pages/Guides/GuideList';
import TopicManager from './pages/Guides/TopicManager';
import QuestionManager from './pages/Guides/QuestionManager';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProjectList from './pages/Projects/ProjectList';
import AddProject from './pages/Projects/AddProject';
import EditProject from './pages/Projects/EditProject';
import BlogList from './pages/Blog/BlogList';
import AutomationBlog from './pages/Blog/AutomationBlog';
import AISettings from './pages/AI/AISettings';
import Messages from './pages/Contact/Messages';
import LiveChat from './pages/LiveChat';
import DonateList from './pages/Donate/DonateList';
import MarketplaceManager from './pages/Marketplace/MarketplaceManager';
import UserManager from './pages/Users/UserManager';
import BankAccounts from './pages/Payment/BankAccounts';
import { Menu } from 'lucide-react';

const GuideEditor = lazy(() => import('./pages/Guides/GuideEditor'));
const AddBlog = lazy(() => import('./pages/Blog/AddBlog'));
const EditBlog = lazy(() => import('./pages/Blog/EditBlog'));
const BlockPostEditor = lazy(() => import('./features/block-post/BlockPostEditor'));
const LayoutPostList = lazy(() => import('./pages/LayoutPosts/LayoutPostList'));
const LayoutPostPreview = lazy(() => import('./pages/LayoutPosts/LayoutPostPreview'));
const EditorFallback = () => <div className="p-6 text-white/70">Đang tải trình soạn thảo…</div>;

// Simple Protected Route Component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('adminToken');
  const { pathname } = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuTrigger = useRef(null);
  const content = useRef(null);

  const closeMenu = () => {
    setIsMobileMenuOpen(false);
    requestAnimationFrame(() => menuTrigger.current?.focus());
  };

  useEffect(() => {
    content.current?.scrollTo({ top: 0 });
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = (event) => { if (event.matches) setIsMobileMenuOpen(false); };
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, [isMobileMenuOpen]);

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="admin-shell">
      {/* Overlay Backdrop cho Mobile */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <Sidebar isOpen={isMobileMenuOpen} onClose={closeMenu} />
      
      <div inert={isMobileMenuOpen || undefined} className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header border-b border-white/5 bg-surface/50 backdrop-blur-md">
           <button 
             ref={menuTrigger}
             type="button"
             aria-label="Mở menu quản trị"
             aria-controls="admin-sidebar"
             aria-expanded={isMobileMenuOpen}
             className="-ml-2 mr-3 grid size-11 place-items-center rounded-lg text-white/70 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
             onClick={() => setIsMobileMenuOpen(true)}
           >
             <Menu className="w-6 h-6" />
           </button>
           <div className="ml-auto flex items-center gap-4">
              <span className="text-xs text-white/40">Admin</span>
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold">A</div>
           </div>
        </header>
        <main ref={content} className={`admin-main ${pathname === '/live-chat' ? 'admin-main-chat' : 'p-4 lg:p-8'}`}>
          {children}
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/guides" element={<ProtectedRoute><GuideList /></ProtectedRoute>} />
      <Route path="/guides/editor/:id?" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><GuideEditor /></Suspense></ProtectedRoute>} />
      <Route path="/guides/topics" element={<ProtectedRoute><TopicManager /></ProtectedRoute>} />
      <Route path="/guides/questions/:id" element={<ProtectedRoute><QuestionManager /></ProtectedRoute>} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/projects" element={<ProtectedRoute><ProjectList /></ProtectedRoute>} />
      <Route path="/projects/add" element={<ProtectedRoute><AddProject /></ProtectedRoute>} />
      <Route path="/projects/edit/:id" element={<ProtectedRoute><EditProject /></ProtectedRoute>} />
      <Route path="/blog" element={<ProtectedRoute><BlogList /></ProtectedRoute>} />
      <Route path="/blog/add" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><AddBlog /></Suspense></ProtectedRoute>} />
      <Route path="/layout-posts/new" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><BlockPostEditor /></Suspense></ProtectedRoute>} />
      <Route path="/layout-posts" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><LayoutPostList /></Suspense></ProtectedRoute>} />
      <Route path="/layout-posts/:id/edit" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><BlockPostEditor /></Suspense></ProtectedRoute>} />
      <Route path="/layout-posts/:id/preview" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><LayoutPostPreview /></Suspense></ProtectedRoute>} />
      <Route path="/blog/edit/:id" element={<ProtectedRoute><Suspense fallback={<EditorFallback />}><EditBlog /></Suspense></ProtectedRoute>} />
      <Route path="/blog/automation" element={<ProtectedRoute><AutomationBlog /></ProtectedRoute>} />
      <Route path="/ai-settings" element={<ProtectedRoute><AISettings /></ProtectedRoute>} />
      <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
      <Route path="/live-chat" element={<ProtectedRoute><LiveChat /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute><UserManager /></ProtectedRoute>} />
      <Route path="/payment/banks" element={<ProtectedRoute><BankAccounts /></ProtectedRoute>} />
      <Route path="/donate" element={<ProtectedRoute><DonateList /></ProtectedRoute>} />
      <Route path="/marketplace" element={<ProtectedRoute><MarketplaceManager /></ProtectedRoute>} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
