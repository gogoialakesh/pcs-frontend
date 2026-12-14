'use client';

import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CourseCatalog from '@/components/course/CourseCatalog';
import { BRAND } from '@/lib/brand';

export default function PublicCourseCatalog() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="bg-slate-900 text-white pt-28 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-saffron-400 text-sm font-semibold uppercase tracking-wider mb-2">{BRAND.tagline}</p>
          <h1 className="text-4xl font-bold font-display">All Courses</h1>
          <p className="text-slate-400 mt-2 max-w-2xl">Browse every {BRAND.shortName} programme for UPSC, APSC and State PSC preparation.</p>
        </div>
      </div>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <CourseCatalog courseHref={(course) => `/courses/view?id=${course.id}`} />
      </main>
      <Footer />
    </div>
  );
}
