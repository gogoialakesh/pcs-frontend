'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import Link from 'next/link';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import { mediaUrl } from '@/lib/utils';
import toast from 'react-hot-toast';
import CourseTypeBadge from '@/components/course/CourseTypeBadge';

export default function TeacherCourses() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadCourses = async () => {
    try {
      const res = await api.get('/teacher/courses');
      setCourses(res.data.data || []);
    } catch (error) {
      console.error('Failed to load courses:', error);
      toast.error('Failed to load your assigned courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const filteredCourses = courses.filter(course => 
    course.title.toLowerCase().includes(search.toLowerCase()) || 
    (course.targetExam && course.targetExam.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <TeacherLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">My Courses</h1>
          <p className="text-slate-500 mt-1">Manage the curriculum of the courses you teach</p>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="relative w-full max-w-md">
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
          
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading courses...</div>
            ) : filteredCourses.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                {search ? 'No courses match your search.' : 'You are not assigned to any courses yet.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Target Exam</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Language</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredCourses.map((course: any) => (
                    <tr key={course.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {course.thumbnailUrl ? (
                              <img src={mediaUrl(course.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <BookOpen size={20} className="text-slate-400" />
                            )}
                          </div>
                          <div>
                            <Link href={`/dashboard/teacher/courses/view?id=${course.id}`} className="font-medium text-sm text-slate-900 hover:text-brand-600">
                              {course.title}
                            </Link>
                            <CourseTypeBadge type={course.type} className="ml-2" />
                            <div className="text-xs text-slate-500">
                              {course._count?.subjects ?? 0} subjects · {course._count?.enrollments ?? 0} students
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {course.targetExam || 'General'}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {course.language}
                      </td>
                      <td className="px-6 py-4">
                        {course.isPublished ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Draft
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/dashboard/teacher/courses/view?id=${course.id}`} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                          Manage content →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </TeacherLayout>
  );
}
