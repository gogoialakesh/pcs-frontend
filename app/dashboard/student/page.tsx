'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen, Video, Clock, Award, TrendingUp, Bell, Play,
  Calendar, Users, ChevronRight, Download, BarChart2, Zap,
} from 'lucide-react';
import Link from 'next/link';
import api from '@/lib/api';
import { formatDateTime, formatDuration } from '@/lib/utils';

// Layout import would be used in production; for clarity it's inlined here
import StudentLayout from '@/components/layout/StudentLayout';

interface DashboardStats {
  activeEnrollments: number;
  classesAttended: number;
  upcomingLiveClasses: any[];
}

interface Enrollment {
  id: string;
  course: {
    id: string;
    title: string;
    slug: string;
    thumbnailUrl: string;
    targetExam: string;
    totalLessons: number;
  };
  expiresAt: string | null;
}

export default function StudentDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function load() {
      try {
        const [userRes, statsRes, enrollRes, announcementsRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/users/dashboard/stats'),
          api.get('/courses/my/enrolled'),
          api.get('/announcements/my').catch(() => ({ data: { data: [] } })),
        ]);
        setUser(userRes.data.data);
        setStats(statsRes.data.data);
        setEnrollments(enrollRes.data.data);
        setAnnouncements(announcementsRes.data.data || []);
      } catch (error) {
        console.error('Dashboard load error:', error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const firstName = user?.studentProfile?.firstName || 'Student';

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-slate-500">
            <svg className="animate-spin h-6 w-6 text-brand-600" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading your dashboard...
          </div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* ── Greeting ─────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">
              Good morning, {firstName}! 👋
            </h1>
            <p className="text-slate-500 mt-1">
              Continue your preparation — every day counts.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/dashboard/student/courses" className="btn-primary text-sm px-5 py-2.5">
              <Play size={16} className="mr-2" />
              Continue Learning
            </Link>
          </div>
        </div>

        {/* ── Stats ────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Active Courses',
              value: stats?.activeEnrollments ?? 0,
              icon: BookOpen,
              color: 'text-blue-600 bg-blue-50',
              change: null,
            },
            {
              label: 'Classes Attended',
              value: stats?.classesAttended ?? 0,
              icon: Video,
              color: 'text-purple-600 bg-purple-50',
              change: null,
            },
            {
              label: 'Upcoming Classes',
              value: stats?.upcomingLiveClasses?.length ?? 0,
              icon: Calendar,
              color: 'text-saffron-600 bg-saffron-50',
              change: null,
            },
            {
              label: 'Courses Enrolled',
              value: enrollments.length,
              icon: Award,
              color: 'text-green-600 bg-green-50',
              change: null,
            },
          ].map((s) => (
            <div key={s.label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon size={20} />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900 font-display">{s.value}</div>
              <div className="text-sm text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── My Courses ──────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">My Courses</h2>
                <Link href="/dashboard/student/courses" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
                  View all <ChevronRight size={14} />
                </Link>
              </div>
              <div className="divide-y divide-slate-50">
                {enrollments.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">
                    <BookOpen size={40} className="mx-auto mb-3 text-slate-300" />
                    <p className="font-medium">No courses yet</p>
                    <p className="text-sm mt-1">Explore our courses and start learning</p>
                    <Link href="/courses" className="btn-primary mt-4 inline-flex text-sm px-5 py-2.5">
                      Browse Courses
                    </Link>
                  </div>
                ) : (
                  enrollments.slice(0, 4).map((e) => (
                    <div key={e.id} className="p-5 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                      <div className="w-14 h-14 bg-gradient-to-br from-brand-600 to-brand-800 rounded-xl flex items-center justify-center shrink-0">
                        <BookOpen size={22} className="text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-900 truncate">{e.course.title}</div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-slate-500">{e.course.totalLessons} lessons</span>
                          {e.course.targetExam && (
                            <span className="badge-brand text-xs">{e.course.targetExam}</span>
                          )}
                          {e.expiresAt && (
                            <span className="text-xs text-slate-400">
                              Valid till {new Date(e.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          )}
                        </div>
                      </div>
                      <Link
                        href={`/dashboard/student/courses/${e.course.id}`}
                        className="btn-ghost text-xs py-1.5"
                      >
                        Continue <ChevronRight size={14} />
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ── Upcoming Live Classes ──────────────────────── */}
            <div className="card">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">Upcoming Live Classes</h2>
                <Link href="/dashboard/student/live" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
                  View all <ChevronRight size={14} />
                </Link>
              </div>
              <div className="divide-y divide-slate-50">
                {!stats?.upcomingLiveClasses?.length ? (
                  <div className="p-8 text-center text-slate-500">
                    <Calendar size={40} className="mx-auto mb-3 text-slate-300" />
                    <p className="font-medium">No upcoming classes</p>
                    <p className="text-sm mt-1">Check back later for scheduled live sessions</p>
                  </div>
                ) : (
                  stats.upcomingLiveClasses.map((cls: any) => (
                    <div key={cls.id} className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center shrink-0">
                          <Video size={20} className="text-green-600" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">{cls.title}</div>
                          <div className="text-sm text-slate-500 mt-0.5">
                            {cls.teacher?.displayName} · {cls.subject?.title}
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="flex items-center gap-1 text-xs text-slate-500">
                              <Clock size={12} />
                              {formatDateTime(cls.scheduledStart)}
                            </span>
                          </div>
                        </div>
                        <Link
                          href={`/dashboard/student/live/${cls.id}`}
                          className="btn-primary text-xs px-4 py-2"
                        >
                          Join
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* ── Sidebar ──────────────────────────────────────── */}
          <div className="space-y-6">
            {/* Announcements */}
            <div className="card">
              <div className="flex items-center gap-2 p-5 border-b border-slate-100">
                <Bell size={18} className="text-brand-600" />
                <h2 className="font-semibold text-slate-900">Announcements</h2>
              </div>
              <div className="p-4 space-y-3">
                {announcements.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">No announcements yet</p>
                ) : (
                  announcements.slice(0, 4).map((a: any) => (
                    <div key={a.id} className="p-3 bg-slate-50 rounded-xl">
                      {a.isPinned && (
                        <span className="badge-brand text-xs mb-1">📌 Pinned</span>
                      )}
                      <div className="text-sm font-medium text-slate-900">{a.title}</div>
                      <div className="text-xs text-slate-500 mt-1 line-clamp-2">{a.content}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick actions */}
            <div className="card p-5">
              <h2 className="font-semibold text-slate-900 mb-4">Quick Access</h2>
              <div className="space-y-2">
                {[
                  { icon: Video, label: 'Recorded Classes', href: '/dashboard/student/courses', color: 'text-blue-600' },
                  { icon: BarChart2, label: 'Test Series', href: '/dashboard/student/tests', color: 'text-purple-600' },
                  { icon: Download, label: 'Study Materials', href: '/dashboard/student/materials', color: 'text-green-600' },
                  { icon: TrendingUp, label: 'My Progress', href: '/dashboard/student/progress', color: 'text-saffron-600' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                  >
                    <div className={`${item.color}`}>
                      <item.icon size={18} />
                    </div>
                    <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">
                      {item.label}
                    </span>
                    <ChevronRight size={14} className="ml-auto text-slate-400 group-hover:text-slate-600" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
