'use client';

import { useEffect, useState } from 'react';
import { Ban, Cpu, Search, Smartphone } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const PAGE_SIZE = 20;

export default function AdminDevices() {
  const [devices, setDevices] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (search) qs.set('search', search);
    if (blockedOnly) qs.set('blocked', 'true');
    try {
      const [list, statsRes] = await Promise.all([
        api.get(`/admin/devices?${qs}`),
        api.get('/devices/admin/stats').catch(() => null),
      ]);
      setDevices(list.data.data.data || []);
      setTotal(list.data.data.pagination?.total || 0);
      if (statsRes) setStats(statsRes.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, blockedOnly, page]);

  const toggleBlock = async (d: any) => {
    try {
      if (d.isBlocked) {
        await api.post(`/devices/${d.id}/unblock`);
        toast.success('Device unblocked');
      } else {
        const reason = prompt(`Block "${d.deviceName || 'this device'}" for ${d.user?.email}? Optional reason:`);
        if (reason === null) return;
        await api.post(`/devices/${d.id}/block`, { reason: reason || undefined });
        toast.success('Device blocked');
      }
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Devices</h1>
          <p className="text-slate-500 mt-1">Registered student devices and device blocks</p>
        </div>

        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Registered Devices', value: stats.total, icon: Cpu, color: 'text-blue-600 bg-blue-50' },
              { label: 'Active Today', value: stats.activeToday, icon: Smartphone, color: 'text-green-600 bg-green-50' },
              { label: 'Blocked', value: stats.blocked, icon: Ban, color: 'text-red-600 bg-red-50' },
            ].map((s) => (
              <div key={s.label} className="card p-5 flex items-center gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}><s.icon size={20} /></div>
                <div>
                  <div className="text-xl font-bold text-slate-900 font-display">{s.value ?? 0}</div>
                  <div className="text-sm text-slate-500">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input className="input-field pl-10" placeholder="Search by device or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded border-slate-300" checked={blockedOnly} onChange={(e) => { setBlockedOnly(e.target.checked); setPage(1); }} />
              Blocked only
            </label>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading devices...</div>
            ) : devices.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No devices found.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Device</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">User</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Last Active</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {devices.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3">
                        <div className="text-sm font-medium text-slate-900">{d.deviceName || 'Unnamed device'}</div>
                        <div className="text-xs text-slate-500">{d.deviceType} {d.osName && `· ${d.osName} ${d.osVersion || ''}`}</div>
                      </td>
                      <td className="px-6 py-3 text-sm text-slate-700">{d.user?.email}</td>
                      <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">
                        {d.lastActiveAt ? formatDateTime(d.lastActiveAt) : '—'}
                        {d.lastIpAddress && <div className="text-xs text-slate-400 font-mono">{d.lastIpAddress}</div>}
                      </td>
                      <td className="px-6 py-3">
                        {d.isBlocked ? (
                          <span className="badge-danger" title={d.blockedReason || ''}>blocked</span>
                        ) : d.isActive ? (
                          <span className="badge-success">active</span>
                        ) : (
                          <span className="badge bg-slate-100 text-slate-600">removed</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button onClick={() => toggleBlock(d)} className={`text-xs font-medium hover:underline ${d.isBlocked ? 'text-green-700' : 'text-red-600'}`}>
                          {d.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                      </td>
                    </tr>
                  ))}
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
