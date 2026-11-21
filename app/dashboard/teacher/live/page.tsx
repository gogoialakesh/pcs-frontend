'use client';

import { useEffect, useState } from 'react';
import { Clock, Users, PlayCircle, Monitor, XCircle, Plus } from 'lucide-react';
import TeacherLayout from '@/components/layout/TeacherLayout';
import LiveClassRoom from '@/components/live/LiveClassRoom';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function TeacherLiveDashboard() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Scheduling + attendance state
  const [showSchedule, setShowSchedule] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ courseId: '', subjectId: '', title: '', description: '', scheduledStart: '', durationMinutes: 60 });
  const [attendanceFor, setAttendanceFor] = useState<any | null>(null);
  const [attendance, setAttendance] = useState<any[] | null>(null);

  // LiveRoom state
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState<any | null>(null);

  const loadClasses = async () => {
    try {
      // Teacher endpoint to get assigned classes
      const res = await api.get('/live/teacher/my-classes');
      setClasses(res.data.data);
    } catch (error) {
      console.error('Failed to load classes:', error);
      toast.error('Failed to load your scheduled classes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const openSchedule = async () => {
    setShowSchedule(true);
    if (courses.length) return;
    try {
      const res = await api.get('/teacher/courses');
      // Live classes belong to live courses only
      setCourses((res.data.data || []).filter((c: any) => c.type === 'LIVE'));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const selectCourse = async (courseId: string) => {
    setForm((f) => ({ ...f, courseId, subjectId: '' }));
    setSubjects([]);
    if (!courseId) return;
    try {
      const res = await api.get(`/teacher/courses/${courseId}/content`);
      setSubjects(res.data.data?.subjects || []);
    } catch {
      // Subject is optional; ignore
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.courseId || !form.title || !form.scheduledStart) return toast.error('Course, title and start time are required');
    const start = new Date(form.scheduledStart);
    if (start < new Date()) return toast.error('Start time must be in the future');
    const end = new Date(start.getTime() + Number(form.durationMinutes) * 60000);

    setSubmitting(true);
    try {
      await api.post('/teacher/live', {
        courseId: form.courseId,
        subjectId: form.subjectId || undefined,
        title: form.title,
        description: form.description || undefined,
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString(),
      });
      toast.success('Class scheduled');
      setShowSchedule(false);
      setForm({ courseId: '', subjectId: '', title: '', description: '', scheduledStart: '', durationMinutes: 60 });
      loadClasses();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const openAttendance = async (c: any) => {
    setAttendanceFor(c);
    setAttendance(null);
    try {
      const res = await api.get(`/teacher/live/${c.id}/attendance`);
      setAttendance(res.data.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setAttendanceFor(null);
    }
  };

  const handleStartClass = async (c: any) => {
    try {
      // Start the class and get the broadcasting token
      const res = await api.post(`/live/${c.id}/start`);
      const { token } = res.data.data;
      
      setActiveToken(token);
      setActiveClass(c);
      toast.success('Live broadcast started');
      loadClasses(); // Refresh list to show as LIVE
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to start broadcast');
    }
  };

  const handleEndClass = async () => {
    if (!activeClass) return;
    try {
      await api.post(`/live/${activeClass.id}/end`);
      toast.success('Broadcast ended');
      setActiveToken(null);
      setActiveClass(null);
      loadClasses();
    } catch (error: any) {
      toast.error('Failed to end class properly');
    }
  };

  if (activeToken && activeClass) {
    const serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || 'wss://apsc-fo3b9eqo.livekit.cloud';
    
    return (
      <TeacherLayout>
        <div className="flex flex-col h-[calc(100vh-6rem)]">
          <div className="flex items-center justify-between mb-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                {activeClass.title}
              </h2>
              <p className="text-sm text-slate-500">Broadcasting live to students</p>
            </div>
            <button 
              onClick={handleEndClass}
              className="btn-danger flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium transition-colors"
            >
              <XCircle size={18} /> End Broadcast
            </button>
          </div>
          
          <div className="flex-1 bg-black rounded-xl overflow-hidden shadow-2xl">
            <LiveClassRoom
              token={activeToken}
              serverUrl={serverUrl}
              isTeacher={true}
              onDisconnected={() => {
                setActiveToken(null);
                setActiveClass(null);
                loadClasses();
              }}
            />
          </div>
        </div>
      </TeacherLayout>
    );
  }

  return (
    <TeacherLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">My Live Classes</h1>
            <p className="text-slate-500 mt-1">Schedule, broadcast and review your sessions</p>
          </div>
          <button onClick={openSchedule} className="btn-primary">
            <Plus size={16} className="mr-2" /> Schedule Class
          </button>
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Monitor size={18} className="text-brand-600" /> Scheduled Sessions
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading your schedule...</div>
            ) : classes.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                You have no scheduled live classes at the moment.
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Class</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Schedule</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {classes.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-sm text-slate-900">{c.title}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {c.course?.title || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Clock size={14} className="text-slate-400" />
                          {formatDateTime(c.scheduledStart)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {c.status === 'LIVE' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                            Live Now
                          </span>
                        ) : c.status === 'ENDED' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                            Ended
                          </span>
                        ) : c.status === 'CANCELLED' ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                            Cancelled
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Scheduled
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {c.status === 'SCHEDULED' && (
                          <button 
                            onClick={() => handleStartClass(c)}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors gap-1.5"
                          >
                            <PlayCircle size={16} /> Go Live
                          </button>
                        )}
                        {c.status === 'LIVE' && (
                          <button 
                            onClick={() => handleStartClass(c)}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 rounded-lg transition-colors gap-1.5"
                          >
                            Rejoin
                          </button>
                        )}
                        {(c.status === 'LIVE' || c.status === 'ENDED') && (
                          <button
                            onClick={() => openAttendance(c)}
                            className="ml-2 inline-flex items-center justify-center px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors gap-1.5"
                          >
                            <Users size={14} /> {c._count?.attendances ?? ''} Attendance
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {showSchedule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Schedule Live Class</h2>
                <button onClick={() => setShowSchedule(false)} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={20} />
                </button>
              </div>
              <form onSubmit={handleSchedule} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course *</label>
                  <select className="input-field" value={form.courseId} onChange={(e) => selectCourse(e.target.value)} required>
                    <option value="">Select a course</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                  {!courses.length && (
                    <p className="text-xs text-slate-500 mt-1">You have no live course. Ask the admin to create a course of type &quot;Live Course&quot; and assign you to it.</p>
                  )}
                </div>
                {subjects.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                    <select className="input-field" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                      <option value="">Whole course</option>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                  <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea className="input-field resize-none h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Starts *</label>
                    <input type="datetime-local" className="input-field" value={form.scheduledStart} onChange={(e) => setForm({ ...form, scheduledStart: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Duration</label>
                    <select className="input-field" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}>
                      {[30, 45, 60, 90, 120, 180].map((m) => <option key={m} value={m}>{m} min</option>)}
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button type="button" onClick={() => setShowSchedule(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Scheduling...' : 'Schedule'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {attendanceFor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden max-h-[80vh] flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Attendance</h2>
                  <p className="text-sm text-slate-500">{attendanceFor.title}</p>
                </div>
                <button onClick={() => setAttendanceFor(null)} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={20} />
                </button>
              </div>
              <div className="overflow-y-auto">
                {attendance === null ? (
                  <div className="p-8 text-center text-slate-500">Loading...</div>
                ) : attendance.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">No students joined this class.</div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {attendance.map((a: any) => {
                      const p = a.user?.studentProfile;
                      const name = p?.displayName || (p ? `${p.firstName} ${p.lastName}` : a.user?.email);
                      return (
                        <li key={a.id} className="px-6 py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">{name}</div>
                            <div className="text-xs text-slate-500 truncate">{a.user?.email}</div>
                          </div>
                          <div className="text-xs text-slate-500 text-right flex-shrink-0">
                            <div>Joined {formatDateTime(a.joinedAt)}</div>
                            {a.leftAt && <div>Left {formatDateTime(a.leftAt)}</div>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
