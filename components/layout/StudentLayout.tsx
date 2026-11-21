'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, BookOpen, Video, Calendar, BarChart2,
  Download, User, LogOut, Menu, X, Settings,
  ChevronDown, Shield, Compass
} from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import api from '@/lib/api';
import { logout } from '@/lib/auth';
import toast from 'react-hot-toast';
import BrandLogo from '@/components/ui/BrandLogo';
import NotificationBell from '@/components/layout/NotificationBell';

const navItems = [
  { href: '/dashboard/student', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/student/courses', label: 'My Courses', icon: BookOpen },
  { href: '/dashboard/student/explore', label: 'Explore Courses', icon: Compass },
  { href: '/dashboard/student/live', label: 'Live Classes', icon: Video },
  { href: '/dashboard/student/materials', label: 'Study Materials', icon: Download },
  { href: '/dashboard/student/progress', label: 'My Progress', icon: BarChart2 },
  { href: '/dashboard/student/profile', label: 'Profile', icon: User },
  { href: '/dashboard/student/security', label: 'My Devices', icon: Shield },
  { href: '/dashboard/student/settings', label: 'Settings', icon: Settings },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => setUser(res.data.data))
      .catch(() => router.push('/auth/login'));
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully.');
      router.push('/auth/login');
    } catch {
      router.push('/auth/login');
    }
  };

  const displayName = user?.studentProfile?.displayName ||
    `${user?.studentProfile?.firstName || ''} ${user?.studentProfile?.lastName || ''}`.trim() ||
    user?.email || 'Student';
  const initials = getInitials(displayName);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* ── Sidebar ──────────────────────────────────────────── */}
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={cn(
        'fixed lg:sticky top-0 h-screen w-64 bg-brand-900 flex flex-col z-50 transition-transform duration-300',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between p-5 border-b border-brand-800">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size={40} tone="light" subtitle="Student" />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/60 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 scrollbar-hide">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 mx-3 rounded-xl text-sm font-medium transition-all duration-150 mb-0.5',
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white',
                )}
              >
                <item.icon size={18} />
                {item.label}
                {isActive && <div className="ml-auto w-1.5 h-1.5 bg-saffron-400 rounded-full" />}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="p-4 border-t border-brand-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand-600 rounded-full flex items-center justify-center shrink-0">
              <span className="text-white text-sm font-bold">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{displayName}</div>
              <div className="text-slate-400 text-xs truncate">{user?.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-danger-400 transition-colors"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-8 h-16 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-slate-600 hover:text-slate-900"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          {/* Breadcrumb / page title */}
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900 text-sm hidden md:block">
              {navItems.find((n) => pathname === n.href || pathname.startsWith(n.href + '/'))?.label || 'Dashboard'}
            </h2>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <NotificationBell userId={user?.id} />

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 bg-brand-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{initials}</span>
                </div>
                <ChevronDown size={14} className="text-slate-400 hidden md:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <div className="text-sm font-semibold text-slate-900">{displayName}</div>
                    <div className="text-xs text-slate-500">{user?.email}</div>
                  </div>
                  <Link href="/dashboard/student/profile" className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors" onClick={() => setUserMenuOpen(false)}>
                    <User size={16} />
                    My Profile
                  </Link>
                  <Link href="/dashboard/student/settings" className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors" onClick={() => setUserMenuOpen(false)}>
                    <Settings size={16} />
                    Settings
                  </Link>
                  <div className="border-t border-slate-100 mt-1" />
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-danger-600 hover:bg-danger-50 transition-colors w-full"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
