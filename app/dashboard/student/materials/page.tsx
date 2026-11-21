'use client';

import { useEffect, useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import api from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/utils';
import { openMaterial, formatFileSize } from '@/lib/materials';
import toast from 'react-hot-toast';

export default function StudentMaterials() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');

  useEffect(() => {
    api.get('/materials/my')
      .then((res) => setMaterials(res.data.data || []))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const courseOf = (m: any) => m.lesson?.module?.subject?.course;
  const courses = Array.from(new Map(materials.map((m) => [courseOf(m)?.id, courseOf(m)?.title])).entries())
    .filter(([id]) => id);

  const filtered = materials.filter((m) =>
    (!courseFilter || courseOf(m)?.id === courseFilter) &&
    `${m.title} ${m.lesson?.title}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Study Materials</h1>
          <p className="text-slate-500 mt-1">Notes, PDFs and slides from your enrolled courses</p>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search materials..."
                className="input-field pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="input-field sm:max-w-xs" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">All courses</option>
              {courses.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">Loading materials...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <FileText size={36} className="mx-auto mb-3 text-slate-300" />
              {materials.length ? 'No materials match your filters.' : 'No study materials have been shared yet.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((m) => (
                <li key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-slate-900 truncate">{m.title}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {courseOf(m)?.title} · {m.lesson?.module?.subject?.title} · {m.lesson?.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {m.type}{formatFileSize(m.fileSizeBytes) && ` · ${formatFileSize(m.fileSizeBytes)}`} · Added {formatDate(m.createdAt)}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => openMaterial(m.id)} className="btn-secondary text-sm py-1.5 px-3 self-start sm:self-auto">
                    <Download size={14} className="mr-1.5" /> Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
