import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import FeaturedCourses from '@/components/landing/FeaturedCourses';
import InstituteBanner from '@/components/landing/InstituteBanner';
import { BRAND } from '@/lib/brand';
import {
  BookOpen, Video, Award, ArrowRight, Star, Play,
  Shield, Smartphone, BarChart2, MessageSquare, Zap, ChevronDown, Quote, CheckCircle,
} from 'lucide-react';

// ─── Data ─────────────────────────────────────────────────────
const features = [
  {
    icon: Video,
    title: 'Live Interactive Classes',
    desc: 'Join expert teachers in real-time HD video classes with live Q&A, polls, and interactive sessions.',
    color: 'text-blue-600 bg-blue-50 group-hover:bg-blue-600',
  },
  {
    icon: BookOpen,
    title: 'Recorded Lectures',
    desc: 'Access thousands of recorded classes on-demand. Study at your own pace, anytime, anywhere.',
    color: 'text-purple-600 bg-purple-50 group-hover:bg-purple-600',
  },
  {
    icon: BarChart2,
    title: 'Test Series & Analytics',
    desc: 'Comprehensive test series aligned with UPSC pattern. Track your performance with detailed analytics.',
    color: 'text-saffron-600 bg-saffron-50 group-hover:bg-saffron-600',
  },
  {
    icon: MessageSquare,
    title: 'Study Materials',
    desc: 'Curated notes, PDFs, and current affairs compiled by expert faculty for all GS papers.',
    color: 'text-green-600 bg-green-50 group-hover:bg-green-600',
  },
  {
    icon: Smartphone,
    title: 'Offline Learning',
    desc: 'Download content for offline study on one registered device. Access your classes even without internet connection.',
    color: 'text-indigo-600 bg-indigo-50 group-hover:bg-indigo-600',
  },
  {
    icon: Shield,
    title: 'Secure Platform',
    desc: 'DRM-protected content with advanced security. Your investment in quality education is protected.',
    color: 'text-red-600 bg-red-50 group-hover:bg-red-600',
  },
];

const faculty = [
  { name: 'Dr. Anita Sharma', subject: 'Polity & Governance', exp: '15 years', selections: '120+ selections', initial: 'AS' },
  { name: 'Rajiv Menon', subject: 'History & Culture', exp: '12 years', selections: '90+ selections', initial: 'RM' },
  { name: 'Dr. Priya Singh', subject: 'Geography & Environment', exp: '10 years', selections: '75+ selections', initial: 'PS' },
  { name: 'Abhishek Kumar IAS', subject: 'Economy & Current Affairs', exp: '8 years', selections: '60+ selections', initial: 'AK' },
];

const testimonials = [
  {
    name: 'Siddharth Rao',
    rank: 'IAS 2024 — AIR 47',
    text: 'PCS Academy\'s structured approach and expert faculty made the difference. The live classes were interactive and the study material was comprehensive.',
    initial: 'SR',
  },
  {
    name: 'Meena Kumari',
    rank: 'IPS 2024 — AIR 89',
    text: 'The test series exactly replicates UPSC pattern. The detailed analytics helped me identify and improve my weak areas systematically.',
    initial: 'MK',
  },
  {
    name: 'Arjun Verma',
    rank: 'IFS 2024 — AIR 112',
    text: 'The recorded classes were a game-changer. I could revise any topic any number of times. Best investment for UPSC preparation.',
    initial: 'AV',
  },
];

const faqs = [
  {
    q: 'How long will I have access to the course?',
    a: 'Course access is valid as per your subscription plan duration (typically 12 months). All content added during your subscription period is also accessible.',
  },
  {
    q: 'Can I download lectures for offline study?',
    a: 'Yes, our mobile app supports offline download on one device per student. Content is stored securely and can only be played within the app. You can move your downloads to a new device at any time — they are removed from the old one.',
  },
  {
    q: 'How many devices can I use simultaneously?',
    a: 'Your account supports up to 2 registered devices. You can switch devices anytime, but only 1 device can play content at a time.',
  },
  {
    q: 'Are the live classes recorded?',
    a: 'Yes, all live classes are recorded and made available to enrolled students within a few hours of the class ending.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept UPI, Net Banking, Debit/Credit Cards, and EMI options through our secure payment gateway.',
  },
];

const stats = [
  { value: '15,000+', label: 'Active Students' },
  { value: '450+', label: 'IAS/IPS Selections' },
  { value: '200+', label: 'Expert Faculty' },
  { value: '5,000+', label: 'Video Lectures' },
];

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="text-center mb-14 max-w-2xl mx-auto">
      <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider mb-4">
        {eyebrow}
      </div>
      <h2 className="section-title text-balance">{title}</h2>
      {subtitle && <p className="section-subtitle text-balance">{subtitle}</p>}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Institute banner: posters and team photos, auto-sliding ── */}
      <InstituteBanner />

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="bg-hero-gradient min-h-[calc(100vh-5rem)] flex items-center relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
          <div className="absolute -top-40 -right-40 w-[28rem] h-[28rem] bg-brand-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 -left-32 w-96 h-96 bg-saffron-500/15 rounded-full blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 text-sm text-white/90 mb-6">
                <Zap size={14} className="text-saffron-400" />
                <span>{BRAND.tagline}</span>
              </div>

              <p className="text-lg sm:text-2xl font-semibold text-saffron-400 font-display mb-4 leading-snug">
                {BRAND.name}
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight font-display mb-6">
                Prepare for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-saffron-400 to-yellow-300">
                  Civil Services
                </span>{' '}
                with Expert Guidance
              </h1>

              <p className="text-lg sm:text-xl text-slate-300 mb-8 leading-relaxed max-w-xl">
                Join 15,000+ aspirants who trust {BRAND.shortName} for comprehensive UPSC and APSC preparation —
                live classes, recorded lectures, test series and personal mentorship.
              </p>

              <ul className="flex flex-wrap gap-x-6 gap-y-2 mb-10 text-sm text-slate-200">
                {['Live & recorded classes', 'UPSC-pattern test series', 'Offline downloads'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={16} className="text-green-400 flex-shrink-0" /> {item}
                  </li>
                ))}
              </ul>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/auth/register" className="btn-primary text-base px-8 py-4 shadow-lg shadow-brand-900/40">
                  Start Free Trial
                  <ArrowRight size={18} className="ml-2" />
                </Link>
                <a href="#courses" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold rounded-xl border border-white/20 transition-all duration-200 text-base">
                  <Play size={18} />
                  View Courses
                </a>
              </div>

              {/* Mini stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-12 pt-10 border-t border-white/10">
                {stats.map((s) => (
                  <div key={s.label}>
                    <div className="text-2xl sm:text-3xl font-bold text-white font-display">{s.value}</div>
                    <div className="text-sm text-slate-400 mt-1">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero cards */}
            <div className="hidden lg:block relative">
              <div className="relative">
                {/* Main card */}
                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="relative flex h-3 w-3 ml-1">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                    </span>
                    <div>
                      <div className="text-white font-semibold text-sm">Live Now</div>
                      <div className="text-white/60 text-xs">Polity & Constitution — Class 47</div>
                    </div>
                    <div className="ml-auto">
                      <span className="bg-green-500/20 text-green-300 text-xs px-2.5 py-1 rounded-full">1,240 watching</span>
                    </div>
                  </div>
                  <div className="bg-black/30 rounded-2xl aspect-video flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-full bg-white/15 border border-white/20 flex items-center justify-center mx-auto mb-3">
                        <Play size={28} className="text-white ml-1" fill="currentColor" />
                      </div>
                      <div className="text-white/70 text-sm">Dr. Anita Sharma</div>
                    </div>
                  </div>
                </div>

                {/* Floating notification */}
                <div className="absolute -top-6 -right-6 bg-white rounded-2xl shadow-xl p-4 max-w-[200px]">
                  <div className="flex items-center gap-2 mb-1">
                    <Award size={16} className="text-saffron-500" />
                    <span className="text-xs font-bold text-slate-800">Selection Alert!</span>
                  </div>
                  <div className="text-xs text-slate-600">Siddharth Rao secured AIR 47 in IAS 2024</div>
                </div>

                {/* Floating progress */}
                <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 min-w-[180px]">
                  <div className="text-xs text-slate-500 mb-2">Your Progress</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-100 rounded-full h-2">
                      <div className="bg-brand-600 h-2 rounded-full w-3/4" />
                    </div>
                    <span className="text-xs font-bold text-brand-700">74%</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">GS Paper 2 — 22/30 done</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────── */}
      <section id="features" className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Why choose PCS Academy"
            title="Everything you need to crack Civil Services"
            subtitle="A complete ecosystem designed specifically for UPSC and State PSC aspirants."
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="group card card-hover p-7">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-colors duration-200 group-hover:text-white ${f.color}`}>
                  <f.icon size={24} />
                </div>
                <h3 className="font-semibold text-lg text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Courses ─────────────────────────────────────────── */}
      <section id="courses" className="py-20 sm:py-28 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <div className="inline-flex items-center bg-brand-50 text-brand-700 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider mb-4">
                Programs
              </div>
              <h2 className="section-title">Our Courses</h2>
              <p className="section-subtitle">Structured programs for every stage of your preparation</p>
            </div>
            <Link href="/courses" className="btn-secondary self-start md:self-auto text-sm">
              View all courses <ArrowRight size={16} className="ml-1.5" />
            </Link>
          </div>

          <FeaturedCourses />
        </div>
      </section>

      {/* ── Faculty ─────────────────────────────────────────── */}
      <section id="faculty" className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Faculty"
            title="Learn from the best"
            subtitle="Experienced faculty with proven track records of guiding successful candidates."
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {faculty.map((f) => (
              <div key={f.name} className="card card-hover p-7 text-center">
                <div className="w-20 h-20 rounded-full p-[3px] bg-gradient-to-br from-brand-500 to-saffron-400 mx-auto mb-4">
                  <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                    <span className="text-2xl font-bold text-brand-700 font-display">{f.initial}</span>
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">{f.name}</h3>
                <div className="text-sm text-brand-600 font-medium mb-3">{f.subject}</div>
                <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-full px-3 py-1">
                  {f.exp} · {f.selections}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────── */}
      <section id="testimonials" className="py-20 sm:py-28 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Results"
            title="Success stories"
            subtitle="What our students say after their selection."
          />

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <figure key={t.name} className="card p-7 flex flex-col relative">
                <Quote size={32} className="absolute top-6 right-6 text-brand-100" fill="currentColor" />
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <blockquote className="text-slate-600 leading-relaxed mb-6 flex-1">“{t.text}”</blockquote>
                <figcaption className="flex items-center gap-3 pt-5 border-t border-slate-100">
                  <div className="w-11 h-11 bg-brand-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-brand-700">{t.initial}</span>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{t.name}</div>
                    <div className="text-xs text-saffron-600 font-semibold">{t.rank}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────── */}
      <section id="faq" className="py-20 sm:py-28 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <details
                key={faq.q}
                open={i === 0}
                className="group rounded-2xl border border-slate-200 bg-white open:bg-slate-50 open:border-brand-200 transition-colors"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-6 py-5 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <ChevronDown size={18} className="flex-shrink-0 text-slate-400 group-open:rotate-180 group-open:text-brand-600 transition-transform" />
                </summary>
                <p className="px-6 pb-5 -mt-1 text-slate-600 text-sm leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>

          <p className="text-center text-sm text-slate-500 mt-8">
            Still have questions?{' '}
            <a href={`mailto:${BRAND.email}`} className="font-semibold text-brand-600 hover:text-brand-700">Contact us</a>
            {' '}or call{' '}
            <a href={`tel:${BRAND.phone}`} className="font-semibold text-brand-600 hover:text-brand-700">{BRAND.phoneDisplay}</a>
          </p>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28 bg-white">
        <div className="max-w-6xl mx-auto bg-hero-gradient rounded-3xl px-6 py-16 sm:px-16 sm:py-20 text-center relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-saffron-500/20 rounded-full blur-3xl pointer-events-none" aria-hidden />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-bold text-white font-display mb-5 text-balance">
              Start your Civil Services journey today
            </h2>
            <p className="text-lg sm:text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
              Join 15,000+ aspirants already preparing with {BRAND.shortName}.
              Expert guidance. Structured curriculum. Proven results.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register" className="btn-primary text-base sm:text-lg px-10 py-4">
                Create Free Account
                <ArrowRight size={20} className="ml-2" />
              </Link>
              <Link href="/auth/login" className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-all duration-200 text-base sm:text-lg">
                I already have an account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
