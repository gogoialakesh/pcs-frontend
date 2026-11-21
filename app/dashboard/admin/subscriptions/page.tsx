'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import StatusBadge from '@/components/ui/StatusBadge';
import api from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUSES = ['', 'ACTIVE', 'PENDING', 'EXPIRED', 'CANCELLED', 'SUSPENDED'];
const PAGE_SIZE = 20;

export default function AdminSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<any>(null);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (status) qs.set('status', status);
    try {
      const [list, statsRes] = await Promise.all([
        api.get(`/subscriptions/admin/all?${qs}`),
        api.get('/subscriptions/admin/stats'),
      ]);
      setSubscriptions(list.data.data.data || []);
      setTotal(list.data.data.pagination?.total || 0);
      setStats(statsRes.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status, page]);

  const changeStatus = async (sub: any, next: string) => {
    const verb = next === 'SUSPENDED' ? 'Suspend' : 'Cancel';
    if (next !== 'ACTIVE' && !confirm(`${verb} this subscription? The student will lose access to "${sub.course?.title}".`)) return;
    setBusyId(sub.id);
    try {
      await api.patch(`/subscriptions/admin/${sub.id}/status`, { status: next });
      toast.success('Subscription updated');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Subscriptions</h1>
          <p className="text-slate-500 mt-1">Course access granted to students</p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {['active', 'pending', 'expired', 'cancelled', 'suspended'].map((k) => (
              <button
                key={k}
                onClick={() => { setStatus(status === k.toUpperCase() ? '' : k.toUpperCase()); setPage(1); }}
                className={`card p-4 text-left transition-colors ${status === k.toUpperCase() ? 'ring-2 ring-brand-500' : 'hover:bg-slate-50'}`}
              >
                <div className="text-2xl font-bold text-slate-900 font-display">{stats[k] ?? 0}</div>
                <div className="text-sm text-slate-500 capitalize">{k}</div>
              </button>
            ))}
          </div>
        )}

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3">
            <label className="text-sm text-slate-500">Status</label>
            <select className="input-field max-w-[200px]" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {STATUSES.map((s) => <option key={s} value={s}>{s || 'All'}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading subscriptions...</div>
            ) : subscriptions.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No subscriptions found.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Student</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Period</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Amount</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {subscriptions.map((s) => {
                    const sp = s.user?.studentProfile;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3 text-sm">
                          <div className="font-medium text-slate-900">{sp ? `${sp.firstName} ${sp.lastName}` : '—'}</div>
                          <div className="text-xs text-slate-500">{s.user?.email}</div>
                        </td>
                        <td className="px-6 py-3 text-sm text-slate-700">{s.course?.title}</td>
                        <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">
                          {s.startDate ? `${formatDate(s.startDate)} – ${s.endDate ? formatDate(s.endDate) : '…'}` : '—'}
                        </td>
                        <td className="px-6 py-3 text-sm text-right text-slate-900">{formatCurrency(Number(s.amount), s.currency)}</td>
                        <td className="px-6 py-3"><StatusBadge status={s.status} /></td>
                        <td className="px-6 py-3 text-right whitespace-nowrap">
                          {s.status === 'ACTIVE' ? (
                            <>
                              <button disabled={busyId === s.id} onClick={() => changeStatus(s, 'SUSPENDED')} className="text-xs font-medium text-amber-700 hover:underline mr-3">Suspend</button>
                              <button disabled={busyId === s.id} onClick={() => changeStatus(s, 'CANCELLED')} className="text-xs font-medium text-red-600 hover:underline">Cancel</button>
                            </>
                          ) : s.status !== 'PENDING' ? (
                            <button disabled={busyId === s.id} onClick={() => changeStatus(s, 'ACTIVE')} className="text-xs font-medium text-green-700 hover:underline">Reactivate</button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-500">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Previous</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
