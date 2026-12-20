import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion'; // eslint-disable-line no-unused-vars
import { ArrowLeft, Layers, Smartphone, ExternalLink, Download, Globe, Cpu, ChevronRight, Maximize2, X } from 'lucide-react';
import api from '../services/api';

const parseFileNameFromUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  try {
    const urlObj = new URL(url);
    const downloadName = urlObj.searchParams.get('downloadName');
    if (downloadName) return decodeURIComponent(downloadName);
    const pathname = urlObj.pathname;
    const name = pathname.split('/').pop();
    return decodeURIComponent(name || '');
  } catch {
    const name = url.split('?')[0].split('/').pop();
    return name || url;
  }
};

const getFileExtension = (filename) => {
  if (!filename) return '';
  const parts = filename.split('.');
  if (parts.length > 1) return parts.pop().toUpperCase();
  return '';
};

// Reusable Section Header to replace manual characters like ━━━━
const SectionHeader = ({ title, icon: Icon, color = "primary" }) => (
  <div className="flex items-center gap-4 mb-10 overflow-hidden">
    <div className={`flex-none p-2 rounded-lg bg-${color}/10 text-${color}`}>
      {Icon && <Icon className="w-4 h-4" />}
    </div>
    <h3 className="flex-none text-[10px] sm:text-xs font-black uppercase tracking-[0.4em] text-[#dee5ff]">
      {title}
    </h3>
    <div className="flex-grow h-[1px] bg-gradient-to-r from-white/10 to-transparent ml-4" />
  </div>
);

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Scroll Progress Logic
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const { data } = await api.get(`/projects/${id}`);
        setProject(data);
      } catch (err) {
        console.error('Lỗi khi tải dự án:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProject();
  }, [id]);

  const siteUrl = 'https://nguyenquangson.id.vn';
  const pageTitle = project ? `${project.title} | Dự án Nguyễn Quang Sơn` : 'Đang tải dự án...';
  const pageDesc = project ? (project.description || project.title) : 'Chi tiết dự án phần mềm của Nguyễn Quang Sơn.';
  const seoTitle = project?.seoTitle || pageTitle;
  const seoDescription = project?.seoDescription || pageDesc;
  const seoCanonicalUrl = project?.canonicalUrl || `${siteUrl}/du-an/${project?.slug || id}`;
  const socialImage = project?.ogImage || project?.image;
  const projectSchema = project ? {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: project.title,
    description: seoDescription,
    url: seoCanonicalUrl,
    ...(socialImage ? { image: socialImage } : {}),
    applicationCategory: project.category || 'SoftwareApplication',
    operatingSystem: project.category === 'Mobile' ? 'Android, iOS' : 'Web',
    author: { '@type': 'Person', name: 'Nguyễn Quang Sơn', url: siteUrl },
  } : null;

  if (loading) {
    return (
      <div className="flex min-h-[38dvh] items-center justify-center">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="w-16 h-16 border-t-4 border-primary rounded-full" 
        />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-[38dvh] flex-col items-center justify-center p-4 text-center">
        <h2 className="text-4xl font-black mb-6 text-white">Không tìm thấy dự án</h2>
        <Link to="/du-an" className="px-10 py-4 bg-primary text-white rounded-2xl font-black hover:scale-105 transition-transform shadow-2xl shadow-primary/20">
          QUAY LẠI DỰ ÁN
        </Link>
      </div>
    );
  }

  // Helper to clean up the description if it contains manually added horizontal bars
  const cleanDescription = (text) => {
    if (!text) return '';
    return text.replace(/[━─]{3,}/g, '').trim();
  };

  return (
    <div className="site-page site-balanced site-balanced-wide overflow-x-clip text-[#dee5ff] selection:bg-primary/30">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={seoCanonicalUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:url" content={seoCanonicalUrl} />
        <meta property="og:type" content="article" />
        {socialImage && <meta property="og:image" content={socialImage} />}
        {projectSchema && <script type="application/ld+json">{JSON.stringify(projectSchema)}</script>}
      </Helmet>

      {/* Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-secondary z-[60] origin-left"
        style={{ scaleX }}
      />

      {/* Navigation */}
      <nav aria-label="Điều hướng dự án" className="mb-3 border-b border-white/10 pb-2">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/du-an"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#a3aac4] hover:text-white"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Quay lại dự án
          </Link>
          
          <div className="flex items-center gap-2">
            {project.demo && (
              <a href={project.demo} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:text-white">
                Xem demo
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pb-[var(--site-section-gap)]">
        <div>
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-8">
            
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="lg:col-span-7"
            >
              <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-primary">
                <Layers className="w-3 h-3" />
                <span>{project.category || 'CASE STUDY'}</span>
              </div>
              <h1 className="site-hero-title mb-3 break-words font-extrabold tracking-tight">
                {project.title}
              </h1>
              <div className="mb-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-[#a3aac4] sm:text-base">
                {cleanDescription(project.description)}
              </div>

              <div className="flex flex-wrap gap-2">
                {project.demo && (
                  <a
                    href={project.demo}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary/90"
                  >
                    <span>KHÁM PHÁ NGAY</span>
                    <Globe className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  </a>
                )}
                
                <div className="flex min-w-0 flex-wrap gap-2">
                  {project.apkUrl && (
                    <a 
                      href={`${import.meta.env.VITE_API_BASE_URL || 'https://api.nguyenquangson.id.vn/api'}/projects/${project.id}/download/apk`}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10"
                      title="Download Android"
                    >
                      <Smartphone className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform" />
                      <span>Tải Xuống APK</span>
                    </a>
                  )}
                  {project.iosUrl && (
                    <a
                      href={`${import.meta.env.VITE_API_BASE_URL || 'https://api.nguyenquangson.id.vn/api'}/projects/${project.id}/download/ios`}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10"
                      title="Download iOS"
                    >
                      <Download className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform text-secondary" />
                      <span>Tải Xuống iOS</span>
                    </a>
                  )}
                  {project.fileUrl && (
                    <a
                      href={`${import.meta.env.VITE_API_BASE_URL || 'https://api.nguyenquangson.id.vn/api'}/projects/${project.id}/download/file`}
                      className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-white hover:bg-emerald-500/20"
                      title={`Tải file ${parseFileNameFromUrl(project.fileUrl)}`}
                    >
                      <div className="px-2 py-1 bg-emerald-500/20 text-emerald-400 font-black text-[10px] sm:text-xs rounded-lg uppercase tracking-wider shrink-0">
                        {getFileExtension(parseFileNameFromUrl(project.fileUrl)) || 'FILE'}
                      </div>
                      <div className="text-left min-w-0">
                        <div className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider">File đính kèm</div>
                        <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[160px] sm:max-w-[220px]">
                          {parseFileNameFromUrl(project.fileUrl)}
                        </div>
                      </div>
                      <Download className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform ml-auto shrink-0" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>

            {project.image && <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.3 }}
              className="lg:col-span-5 relative"
            >
              <button
                type="button"
                aria-label="Phóng to ảnh dự án"
                onClick={() => setSelectedImage(project.image)}
                className="group relative grid h-[clamp(10rem,42vh,23rem)] w-full cursor-zoom-in place-items-center overflow-hidden rounded-xl border border-white/10 bg-surface"
              >
                <img
                  src={project.image}
                  alt={project.title}
                  className="h-full max-h-full w-full object-contain transition-transform group-hover:scale-105"
                />
                <span className="absolute bottom-2 right-2 rounded-md border border-white/15 bg-black/75 p-2">
                  <Maximize2 aria-hidden="true" className="size-4" />
                </span>
              </button>
            </motion.div>}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="relative pb-[var(--site-section-gap)]">
        <div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8">
            
            {/* Sidebar */}
            <aside className="lg:col-span-3">
              <div className="site-sticky sticky">
                <SectionHeader title="Stack Công Nghệ" icon={Cpu} />
                <div className="flex flex-wrap lg:flex-col gap-2 sm:gap-3">
                  {project.tech && project.tech.length > 0 ? project.tech.map((t, i) => (
                    <motion.div
                      key={t}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      className="px-4 sm:px-6 py-3 sm:py-4 bg-[#141f38]/50 backdrop-blur-md border border-white/5 rounded-2xl text-[10px] sm:text-[11px] font-black tracking-widest text-[#a3aac4] hover:text-white hover:border-primary/40 transition-all group flex items-center justify-between"
                    >
                      <span className="uppercase">{t}</span>
                      <ChevronRight className="w-3 h-3 text-primary opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                    </motion.div>
                  )) : (
                    <div className="text-xs text-[#a3aac4] italic">Đang cập nhật kỹ thuật...</div>
                  )}
                </div>
              </div>
            </aside>

            {/* Gallery */}
            <div className="space-y-[var(--site-section-gap)] lg:col-span-9">
              
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
              >
                <SectionHeader title="Bộ sưu tập dự án" icon={Layers} color="secondary" />
                {project.images && project.images.length > 1 ? (
                  <div className={`grid grid-cols-2 ${project.category?.toLowerCase() === 'mobile app' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4 sm:gap-10`}>
                    {project.images.slice(1).map((img, idx) => (
                      <motion.div
                        key={idx}
                        whileHover={{ y: -10, scale: 1.02 }}
                        onClick={() => setSelectedImage(img)}
                        className={`group relative cursor-zoom-in rounded-[2rem] sm:rounded-[3rem] overflow-hidden border border-white/10 bg-[#0f1930] ${project.category?.toLowerCase() === 'mobile app' ? 'aspect-[9/16]' : 'aspect-video'} shadow-2xl`}
                      >
                        <img
                          src={img}
                          alt={`${project.title} screenshot ${idx + 1}`}
                          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-all duration-700"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#060e20] to-transparent opacity-0 group-hover:opacity-80 transition-opacity" />
                        <div className="absolute bottom-4 sm:bottom-8 left-4 sm:left-8 opacity-0 group-hover:opacity-100 transition-all translate-y-4 group-hover:translate-y-0 text-[8px] sm:text-[10px] font-black uppercase tracking-widest text-white flex items-center gap-2">
                          <Maximize2 className="w-3 h-3" />
                          <span>Xem ảnh</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="glass rounded-[2rem] sm:rounded-[3rem] p-12 sm:p-20 text-center border border-white/5 italic text-[#a3aac4] text-xs sm:text-sm">
                    Chưa có thêm hình ảnh mô tả cho dự án này.
                  </div>
                )}
              </motion.div>

              {/* CTA Footer */}
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative glass rounded-[2.5rem] sm:rounded-[4rem] p-10 sm:p-16 md:p-24 border border-white/10 text-center overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 -z-10" />
                <h2 className="text-2xl sm:text-4xl md:text-6xl font-black mb-6 sm:mb-8 tracking-tighter">Bạn thích sản phẩm này chứ?</h2>
                <p className="text-[#a3aac4] mb-8 sm:mb-12 max-w-xl mx-auto leading-relaxed text-xs sm:text-base">
                  Hãy kết nối với tôi để thảo luận về các dự án tương tự hoặc đặt hàng thiết kế riêng cho ứng dụng của bạn.
                </p>
                <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
                  <Link
                    to="/lien-he"
                    className="w-full sm:w-auto px-10 sm:px-12 py-4 sm:py-5 bg-white text-black rounded-2xl font-black text-xs hover:bg-primary hover:text-white transition-all shadow-xl"
                  >
                    LIÊN HỆ HỢP TÁC
                  </Link>
                  {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full sm:w-auto px-10 sm:px-12 py-4 sm:py-5 bg-white/5 border border-white/20 text-white rounded-2xl font-black text-xs hover:bg-white/10 transition-all flex items-center justify-center gap-3"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>SOURCE CODE</span>
                    </a>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox / Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[100] bg-[#060e20]/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-10 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative max-w-5xl max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedImage}
                alt="Project detail"
                className="rounded-2xl sm:rounded-[2rem] shadow-2xl border border-white/10 object-contain max-h-[85vh]"
              />
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute -top-4 -right-4 sm:-top-6 sm:-right-6 p-3 sm:p-4 bg-white text-black rounded-full hover:bg-primary hover:text-white transition-all shadow-2xl"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-16 sm:h-24" />
      
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 640px) {
          h1 { word-wrap: break-word; }
        }
      `}} />
    </div>
  );
};

export default ProjectDetail;
