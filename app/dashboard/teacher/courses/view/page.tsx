'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import CurriculumEditor from '@/components/course/CurriculumEditor';
import api from '@/lib/api';
import { getErrorMessage, mediaUrl } from '@/lib/utils';
import toast from 'react-hot-toast';
import CourseTypeBadge from '@/components/course/CourseTypeBadge';

function TeacherCourseContent() {
  const courseId = useSearchParams().get('id') ?? '';
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadCourse = async () => {
    if (!courseId) return setLoading(false); // no ?id= → "Course not found"
    try {
      const res = await api.get(`/teacher/courses/${courseId}/content`);
      setCourse(res.data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  if (loading) {
    return (
      <TeacherLayout>
        <div className="flex items-center justify-center h-64 text-slate-500">Loading curriculum...</div>
      </TeacherLayout>
    );
  }

  if (!course) {
    return (
      <TeacherLayout>
        <div className="flex flex-col items-center justify-center h-64">
          <p className="text-slate-500 mb-4">Course not found or not assigned to you.</p>
          <Link href="/dashboard/teacher/courses" className="btn-secondary">Go Back</Link>
        </div>
      </TeacherLayout>
    );
  }

  return (
    <TeacherLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
          <Link href="/dashboard/teacher/courses" className="hover:text-brand-600 flex items-center gap-1">
            <ArrowLeft size={16} /> My Courses
          </Link>
          <span>/</span>
          <span className="text-slate-900 truncate">{course.title}</span>
        </div>

        <div className="card p-6 flex gap-4">
          <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
            {course.thumbnailUrl ? (
              <img src={mediaUrl(course.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
            ) : (
              <BookOpen size={28} className="text-slate-300" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 font-display">{course.title}</h1>
                <CourseTypeBadge type={course.type} className="mt-1" />
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${course.isPublished ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                {course.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Add modules and lessons, link lecture videos and upload study materials. Lessons stay hidden from students until published.
            </p>
          </div>
        </div>

        <CurriculumEditor key={course.id} course={course} onChanged={loadCourse} />
      </div>
    </TeacherLayout>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function TeacherCourseContentPage() {
  return (
    <Suspense>
      <TeacherCourseContent />
    </Suspense>
  );
}
