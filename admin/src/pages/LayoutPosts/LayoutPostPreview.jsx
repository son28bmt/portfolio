import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import BlockPostRenderer from '@layout-post-renderer/BlockPostRenderer';
import api from '../../services/api';

export default function LayoutPostPreview() {
  const { id } = useParams();
  const [post, setPost] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get(`/layout-posts/${encodeURIComponent(id)}`).then(({ data }) => setPost(data)).catch((requestError) => setError(requestError.response?.data?.message || requestError.message)); }, [id]);
  if (error) return <div className="p-8 text-red-200">{error}</div>;
  if (!post) return <div className="p-8 text-white/60">Đang tải bản xem trước...</div>;
  return <section className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white p-3 text-black sm:p-6"><h1 className="mb-4 break-words text-2xl font-bold sm:mb-6 sm:text-3xl">{post.title}</h1><BlockPostRenderer layout={post.layout} content={post.contentJson || post.content || {}} /></section>;
}
