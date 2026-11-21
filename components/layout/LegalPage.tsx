import type { ReactNode } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { BRAND } from '@/lib/brand';

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  intro: ReactNode;
  updated: string;
  sections: LegalSection[];
}

/** Shared shell for Terms, Privacy and other policy pages. */
export default function LegalPage({ title, intro, updated, sections }: LegalPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <header className="bg-hero-gradient text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-saffron-400 text-sm font-semibold uppercase tracking-wider mb-3">Legal</p>
          <h1 className="text-4xl sm:text-5xl font-bold font-display tracking-tight">{title}</h1>
          <p className="text-slate-300 mt-4">Last updated: {updated}</p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-14">
          <aside className="hidden lg:block">
            <nav className="sticky top-28" aria-label="On this page">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">On this page</p>
              <ol className="space-y-1 text-sm border-l border-slate-200">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="block -ml-px border-l border-transparent pl-4 py-1.5 text-slate-500 hover:text-brand-700 hover:border-brand-500 transition-colors"
                    >
                      {i + 1}. {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="legal-content max-w-3xl">
            <div className="text-lg text-slate-600 leading-relaxed mb-10">{intro}</div>
            {sections.map((s, i) => (
              <section key={s.id} id={s.id}>
                <h2>
                  <span className="text-brand-600 mr-2">{i + 1}.</span>
                  {s.title}
                </h2>
                {s.body}
              </section>
            ))}

            <div className="mt-14 rounded-2xl bg-slate-50 border border-slate-200 p-6 sm:p-8">
              <h3 className="!mt-0">Questions?</h3>
              <p className="!mb-0">
                Write to us at <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> or call{' '}
                <a href={`tel:${BRAND.phone}`}>{BRAND.phoneDisplay}</a>. See also our{' '}
                <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>.
              </p>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
