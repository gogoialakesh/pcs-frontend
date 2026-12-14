'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Video, Clock, BookOpen, Star, ArrowRight } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

/** Landing-page course cards — live published courses, featured first. */
export default function FeaturedCourses() {
  const [courses, setCourses] = useState<any[] | null>(null);

  useEffect(() => {
    api.get('/courses?limit=3&sort=featured')
      .then((res) => setCourses(res.data.data.data || []))
      .catch(() => setCourses([]));
  }, []);

  if (courses === null) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card overflow-hidden animate-pulse">
            <div className="h-36 bg-slate-200" />
            <div className="p-6 space-y-3">
              <div className="h-3 bg-slate-100 rounded w-2/3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
              <div className="h-10 bg-slate-100 rounded mt-6" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="card p-12 text-center">
        <BookOpen size={36} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-600 font-medium">New courses are coming soon.</p>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.map((c) => {
        const price = Number(c.price);
        const discount = c.discountPrice != null && Number(c.discountPrice) < price ? Number(c.discountPrice) : null;
        const finalPrice = discount ?? price;
        return (
          <div key={c.id} className="card card-hover flex flex-col">
            <div className="bg-gradient-to-br from-brand-700 to-brand-900 p-6 relative rounded-t-2xl">
              <div className="flex flex-wrap gap-1.5 mb-3">
                {c.isFeatured && (
                  <span className="badge text-xs font-semibold bg-saffron-500 text-white inline-flex items-center gap-1">
                    <Star size={11} fill="currentColor" /> Featured
                  </span>
                )}
                {c.targetExam && <span className="badge text-xs font-semibold bg-white/15 text-white">{c.targetExam}</span>}
                {c.level && <span className="badge text-xs font-semibold bg-white/15 text-white">{c.level}</span>}
              </div>
              <h3 className="font-bold text-xl text-white font-display leading-tight">{c.title}</h3>
              {c.shortDesc && <p className="text-white/70 text-sm mt-2 line-clamp-2">{c.shortDesc}</p>}
            </div>

            <div className="p-6 flex flex-col flex-1">
              <div className="flex gap-4 text-sm text-slate-500 mb-4">
                {c.totalLessons > 0 && <span className="flex items-center gap-1"><Video size={14} /> {c.totalLessons} Lessons</span>}
                {c.durationMonths && <span className="flex items-center gap-1"><Clock size={14} /> {c.durationMonths} months</span>}
                <span>{c.language}</span>
              </div>

              {c.subjects?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {c.subjects.slice(0, 5).map((s: any) => (
                    <span key={s.title} className="badge-brand text-xs">{s.title}</span>
                  ))}
                </div>
              )}

              <div className="mt-auto">
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-2xl font-bold text-slate-900 font-display">
                    {finalPrice === 0 ? 'Free' : formatCurrency(finalPrice, c.currency)}
                  </span>
                  {discount != null && (
                    <>
                      <span className="text-slate-400 line-through text-sm">{formatCurrency(price, c.currency)}</span>
                      <span className="text-success-600 text-xs font-semibold">{Math.round((1 - discount / price) * 100)}% off</span>
                    </>
                  )}
                </div>
                <Link href={`/courses/view?id=${c.id}`} className="btn-primary w-full text-sm inline-flex items-center justify-center gap-1.5">
                  View Course <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
