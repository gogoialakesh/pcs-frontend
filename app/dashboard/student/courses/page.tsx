'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Play, Search, Compass } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import api from '@/lib/api';
import { formatDate, getErrorMessage, mediaUrl } from '@/lib/utils';
import toast from 'react-hot-toast';
import CourseTypeBadge from '@/components/course/CourseTypeBadge';

export default function StudentCourses() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/courses/my/enrolled'),
      api.get('/student/progress').catch(() => null),
    ])
      .then(([enrolledRes, progressRes]) => {
        setEnrollments(enrolledRes.data.data || []);
        const byCourse: Record<string, number> = {};
        progressRes?.data.data?.courses?.forEach((c: any) => { byCourse[c.course.id] = c.percent; });
        setProgress(byCourse);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((e) =>
    e.course.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">My Courses</h1>
            <p className="text-slate-500 mt-1">Pick up where you left off</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <Link href="/dashboard/student/explore" className="btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap">
            <Compass size={16} /> Explore Courses
          </Link>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search courses..."
              className="input-field pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          </div>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading your courses...</div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <BookOpen size={40} className="mx-auto mb-3 text-slate-300" />
            <p className="text-slate-500 mb-4">
              {search ? 'No courses match your search.' : "You aren't enrolled in any courses yet."}
            </p>
            {!search && <Link href="/dashboard/student/explore" className="btn-primary inline-flex">Explore Courses</Link>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((e) => {
              const pct = progress[e.course.id] ?? 0;
              return (
                <Link key={e.id} href={`/dashboard/student/courses/view?id=${e.course.id}`} className="card card-hover overflow-hidden group">
                  <div className="h-36 bg-gradient-to-br from-brand-600 to-brand-800 relative flex items-center justify-center">
                    {e.course.thumbnailUrl ? (
                      <img src={mediaUrl(e.course.thumbnailUrl)} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      <BookOpen size={40} className="text-white/40" />
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <Play size={36} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                    <div>
                      {e.course.targetExam && <span className="badge-brand mb-2 inline-block">{e.course.targetExam}</span>}
                      <CourseTypeBadge type={e.course.type} className="mb-2 ml-1.5" />
                      <h2 className="font-semibold text-slate-900 group-hover:text-brand-600 transition-colors">{e.course.title}</h2>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Progress</span>
                        <span className="font-medium text-slate-700">{pct}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    {e.expiresAt && (
                      <p className="text-xs text-slate-400">Access until {formatDate(e.expiresAt)}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
