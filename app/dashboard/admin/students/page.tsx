'use client';

import { useEffect, useState } from 'react';
import { Users, Search, CheckCircle, XCircle } from 'lucide-react';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

import AdminLayout from '@/components/layout/AdminLayout';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/users?role=STUDENT&search=${encodeURIComponent(search)}`);
      setStudents(res.data.data.data || res.data.data.items || res.data.data || []);
    } catch (error) {
      console.error('Failed to load students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadStudents();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleToggleStatus = async (student: any) => {
    try {
      await api.patch(`/users/${student.id}/status`, { isActive: !student.isActive });
      toast.success(`Student ${student.isActive ? 'deactivated' : 'activated'} successfully`);
      loadStudents();
    } catch (error) {
      toast.error('Failed to update student status');
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Students</h1>
          <p className="text-slate-500 mt-1">Manage enrolled students and their accounts</p>
        </div>
        <div className="bg-brand-50 text-brand-700 px-4 py-2 rounded-lg text-sm font-medium border border-brand-100 flex items-center gap-2">
          <Users size={18} />
          Total Students: {students.length}
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500">Loading students...</div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No students found.
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Student</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">City/State</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Joined Date</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Status</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
                          {s.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-sm text-slate-900">
                            {s.studentProfile?.firstName ? `${s.studentProfile.firstName} ${s.studentProfile.lastName || ''}` : s.email.split('@')[0]}
                          </div>
                          <div className="text-xs text-slate-500">{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {s.studentProfile?.city ? `${s.studentProfile.city}, ${s.studentProfile.state || ''}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDateTime(s.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      {s.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle size={14} /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                          <XCircle size={14} /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleToggleStatus(s)}
                        className="text-sm font-medium text-brand-600 hover:text-brand-700"
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </div>
    </AdminLayout>
  );
}
