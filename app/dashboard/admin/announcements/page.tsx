'use client';

import { useEffect, useState } from 'react';
import { Bell, Pin, Plus, Trash2, XCircle } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const EMPTY_FORM = { title: '', content: '', courseId: '', isPinned: false, expiresAt: '' };

// datetime-local works in the browser's local time, not UTC
function toLocalInput(date: string | Date): string {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const isExpired = (a: any) => a.expiresAt && new Date(a.expiresAt).getTime() <= Date.now();

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null); // null = closed, {} = new
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/announcements');
      setAnnouncements(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    api.get('/courses/admin/list?limit=100')
      .then((res) => setCourses(res.data.data.data || []))
      .catch(() => {});
  }, []);

  const openEditor = (a?: any) => {
    setEditing(a || {});
    setForm(a ? {
      title: a.title,
      content: a.content,
      courseId: a.courseId || '',
      isPinned: a.isPinned,
      expiresAt: a.expiresAt ? toLocalInput(a.expiresAt) : '',
    } : EMPTY_FORM);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.expiresAt && new Date(form.expiresAt).getTime() <= Date.now()) {
      toast.error('Expiry time must be in the future, or leave it empty to never expire');
      return;
    }
    setSaving(true);
    const body: any = { title: form.title, content: form.content, isPinned: form.isPinned };
    if (form.expiresAt) body.expiresAt = new Date(form.expiresAt).toISOString();
    else if (editing?.expiresAt) body.expiresAt = null;
    try {
      if (editing?.id) {
        await api.patch(`/announcements/${editing.id}`, body);
      } else {
        if (form.courseId) body.courseId = form.courseId;
        await api.post('/announcements', body);
      }
      toast.success(editing?.id ? 'Announcement updated' : 'Announcement published');
      setEditing(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const patch = async (a: any, data: any, message: string) => {
    try {
      await api.patch(`/announcements/${a.id}`, data);
      toast.success(message);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (a: any) => {
    if (!confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/announcements/${a.id}`);
      toast.success('Announcement deleted');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Announcements</h1>
            <p className="text-slate-500 mt-1">Broadcast notices to all students or a single course</p>
          </div>
          <button onClick={() => openEditor()} className="btn-primary self-start">
            <Plus size={16} className="mr-2" /> New Announcement
          </button>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading announcements...</div>
        ) : announcements.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            <Bell size={36} className="mx-auto mb-3 text-slate-300" />
            No announcements yet.
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((a) => (
              <div key={a.id} className={`card p-6 ${!a.isPublished || isExpired(a) ? 'opacity-60' : ''}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                      {a.isPinned && <Pin size={14} className="text-brand-600 flex-shrink-0" />}
                      {a.title}
                    </h2>
                    <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      <span>{a.course?.title || 'All students'}</span>
                      <span>{formatDateTime(a.publishedAt)}</span>
                      {a.expiresAt && <span>{isExpired(a) ? 'Expired' : 'Expires'} {formatDateTime(a.expiresAt)}</span>}
                      {!a.isPublished && <span className="badge-warning">hidden</span>}
                      {isExpired(a) && <span className="badge-warning">expired · not visible to students</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-medium flex-shrink-0">
                    <button onClick={() => patch(a, { isPinned: !a.isPinned }, a.isPinned ? 'Unpinned' : 'Pinned')} className="text-slate-600 hover:text-brand-600">
                      {a.isPinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button onClick={() => patch(a, { isPublished: !a.isPublished }, a.isPublished ? 'Hidden' : 'Published')} className="text-slate-600 hover:text-brand-600">
                      {a.isPublished ? 'Hide' : 'Publish'}
                    </button>
                    <button onClick={() => openEditor(a)} className="text-slate-600 hover:text-brand-600">Edit</button>
                    <button onClick={() => remove(a)} className="text-red-500 hover:text-red-700" aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-600 mt-3 whitespace-pre-line">{a.content}</p>
              </div>
            ))}
          </div>
        )}

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">{editing.id ? 'Edit Announcement' : 'New Announcement'}</h2>
                <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600"><XCircle size={20} /></button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                  <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} maxLength={200} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Message *</label>
                  <textarea className="input-field resize-none h-32" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required minLength={5} />
                </div>
                {!editing.id && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Audience</label>
                    <select className="input-field" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                      <option value="">All students</option>
                      {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Expires <span className="font-normal text-slate-400">(optional)</span></label>
                    <input type="datetime-local" className="input-field" min={toLocalInput(new Date())} value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                    <p className="text-xs text-slate-400 mt-1">Leave empty to never expire</p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer pb-2.5">
                    <input type="checkbox" className="w-4 h-4 rounded border-slate-300" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
                    <span className="text-sm font-medium text-slate-700">Pin to top</span>
                  </label>
                </div>
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing.id ? 'Save' : 'Publish'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
