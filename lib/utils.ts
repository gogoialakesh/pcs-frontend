import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '…';
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

export function getErrorMessage(error: any): string {
  if (typeof error === 'string') return error;
  const apiMessage = error?.response?.data?.message;
  if (apiMessage) return typeof apiMessage === 'string' ? apiMessage : JSON.stringify(apiMessage);
  // Axios sets a request but no response when the API is down or unreachable
  if (error?.request && !error?.response) {
    return 'Cannot reach the server. Please check your connection and try again in a moment.';
  }
  return error?.message || 'An unexpected error occurred. Please try again.';
}

export function getErrorCode(error: any): string | null {
  return error?.response?.data?.code || null;
}

/** Resolves an API-relative media path (e.g. an uploaded course thumbnail) to a loadable URL. */
export function mediaUrl(url: string): string {
  return new URL(url, process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').toString();
}

/** Turns a stored user-agent string into a short readable device name, e.g. "Chrome on macOS". */
export function describeDevice(name?: string | null, fallback = 'Unknown device'): string {
  if (!name) return fallback;
  if (!/Mozilla\/|AppleWebKit|Gecko/.test(name)) return name; // already a friendly name
  const browser =
    /Edg\//.test(name) ? 'Edge'
    : /OPR\//.test(name) ? 'Opera'
    : /Firefox\//.test(name) ? 'Firefox'
    : /Chrome\//.test(name) ? 'Chrome'
    : /Safari\//.test(name) ? 'Safari'
    : 'Browser';
  const os =
    /iPhone|iPad|iPod/.test(name) ? 'iOS'
    : /Android/.test(name) ? 'Android'
    : /Windows/.test(name) ? 'Windows'
    : /Mac OS X|Macintosh/.test(name) ? 'macOS'
    : /Linux/.test(name) ? 'Linux'
    : '';
  return os ? `${browser} on ${os}` : browser;
}
