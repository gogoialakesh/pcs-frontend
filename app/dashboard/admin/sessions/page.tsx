'use client';

import { useEffect, useState } from 'react';
import { Activity, LogIn, PlayCircle, RefreshCw } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function AdminSessions() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/sessions');
      setData(res.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  const terminate = async (user: any) => {
    if (!confirm(`Terminate all active playback for ${user.email}?`)) return;
    try {
      await api.post(`/videos/admin/terminate/${user.id}`);
      toast.success('Playback terminated');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const ago = (d: string) => {
    const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.round(s / 60)}m ago`;
    return formatDateTime(d);
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Active Sessions</h1>
            <p className="text-slate-500 mt-1">Live video playback across the platform. Refreshes every 30 seconds.</p>
          </div>
          <button onClick={load} className="btn-secondary self-start">
            <RefreshCw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-purple-600 bg-purple-50"><PlayCircle size={20} /></div>
            <div>
              <div className="text-xl font-bold text-slate-900 font-display">{data?.activePlaybackCount ?? '—'}</div>
              <div className="text-sm text-slate-500">Active playback sessions</div>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-blue-600 bg-blue-50"><LogIn size={20} /></div>
            <div>
              <div className="text-xl font-bold text-slate-900 font-display">{data?.activeLoginSessions ?? '—'}</div>
              <div className="text-sm text-slate-500">Signed-in sessions</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-2">
            <Activity size={18} className="text-brand-600" />
            <h2 className="font-semibold text-slate-900">Now Watching</h2>
          </div>
          <div className="overflow-x-auto">
            {!data && loading ? (
              <div className="p-12 text-center text-slate-500">Loading sessions...</div>
            ) : !data?.playback?.length ? (
              <div className="p-12 text-center text-slate-500">Nobody is watching right now.</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Student</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Video</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Device</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Started</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Last Heartbeat</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.playback.map((s: any) => {
                    const sp = s.user?.studentProfile;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3 text-sm">
                          <div className="font-medium text-slate-900">{sp ? `${sp.firstName} ${sp.lastName}` : s.user?.email}</div>
                          <div className="text-xs text-slate-500">{s.user?.email}</div>
                        </td>
                        <td className="px-6 py-3 text-sm text-slate-700">{s.video?.title}</td>
                        <td className="px-6 py-3 text-sm text-slate-600">
                          {s.device?.deviceName || s.device?.deviceType || '—'}
                          {s.ipAddress && <div className="text-xs text-slate-400 font-mono">{s.ipAddress}</div>}
                        </td>
                        <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDateTime(s.startedAt)}</td>
                        <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">{ago(s.lastHeartbeatAt)}</td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => terminate(s.user)} className="text-xs font-medium text-red-600 hover:underline">Terminate</button>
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
    </AdminLayout>
  );
}
