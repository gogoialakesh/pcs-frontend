'use client';

import { useEffect, useState } from 'react';
import { Check, Mail, Phone, User } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import api from '@/lib/api';
import { formatDate, getErrorMessage, getInitials } from '@/lib/utils';
import toast from 'react-hot-toast';

const EXAMS = ['UPSC', 'APSC', 'MPSC', 'UPPSC', 'BPSC', 'RPSC', 'TNPSC', 'KPSC', 'Other'];

export default function StudentProfile() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', displayName: '', city: '', state: '', targetExam: '', targetYear: '', bio: '',
  });

  const load = async () => {
    try {
      const res = await api.get('/users/profile');
      const u = res.data.data;
      setUser(u);
      const p = u.studentProfile || {};
      setForm({
        firstName: p.firstName || '',
        lastName: p.lastName || '',
        displayName: p.displayName || '',
        city: p.city || '',
        state: p.state || '',
        targetExam: p.targetExam || '',
        targetYear: p.targetYear ? String(p.targetYear) : '',
        bio: p.bio || '',
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { targetYear, ...rest } = form;
      // Only send filled fields so empty strings don't overwrite with blanks
      const body: Record<string, any> = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== ''));
      if (targetYear) body.targetYear = Number(targetYear);
      await api.patch('/users/profile', body);
      toast.success('Profile updated');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input className="input-field" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </div>
  );

  const name = `${form.firstName} ${form.lastName}`.trim() || user?.email || 'Student';

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">My Profile</h1>
          <p className="text-slate-500 mt-1">Your personal details and exam goals</p>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading profile...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card p-6 flex flex-col items-center text-center self-start">
              <div className="w-20 h-20 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-2xl font-bold mb-4">
                {getInitials(name)}
              </div>
              <h2 className="font-semibold text-slate-900">{name}</h2>
              {form.targetExam && <span className="badge-brand mt-2">{form.targetExam} {form.targetYear}</span>}
              <div className="w-full mt-6 space-y-2 text-sm text-left">
                <div className="flex items-center gap-2 text-slate-600 min-w-0"><Mail size={14} className="flex-shrink-0" /> <span className="truncate">{user?.email}</span></div>
                {user?.phone && <div className="flex items-center gap-2 text-slate-600"><Phone size={14} /> {user.phone}</div>}
                <div className="flex items-center gap-2 text-slate-500"><User size={14} /> Member since {formatDate(user?.createdAt)}</div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="card p-6 md:col-span-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('firstName', 'First name', { maxLength: 50 })}
                {field('lastName', 'Last name', { maxLength: 50 })}
              </div>
              {field('displayName', 'Display name', { maxLength: 100, placeholder: 'Shown on your dashboard' })}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('city', 'City', { maxLength: 100 })}
                {field('state', 'State', { maxLength: 100 })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Target exam</label>
                  <select className="input-field" value={form.targetExam} onChange={(e) => setForm({ ...form, targetExam: e.target.value })}>
                    <option value="">Select</option>
                    {EXAMS.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>
                {field('targetYear', 'Target year', { type: 'number', min: 2024, max: 2040 })}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">About you</label>
                <textarea
                  className="input-field resize-none h-24"
                  maxLength={500}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  <Check size={16} className="mr-2" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
