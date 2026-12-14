'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, PlayCircle, Video } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function StudentProgress() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/student/progress')
      .then((res) => setData(res.data.data))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const totals = data?.totals;

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">My Progress</h1>
          <p className="text-slate-500 mt-1">
            Lessons count as complete once you&apos;ve watched the video or attended the live class.
          </p>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading progress...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Enrolled Courses', value: totals?.enrolledCourses ?? 0, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
                { label: 'Lessons Completed', value: totals?.completedLessons ?? 0, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
                { label: 'Watch Sessions', value: totals?.watchSessions ?? 0, icon: PlayCircle, color: 'text-purple-600 bg-purple-50' },
                { label: 'Live Classes Attended', value: totals?.liveClassesAttended ?? 0, icon: Video, color: 'text-saffron-600 bg-saffron-50' },
              ].map((s) => (
                <div key={s.label} className="card p-5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                    <s.icon size={20} />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 font-display">{s.value}</div>
                  <div className="text-sm text-slate-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="px-6 py-5 border-b border-slate-100">
                <h2 className="font-semibold text-slate-900">Course Progress</h2>
              </div>
              {!data?.courses?.length ? (
                <div className="p-12 text-center text-slate-500">Enroll in a course to start tracking progress.</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.courses.map((c: any) => (
                    <li key={c.course.id} className="p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="min-w-0">
                          <Link href={`/dashboard/student/courses/view?id=${c.course.id}`} className="font-medium text-slate-900 hover:text-brand-600">
                            {c.course.title}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {c.completedLessons} of {c.totalLessons} lessons
                            {c.lastActivityAt && ` · Last activity ${formatDateTime(c.lastActivityAt)}`}
                          </div>
                        </div>
                        <span className="text-lg font-bold text-slate-900 font-display">{c.percent}%</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${c.percent === 100 ? 'bg-green-500' : 'bg-brand-600'}`}
                          style={{ width: `${c.percent}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </StudentLayout>
  );
}
