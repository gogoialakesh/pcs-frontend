'use client';

import { useEffect, useState } from 'react';
import {
  Video, Film, HardDrive, Clock, Search, MoreVertical,
  PlayCircle, RefreshCw, AlertTriangle
} from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const loadVideos = async () => {
    try {
      const res = await api.get(`/videos/admin/list?search=${encodeURIComponent(search)}`);
      setVideos(res.data.data.videos || res.data.data || []);
    } catch (error) {
      console.error('Failed to load videos:', error);
      toast.error('Failed to load videos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadVideos();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadVideos();
  };

  const terminatePlayback = async (userId: string) => {
    try {
      await api.post(`/videos/admin/terminate/${userId}`);
      toast.success('Terminated user concurrent sessions successfully');
    } catch (error) {
      toast.error('Failed to terminate sessions');
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Compute basic stats manually since there's no specific /stats endpoint for videos
  const totalVideos = videos.length;
  const totalDuration = videos.reduce((acc, v) => acc + (v.durationSeconds || 0), 0);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Video Architecture</h1>
            <p className="text-slate-500 mt-1">Manage encrypted video assets and playback</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary text-sm px-4 py-2.5"
          >
            <RefreshCw size={16} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <Film size={18} className="text-brand-600" />
              <span className="text-sm font-medium">Total Videos Uploaded</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{totalVideos}</div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <Clock size={18} className="text-purple-600" />
              <span className="text-sm font-medium">Total Content Duration</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{formatDuration(totalDuration)}</div>
          </div>
          <div className="card p-5 border-t-4 border-t-green-500">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <HardDrive size={18} className="text-green-600" />
              <span className="text-sm font-medium">Storage Status</span>
            </div>
            <div className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Healthy <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search videos..."
                className="input-field pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            {/* Disclaimer for Phase 3 */}
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
              <AlertTriangle size={14} />
              Videos are linked to Lessons via Curriculum Builder
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading videos...</div>
            ) : videos.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                {search ? 'No videos match your search.' : 'No videos have been uploaded/linked to lessons yet.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Video Title</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Linked Lesson</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Duration</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Uploaded</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Provider Id</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {videos.map((v: any) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-8 rounded bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center relative group">
                            {v.thumbnailUrl ? (
                              <img src={v.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Video size={16} className="text-slate-400" />
                            )}
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <PlayCircle size={16} className="text-white" />
                            </div>
                          </div>
                          <div className="font-medium text-sm text-slate-900">{v.title}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {v.lesson?.title || <span className="text-slate-400 italic">Unlinked</span>}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-mono">
                        {formatDuration(v.durationSeconds)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDateTime(v.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right text-xs font-mono text-slate-400 truncate max-w-[120px]">
                        {v.providerId || 'Mock_Provider'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
