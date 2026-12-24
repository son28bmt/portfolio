import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  ArrowRight,
  ExternalLink,
  Github,
  Calendar,
  Clock,
} from 'lucide-react';

const parseArrayField = (value) => {
  if (Array.isArray(value)) return value.map((i) => String(i || '').trim()).filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((i) => String(i || '').trim()).filter(Boolean);
    } catch {
      if (value.includes(',')) return value.split(',').map((i) => i.trim()).filter(Boolean);
      return [value.trim()];
    }
  }
  return [];
};

const normalizeProject = (project) => {
  const tech = parseArrayField(project.tech);
  const images = parseArrayField(project.images);
  const coverImage = (typeof project.image === 'string' ? project.image.trim() : '') || images[0] || '';
  return {
    ...project,
    tech,
    image: coverImage || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=1200&auto=format&fit=crop',
  };
};

const Home = () => {
  const [featuredProjects, setFeaturedProjects] = useState([]);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingBlogs, setLoadingBlogs] = useState(true);
  // Fetch Featured Projects & Blogs
  useEffect(() => {
    const fetchData = async () => {
      // Projects
      try {
        const { data } = await api.get('/projects', { params: { featured: true, limit: 4 } });
        const items = Array.isArray(data.items) ? data.items : [];
        setFeaturedProjects(items.filter((project) => project.isFeatured).map(normalizeProject));
      } catch (err) {
        console.error('Lỗi khi tải dự án tiêu biểu:', err);
      } finally {
        setLoadingProjects(false);
      }

      // Blogs
      try {
        const { data } = await api.get('/blog', { params: { limit: 3 } });
        const items = Array.isArray(data.items) ? data.items : [];
        setRecentBlogs(items);
      } catch (err) {
        console.error('Lỗi khi tải blog mới nhất:', err);
      } finally {
        setLoadingBlogs(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="site-page relative overflow-hidden">
      {/* Background Lights */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-25 pointer-events-none">
        <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-primary/30 rounded-full blur-[140px]" />
        <div className="absolute top-40 right-1/4 w-[450px] h-[450px] bg-secondary/30 rounded-full blur-[140px]" />
      </div>

      <div className="site-balanced">
        <section className="mb-[var(--site-section-gap)] flex flex-col items-center text-center">
          <h1 className="site-hero-title mb-3 font-extrabold tracking-tight">
            Nguyễn Quang Sơn
          </h1>
          <p className="text-gradient mb-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Vibe code, biến ý tưởng thành đồ thật
          </p>
          <p className="mb-5 max-w-2xl text-base leading-relaxed text-white/70">
            Một góc cho những ai thích mày mò công nghệ, thử AI và chia sẻ những gì mình học được khi làm dự án.
          </p>
          <nav aria-label="Khám phá cộng đồng" className="flex flex-wrap justify-center gap-2">
            <Link
              to="/huong-dan"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              Xem hướng dẫn
            </Link>
            <Link
              to="/playground"
              className="inline-flex min-h-11 items-center rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Thử công cụ AI
            </Link>
            <Link
              to="/du-an"
              className="inline-flex min-h-11 items-center rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Khám phá dự án
            </Link>
          </nav>
        </section>

        {/* Featured projects */}
        <section className="mb-[var(--site-section-gap)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-3">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Dự án nổi bật</h2>
            <Link
              to="/du-an"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors group"
            >
              Xem tất cả dự án
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loadingProjects ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="glass h-52 animate-pulse rounded-xl bg-white/5" />
              ))}
            </div>
          ) : featuredProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProjects.map((project, idx) => (
                <motion.div
                  key={project.id || idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  className="glass rounded-2xl overflow-hidden border border-white/10 hover:border-primary/50 transition-all duration-300 flex flex-col group"
                >
                  <div className="relative h-28 overflow-hidden bg-surface-2 sm:h-32">
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                    <div className="absolute left-2 top-2 flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/60 backdrop-blur-md border border-white/10 text-primary">
                        {project.category || 'Featured Project'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h3 className="mb-1 line-clamp-2 break-words text-base font-bold text-white group-hover:text-primary">
                        {project.title}
                      </h3>
                      <p className="mb-2 line-clamp-2 break-words text-sm text-white/60">
                        {project.description || 'Dự án được xây dựng với công nghệ hiện đại, tối ưu trải nghiệm và hiệu năng cao.'}
                      </p>

                      {/* Tech Badges */}
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {project.tech?.slice(0, 2).map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2.5 py-1 text-xs font-medium bg-white/5 border border-white/10 rounded-md text-white/80"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Project Links */}
                    <div className="flex items-center justify-between border-t border-white/5 pt-2">
                      <Link
                        to={`/du-an/${project.slug || project.id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                      >
                        Chi tiết dự án <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      <div className="flex items-center gap-3">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                            title="Mã nguồn GitHub"
                          >
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {project.demoUrl && (
                          <a
                            href={project.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                            title="Xem Trực Tiếp"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-white/50 glass rounded-2xl">
              Đang cập nhật các dự án tiêu biểu...
            </div>
          )}
        </section>

        {/* Latest posts */}
        <section className="mb-[var(--site-page-gap)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-3">
            <h2 className="text-2xl font-bold text-white sm:text-4xl">Bài viết mới nhất</h2>
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors group"
            >
              Xem tất cả bài viết
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loadingBlogs ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="glass rounded-2xl p-6 h-64 animate-pulse bg-white/5" />
              ))}
            </div>
          ) : recentBlogs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentBlogs.map((post, idx) => (
                <motion.div
                  key={post.id || idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="glass rounded-2xl overflow-hidden border border-white/10 hover:border-secondary/40 transition-all flex flex-col justify-between group"
                >
                  <div className="p-6">
                    <div className="flex items-center gap-4 text-xs text-white/50 mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(post.createdAt || Date.now()).toLocaleDateString('vi-VN')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {post.readTime || '5 min'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-2 group-hover:text-secondary transition-colors">
                      {post.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/60 line-clamp-3 mb-4">
                      {post.excerpt || 'Đọc bài viết chi tiết để tìm hiểu thêm kinh nghiệm và kiến thức lập trình hữu ích...'}
                    </p>
                  </div>

                  <div className="px-6 pb-6 pt-0">
                    <Link
                      to={`/blog/${post.slug || post.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary hover:underline"
                    >
                      Đọc tiếp <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-white/50 glass rounded-2xl">
              Chưa có bài viết mới...
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Home;

