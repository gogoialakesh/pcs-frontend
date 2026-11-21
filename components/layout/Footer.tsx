import Link from 'next/link';
import BrandLogo from '@/components/ui/BrandLogo';
import { BRAND } from '@/lib/brand';
import { Mail, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div>
            <div className="flex items-center gap-2 mb-5">
              <BrandLogo size={52} tone="light" />
            </div>
            <p className="text-sm leading-relaxed">
              {BRAND.name} — coaching for UPSC, APSC and State PSC aspirants. Expert guidance, structured content, proven results.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href={`mailto:${BRAND.email}`} className="inline-flex items-center gap-2 hover:text-white transition-colors break-all">
                  <Mail size={14} className="flex-shrink-0" /> {BRAND.email}
                </a>
              </li>
              <li>
                <a href={`tel:${BRAND.phone}`} className="inline-flex items-center gap-2 hover:text-white transition-colors">
                  <Phone size={14} className="flex-shrink-0" /> {BRAND.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4">Courses</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/courses" className="hover:text-white transition-colors">All Courses</Link></li>
              <li><Link href="/courses?exam=UPSC" className="hover:text-white transition-colors">UPSC Courses</Link></li>
              <li><Link href="/courses?exam=APSC" className="hover:text-white transition-colors">APSC Courses</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/#features" className="hover:text-white transition-colors">Live Classes</Link></li>
              <li><Link href="/#features" className="hover:text-white transition-colors">Recorded Lectures</Link></li>
              <li><Link href="/#features" className="hover:text-white transition-colors">Test Series</Link></li>
              <li><Link href="/#features" className="hover:text-white transition-colors">Study Materials</Link></li>
              <li><Link href="/#features" className="hover:text-white transition-colors">Mobile App</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4">Support</h4>
            <ul className="space-y-2 text-sm">
              <li><a href={`mailto:${BRAND.email}`} className="hover:text-white transition-colors">Contact Us</a></li>
              <li><Link href="/#faq" className="hover:text-white transition-colors">FAQ</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <p>© 2026 {BRAND.name}. All rights reserved.</p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
