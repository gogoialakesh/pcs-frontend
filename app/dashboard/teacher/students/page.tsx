'use client';

import { useEffect, useState } from 'react';
import { Search, Users, Mail, Book } from 'lucide-react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import { formatDateTime, getInitials } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeacherStudents() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadStudents = async () => {
    try {
      const res = await api.get('/teacher/students');
      setEnrollments(res.data.data || []);
    } catch (error) {
      console.error('Failed to load students:', error);
      toast.error('Failed to load your students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredEnrollments = enrollments.filter(e => {
    const name = `${e.user.studentProfile?.firstName || ''} ${e.user.studentProfile?.lastName || ''}`.toLowerCase();
    const email = (e.user.email || '').toLowerCase();
    const courseTitle = (e.course?.title || '').toLowerCase();
    const q = search.toLowerCase();
    return name.includes(q) || email.includes(q) || courseTitle.includes(q);
  });

  return (
    <TeacherLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">My Students</h1>
          <p className="text-slate-500 mt-1">View students enrolled in your courses</p>
        </div>

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search students by name, email, or course..."
                className="input-field pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading students...</div>
            ) : filteredEnrollments.length === 0 ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                <Users size={48} className="text-slate-300 mb-4" />
                {search ? 'No students match your search.' : 'You have no students enrolled yet.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Student</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Enrolled Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Enrollment Date</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredEnrollments.map((enrollment: any) => {
                    const student = enrollment.user;
                    const profile = student.studentProfile || {};
                    const name = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Unknown';
                    
                    return (
                      <tr key={enrollment.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-600 flex-shrink-0 flex items-center justify-center font-bold text-sm">
                              {profile.avatarUrl ? (
                                <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover rounded-full" />
                              ) : (
                                getInitials(name)
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-sm text-slate-900">{name}</div>
                              <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Mail size={12} /> {student.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Book size={14} className="text-slate-400" />
                            {enrollment.course?.title || 'Unknown Course'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {formatDateTime(enrollment.enrolledAt)}
                        </td>
                        <td className="px-6 py-4">
                          {enrollment.isActive ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Inactive
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </TeacherLayout>
  );
}
