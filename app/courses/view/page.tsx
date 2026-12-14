'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PlayCircle, Clock, BookOpen, Check, Star, Users, Calendar, ArrowRight, Lock } from 'lucide-react';
import Link from 'next/link';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import { formatCurrency, mediaUrl } from '@/lib/utils';
import Navbar from '@/components/layout/Navbar';
import SecureVideoPlayer from '@/components/video/SecureVideoPlayer';
import Footer from '@/components/layout/Footer';

function PublicCourse() {
  const courseId = useSearchParams().get('id') ?? '';
  const router = useRouter();
  
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  // Only signed-in visitors can be enrolled; anonymous calls would bounce to login.
  const [signedIn, setSignedIn] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [playingPreview, setPlayingPreview] = useState(false);

  useEffect(() => {
    if (!Cookies.get('refresh_token')) return;
    setSignedIn(true);
    api.get('/courses/my/enrolled')
      .then((res) => setEnrolled((res.data.data || []).some((e: any) => e.course.id === courseId)))
      .catch(() => {});
  }, [courseId]);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const res = await api.get(`/courses/public/${courseId}`);
        setCourse(res.data.data);
      } catch (error) {
        console.error('Failed to load course details:', error);
      } finally {
        setLoading(false);
      }
    };
    if (courseId) fetchCourse();
    else setLoading(false); // no ?id= → "Course not found"
  }, [courseId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center bg-slate-50">
          <div className="text-slate-500 animate-pulse">Loading course details...</div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-500">
          Course not found or is not published yet.
        </div>
        <Footer />
      </div>
    );
  }

  const fullPrice = Number(course.price);
  const discountPrice = course.discountPrice != null ? Number(course.discountPrice) : null;
  const isDiscounted = discountPrice != null && discountPrice < fullPrice;
  const price = isDiscounted ? discountPrice : fullPrice;
  const lessonCount = (course.subjects || []).reduce(
    (n: number, s: any) => n + s.modules.reduce((m: number, mod: any) => m + mod.lessons.length, 0), 0,
  );
  const checkoutHref = `/courses/checkout?id=${course.id}`;
  const enrollHref = signedIn ? checkoutHref : `/auth/login?redirect=${encodeURIComponent(checkoutHref)}`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      
      {/* Hero Section */}
      <div className="bg-slate-900 text-white pt-24 pb-16 lg:pt-32 lg:pb-24 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-brand-400 text-sm font-semibold tracking-wider uppercase">
                {course.level && <span className="px-2.5 py-1 rounded bg-brand-900/50 border border-brand-500/20">{course.level}</span>}
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700">{course.type === 'LIVE' ? 'Live Course' : 'Recorded Course'}</span>
                {course.targetExam && <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700">{course.targetExam}</span>}
              </div>
              
              <h1 className="text-4xl lg:text-5xl font-bold font-display leading-tight">{course.title}</h1>
              <p className="text-xl text-slate-400 leading-relaxed max-w-xl">{course.description}</p>
              
              <div className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
                {course.durationMonths && <div className="flex items-center gap-2"><Clock size={18} className="text-slate-500"/> {course.durationMonths} Months Access</div>}
                <div className="flex items-center gap-2"><BookOpen size={18} className="text-slate-500"/> {lessonCount} lessons</div>
                <div className="flex items-center gap-2"><Users size={18} className="text-slate-500"/> {course.language}</div>
              </div>
            </div>
            
            <div className="lg:ml-auto">
              {/* Pricing Card */}
              <div className="bg-white text-slate-900 rounded-2xl shadow-2xl max-w-md w-full relative overflow-hidden">
                {course.hasPreviewVideo ? (
                  playingPreview ? (
                    <SecureVideoPlayer coursePreviewId={course.id} className="rounded-none" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingPreview(true)}
                      className="relative aspect-video w-full bg-slate-900 flex items-center justify-center group"
                      aria-label="Play course preview"
                    >
                      {course.thumbnailUrl && (
                        <img src={mediaUrl(course.thumbnailUrl)} alt="" className="absolute inset-0 w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-slate-900/30 group-hover:bg-slate-900/40 transition-colors" />
                      <PlayCircle size={64} className="relative text-white drop-shadow-lg group-hover:scale-110 transition-transform" />
                      <span className="absolute bottom-3 left-0 right-0 text-center text-sm font-semibold text-white drop-shadow">
                        Preview this course
                      </span>
                    </button>
                  )
                ) : course.thumbnailUrl ? (
                  <img src={mediaUrl(course.thumbnailUrl)} alt={course.title} className="aspect-video w-full object-cover" />
                ) : null}
                <div className="p-8 relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-50 rounded-full blur-3xl -mr-10 -mt-10"></div>
                <div className="relative z-10">
                  <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Enrollment Fee</div>
                  <div className="flex items-end gap-3 mb-6">
                    <span className="text-5xl font-bold font-display">{price === 0 ? 'Free' : formatCurrency(price, course.currency)}</span>
                    {isDiscounted && (
                      <span className="text-xl text-slate-400 line-through mb-1">{formatCurrency(fullPrice, course.currency)}</span>
                    )}
                  </div>
                  
                  {enrolled ? (
                    <Link
                      href={`/dashboard/student/courses/view?id=${course.id}`}
                      className="flex w-full btn-primary py-4 text-lg justify-center items-center gap-2"
                    >
                      <Check size={20} /> You&apos;re enrolled — Go to course
                    </Link>
                  ) : (
                    <Link
                      href={enrollHref}
                      className="flex w-full btn-primary py-4 text-lg justify-center items-center gap-2 group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
                      <span className="relative flex items-center gap-2">Enroll Now <ArrowRight size={20} /></span>
                    </Link>
                  )}

                  <p className="text-center text-sm text-slate-500 mt-4">Includes full access to Live Classes, Recorded Lectures, and Mock Tests.</p>
                  
                  <hr className="my-6 border-slate-100" />
                  
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={18} /> High-Quality Video Lectures
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={18} /> Interactive Live Classes
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={18} /> PDF Notes & Study Materials
                    </li>
                    <li className="flex items-start gap-3 text-sm text-slate-700">
                      <Check className="text-green-500 flex-shrink-0 mt-0.5" size={18} /> Offline Video Downloads (Mobile App)
                    </li>
                  </ul>
                </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Curriculum Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-3xl">
          <h2 className="text-3xl font-bold text-slate-900 font-display mb-8">Course Curriculum</h2>
          
          <div className="space-y-6">
            {course.subjects && course.subjects.length > 0 ? (
              course.subjects.map((subject: any, index: number) => (
                <div key={subject.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="p-5 bg-slate-50 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900 text-lg flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm">
                        {index + 1}
                      </div>
                      {subject.title}
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {subject.modules.flatMap((m: any) => m.lessons).length === 0 ? (
                      <div className="p-4 text-sm text-slate-500 italic">No lessons published yet.</div>
                    ) : (
                      subject.modules.flatMap((m: any) => m.lessons).slice(0, 5).map((lesson: any) => (
                        <div key={lesson.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <PlayCircle className="text-slate-400" size={20} />
                            <span className="font-medium text-slate-700">{lesson.title}</span>
                          </div>
                          {lesson.isFree ? (
                            <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-1 rounded">FREE PREVIEW</span>
                          ) : (
                            <Lock size={16} className="text-slate-300" />
                          )}
                        </div>
                      ))
                    )}
                    {subject.modules.flatMap((m: any) => m.lessons).length > 5 && (
                      <div className="p-4 text-center text-sm font-medium text-brand-600 bg-brand-50 cursor-pointer">
                        + {subject.modules.flatMap((m: any) => m.lessons).length - 5} more lessons
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-slate-500 italic">Curriculum is being updated...</div>
            )}
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function PublicCoursePage() {
  return (
    <Suspense>
      <PublicCourse />
    </Suspense>
  );
}
