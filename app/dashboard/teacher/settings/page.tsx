'use client';

import { useEffect, useState } from 'react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { User, Mail, Briefcase, GraduationCap, FileText, Check } from 'lucide-react';

export default function TeacherSettings() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    displayName: '',
    bio: '',
    qualification: '',
    specialization: ''
  });

  const loadProfile = async () => {
    try {
      const res = await api.get('/users/profile');
      const user = res.data.data || res.data;
      setProfile(user);
      
      const teacherProfile = user.teacherProfile || {};
      
      setFormData({
        firstName: teacherProfile.firstName || '',
        lastName: teacherProfile.lastName || '',
        displayName: teacherProfile.displayName || '',
        bio: teacherProfile.bio || '',
        qualification: teacherProfile.qualification || '',
        specialization: Array.isArray(teacherProfile.specialization) 
          ? teacherProfile.specialization.join(', ') 
          : (teacherProfile.specialization || '')
      });
    } catch (error) {
      console.error('Failed to load profile:', error);
      toast.error('Failed to load your profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.patch('/teacher/profile', formData);
      toast.success('Profile updated successfully');
      loadProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TeacherLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Profile Settings</h1>
          <p className="text-slate-500 mt-1">Manage your personal information and teacher profile</p>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading your profile...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="col-span-1 space-y-6">
              <div className="card p-6 flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-3xl mb-4">
                  {profile?.teacherProfile?.firstName?.[0] || profile?.email?.[0]?.toUpperCase()}
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {profile?.teacherProfile?.displayName || profile?.email?.split('@')[0]}
                </h2>
                <p className="text-sm text-slate-500 mb-4">{profile?.email}</p>
                <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  Teacher Account
                </div>
              </div>
            </div>

            <div className="col-span-2">
              <div className="card">
                <div className="p-6 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <User size={20} className="text-brand-600" />
                    Personal Information
                  </h2>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
                    <input
                      type="text"
                      className="input-field"
                      value={formData.displayName}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      placeholder="How students will see your name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                      <FileText size={16} className="text-slate-400" /> Bio
                    </label>
                    <textarea
                      className="input-field min-h-[100px]"
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Tell students about yourself..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                        <GraduationCap size={16} className="text-slate-400" /> Qualification
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.qualification}
                        onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                        placeholder="E.g., Ph.D. in Physics"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                        <Briefcase size={16} className="text-slate-400" /> Specialization
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.specialization}
                        onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                        placeholder="Comma separated values"
                      />
                      <p className="text-xs text-slate-500 mt-1">E.g., Quantum Mechanics, Relativity</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button type="submit" disabled={submitting} className="btn-primary">
                      {submitting ? 'Saving...' : (
                        <>
                          <Check size={16} className="mr-2" />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
