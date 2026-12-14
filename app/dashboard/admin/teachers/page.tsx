'use client';

import { useEffect, useState } from 'react';
import { Users, Search, MoreVertical, Shield, CheckCircle, XCircle, Copy } from 'lucide-react';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

import AdminLayout from '@/components/layout/AdminLayout';

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Invite Teacher Modal State
  const emptyForm = { firstName: '', lastName: '', email: '', phone: '', qualification: '', specialization: '' };
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  // Login details for the teacher just created — shown once, never stored.
  const [created, setCreated] = useState<{ email: string; temporaryPassword: string; emailSent?: boolean } | null>(null);

  const loadTeachers = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/users?role=TEACHER&search=${encodeURIComponent(search)}`);
      // Use standard pagination fallback
      setTeachers(res.data.data.data || res.data.data.items || res.data.data || []);
    } catch (error) {
      console.error('Failed to load teachers:', error);
      toast.error('Failed to load teachers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadTeachers();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleToggleStatus = async (teacher: any) => {
    try {
      await api.patch(`/users/${teacher.id}/status`, { isActive: !teacher.isActive });
      toast.success(`Teacher ${teacher.isActive ? 'deactivated' : 'activated'} successfully`);
      loadTeachers();
    } catch (error) {
      toast.error('Failed to update teacher status');
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCreated(null);
    setFormData(emptyForm);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/users/teachers', {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        qualification: formData.qualification.trim() || undefined,
        specialization: formData.specialization.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setCreated({
        email: res.data.data.user.email,
        temporaryPassword: res.data.data.temporaryPassword,
        emailSent: res.data.data.emailSent,
      });
      toast.success(
        res.data.data.emailSent
          ? 'Teacher account created and credentials emailed'
          : 'Teacher account created (share login details manually)',
      );
      loadTeachers();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const copyLoginDetails = async () => {
    if (!created) return;
    const text = `PCS Academy teacher login\nURL: ${window.location.origin}/auth/login\nEmail: ${created.email}\nTemporary password: ${created.temporaryPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Login details copied');
    } catch {
      toast.error('Could not copy — select and copy the details manually');
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Teachers</h1>
          <p className="text-slate-500 mt-1">Manage platform instructors and their access</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary py-2.5">
          <Shield size={18} /> Invite Teacher
        </button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search teachers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500">Loading teachers...</div>
          ) : teachers.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No teachers found.
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Teacher</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Role</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Joined Date</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Status</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((t: any) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                          {t.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-sm text-slate-900">{t.teacherProfile?.displayName || t.email.split('@')[0]}</div>
                          <div className="text-xs text-slate-500">{t.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-800">
                        {t.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      {t.isActive ? (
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
                        onClick={() => handleToggleStatus(t)}
                        className="text-sm font-medium text-brand-600 hover:text-brand-700"
                      >
                        {t.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {/* Invite Teacher Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{created ? 'Teacher Account Created' : 'Invite Teacher'}</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <XCircle size={20} />
              </button>
            </div>

            {created ? (
              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600">
                  {created.emailSent
                    ? `Login credentials and the portal URL have been emailed to ${created.email}. The temporary password is shown here once as a backup.`
                    : 'Automatic email delivery was unavailable — share these login details with the teacher. The password is shown only once.'}
                </p>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm font-mono">
                  <div><span className="text-slate-500">Email:</span> {created.email}</div>
                  <div><span className="text-slate-500">Password:</span> {created.temporaryPassword}</div>
                </div>
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={copyLoginDetails} className="btn-secondary flex items-center gap-2">
                    <Copy size={16} /> Copy details
                  </button>
                  <button type="button" onClick={closeModal} className="btn-primary">Done</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
                    <input type="text" className="input-field" value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} required minLength={2} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
                    <input type="text" className="input-field" value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                  <input type="email" className="input-field" placeholder="teacher@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input type="tel" className="input-field" placeholder="Optional — 10-digit mobile number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} pattern="[6-9][0-9]{9}" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                  <input type="text" className="input-field" placeholder="E.g., M.A. Political Science" value={formData.qualification} onChange={(e) => setFormData({ ...formData, qualification: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subjects</label>
                  <input type="text" className="input-field" placeholder="E.g., Polity, Governance (comma separated)" value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} />
                </div>
                <p className="text-xs text-slate-400">A temporary password is generated and emailed to the teacher with the login URL.</p>
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? 'Creating...' : 'Create Teacher'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      </div>
    </AdminLayout>
  );
}
