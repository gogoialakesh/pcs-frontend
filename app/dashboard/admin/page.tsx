'use client';

import { useEffect, useState } from 'react';
import {
  Users, BookOpen, Video, DollarSign, Shield, Activity,
  TrendingUp, AlertTriangle, Server, ChevronRight, RefreshCw,
  UserPlus, BarChart2, Play, Clock
} from 'lucide-react';
import Link from 'next/link';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

export default function AdminDashboard() {
  const [overview, setOverview] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [revenue, setRevenue] = useState<any[]>([]);
  const [topCourses, setTopCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [overviewRes, regRes, revRes, topRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/analytics/registrations?days=30'),
        api.get('/admin/analytics/revenue?days=30'),
        api.get('/admin/analytics/top-courses?limit=5'),
      ]);
      setOverview(overviewRes.data.data);
      setRegistrations(regRes.data.data);
      setRevenue(revRes.data.data);
      setTopCourses(topRes.data.data);
    } catch (error) {
      console.error('Admin dashboard load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    load();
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
            Loading dashboard...
          </div>
        </div>
      </AdminLayout>
    );
  }

  const o = overview;

  const statCards = [
    {
      label: 'Total Students',
      value: o?.students?.total?.toLocaleString() || '0',
      sub: `${o?.students?.active?.toLocaleString() || 0} active`,
      icon: Users,
      color: 'text-blue-600 bg-blue-50',
      href: '/dashboard/admin/students',
    },
    {
      label: 'Active Subscriptions',
      value: o?.subscriptions?.active?.toLocaleString() || '0',
      sub: 'Paying students',
      icon: BookOpen,
      color: 'text-purple-600 bg-purple-50',
      href: '/dashboard/admin/subscriptions',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(o?.revenue?.total || 0),
      sub: `${o?.revenue?.paymentsCount || 0} payments`,
      icon: DollarSign,
      color: 'text-green-600 bg-green-50',
      href: '/dashboard/admin/payments',
    },
    {
      label: 'Live Classes Today',
      value: o?.liveClasses?.today?.toLocaleString() || '0',
      sub: `${o?.liveClasses?.live || 0} live now`,
      icon: Play,
      color: 'text-red-600 bg-red-50',
      href: '/dashboard/admin/live',
    },
    {
      label: 'Published Courses',
      value: o?.courses?.published?.toLocaleString() || '0',
      sub: `${o?.courses?.total || 0} total`,
      icon: Video,
      color: 'text-saffron-600 bg-saffron-50',
      href: '/dashboard/admin/courses',
    },
    {
      label: 'Active Sessions',
      value: o?.sessions?.active?.toLocaleString() || '0',
      sub: 'Watching now',
      icon: Activity,
      color: 'text-indigo-600 bg-indigo-50',
      href: '/dashboard/admin/sessions',
    },
    {
      label: 'Security Events',
      value: o?.security?.suspiciousEvents?.toLocaleString() || '0',
      sub: 'Last 7 days (warn+)',
      icon: Shield,
      color: o?.security?.suspiciousEvents > 10 ? 'text-danger-600 bg-danger-50' : 'text-slate-600 bg-slate-50',
      href: '/dashboard/admin/security',
    },
    {
      label: 'Videos Ready',
      value: o?.videos?.ready?.toLocaleString() || '0',
      sub: 'Published videos',
      icon: BarChart2,
      color: 'text-teal-600 bg-teal-50',
      href: '/dashboard/admin/videos',
    },
  ];

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Admin Dashboard</h1>
            <p className="text-slate-500 mt-1">Platform overview and analytics</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary text-sm px-4 py-2.5"
          >
            <RefreshCw size={16} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Security alert */}
        {o?.security?.suspiciousEvents > 10 && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <AlertTriangle size={20} className="text-amber-600 shrink-0" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">
                {o.security.suspiciousEvents} suspicious security events in the last 7 days
              </p>
              <p className="text-amber-700 text-xs mt-0.5">
                Review the security log for potential threats.{' '}
                <Link href="/dashboard/admin/security" className="underline">View security log →</Link>
              </p>
            </div>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s) => (
            <Link key={s.label} href={s.href} className="card card-hover p-5 block">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon size={20} />
                </div>
                <ChevronRight size={16} className="text-slate-300" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-display">{s.value}</div>
              <div className="text-sm font-medium text-slate-700 mt-0.5">{s.label}</div>
              <div className="text-xs text-slate-400 mt-0.5">{s.sub}</div>
            </Link>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Registration trend */}
          <div className="lg:col-span-2 card p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-slate-900">Student Registrations</h3>
                <p className="text-sm text-slate-500">Last 30 days</p>
              </div>
              <Link href="/dashboard/admin/students" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                View all
              </Link>
            </div>
            {registrations.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={registrations}>
                  <defs>
                    <linearGradient id="regGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                    labelFormatter={(v) => formatDate(v)}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    fill="url(#regGradient)"
                    name="Registrations"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
                No registration data yet
              </div>
            )}
          </div>

          {/* Top courses */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-slate-900">Top Courses</h3>
              <Link href="/dashboard/admin/courses" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                Manage
              </Link>
            </div>
            <div className="space-y-4">
              {topCourses.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No courses yet</p>
              ) : (
                topCourses.map((c: any, i: number) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <div className="w-7 h-7 bg-brand-50 rounded-lg flex items-center justify-center text-xs font-bold text-brand-700">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{c.title}</div>
                      <div className="text-xs text-slate-500">{c._count?.enrollments || 0} students</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Revenue trend */}
        {revenue.length > 0 && (
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-slate-900">Revenue Trend</h3>
                <p className="text-sm text-slate-500">Last 30 days</p>
              </div>
              <Link href="/dashboard/admin/payments" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                View payments
              </Link>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(v) => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  labelFormatter={(v) => formatDate(v)}
                  formatter={(v: any) => [formatCurrency(v), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recent registrations */}
        <div className="card">
          <div className="flex items-center justify-between p-6 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <UserPlus size={18} className="text-brand-600" />
              <h3 className="font-semibold text-slate-900">Recent Registrations</h3>
            </div>
            <Link href="/dashboard/admin/students" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Student</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Email</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {o?.students?.recentRegistrations?.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-brand-700">
                            {s.studentProfile?.firstName?.[0] || s.email[0].toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-slate-900">
                          {s.studentProfile?.firstName && s.studentProfile?.lastName
                            ? `${s.studentProfile.firstName} ${s.studentProfile.lastName}`
                            : 'No name'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{s.email}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{formatDateTime(s.createdAt)}</td>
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
