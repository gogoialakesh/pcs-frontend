'use client';

import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatCurrency, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const RANGES = [7, 30, 90];

export default function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [revenue, setRevenue] = useState<any[]>([]);
  const [topCourses, setTopCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/admin/analytics/registrations?days=${days}`),
      api.get(`/admin/analytics/revenue?days=${days}`),
      api.get('/admin/analytics/top-courses?limit=10'),
    ])
      .then(([reg, rev, top]) => {
        setRegistrations(reg.data.data || []);
        setRevenue(rev.data.data || []);
        setTopCourses(top.data.data || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [days]);

  const totalRegistrations = registrations.reduce((sum, r) => sum + r.count, 0);
  const totalRevenue = revenue.reduce((sum, r) => sum + r.revenue, 0);
  const shortDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Analytics</h1>
            <p className="text-slate-500 mt-1">Registrations, revenue and course performance</p>
          </div>
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 self-start">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${days === r ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {r} days
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-semibold text-slate-900">New Registrations</h2>
              <span className="text-2xl font-bold text-slate-900 font-display">{totalRegistrations}</span>
            </div>
            {loading ? (
              <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">Loading...</div>
            ) : registrations.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No registrations in this period</div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={registrations}>
                  <defs>
                    <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip labelFormatter={shortDate} />
                  <Area type="monotone" dataKey="count" name="Registrations" stroke="#1d4ed8" strokeWidth={2} fill="url(#regFill)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card p-6">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Revenue</h2>
              <span className="text-2xl font-bold text-slate-900 font-display">{formatCurrency(totalRevenue)}</span>
            </div>
            {loading ? (
              <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">Loading...</div>
            ) : revenue.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No revenue in this period</div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={50} />
                  <Tooltip labelFormatter={shortDate} formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="revenue" name="Revenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Top Courses by Enrollment</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">#</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Enrollments</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Live Classes</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {topCourses.map((c, i) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 text-sm text-slate-400">{i + 1}</td>
                    <td className="px-6 py-3 text-sm font-medium text-slate-900">
                      {c.title} {!c.isPublished && <span className="badge-warning ml-2">draft</span>}
                    </td>
                    <td className="px-6 py-3 text-sm text-right text-slate-900 font-medium">{c._count.enrollments}</td>
                    <td className="px-6 py-3 text-sm text-right text-slate-600">{c._count.liveClasses}</td>
                    <td className="px-6 py-3 text-sm text-right text-slate-600">{formatCurrency(Number(c.price))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
