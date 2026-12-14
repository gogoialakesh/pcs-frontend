'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BookOpen, CheckCircle, ChevronLeft, ChevronRight, GraduationCap, Languages, MapPin, Phone, Sparkles, Users,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';

/**
 * Full-screen banner at the top of the home page, sliding horizontally on its own.
 *
 * - Poster slides show the institute's printed banner whole (its text must stay
 *   readable), over a blurred copy of itself that fills the rest of the screen.
 * - Team slides put the teachers (cut-out photos) on a brand background with
 *   content beside them. The wording comes from the institute's banner.
 *
 * Images live in public/banner/.
 */
type TeamSlideData = {
  kind: 'team';
  src: string;
  eyebrow: string;
  title: string;
  text: string;
  points: { icon: typeof BookOpen; label: string }[];
  cta: 'demo' | 'learn';
};
type PosterSlideData = { kind: 'poster'; src: string; alt: string };
type Slide = TeamSlideData | PosterSlideData;

const SLIDES: Slide[] = [
  {
    kind: 'poster',
    src: '/banner/banner-1.webp',
    alt: 'Pragjyotish Tuition Centre: Super 15 special batches, smart classrooms with digital board and AI. Classes 6–12, graduation (Economics and Political Science), languages (English, Assamese, Hindi), guided by APSC interview-appeared teachers. Free demo sessions. Contact 6001070796.',
  },
  {
    kind: 'team',
    src: '/banner/team-1.webp',
    eyebrow: 'Super 15 special batches',
    title: 'Learn from APSC interview-appeared teachers',
    text: 'Special batches taught in smart classrooms with a digital board and AI.',
    points: [
      { icon: Users, label: 'Super 15 special batches' },
      { icon: Sparkles, label: 'Smart classrooms: digital board + AI' },
      { icon: CheckCircle, label: 'Guided by APSC interview-appeared teachers' },
    ],
    cta: 'demo',
  },
  {
    kind: 'poster',
    src: '/banner/banner-2.webp',
    alt: 'Pragjyotish Tuition Centre: limited seats available in the Super 15 special batches. Free demo sessions. House No. 2, By Lane 5, Bishnu Rabha Path, Beltola-Bhetapara Road.',
  },
  {
    kind: 'team',
    src: '/banner/team-3.webp',
    eyebrow: 'Our services',
    title: 'From school to Civil Services',
    text: 'One team to guide you at every stage, from the classroom to the APSC and UPSC exams.',
    points: [
      { icon: BookOpen, label: 'Classes 6–12' },
      { icon: GraduationCap, label: 'Graduation: Economics and Political Science' },
      { icon: Languages, label: 'Languages: English, Assamese, Hindi' },
      { icon: CheckCircle, label: 'UPSC and APSC preparation' },
    ],
    cta: 'learn',
  },
  {
    kind: 'team',
    src: '/banner/team-2.webp',
    eyebrow: 'Limited seats available',
    title: 'Free demo sessions. Come and meet us.',
    text: 'Sit in on a class, meet the teachers and see the smart classroom before you join.',
    points: [
      { icon: Phone, label: `Call ${BRAND.phoneDisplay}` },
      { icon: MapPin, label: 'House No. 2, By Lane 5, Bishnu Rabha Path, Beltola-Bhetapara Road' },
    ],
    cta: 'demo',
  },
];

const INTERVAL_MS = 6000;
const SWIPE_PX = 50;

function TeamSlide({ slide, first }: { slide: TeamSlideData; first: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-hero-gradient">
      {/* Background: brand glow, dot grid, a large faint monogram and a tricolour edge */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className="absolute -top-32 -left-32 w-[32rem] h-[32rem] bg-brand-500/25 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 right-0 w-[36rem] h-[36rem] bg-saffron-500/20 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }}
        />
        <div className="absolute right-[-2vw] top-1/2 -translate-y-1/2 select-none font-display font-black leading-none text-white/[0.04] text-[38vw] landscape:text-[26vw]">
          PCS
        </div>
        <div className="absolute bottom-0 inset-x-0 h-1.5 flex">
          <div className="flex-1 bg-saffron-500" />
          <div className="flex-1 bg-white/80" />
          <div className="flex-1 bg-green-600" />
        </div>
      </div>

      {/* Upright screens: text on top, teachers below. Landscape screens: text left, teachers
          on the right. On short screens the text shrinks and the extras drop out, so it always fits. */}
      <div className="relative h-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-rows-[auto_1fr] gap-4 landscape:flex landscape:items-center">
        <div className="pt-8 sm:pt-12 landscape:pt-0 landscape:pb-10 landscape:max-w-[52%] z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-saffron-400 mb-4 sm:mb-6 [@media(max-height:640px)]:mb-3">
            <Sparkles size={14} /> {slide.eyebrow}
          </div>
          <h2 className="text-3xl sm:text-5xl xl:text-6xl [@media(max-height:640px)]:text-3xl [@media(max-height:460px)]:text-2xl font-bold text-white font-display leading-[1.1] tracking-tight mb-3 sm:mb-5 [@media(max-height:640px)]:mb-3 text-balance">
            {slide.title}
          </h2>
          <p className="hidden sm:block [@media(max-height:640px)]:hidden text-lg text-slate-300 mb-6 max-w-xl leading-relaxed">{slide.text}</p>
          <ul className="space-y-2 sm:space-y-3 [@media(max-height:640px)]:space-y-1.5 mb-6 sm:mb-8 [@media(max-height:640px)]:mb-4 [@media(max-height:460px)]:hidden [@media(orientation:portrait)_and_(max-height:700px)]:hidden">
            {slide.points.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-start gap-3 text-sm sm:text-base [@media(max-height:640px)]:text-sm text-slate-100">
                <span className="mt-0.5 flex h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0 items-center justify-center rounded-lg bg-white/10 text-saffron-400">
                  <Icon size={15} />
                </span>
                {label}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            {slide.cta === 'learn' ? (
              <Link href="/auth/register" className="btn-primary px-6 py-3 sm:px-7 sm:py-3.5 [@media(max-height:640px)]:py-2.5 shadow-lg shadow-brand-900/40">
                Start learning <ArrowRight size={18} className="ml-2" />
              </Link>
            ) : (
              <a href={`tel:${BRAND.phone}`} className="btn-primary px-6 py-3 sm:px-7 sm:py-3.5 [@media(max-height:640px)]:py-2.5 shadow-lg shadow-brand-900/40">
                <Phone size={18} className="mr-2" /> Book a free demo
              </a>
            )}
            <a href="#courses" className="inline-flex items-center justify-center px-6 py-3 sm:px-7 sm:py-3.5 [@media(max-height:640px)]:py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-colors">
              View courses
            </a>
          </div>
        </div>

        {/* Teachers, standing on the bottom edge */}
        <div className="relative h-full min-h-0 landscape:absolute landscape:bottom-0 landscape:right-0 landscape:h-[92%] landscape:w-1/2">
          <Image
            src={slide.src}
            alt="Our teachers"
            fill
            sizes="(orientation: landscape) 50vw, 100vw"
            className="object-contain object-bottom landscape:object-right-bottom drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]"
            priority={first}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

function PosterSlide({ slide, first }: { slide: PosterSlideData; first: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-900">
      {/* The same poster, blurred, fills the screen around it */}
      <Image src={slide.src} alt="" aria-hidden fill sizes="100vw" className="object-cover scale-110 blur-2xl opacity-70" priority={first} draggable={false} />
      <div className="absolute inset-0 bg-slate-950/40" aria-hidden />

      {/* Landscape screens: the whole poster as large as fits (full width whenever the
          screen is tall enough). The strip below it holds the slide dots. */}
      <div className="absolute inset-x-0 top-0 bottom-12 portrait:hidden">
        <Image
          src={slide.src}
          alt={slide.alt}
          fill
          sizes="100vw"
          className="object-contain"
          priority={first}
          draggable={false}
        />
      </div>

      {/* Upright screens: a wide poster leaves room below it, so put the two actions there */}
      <div className="absolute inset-0 landscape:hidden flex flex-col justify-center gap-6 px-3 sm:px-6 pb-12">
        <Image
          src={slide.src}
          alt={slide.alt}
          width={1800}
          height={1230}
          sizes="100vw"
          className="w-full h-auto rounded-lg sm:rounded-xl shadow-2xl"
          priority={first}
          draggable={false}
        />
        <div className="flex flex-col sm:flex-row sm:justify-center gap-3 px-2">
          <a href={`tel:${BRAND.phone}`} className="btn-primary py-3.5 sm:px-8 shadow-lg shadow-black/30">
            <Phone size={18} className="mr-2" /> Call for a free demo
          </a>
          <a href="#courses" className="inline-flex items-center justify-center py-3.5 sm:px-8 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/25 backdrop-blur-sm transition-colors">
            View courses
          </a>
        </div>
      </div>
    </div>
  );
}

export default function InstituteBanner() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = SLIDES.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  // Respect "reduce motion": no automatic sliding and no slide animation.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Don't advance while the tab is in the background.
  useEffect(() => {
    const update = () => setHidden(document.visibilityState === 'hidden');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // One timer per slide, so the countdown restarts after any manual move.
  const paused = hovered || focused || hidden || reduceMotion;
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [index, paused, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="About our institute"
      // Never taller than the screen below the 5rem navbar:
      // - phones (upright): the whole screen;
      // - upright tablets: only as tall as the poster at full width (68.34vw) plus its buttons;
      // - landscape screens: up to the poster's full-width height plus the 3rem dot strip.
      className="relative w-full h-[calc(100svh-5rem)] min-h-[520px] sm:portrait:h-[min(calc(100svh-5rem),max(560px,calc(68.34vw+220px)))] landscape:h-[min(calc(100svh-5rem),calc(68.34vw+3rem))] landscape:min-h-[300px] overflow-hidden bg-slate-900 group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        if (start === null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div
        className={`flex h-full ${reduceMotion ? '' : 'transition-transform duration-700 ease-in-out'}`}
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={slide.src}
            className="relative h-full w-full flex-shrink-0"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            // Keeps buttons on off-screen slides out of the tab order (React 18 has no typed `inert`).
            {...(i !== index ? ({ inert: '' } as object) : {})}
          >
            {slide.kind === 'poster'
              ? <PosterSlide slide={slide} first={i === 0} />
              : <TeamSlide slide={slide} first={i === 0} />}
          </div>
        ))}
      </div>

      {/* Arrows on larger screens; phones swipe or use the dots. */}
      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 hidden sm:flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronLeft size={24} />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 hidden sm:flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <ChevronRight size={24} />
      </button>

      <div className="absolute bottom-4 inset-x-0 z-20 flex justify-center gap-2">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            className={`h-2.5 rounded-full shadow transition-all ${i === index ? 'w-8 bg-saffron-400' : 'w-2.5 bg-white/60 hover:bg-white'}`}
          />
        ))}
      </div>
    </section>
  );
}
