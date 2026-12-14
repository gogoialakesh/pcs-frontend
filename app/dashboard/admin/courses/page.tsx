'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen, Plus, Search, MoreVertical, Edit, FileText, CheckCircle, XCircle, Users
} from 'lucide-react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatCurrency, formatDateTime, getErrorMessage, mediaUrl } from '@/lib/utils';
import { uploadCourseThumbnail, THUMBNAIL_ACCEPT } from '@/lib/courseMedia';
import toast from 'react-hot-toast';
import CourseTypeBadge, { COURSE_TYPES } from '@/components/course/CourseTypeBadge';

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState<any>(null);

  // New Course Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'RECORDED',
    price: '',
    discountPrice: '',
    targetExam: '',
    language: 'English',
    level: 'Beginner'
  });
  const [thumbnail, setThumbnail] = useState<File | null>(null);

  const loadCourses = async () => {
    try {
      const [coursesRes, statsRes] = await Promise.all([
        api.get(`/courses/admin/list?search=${encodeURIComponent(search)}`),
        api.get('/courses/admin/stats').catch(() => ({ data: { data: {} } }))
      ]);
      setCourses(coursesRes.data.data.data || coursesRes.data.data.items || coursesRes.data.data.courses || []);
      setStats(statsRes.data.data);
    } catch (error) {
      console.error('Failed to load courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadCourses();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.price) {
      toast.error('Title and price are required');
      return;
    }
    if (!thumbnail) {
      toast.error('Course thumbnail is required');
      return;
    }
    if (formData.discountPrice && parseFloat(formData.discountPrice) >= parseFloat(formData.price)) {
      toast.error('Discounted price must be lower than the original price');
      return;
    }
    
    setSubmitting(true);
    try {
      const { data: { data: created } } = await api.post('/courses', {
        title: formData.title,
        type: formData.type,
        price: parseFloat(formData.price) || 0,
        discountPrice: formData.discountPrice ? parseFloat(formData.discountPrice) : undefined,
        targetExam: formData.targetExam,
        language: formData.language,
        level: formData.level,
      });
      try {
        await uploadCourseThumbnail(created.id, thumbnail);
        toast.success('Course created successfully');
      } catch (error) {
        toast.error(`Course created, but the thumbnail failed: ${getErrorMessage(error)} Upload it from the course page.`);
      }
      setIsModalOpen(false);
      setFormData({
        title: '', type: 'RECORDED', price: '', discountPrice: '', targetExam: '', language: 'English', level: 'Beginner'
      });
      setThumbnail(null);
      loadCourses();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create course');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Courses</h1>
            <p className="text-slate-500 mt-1">Manage your platform&apos;s courses and curriculums</p>
          </div>
          <button onClick={() => setIsModalOpen(true)} className="btn-primary text-sm px-4 py-2.5">
            <Plus size={16} className="mr-2" />
            New Course
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="card p-5">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <BookOpen size={18} className="text-brand-600" />
                <span className="text-sm font-medium">Total Courses</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.totalCourses || 0}</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <CheckCircle size={18} className="text-green-600" />
                <span className="text-sm font-medium">Published</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.publishedCourses || 0}</div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <Users size={18} className="text-blue-600" />
                <span className="text-sm font-medium">Total Enrollments</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.totalEnrollments || 0}</div>
            </div>
          </div>
        )}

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
            ) : courses.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                {search ? 'No courses match your search.' : 'No courses created yet.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Price</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Enrollments</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {courses.map((course: any) => {
                    const fullPrice = Number(course.price);
                    const discount = course.discountPrice != null && Number(course.discountPrice) < fullPrice ? Number(course.discountPrice) : null;
                    const finalPrice = discount ?? fullPrice;
                    return (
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
                            <div className="font-medium text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                              {course.title}
                              <CourseTypeBadge type={course.type} />
                            </div>
                            <div className="text-xs text-slate-500">{course.targetExam || 'General'} • {course.language}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-slate-900">{finalPrice === 0 ? 'Free' : formatCurrency(finalPrice)}</div>
                        {discount != null && (
                          <div className="text-xs flex items-center gap-1.5">
                            <span className="text-slate-500 line-through">{formatCurrency(fullPrice)}</span>
                            {fullPrice > 0 && (
                              <span className="text-green-700 font-semibold">{Math.round((1 - discount / fullPrice) * 100)}% off</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {course._count?.enrollments || 0}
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
                        <Link href={`/dashboard/admin/courses/view?id=${course.id}`} className="text-brand-600 hover:text-brand-700 text-sm font-medium flex items-center justify-end gap-1">
                          <Edit size={14} />
                          Manage
                        </Link>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* New Course Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Create New Course</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course Title *</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="E.g., Complete UPSC CSE 2025"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course Type *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COURSE_TYPES.map((t) => (
                      <label
                        key={t.value}
                        className={`border rounded-lg p-3 cursor-pointer text-sm ${
                          formData.type === t.value ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="courseType"
                          className="sr-only"
                          value={t.value}
                          checked={formData.type === t.value}
                          onChange={() => setFormData({ ...formData, type: t.value })}
                        />
                        <div className="font-semibold text-slate-900">{t.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{t.hint}</div>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">The type cannot be changed after the course is created.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Thumbnail *</label>
                  <input
                    type="file"
                    accept={THUMBNAIL_ACCEPT}
                    className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-medium"
                    onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
                    required
                  />
                  <p className="text-xs text-slate-400 mt-1">JPG, PNG or WebP, up to 5 MB. 16:9 works best.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Original Price (₹) *</label>
                    <input
                      type="number"
                      className="input-field"
                      placeholder="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Selling Price after Discount (₹)</label>
                    <input
                      type="number"
                      className="input-field"
                      placeholder="Optional"
                      value={formData.discountPrice}
                      onChange={(e) => setFormData({ ...formData, discountPrice: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Target Exam</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="E.g., UPSC"
                      value={formData.targetExam}
                      onChange={(e) => setFormData({ ...formData, targetExam: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Language</label>
                    <select
                      className="input-field"
                      value={formData.language}
                      onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Bilingual">Bilingual</option>
                    </select>
                  </div>
                </div>
                
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? 'Creating...' : 'Create Course'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
