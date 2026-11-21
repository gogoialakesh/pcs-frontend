'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import BrandLogo from '@/components/ui/BrandLogo';

const links = [
  { href: '/#courses', label: 'Courses' },
  { href: '/#faculty', label: 'Faculty' },
  { href: '/#features', label: 'Features' },
  { href: '/#testimonials', label: 'Results' },
  { href: '/#faq', label: 'FAQ' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={`sticky top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b transition-shadow duration-200 ${
        scrolled ? 'border-slate-200 shadow-sm' : 'border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link href="/" className="flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => setOpen(false)}>
            <BrandLogo size={52} />
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-sm font-medium text-slate-600 hover:text-brand-700 hover:bg-brand-50 px-3.5 py-2 rounded-lg transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <Link href="/auth/login" className="text-sm font-semibold text-brand-700 hover:text-brand-900 transition-colors px-4 py-2.5 rounded-lg hover:bg-brand-50">
              Login
            </Link>
            <Link href="/auth/register" className="btn-primary text-sm px-5 py-2.5">
              Start Learning
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden sm:ml-2 p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                {l.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-3 sm:hidden">
              <Link href="/auth/login" className="btn-secondary text-sm py-2.5" onClick={() => setOpen(false)}>
                Login
              </Link>
              <Link href="/auth/register" className="btn-primary text-sm py-2.5" onClick={() => setOpen(false)}>
                Start Learning
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
