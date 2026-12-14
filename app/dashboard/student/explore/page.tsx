'use client';

import { useEffect, useState } from 'react';
import StudentLayout from '@/components/layout/StudentLayout';
import CourseCatalog from '@/components/course/CourseCatalog';
import api from '@/lib/api';

export default function ExploreCourses() {
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.get('/courses/my/enrolled')
      .then((res) => setEnrolledIds(new Set((res.data.data || []).map((e: any) => e.course.id))))
      .catch(() => {});
  }, []);

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Explore Courses</h1>
          <p className="text-slate-500 mt-1">Find your next course — search, filter by exam or level, and enroll</p>
        </div>
        <CourseCatalog
          enrolledIds={enrolledIds}
          courseHref={(course, enrolled) => (enrolled ? `/dashboard/student/courses/view?id=${course.id}` : `/courses/view?id=${course.id}`)}
        />
      </div>
    </StudentLayout>
  );
}
