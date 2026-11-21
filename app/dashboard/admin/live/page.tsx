'use client';

import { useEffect, useState } from 'react';
import {
  Video, Play, Square, Users, Plus, RefreshCw, Calendar, Clock,
  MoreVertical, CheckCircle, XCircle
} from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function AdminLiveClasses() {
  const [stats, setStats] = useState<any>(null);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    courseId: '',
    teacherId: '',
    title: '',
    description: '',
    scheduledStart: '',
    scheduledEnd: '',
    maxParticipants: '',
    isRecorded: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [statsRes, upcomingRes, coursesRes, teachersRes] = await Promise.all([
        api.get('/live/admin/stats').catch(() => ({ data: { data: {} } })),
        api.get('/live/upcoming').catch(() => ({ data: { data: [] } })),
        // Every course (drafts too); only live courses can have classes scheduled
        api.get('/courses/admin/list?limit=100').catch(() => ({ data: { data: { courses: [] } } })),
        api.get('/users?role=TEACHER').catch(() => ({ data: { data: { items: [] } } }))
      ]);
      setStats(statsRes.data.data);
      setUpcoming(upcomingRes.data.data);
      setCourses((coursesRes.data.data.data || coursesRes.data.data.courses || []).filter((c: any) => c.type === 'LIVE'));
      setTeachers(teachersRes.data.data.data || teachersRes.data.data.items || teachersRes.data.data || []);
    } catch (error) {
      console.error('Failed to load live classes data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.courseId || !formData.title || !formData.scheduledStart || !formData.scheduledEnd) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    setSubmitting(true);
    try {
      await api.post('/live', {
        courseId: formData.courseId,
        teacherId: formData.teacherId,
        title: formData.title,
        description: formData.description,
        scheduledStart: new Date(formData.scheduledStart).toISOString(),
        scheduledEnd: new Date(formData.scheduledEnd).toISOString(),
        maxParticipants: formData.maxParticipants ? parseInt(formData.maxParticipants) : undefined,
        isRecorded: formData.isRecorded,
      });
      toast.success('Live class scheduled successfully!');
      setIsModalOpen(false);
      setFormData({
        courseId: '', teacherId: '', title: '', description: '', scheduledStart: '', scheduledEnd: '', maxParticipants: '', isRecorded: true
      });
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to schedule class');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, action: 'start' | 'end') => {
    try {
      await api.post(`/live/${id}/${action}`);
      toast.success(`Class ${action}ed successfully`);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${action} class`);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-slate-500">
            <svg className="animate-spin h-6 w-6 text-brand-600" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading live classes...
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Live Classes</h1>
            <p className="text-slate-500 mt-1">Manage and schedule live sessions</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-secondary text-sm px-4 py-2.5"
            >
              <RefreshCw size={16} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="btn-primary text-sm px-4 py-2.5"
            >
              <Plus size={16} className="mr-2" />
              Schedule Class
            </button>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <Video size={18} className="text-brand-600" />
              <span className="text-sm font-medium">Total Classes</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{stats?.totalClasses || 0}</div>
          </div>
          <div className="card p-5 border-t-4 border-t-green-500">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <Play size={18} className="text-green-600" />
              <span className="text-sm font-medium">Live Now</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{stats?.liveNow || 0}</div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <Calendar size={18} className="text-amber-600" />
              <span className="text-sm font-medium">Scheduled Today</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{stats?.scheduledToday || 0}</div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3 text-slate-500 mb-2">
              <CheckCircle size={18} className="text-blue-600" />
              <span className="text-sm font-medium">Completed</span>
            </div>
            <div className="text-2xl font-bold text-slate-900">{stats?.completedClasses || 0}</div>
          </div>
        </div>

        {/* Classes Table */}
        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Upcoming & Active Classes</h3>
          </div>
          <div className="overflow-x-auto">
            {upcoming.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No upcoming or active classes found.
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Title</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Schedule</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {upcoming.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-sm text-slate-900">{c.title}</div>
                        {c.description && <div className="text-xs text-slate-500 truncate max-w-xs">{c.description}</div>}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {c.course?.title || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        <div className="flex items-center gap-1">
                          <Clock size={14} className="text-slate-400" />
                          {formatDateTime(c.scheduledStart)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {c.status === 'LIVE' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                            Live Now
                          </span>
                        ) : c.status === 'SCHEDULED' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Scheduled
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                            {c.status}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {c.status === 'SCHEDULED' && (
                          <button onClick={() => handleAction(c.id, 'start')} className="text-green-600 hover:text-green-700 text-sm font-medium mr-3">
                            Start
                          </button>
                        )}
                        {c.status === 'LIVE' && (
                          <button onClick={() => handleAction(c.id, 'end')} className="text-danger-600 hover:text-danger-700 text-sm font-medium mr-3">
                            End
                          </button>
                        )}
                        <button className="text-brand-600 hover:text-brand-700 text-sm font-medium">
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Schedule Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Schedule Live Class</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course *</label>
                  <select
                    className="input-field"
                    value={formData.courseId}
                    onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                    required
                  >
                    <option value="">Select a course...</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1">
                    {courses.length
                      ? 'Only live courses are listed. Recorded courses hold uploaded videos.'
                      : 'No live course yet. Create a course with the type "Live Course" first.'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Teacher *</label>
                  <select
                    className="input-field"
                    value={formData.teacherId}
                    onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                    required
                  >
                    <option value="">Select a teacher...</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.teacherProfile?.displayName || t.email}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Class Title *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="E.g., Constitution Part 1"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    className="input-field resize-none h-20"
                    placeholder="Optional description..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Start Time *</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={formData.scheduledStart}
                      onChange={(e) => setFormData({ ...formData, scheduledStart: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">End Time *</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={formData.scheduledEnd}
                      onChange={(e) => setFormData({ ...formData, scheduledEnd: e.target.value })}
                      required
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Max Participants</label>
                    <input
                      type="number"
                      className="input-field"
                      placeholder="Unlimited if empty"
                      value={formData.maxParticipants}
                      onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center pt-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                        checked={formData.isRecorded}
                        onChange={(e) => setFormData({ ...formData, isRecorded: e.target.checked })}
                      />
                      <span className="text-sm font-medium text-slate-700">Record Session</span>
                    </label>
                  </div>
                </div>
                
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? 'Scheduling...' : 'Schedule Class'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
