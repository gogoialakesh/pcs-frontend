'use client';

import { useEffect, useState } from 'react';
import { Search, Video as VideoIcon, Clock, Book } from 'lucide-react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeacherVideos() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadVideos = async () => {
    try {
      const res = await api.get('/teacher/videos');
      setVideos(res.data.data || []);
    } catch (error) {
      console.error('Failed to load videos:', error);
      toast.error('Failed to load your videos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVideos();
  }, []);

  const filteredVideos = videos.filter(v => {
    const title = (v.title || '').toLowerCase();
    const course = (v.lesson?.module?.subject?.course?.title || '').toLowerCase();
    const q = search.toLowerCase();
    return title.includes(q) || course.includes(q);
  });

  return (
    <TeacherLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">My Videos</h1>
          <p className="text-slate-500 mt-1">Manage recorded video lessons assigned to you</p>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search videos by title or course..."
                className="input-field pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading videos...</div>
            ) : filteredVideos.length === 0 ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                <VideoIcon size={48} className="text-slate-300 mb-4" />
                {search ? 'No videos match your search.' : 'You have no recorded videos yet.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Video Title</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course Context</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Duration</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Views</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredVideos.map((video: any) => {
                    const courseTitle = video.lesson?.module?.subject?.course?.title || 'Unknown Course';
                    const lessonTitle = video.lesson?.title || 'Unknown Lesson';
                    
                    return (
                      <tr key={video.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-10 rounded bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                              {video.thumbnailUrl ? (
                                <img src={video.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <VideoIcon size={20} className="text-slate-400" />
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-sm text-slate-900">{video.title}</div>
                              <div className="text-xs text-slate-500 mt-0.5">Uploaded {formatDateTime(video.createdAt)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-slate-900">{lessonTitle}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Book size={12} /> {courseTitle}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          <div className="flex items-center gap-1">
                            <Clock size={14} className="text-slate-400" />
                            {video.durationSeconds ? `${Math.floor(video.durationSeconds / 60)}m ${video.durationSeconds % 60}s` : 'Unknown'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {video.viewCount || 0}
                        </td>
                        <td className="px-6 py-4">
                          {video.status === 'READY' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Ready
                            </span>
                          ) : video.status === 'PROCESSING' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              Processing
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                              {video.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </TeacherLayout>
  );
}
