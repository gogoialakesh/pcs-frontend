'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Video, Users, Play, Clock, Calendar, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeacherDashboard() {
  const [data, setData] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [meRes, dashboardRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/teacher/dashboard')
        ]);
        setUser(meRes.data.data);
        setData(dashboardRes.data.data);
      } catch (error) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <TeacherLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-slate-500">
            <svg className="animate-spin h-6 w-6 text-brand-600" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading your dashboard...
          </div>
        </div>
      </TeacherLayout>
    );
  }

  const { stats, upcomingLiveClasses } = data || {};
  const name = user?.teacherProfile?.displayName || user?.teacherProfile?.firstName || 'Teacher';

  return (
    <TeacherLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-12">
        {/* Header */}
        <div className="bg-slate-900 text-white rounded-2xl p-8 relative overflow-hidden shadow-xl">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold font-display mb-2">Welcome back, {name}!</h1>
              <p className="text-slate-300 max-w-xl">
                Ready for today&apos;s classes? You have {upcomingLiveClasses?.length || 0} live sessions scheduled.
              </p>
            </div>
            <div className="flex gap-3">
              <Link href="/dashboard/teacher/live" className="btn-primary py-3 px-6 shadow-lg shadow-brand-500/30">
                <Play size={18} className="mr-2" /> Go Live Now
              </Link>
            </div>
          </div>
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl"></div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
              <BookOpen size={24} />
            </div>
            <div className="text-3xl font-bold text-slate-900 font-display">{stats?.activeCourses || 0}</div>
            <div className="text-sm font-medium text-slate-500 mt-1">Active Courses</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4">
              <Users size={24} />
            </div>
            <div className="text-3xl font-bold text-slate-900 font-display">{stats?.totalStudents || 0}</div>
            <div className="text-sm font-medium text-slate-500 mt-1">Total Students Enrolled</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center mb-4">
              <Video size={24} />
            </div>
            <div className="text-3xl font-bold text-slate-900 font-display">{stats?.totalVideos || 0}</div>
            <div className="text-sm font-medium text-slate-500 mt-1">Video Lectures</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-4">
              <Play size={24} />
            </div>
            <div className="text-3xl font-bold text-slate-900 font-display">{stats?.upcomingLiveClassesCount || 0}</div>
            <div className="text-sm font-medium text-slate-500 mt-1">Upcoming Live Classes</div>
          </div>
        </div>

        {/* Schedule */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="text-slate-500" size={20} /> My Schedule (Upcoming Live Classes)
            </h2>
          </div>
          
          <div className="divide-y divide-slate-100">
            {!upcomingLiveClasses || upcomingLiveClasses.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <CheckCircle size={40} className="mx-auto mb-3 text-green-300" />
                <p>No upcoming live classes scheduled.</p>
              </div>
            ) : (
              upcomingLiveClasses.map((cls: any) => (
                <div key={cls.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                  <div className="flex gap-4 items-start">
                    <div className="bg-brand-50 text-brand-600 p-3 rounded-xl border border-brand-100 flex-shrink-0">
                      <Clock size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{cls.title}</h3>
                      <div className="text-sm text-slate-500 mt-1 flex items-center gap-3">
                        <span className="font-medium bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                          {cls.subject?.title}
                        </span>
                        <span>{formatDateTime(cls.scheduledStart)}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <Link href="/dashboard/teacher/live" className="btn-primary py-2 px-5 w-full md:w-auto text-center">
                      Launch Studio
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </TeacherLayout>
  );
}
