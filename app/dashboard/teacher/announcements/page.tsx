'use client';

import { useEffect, useState } from 'react';
import { Bell, Pin } from 'lucide-react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeacherAnnouncements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/announcements')
      .then((res) => setAnnouncements(res.data.data || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <TeacherLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Announcements</h1>
          <p className="text-slate-500 mt-1">Platform and course notices from the administration</p>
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
              <div key={a.id} className="card p-6">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                    {a.isPinned && <Pin size={14} className="text-brand-600" />}
                    {a.title}
                  </h2>
                  <span className="text-xs text-slate-400 flex-shrink-0">{formatDateTime(a.publishedAt)}</span>
                </div>
                {a.course?.title && <span className="badge-brand mb-2 inline-block">{a.course.title}</span>}
                <p className="text-sm text-slate-600 whitespace-pre-line">{a.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
