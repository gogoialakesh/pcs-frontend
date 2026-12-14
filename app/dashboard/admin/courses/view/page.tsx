'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BookOpen, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/AdminLayout';
import CurriculumEditor from '@/components/course/CurriculumEditor';
import PricingEditor from '@/components/course/PricingEditor';
import CourseMediaEditor from '@/components/course/CourseMediaEditor';
import api from '@/lib/api';
import { getErrorMessage, mediaUrl } from '@/lib/utils';
import toast from 'react-hot-toast';
import CourseTypeBadge from '@/components/course/CourseTypeBadge';

function AdminCourseDetails() {
  const courseId = useSearchParams().get('id') ?? '';
  const [course, setCourse] = useState<any>(null);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const loadCourse = async () => {
    if (!courseId) return setLoading(false); // no ?id= → "Course not found"
    try {
      const res = await api.get(`/courses/${courseId}/admin`);
      setCourse(res.data.data);
    } catch (error) {
      console.error('Failed to load course:', error);
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  useEffect(() => {
    api.get('/users?role=TEACHER&limit=100')
      .then((res) => setTeachers(res.data.data.data || []))
      .catch(() => setTeachers([]));
  }, []);

  const togglePublish = async () => {
    try {
      await api.patch(`/courses/${courseId}`, { isPublished: !course.isPublished });
      toast.success(`Course ${course.isPublished ? 'Unpublished' : 'Published'} successfully`);
      loadCourse();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64 text-slate-500">Loading curriculum...</div>
      </AdminLayout>
    );
  }

  if (!course) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-64">
          <p className="text-slate-500 mb-4">Course not found.</p>
          <Link href="/dashboard/admin/courses" className="btn-secondary">Go Back</Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Navigation */}
        <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
          <Link href="/dashboard/admin/courses" className="hover:text-brand-600 flex items-center gap-1">
            <ArrowLeft size={16} /> Courses
          </Link>
          <span>/</span>
          <span className="text-slate-900">{course.title}</span>
        </div>

        {/* Course Header */}
        <div className="card p-6 flex items-start justify-between">
          <div className="flex gap-4">
            <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden">
              {course.thumbnailUrl ? (
                <img src={mediaUrl(course.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
              ) : (
                <BookOpen size={32} className="text-slate-300" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-slate-900 font-display">{course.title}</h1>
                <CourseTypeBadge type={course.type} className="mt-1" />
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${course.isPublished ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                  {course.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
              <p className="text-sm text-slate-500 max-w-2xl">{course.description || course.shortDesc || 'No description provided.'}</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button onClick={togglePublish} className="btn-secondary">
              {course.isPublished ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        </div>

        <CourseMediaEditor course={course} onChanged={loadCourse} />

        <PricingEditor key={`${course.price}-${course.discountPrice}`} course={course} onChanged={loadCourse} />

        <CurriculumEditor key={course.id} course={course} onChanged={loadCourse} teachers={teachers} />

      </div>
    </AdminLayout>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function AdminCourseDetailsPage() {
  return (
    <Suspense>
      <AdminCourseDetails />
    </Suspense>
  );
}
