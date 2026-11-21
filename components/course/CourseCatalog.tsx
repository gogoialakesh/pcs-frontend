'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, BookOpen, Clock, Star, CheckCircle2, X, SlidersHorizontal } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency, getErrorMessage, mediaUrl } from '@/lib/utils';
import CourseTypeBadge from '@/components/course/CourseTypeBadge';

const PAGE_SIZE = 12;

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

interface CourseCatalogProps {
  /** Ids of courses the viewer is already enrolled in. */
  enrolledIds?: Set<string>;
  /** Where a card links to. */
  courseHref: (course: any, enrolled: boolean) => string;
}

/**
 * Searchable, filterable grid of published courses. Filter options come from
 * the courses that actually exist (GET /courses/filters).
 */
export default function CourseCatalog({ enrolledIds, courseHref }: CourseCatalogProps) {
  const [filterOptions, setFilterOptions] = useState<{ exams: string[]; levels: string[]; languages: string[] }>({
    exams: [], levels: [], languages: [],
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [exam, setExam] = useState('');
  const [level, setLevel] = useState('');
  const [language, setLanguage] = useState('');
  const [price, setPrice] = useState('');
  const [courseType, setCourseType] = useState('');
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);

  const [courses, setCourses] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Deep links like /courses?exam=APSC open pre-filtered.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('exam')) setExam(params.get('exam')!);
    if (['LIVE', 'RECORDED'].includes(params.get('type') || '')) setCourseType(params.get('type')!);
    if (params.get('q')) setSearchInput(params.get('q')!);
  }, []);

  useEffect(() => {
    api.get('/courses/filters').then((res) => setFilterOptions(res.data.data)).catch(() => {});
  }, []);

  // Debounce typing so we don't query on every keystroke
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (search) qs.set('search', search);
    if (exam) qs.set('targetExam', exam);
    if (level) qs.set('level', level);
    if (language) qs.set('language', language);
    if (price) qs.set('price', price);
    if (courseType) qs.set('type', courseType);

    setLoading(true);
    setError(null);
    api.get(`/courses?${qs}`)
      .then((res) => {
        setCourses(res.data.data.data || []);
        setTotal(res.data.data.pagination?.total || 0);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, exam, level, language, price, courseType, sort, page]);

  const activeFilters = [
    exam && { label: exam, clear: () => setExam('') },
    level && { label: level, clear: () => setLevel('') },
    language && { label: language, clear: () => setLanguage('') },
    price && { label: price === 'free' ? 'Free' : 'Paid', clear: () => setPrice('') },
    courseType && { label: courseType === 'LIVE' ? 'Live courses' : 'Recorded courses', clear: () => setCourseType('') },
    search && { label: `"${search}"`, clear: () => setSearchInput('') },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const clearAll = () => {
    setSearchInput(''); setExam(''); setLevel(''); setLanguage(''); setPrice(''); setCourseType(''); setSort('featured'); setPage(1);
  };

  const onFilter = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    setter(e.target.value);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const selectClass = 'input-field py-2 text-sm';

  return (
    <div className="space-y-5">
      {/* Search + filters */}
      <div className="card p-4 space-y-3">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input-field pl-10"
            placeholder="Search courses by name, exam or topic…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        {/* The two kinds of course: uploaded videos, or live classes with recordings */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Course type">
          {[{ value: '', label: 'All courses' }, { value: 'RECORDED', label: 'Recorded courses' }, { value: 'LIVE', label: 'Live courses' }].map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={courseType === t.value}
              onClick={() => { setCourseType(t.value); setPage(1); }}
              className={`text-sm font-medium px-4 py-1.5 rounded-full border transition-colors ${
                courseType === t.value ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <select className={selectClass} value={exam} onChange={onFilter(setExam)} aria-label="Exam">
            <option value="">All exams</option>
            {Array.from(new Set([...filterOptions.exams, exam].filter(Boolean))).map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select className={selectClass} value={level} onChange={onFilter(setLevel)} aria-label="Level">
            <option value="">All levels</option>
            {filterOptions.levels.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select className={selectClass} value={language} onChange={onFilter(setLanguage)} aria-label="Language">
            <option value="">All languages</option>
            {filterOptions.languages.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select className={selectClass} value={price} onChange={onFilter(setPrice)} aria-label="Price">
            <option value="">Free & paid</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          <select className={`${selectClass} col-span-2 md:col-span-1`} value={sort} onChange={onFilter(setSort)} aria-label="Sort">
            {SORTS.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
          </select>
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <SlidersHorizontal size={14} className="text-slate-400" />
            {activeFilters.map((f) => (
              <button key={f.label} onClick={() => { f.clear(); setPage(1); }} className="badge-brand inline-flex items-center gap-1 hover:bg-brand-100">
                {f.label} <X size={12} />
              </button>
            ))}
            <button onClick={clearAll} className="text-xs font-medium text-slate-500 hover:text-slate-800 ml-1">Clear all</button>
          </div>
        )}
      </div>

      <div className="text-sm text-slate-500">
        {loading ? 'Loading courses…' : `${total} course${total === 1 ? '' : 's'} found`}
      </div>

      {error ? (
        <div className="card p-10 text-center text-red-600">{error}</div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card overflow-hidden animate-pulse">
              <div className="aspect-video bg-slate-100" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-100 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="card p-12 text-center">
          <BookOpen size={36} className="mx-auto text-slate-300 mb-3" />
          <h3 className="font-semibold text-slate-900">No courses found</h3>
          <p className="text-sm text-slate-500 mt-1">Try a different search or remove some filters.</p>
          {activeFilters.length > 0 && <button onClick={clearAll} className="btn-secondary mt-4">Clear filters</button>}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              enrolled={!!enrolledIds?.has(course.id)}
              href={courseHref(course, !!enrolledIds?.has(course.id))}
            />
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Previous</button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

function CourseCard({ course, enrolled, href }: { course: any; enrolled: boolean; href: string }) {
  const price = Number(course.price);
  const discount = course.discountPrice != null ? Number(course.discountPrice) : null;
  const finalPrice = discount != null && discount < price ? discount : price;
  const percentOff = discount != null && discount < price && price > 0 ? Math.round((1 - discount / price) * 100) : 0;

  return (
    <Link href={href} className="card card-hover overflow-hidden flex flex-col group">
      <div className="relative aspect-video bg-gradient-to-br from-brand-700 to-brand-900 overflow-hidden">
        {course.thumbnailUrl ? (
          <img src={mediaUrl(course.thumbnailUrl)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-4 text-center">
            <BookOpen size={32} className="mb-2 text-white/60" />
            <span className="font-display font-bold text-lg">{course.targetExam || 'Course'}</span>
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {course.isFeatured && (
            <span className="inline-flex items-center gap-1 bg-amber-400 text-amber-950 text-[11px] font-bold px-2 py-0.5 rounded-full">
              <Star size={11} fill="currentColor" /> Featured
            </span>
          )}
          {enrolled && (
            <span className="inline-flex items-center gap-1 bg-green-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
              <CheckCircle2 size={11} /> Enrolled
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex flex-wrap gap-1.5 mb-2">
          <CourseTypeBadge type={course.type} />
          {[course.targetExam, course.level, course.language].filter(Boolean).map((tag: string) => (
            <span key={tag} className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{tag}</span>
          ))}
        </div>
        <h3 className="font-bold text-slate-900 leading-snug group-hover:text-brand-700 transition-colors">{course.title}</h3>
        {course.shortDesc && <p className="text-sm text-slate-500 mt-1.5 line-clamp-2">{course.shortDesc}</p>}

        <div className="flex items-center gap-4 text-xs text-slate-500 mt-3">
          {course.totalLessons > 0 && <span className="flex items-center gap-1"><BookOpen size={13} /> {course.totalLessons} lessons</span>}
          {course.durationMonths && <span className="flex items-center gap-1"><Clock size={13} /> {course.durationMonths} months</span>}
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between">
          {enrolled ? (
            <span className="text-sm font-semibold text-green-700">Continue learning →</span>
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900 font-display">
                {finalPrice === 0 ? 'Free' : formatCurrency(finalPrice, course.currency)}
              </span>
              {percentOff > 0 && (
                <>
                  <span className="text-sm text-slate-400 line-through">{formatCurrency(price, course.currency)}</span>
                  <span className="text-xs font-bold text-green-700">{percentOff}% off</span>
                </>
              )}
            </div>
          )}
          {!enrolled && <span className="text-sm font-semibold text-brand-600">View →</span>}
        </div>
      </div>
    </Link>
  );
}
