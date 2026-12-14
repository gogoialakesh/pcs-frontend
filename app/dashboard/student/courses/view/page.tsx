'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Circle, ChevronDown, ChevronRight, Download, FileText, Lock } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import SecureVideoPlayer from '@/components/video/SecureVideoPlayer';
import { LessonIcon, lessonTypeLabel } from '@/components/course/lessonTypes';
import api from '@/lib/api';
import { formatDateTime, formatDuration, getErrorMessage, getErrorCode } from '@/lib/utils';
import { openMaterial, formatFileSize } from '@/lib/materials';
import toast from 'react-hot-toast';

function StudentLearn() {
  const courseId = useSearchParams().get('id') ?? '';
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notEnrolled, setNotEnrolled] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [materials, setMaterials] = useState<any[]>([]);

  const loadCourse = async () => {
    if (!courseId) return setLoading(false); // no ?id= → "Course not found"
    try {
      const res = await api.get(`/student/courses/${courseId}/learn`);
      setCourse(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
      setNotEnrolled(getErrorCode(err) === 'NOT_ENROLLED');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const lessons = useMemo(
    () => course?.subjects.flatMap((s: any) => s.modules.flatMap((m: any) => m.lessons)) || [],
    [course],
  );

  // Default to the first incomplete lesson
  useEffect(() => {
    if (!activeLessonId && lessons.length) {
      setActiveLessonId((lessons.find((l: any) => !l.completed) || lessons[0]).id);
    }
  }, [lessons, activeLessonId]);

  const activeLesson = lessons.find((l: any) => l.id === activeLessonId);
  // Where the open class sits in the course: Subject › Module
  const activePath = useMemo(() => {
    for (const subject of course?.subjects || []) {
      for (const mod of subject.modules) {
        if (mod.lessons.some((l: any) => l.id === activeLessonId)) return { subject: subject.title, module: mod.title };
      }
    }
    return null;
  }, [course, activeLessonId]);

  useEffect(() => {
    setMaterials([]);
    if (!activeLesson?._count?.materials) return;
    api.get(`/materials/lesson/${activeLesson.id}`)
      .then((res) => setMaterials(res.data.data || []))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [activeLesson?.id]);

  const toggleModule = (id: string) => {
    const next = new Set(collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsed(next);
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64 text-slate-500">Loading course...</div>
      </StudentLayout>
    );
  }

  if (error || !course) {
    return (
      <StudentLayout>
        <div className="card p-12 text-center max-w-lg mx-auto">
          <Lock size={36} className="mx-auto mb-3 text-slate-300" />
          <p className="text-slate-600 mb-4">{error || 'Course not found.'}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {notEnrolled && (
              <Link href={`/courses/checkout?id=${courseId}`} className="btn-primary inline-flex">Buy this course</Link>
            )}
            <Link href="/dashboard/student/courses" className="btn-secondary inline-flex">Back to My Courses</Link>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const completedCount = lessons.filter((l: any) => l.completed).length;

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4 text-sm font-medium text-slate-500">
          <Link href="/dashboard/student/courses" className="hover:text-brand-600 flex items-center gap-1">
            <ArrowLeft size={16} /> My Courses
          </Link>
          <span>/</span>
          <span className="text-slate-900 truncate">{course.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Lesson content ───────────────────────────── */}
          <div className="lg:col-span-2 space-y-4 min-w-0">
            {!activeLesson ? (
              <div className="card p-12 text-center text-slate-500">This course has no published lessons yet.</div>
            ) : (
              <>
                {activeLesson.type === 'RECORDED_VIDEO' && activeLesson.video?.status === 'READY' ? (
                  <SecureVideoPlayer key={activeLesson.video.id} videoId={activeLesson.video.id} onEnded={loadCourse} />
                ) : activeLesson.type === 'RECORDED_VIDEO' ? (
                  <div className="aspect-video bg-slate-900 rounded-2xl flex items-center justify-center text-slate-300 text-sm">
                    {activeLesson.video ? 'This video is still processing. Check back soon.' : 'The video for this lesson has not been uploaded yet.'}
                  </div>
                ) : activeLesson.type === 'LIVE_CLASS' ? (
                  <div className="aspect-video bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl flex flex-col items-center justify-center text-center text-white p-6">
                    <LessonIcon type="LIVE_CLASS" size={36} />
                    <p className="mt-3 font-medium">Live class</p>
                    {activeLesson.liveClass && (
                      <p className="text-sm text-slate-300 mt-1">
                        {activeLesson.liveClass.status === 'ENDED' ? 'This class has ended.' : `Scheduled for ${formatDateTime(activeLesson.liveClass.scheduledStart)}`}
                      </p>
                    )}
                    <Link href="/dashboard/student/live" className="btn-primary mt-4">Go to Live Classes</Link>
                  </div>
                ) : null}

                <div className="card p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-brand-600 mb-1">
                    <LessonIcon type={activeLesson.type} size={12} /> {lessonTypeLabel(activeLesson.type)}
                    {activeLesson.durationSeconds ? <span className="text-slate-400">· {formatDuration(activeLesson.durationSeconds)}</span> : null}
                  </div>
                  {activePath && (
                    <p className="text-xs text-slate-500 mb-1">{activePath.subject} <span className="text-slate-300">›</span> {activePath.module}</p>
                  )}
                  <h1 className="text-xl font-bold text-slate-900 font-display">{activeLesson.title}</h1>
                  {activeLesson.teacher?.displayName && (
                    <p className="text-sm text-slate-500 mt-1">by {activeLesson.teacher.displayName}</p>
                  )}
                  {activeLesson.description && (
                    <p className="text-sm text-slate-600 mt-4 whitespace-pre-line">{activeLesson.description}</p>
                  )}
                </div>

                {activeLesson._count?.materials > 0 && (
                  <div className="card p-6">
                    <h2 className="font-semibold text-slate-900 mb-3">Study Materials</h2>
                    <ul className="divide-y divide-slate-100">
                      {materials.map((m) => (
                        <li key={m.id} className="py-3 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText size={18} className="text-slate-400 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">{m.title}</div>
                              <div className="text-xs text-slate-500">{m.type} {formatFileSize(m.fileSizeBytes) && `· ${formatFileSize(m.fileSizeBytes)}`}</div>
                            </div>
                          </div>
                          <button onClick={() => openMaterial(m.id)} className="btn-secondary text-sm py-1.5 px-3 flex-shrink-0">
                            <Download size={14} className="mr-1.5" /> Open
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Curriculum sidebar ───────────────────────── */}
          <aside className="card overflow-hidden self-start lg:sticky lg:top-6">
            <div className="p-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900 truncate">{course.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{completedCount} of {lessons.length} classes done</p>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                <div className="h-full bg-brand-600" style={{ width: `${lessons.length ? (completedCount / lessons.length) * 100 : 0}%` }} />
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {/* Same structure the teacher builds: Subject → Module → Lessons */}
              {course.subjects.map((subject: any, si: number) => {
                const subjectLessons = subject.modules.flatMap((m: any) => m.lessons);
                const subjectOpen = !collapsed.has(subject.id);
                return (
                  <div key={subject.id} className="border-b border-slate-100 last:border-b-0">
                    <button
                      onClick={() => toggleModule(subject.id)}
                      aria-expanded={subjectOpen}
                      className="w-full px-4 py-3 flex items-center gap-2 text-left bg-slate-50 hover:bg-slate-100"
                    >
                      {subjectOpen ? <ChevronDown size={16} className="text-slate-500 flex-shrink-0" /> : <ChevronRight size={16} className="text-slate-500 flex-shrink-0" />}
                      <span className="flex-1 min-w-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Subject {si + 1}</span>
                        <span className="block text-sm font-semibold text-slate-900 truncate">{subject.title}</span>
                      </span>
                      <span className="text-xs text-slate-500 flex-shrink-0">
                        {subjectLessons.filter((l: any) => l.completed).length}/{subjectLessons.length}
                      </span>
                    </button>
                    {subjectOpen && !subject.modules.length && (
                      <p className="pl-10 pr-4 py-2.5 text-xs text-slate-400">No modules yet.</p>
                    )}
                    {subjectOpen && subject.modules.map((module: any, mi: number) => {
                      const moduleOpen = !collapsed.has(module.id);
                      return (
                        <div key={module.id}>
                          <button
                            onClick={() => toggleModule(module.id)}
                            aria-expanded={moduleOpen}
                            className="w-full pl-8 pr-4 py-2.5 flex items-center gap-2 text-left text-sm font-medium text-slate-800 hover:bg-slate-50"
                          >
                            {moduleOpen ? <ChevronDown size={15} className="text-slate-400 flex-shrink-0" /> : <ChevronRight size={15} className="text-slate-400 flex-shrink-0" />}
                            <span className="flex-1 truncate">Module {mi + 1}: {module.title}</span>
                            <span className="text-xs font-normal text-slate-400 flex-shrink-0">
                              {module.lessons.length} {module.lessons.length === 1 ? 'class' : 'classes'}
                            </span>
                          </button>
                          {moduleOpen && !module.lessons.length && (
                            <p className="pl-14 pr-4 py-2 text-xs text-slate-400">No classes yet.</p>
                          )}
                          {moduleOpen && module.lessons.map((lesson: any) => (
                            <button
                              key={lesson.id}
                              onClick={() => setActiveLessonId(lesson.id)}
                              className={`w-full pl-14 pr-4 py-2.5 flex items-center gap-3 text-left text-sm transition-colors ${
                                lesson.id === activeLessonId ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {lesson.completed
                                ? <CheckCircle2 size={16} className="text-green-600 flex-shrink-0" />
                                : <Circle size={16} className="text-slate-300 flex-shrink-0" />}
                              <span className="flex-1 truncate">{lesson.title}</span>
                              <span className="text-slate-400 flex-shrink-0"><LessonIcon type={lesson.type} size={12} /></span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </StudentLayout>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function StudentLearnPage() {
  return (
    <Suspense>
      <StudentLearn />
    </Suspense>
  );
}
