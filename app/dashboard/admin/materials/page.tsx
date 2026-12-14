'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Search, Trash2 } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/utils';
import { openMaterial, formatFileSize } from '@/lib/materials';
import toast from 'react-hot-toast';

export default function AdminMaterials() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async (q = search) => {
    try {
      const res = await api.get(`/materials/admin/list?search=${encodeURIComponent(q)}`);
      setMaterials(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const remove = async (m: any) => {
    if (!confirm(`Delete "${m.title}"? The file will be removed from storage.`)) return;
    try {
      await api.delete(`/materials/${m.id}`);
      toast.success('Material deleted');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Study Materials</h1>
          <p className="text-slate-500 mt-1">Files uploaded to lessons. Upload new materials from a course&apos;s curriculum.</p>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input className="input-field pl-10" placeholder="Search by title..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading materials...</div>
            ) : materials.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <FileText size={36} className="mx-auto mb-3 text-slate-300" />
                No materials found.
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Material</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course / Lesson</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Type</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Downloads</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Added</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {materials.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3">
                        <div className="text-sm font-medium text-slate-900">{m.title}</div>
                        <div className="text-xs text-slate-500">{formatFileSize(m.fileSizeBytes)}</div>
                      </td>
                      <td className="px-6 py-3 text-sm">
                        <div className="text-slate-700">{m.lesson?.module?.subject?.course?.title || '—'}</div>
                        <div className="text-xs text-slate-500">{m.lesson?.title}</div>
                      </td>
                      <td className="px-6 py-3"><span className="badge-brand">{m.type}</span></td>
                      <td className="px-6 py-3 text-sm text-right text-slate-700">{m.downloadCount}</td>
                      <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDate(m.createdAt)}</td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <button onClick={() => openMaterial(m.id)} className="text-slate-400 hover:text-brand-600 p-1" aria-label="Open">
                          <ExternalLink size={16} />
                        </button>
                        <button onClick={() => remove(m)} className="text-slate-400 hover:text-red-600 p-1 ml-1" aria-label="Delete">
                          <Trash2 size={16} />
                        </button>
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
