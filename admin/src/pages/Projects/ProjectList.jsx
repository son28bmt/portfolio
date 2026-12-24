import React, { useEffect, useState } from 'react';
import { toast } from '../../../../shared/notifications/toast.js';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  FolderKanban, 
  Plus, 
  Search, 
  Edit,
  Trash2, 
  ExternalLink,
  Download,
  Smartphone
} from 'lucide-react';

const parseJsonArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean);
  }

  let current = value;
  for (let i = 0; i < 3; i += 1) {
    if (typeof current !== 'string') break;
    const text = current.trim();
    if (!text) return [];
    if (!['[', '{', '"'].includes(text[0])) break;
    try {
      current = JSON.parse(text);
    } catch {
      break;
    }
  }

  if (Array.isArray(current)) {
    return current.map((item) => String(item || '').trim()).filter(Boolean);
  }

  if (typeof current === 'string' && current.trim()) {
    return current.split(',').map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

const ProjectList = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchProjects(page);
  }, [page]);

  const fetchProjects = async (pageNum = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects', { params: { page: pageNum, limit: 10 } });
      const items = Array.isArray(data.items) ? data.items : [];
      setProjects(items);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error('Lỗi khi tải dự án:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc muốn xóa dự án này?')) {
      const notice = toast.loading('Đang xóa dự án…');
      try {
        await api.delete(`/projects/${id}`);
        notice.success('Đã xóa dự án.');
        // If current page is now empty and not page 1, go back one page
        if (projects.length === 1 && page > 1) {
          setPage(page - 1);
        } else {
          fetchProjects(page);
        }
      } catch (err) {
        notice.error('Không thể xóa dự án: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <FolderKanban className="text-primary" /> Dự án
          </h1>
          <p className="text-white/40">Quản lý các sản phẩm và công cụ của bạn.</p>
        </div>
        <Link 
          to="/projects/add" 
          className="px-6 py-3 bg-primary text-white rounded-2xl font-bold flex items-center gap-2 hover:scale-[1.02] transition-all glow"
        >
          <Plus className="w-5 h-5" /> Thêm dự án mới
        </Link>
      </div>

      {/* Table Area */}
      <div className="glass rounded-[32px] overflow-hidden">
        <div className="p-6 border-b border-white/5 bg-white/5 flex items-center gap-4">
          <div className="relative flex-grow max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
            <input 
              type="text" 
              placeholder="Tìm kiếm dự án..." 
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-12 pr-4 text-sm focus:outline-none focus:border-primary transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table role="table" className="admin-records w-full text-left border-collapse">
            <thead role="rowgroup">
              <tr role="row" className="bg-white/5 text-[10px] uppercase tracking-widest text-white/40 font-bold border-b border-white/5">
                <th role="columnheader" scope="col" className="px-8 py-4">Tên dự án</th>
                <th role="columnheader" scope="col" className="px-8 py-4">Danh mục</th>
                <th role="columnheader" scope="col" className="px-8 py-4">Lượt tải</th>
                <th role="columnheader" scope="col" className="px-8 py-4">Công nghệ</th>
                <th role="columnheader" scope="col" className="px-8 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-white/5">
              {loading ? (
                <tr role="row"><td role="cell" colSpan="5" className="px-8 py-20 text-center text-white/20">Đang tải dữ liệu...</td></tr>
              ) : projects.length > 0 ? projects.map((project) => {
                const techList = parseJsonArray(project.tech);
                const galleryImages = parseJsonArray(project.images);
                const coverImage = project.image || galleryImages[0];
                
                const apkCount = project.apkDownloadCount || 0;
                const iosCount = project.iosDownloadCount || 0;
                const fileCount = project.fileDownloadCount || 0;
                const totalCount = apkCount + iosCount + fileCount;
                const hasDownload = project.apkUrl || project.iosUrl || project.fileUrl;

                return (
                <tr role="row" key={project.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td role="cell" data-label="Tên dự án" data-mobile-wide="" className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 overflow-hidden shrink-0">
                        {coverImage ? (
                          <img src={coverImage} alt={project.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/10 text-xs">IMG</div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-sm tracking-tight">{project.title}</p>
                        {project.isFeatured && <span className="text-xs font-semibold text-primary">Nổi bật</span>}
                        <div className="flex gap-2 mt-1">
                          {project.github && <a href={project.github} target="_blank" className="text-white/20 hover:text-primary transition-colors"><ExternalLink className="w-3 h-3" /></a>}
                        </div>
                        <p className="text-[10px] text-white/30 mt-1">{galleryImages.length} ảnh dự án</p>
                      </div>
                    </div>
                  </td>
                  <td role="cell" data-label="Danh mục" className="px-8 py-6">
                    <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-bold uppercase text-white/60">
                      {project.category}
                    </span>
                  </td>
                  <td role="cell" data-label="Lượt tải" className="px-8 py-6">
                    {hasDownload ? (
                      <div className="flex flex-col gap-1">
                        {project.apkUrl && (
                          <div className="flex items-center gap-1.5 text-[10px] text-white/60">
                             <Smartphone className="w-3 h-3 text-primary" />
                             <span className="font-medium">APK:</span>
                             <span className="font-bold text-white">{apkCount}</span>
                          </div>
                        )}
                        {project.iosUrl && (
                          <div className="flex items-center gap-1.5 text-[10px] text-white/60">
                             <Smartphone className="w-3 h-3 text-secondary" />
                             <span className="font-medium">iOS:</span>
                             <span className="font-bold text-white">{iosCount}</span>
                          </div>
                        )}
                        {project.fileUrl && (
                          <div className="flex items-center gap-1.5 text-[10px] text-white/60">
                             <Download className="w-3 h-3 text-emerald-400" />
                             <span className="font-medium">File:</span>
                             <span className="font-bold text-white">{fileCount}</span>
                          </div>
                        )}
                        <div className="mt-1 pt-1 border-t border-white/5 flex items-center gap-1.5 text-[10px] text-white/40">
                           <Download className="w-3 h-3" />
                           <span className="uppercase font-black text-[8px] tracking-widest">Total: {totalCount}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[10px] text-white/10 uppercase font-bold">—</span>
                    )}
                  </td>
                  <td role="cell" data-label="Công nghệ" className="px-8 py-6">
                    <div className="flex gap-1 flex-wrap">
                      {techList.slice(0, 3).map((t, i) => (
                        <span key={i} className="text-[10px] text-primary bg-primary/10 px-2 py-0.5 rounded-md font-bold">
                          {t}
                        </span>
                      ))}
                      {techList.length > 3 && (
                        <span className="text-[10px] text-white/20">+{techList.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td role="cell" data-label="Thao tác" data-mobile-wide="" className="px-8 py-6 text-right">
                    <div className="admin-record-actions flex items-center justify-end gap-2 transition-opacity">
                      <Link to={`/projects/edit/${project.id}`} className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-all">
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button 
                        onClick={() => handleDelete(project.id)}
                        className="p-2 hover:bg-red-500/10 rounded-lg text-white/40 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              }) : (
                <tr role="row"><td role="cell" colSpan="5" className="px-8 py-20 text-center text-white/20">Chưa có dự án nào</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-6 bg-white/5 border-t border-white/5 flex items-center justify-between">
            <span className="text-xs text-white/40 font-medium">Trang {page} / {totalPages}</span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 disabled:opacity-30 transition-all"
              >
                Trước
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 disabled:opacity-30 transition-all"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectList;
