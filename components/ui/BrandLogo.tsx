import Image from 'next/image';
import { BRAND } from '@/lib/brand';

interface BrandLogoProps {
  /** Logo diameter in px. */
  size?: number;
  /** Text colour scheme: 'dark' for light backgrounds, 'light' for dark ones. */
  tone?: 'dark' | 'light';
  /** Second line under the name, e.g. "Admin Panel". Defaults to the tagline. */
  subtitle?: string | null;
  className?: string;
}

/** PCS Academy logo mark with the institute name beside it. */
export default function BrandLogo({ size = 40, tone = 'dark', subtitle, className = '' }: BrandLogoProps) {
  const line2 = subtitle === undefined ? BRAND.tagline : subtitle;
  const nameSize = size >= 52 ? 'text-xl sm:text-2xl' : size >= 40 ? 'text-xl' : 'text-base';
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <Image
        src={BRAND.logo}
        alt={`${BRAND.shortName} logo`}
        width={size}
        height={size}
        className={`rounded-full flex-shrink-0 shadow-sm ring-2 ${tone === 'light' ? 'ring-white/20' : 'ring-brand-100'}`}
        priority
      />
      <span className="flex flex-col leading-tight text-left">
        <span className={`font-bold font-display tracking-tight ${nameSize} ${tone === 'light' ? 'text-white' : 'text-brand-900'}`}>
          {BRAND.shortName}
        </span>
        {line2 && (
          <span className={`text-[11px] sm:text-xs ${tone === 'light' ? 'text-white/60' : 'text-slate-500'}`}>{line2}</span>
        )}
      </span>
    </span>
  );
}
