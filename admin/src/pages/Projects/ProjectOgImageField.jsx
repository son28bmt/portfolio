import React, { useId, useRef } from 'react';
import { Upload } from 'lucide-react';
import { toast } from '../../../../shared/notifications/toast.js';
import { uploadToCloudflareR2 } from '../../services/uploadService';

export default function ProjectOgImageField({ value, onChange, uploading, setUploading, disabled }) {
  const urlId = useId();
  const fileInput = useRef(null);

  const uploadImage = async (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || uploading || disabled) return;

    setUploading(true);
    const notice = toast.loading('Đang tải ảnh OG…');
    try {
      const [url] = await uploadToCloudflareR2([file], 'projects/og');
      if (!url) throw new Error('Không nhận được URL ảnh.');
      onChange(url);
      notice.success('Đã tải ảnh OG.');
    } catch (error) {
      notice.error('Tải ảnh OG thất bại: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={urlId} className="ml-1 text-xs font-bold uppercase text-white/40">Ảnh OG (tùy chọn)</label>
      <input
        id={urlId}
        type="url"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || uploading}
        className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm focus:border-primary focus:outline-none"
        placeholder="Dán URL hoặc tải ảnh lên"
      />
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadImage} />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={disabled || uploading}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm hover:bg-white/10 disabled:opacity-50"
      >
        <Upload aria-hidden="true" className="size-4" />
        {uploading ? 'Đang tải ảnh OG…' : 'Tải ảnh OG lên'}
      </button>
      <p className="text-xs text-white/50">Để trống để dùng ảnh đại diện dự án.</p>
    </div>
  );
}
