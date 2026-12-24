import React, { useEffect, useRef, useState } from 'react';
import { toast } from '../../../../shared/notifications/toast.js';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import { uploadToCloudflareR2 } from '../../services/uploadService';
import ProjectOgImageField from './ProjectOgImageField';
import { ArrowLeft, Save, Image as ImageIcon, Github, Globe, Upload, X, Download } from 'lucide-react';

const toArray = (value) => {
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
    if (text.includes(',')) {
      return text.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return [text];
  }

  return [];
};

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

const EditProject = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const apkInputRef = useRef(null);
  const iosInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingOgImage, setUploadingOgImage] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingApk, setUploadingApk] = useState(false);
  const [uploadingIos, setUploadingIos] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    isFeatured: false,
    seoTitle: '',
    seoDescription: '',
    ogImage: '',
    canonicalUrl: '',
    category: 'Web',
    tech: '',
    github: '',
    demo: '',
    image: '',
    images: [],
    apkUrl: '',
    iosUrl: '',
    fileUrl: '',
    apkDownloadCount: 0,
    iosDownloadCount: 0,
    fileDownloadCount: 0,
  });

  useEffect(() => {
    const fetchProject = async () => {
      try {
        const { data } = await api.get(`/projects/${id}`);

        const techArray = toArray(data?.tech);
        const imageArray = toArray(data?.images);
        const cover = (data?.image || imageArray[0] || '').trim();
        const mergedImages = [...new Set([cover, ...imageArray].filter(Boolean))];

        setFormData({
          title: data?.title || '',
          description: data?.description || '',
          isFeatured: data?.isFeatured === true,
          seoTitle: data?.seoTitle || '',
          seoDescription: data?.seoDescription || '',
          ogImage: data?.ogImage || '',
          canonicalUrl: data?.canonicalUrl || '',
          category: data?.category || 'Web',
          tech: techArray.join(', '),
          github: data?.github || '',
          demo: data?.demo || '',
          image: cover,
          images: mergedImages,
          apkUrl: data?.apkUrl || '',
          iosUrl: data?.iosUrl || '',
          fileUrl: data?.fileUrl || '',
          apkDownloadCount: data?.apkDownloadCount || 0,
          iosDownloadCount: data?.iosDownloadCount || 0,
          fileDownloadCount: data?.fileDownloadCount || 0,
        });
      } catch (err) {
        toast.error('Lỗi khi tải dự án: ' + (err.response?.data?.message || err.message));
        navigate('/projects');
      } finally {
        setFetching(false);
      }
    };

    fetchProject();
  }, [id, navigate]);

  const handleCoverUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    const notice = toast.loading('Đang tải ảnh đại diện…');
    try {
      const [url] = await uploadToCloudflareR2([file], 'projects/cover');
      if (!url) throw new Error('Không nhận được URL ảnh đại diện.');
      setFormData((prev) => {
        const mergedImages = [...new Set([url, ...(prev.images || [])])];
        return { ...prev, image: url, images: mergedImages };
      });
      notice.success('Đã tải ảnh đại diện.');
    } catch (err) {
      notice.error('Tải ảnh đại diện thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploadingCover(false);
      event.target.value = '';
    }
  };

  const handleGalleryUpload = async (event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploadingGallery(true);
    const notice = toast.loading('Đang tải bộ ảnh dự án…');
    try {
      const urls = await uploadToCloudflareR2(files, 'projects/gallery');
      if (urls.length === 0) throw new Error('Không nhận được URL bộ ảnh.');
      setFormData((prev) => {
        const mergedImages = [...new Set([...(prev.images || []), ...urls])];
        const coverImage = prev.image || mergedImages[0] || '';
        return { ...prev, images: mergedImages, image: coverImage };
      });
      notice.success('Đã tải bộ ảnh dự án.');
    } catch (err) {
      notice.error('Tải bộ ảnh dự án thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploadingGallery(false);
      event.target.value = '';
    }
  };

  const handleAppUpload = async (event, type) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (type === 'apk') setUploadingApk(true);
    else if (type === 'ios') setUploadingIos(true);
    else setUploadingFile(true);

    const notice = toast.loading('Đang tải tệp dự án…');
    try {
      const folder = type === 'apk' ? 'projects/apps/android' : type === 'ios' ? 'projects/apps/ios' : 'projects/files';
      const [url] = await uploadToCloudflareR2([file], folder);
      if (!url) throw new Error('Không nhận được URL tệp.');
      setFormData(prev => ({ ...prev, [`${type}Url`]: url }));
      notice.success('Đã tải tệp dự án.');
    } catch (err) {
      notice.error(`Tải file ${type.toUpperCase()} thất bại: ` + (err.response?.data?.message || err.message));
    } finally {
      if (type === 'apk') setUploadingApk(false);
      else if (type === 'ios') setUploadingIos(false);
      else setUploadingFile(false);
      event.target.value = '';
    }
  };

  const removeImage = (url) => {
    setFormData((prev) => {
      const nextImages = (prev.images || []).filter((item) => item !== url);
      const nextCover = prev.image === url ? (nextImages[0] || '') : prev.image;
      return { ...prev, images: nextImages, image: nextCover };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploadingOgImage) return;
    setSaving(true);

    const notice = toast.loading('Đang lưu dự án…');
    try {
      const techArray = formData.tech.split(',').map((t) => t.trim()).filter(Boolean);
      const galleryImages = Array.isArray(formData.images) ? formData.images.filter(Boolean) : [];
      const coverImage = (formData.image || galleryImages[0] || '').trim();
      const mergedImages = [...new Set([coverImage, ...galleryImages].filter(Boolean))];

      await api.put(`/projects/${id}`, {
        ...formData,
        tech: techArray,
        image: coverImage,
        images: mergedImages,
      });

      notice.success('Đã lưu dự án.');
      navigate('/projects');
    } catch (err) {
      notice.error('Lỗi khi cập nhật dự án: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const categories = ['Web', 'Tool', 'Mobile', 'AI', 'UI/UX'];

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/projects')}
          className="p-3 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold">Chỉnh sửa dự án</h1>
          <p className="text-white/40">Cập nhật thông tin chi tiết cho dự án của bạn.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 pb-20">
        <div className="glass p-8 rounded-[32px] space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Tên dự án</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all"
                placeholder="Ví dụ: AI Subtitle Gen"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Danh mục</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="admin-select"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-surface">{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase ml-1">Mô tả</label>
            <textarea
              rows="4"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all resize-none"
              placeholder="Mô tả tóm tắt về dự án..."
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase ml-1">Công nghệ (cách nhau bởi dấu phẩy)</label>
            <input
              type="text"
              value={formData.tech}
              onChange={(e) => setFormData({ ...formData, tech: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all"
              placeholder="React, NodeJS, PostgreSQL..."
              required
            />
          </div>
          <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
            <input
              type="checkbox"
              checked={formData.isFeatured}
              onChange={(event) => {
                const isFeatured = event.target.checked;
                setFormData((prev) => ({ ...prev, isFeatured }));
              }}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span className="text-sm">
              <span className="block font-semibold">Hiện ở mục Dự án nổi bật</span>
              <span className="text-white/60">Trang chủ hiển thị tối đa 4 dự án được chọn, ưu tiên dự án mới nhất.</span>
            </span>
          </label>
        </div>

        <div className="glass p-8 rounded-[32px] space-y-5">
          <div>
            <h3 className="font-bold">SEO cho Google</h3>
            <p className="text-xs text-white/40 mt-1">Dùng cho tiêu đề, mô tả và ảnh khi Google hoặc mạng xã hội đọc trang dự án.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Meta title</label>
              <input type="text" maxLength="255" value={formData.seoTitle} onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all" placeholder="Expenshot – Ghi chi tiêu bằng ảnh" />
              <p className="text-[11px] text-white/35 text-right">{formData.seoTitle.length}/255</p>
            </div>
            <ProjectOgImageField
              value={formData.ogImage}
              onChange={(ogImage) => setFormData((prev) => ({ ...prev, ogImage }))}
              uploading={uploadingOgImage}
              setUploading={setUploadingOgImage}
              disabled={saving}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase ml-1">Meta description</label>
            <textarea rows="3" maxLength="500" value={formData.seoDescription} onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all resize-none" placeholder="Expenshot giúp ghi lại khoản chi tiêu nhanh chóng bằng cách chụp ảnh hóa đơn..." />
            <p className="text-[11px] text-white/35 text-right">{formData.seoDescription.length}/500</p>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase ml-1">Canonical URL (tùy chọn)</label>
            <input type="url" value={formData.canonicalUrl} onChange={(e) => setFormData({ ...formData, canonicalUrl: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all" placeholder="Để trống sẽ tự dùng URL /du-an/slug" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass p-8 rounded-[32px] space-y-6">
            <h3 className="font-bold flex items-center gap-2"><ImageIcon className="w-4 h-4 text-primary" /> Hình ảnh</h3>

            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Link ảnh đại diện</label>
              <input
                type="text"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all"
                placeholder="https://..."
              />
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Tải ảnh đại diện từ máy</label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverUpload}
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="w-full px-4 py-3 rounded-2xl border border-primary/30 bg-primary/10 hover:bg-primary/20 transition-all text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {uploadingCover ? 'Đang tải ảnh đại diện...' : 'Chọn ảnh đại diện'}
              </button>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-white/40 uppercase ml-1">Ảnh dự án (nhiều ảnh)</label>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleGalleryUpload}
              />
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={uploadingGallery}
                className="w-full px-4 py-3 rounded-2xl border border-white/20 bg-white/5 hover:bg-white/10 transition-all text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {uploadingGallery ? 'Đang tải bộ ảnh dự án...' : 'Chọn ảnh dự án'}
              </button>
            </div>

            {formData.image && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-white/40 uppercase">Ảnh đại diện hiện tại</p>
                <img
                  src={formData.image}
                  alt="Ảnh đại diện dự án"
                  className="w-full h-36 object-cover rounded-2xl border border-white/10"
                />
              </div>
            )}

            {formData.images.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-white/40 uppercase">Bộ ảnh dự án</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {formData.images.map((url) => (
                    <div key={url} className="relative group rounded-xl overflow-hidden border border-white/10">
                      <img src={url} alt="Ảnh dự án" className="w-full h-20 object-cover" />
                      <button
                        type="button"
                        aria-label="Gỡ ảnh dự án"
                        onClick={() => removeImage(url)}
                        className="absolute right-1 top-1 grid size-11 place-items-center rounded-full bg-black/70 text-white sm:size-9"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="glass p-8 rounded-[32px] space-y-6">
            <h3 className="font-bold flex items-center gap-2"><Globe className="w-4 h-4 text-secondary" /> Liên kết</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <Github className="w-4 h-4 text-white/20" />
                  <label className="text-[10px] font-bold text-white/40 uppercase">GitHub Repo</label>
                </div>
                <input
                  type="text"
                  value={formData.github}
                  onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary transition-all"
                  placeholder="https://github.com/..."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-white/20" />
                  <label className="text-[10px] font-bold text-white/40 uppercase">Live Demo</label>
                </div>
                <input
                  type="text"
                  value={formData.demo}
                  onChange={(e) => setFormData({ ...formData, demo: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary transition-all"
                  placeholder="https://..."
                />
              </div>

              {/* Mobile Apps Section */}
              <div className="pt-4 border-t border-white/5 space-y-4">
                <h4 className="text-[10px] font-black uppercase text-primary tracking-widest">Mobile Downloads (APK/iOS)</h4>
                
                {/* APK */}
                <div className="space-y-2">
                   <div className="flex justify-between items-center ml-1">
                     <label className="text-[10px] font-bold text-white/40 uppercase">Android (APK) URL</label>
                     <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                       <Download className="w-3 h-3" /> {formData.apkDownloadCount} tải xuống
                     </span>
                   </div>
                   <div className="flex gap-2">
                     <input 
                       type="text" 
                       value={formData.apkUrl}
                       onChange={(e) => setFormData({...formData, apkUrl: e.target.value})}
                       className="flex-grow bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary transition-all"
                       placeholder="https://...apk"
                     />
                     <input ref={apkInputRef} type="file" accept=".apk" className="hidden" onChange={(e) => handleAppUpload(e, 'apk')} />
                     <button 
                       type="button" 
                       onClick={() => apkInputRef.current?.click()}
                       disabled={uploadingApk}
                       className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-white/40 hover:text-white transition-all disabled:opacity-50"
                     >
                        <Upload className="w-4 h-4" />
                     </button>
                   </div>
                   {uploadingApk && <div className="text-[10px] text-primary animate-pulse font-bold uppercase">Đang tải APK...</div>}
                </div>

                {/* ISO/IPA */}
                <div className="space-y-2">
                   <div className="flex justify-between items-center ml-1">
                     <label className="text-[10px] font-bold text-white/40 uppercase">iOS (IPA) URL</label>
                     <span className="text-[10px] font-bold text-secondary bg-secondary/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                       <Download className="w-3 h-3" /> {formData.iosDownloadCount} tải xuống
                     </span>
                   </div>
                   <div className="flex gap-2">
                     <input 
                       type="text" 
                       value={formData.iosUrl}
                       onChange={(e) => setFormData({...formData, iosUrl: e.target.value})}
                       className="flex-grow bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary transition-all"
                       placeholder="https://...ipa"
                     />
                     <input ref={iosInputRef} type="file" accept=".ipa,.ios" className="hidden" onChange={(e) => handleAppUpload(e, 'ios')} />
                     <button 
                       type="button" 
                       onClick={() => iosInputRef.current?.click()}
                       disabled={uploadingIos}
                       className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-white/40 hover:text-white transition-all disabled:opacity-50"
                     >
                        <Upload className="w-4 h-4" />
                     </button>
                   </div>
                   {uploadingIos && <div className="text-[10px] text-secondary animate-pulse font-bold uppercase">Đang tải IPA...</div>}
                </div>

                {/* File đính kèm khác */}
                <div className="space-y-2">
                   <div className="flex justify-between items-center ml-1">
                     <label className="text-[10px] font-bold text-white/40 uppercase">File đính kèm khác (ZIP, RAR, PDF, EXE...)</label>
                     <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                       <Download className="w-3 h-3" /> {formData.fileDownloadCount} tải xuống
                     </span>
                   </div>

                   {formData.fileUrl && (
                     <div className="p-3 bg-white/5 border border-emerald-500/20 rounded-2xl flex items-center justify-between gap-3">
                       <div className="flex items-center gap-3 overflow-hidden">
                         <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl font-black text-[10px] uppercase shrink-0">
                           {getFileExtension(parseFileNameFromUrl(formData.fileUrl)) || 'FILE'}
                         </div>
                         <div className="truncate">
                           <p className="text-xs font-bold text-white truncate">{parseFileNameFromUrl(formData.fileUrl)}</p>
                           <p className="text-[10px] text-white/40 truncate">{formData.fileUrl}</p>
                         </div>
                       </div>
                       <div className="flex items-center gap-2 shrink-0">
                         <a
                           href={formData.fileUrl}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="p-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                           title="Tải về / Xem thử file"
                         >
                           <Download className="w-3.5 h-3.5" /> Tải về
                         </a>
                         <button
                           type="button"
                           onClick={() => setFormData({ ...formData, fileUrl: '' })}
                           className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl transition-all"
                           title="Xóa file đính kèm"
                         >
                           <X className="w-4 h-4" />
                         </button>
                       </div>
                     </div>
                   )}

                   <div className="flex gap-2">
                     <input 
                       type="text" 
                       value={formData.fileUrl}
                       onChange={(e) => setFormData({...formData, fileUrl: e.target.value})}
                       className="flex-grow bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary transition-all"
                       placeholder="https://..."
                     />
                     <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => handleAppUpload(e, 'file')} />
                     <button 
                       type="button" 
                       onClick={() => fileInputRef.current?.click()}
                       disabled={uploadingFile}
                       className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-white/40 hover:text-white transition-all disabled:opacity-50"
                       title="Tải tệp từ máy tính"
                     >
                        <Upload className="w-4 h-4" />
                     </button>
                   </div>
                   {uploadingFile && <div className="text-[10px] text-emerald-400 animate-pulse font-bold uppercase">Đang tải file...</div>}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-8 py-4 text-white/60 font-medium hover:text-white transition-all"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={saving || uploadingOgImage}
            className="px-10 py-4 bg-primary text-white rounded-2xl font-bold flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all glow disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Đang lưu...' : 'Lưu cập nhật'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProject;
