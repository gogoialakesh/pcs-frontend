'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Users, BookOpen, Video, PlayCircle,
  CreditCard, Shield, Settings, LogOut, Menu, X,
  Bell, ChevronDown, BarChart2, MessageSquare, Download,
  Activity, Cpu
} from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import api from '@/lib/api';
import { logout } from '@/lib/auth';
import toast from 'react-hot-toast';
import BrandLogo from '@/components/ui/BrandLogo';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard/admin', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/dashboard/admin/students', label: 'Students', icon: Users },
      { href: '/dashboard/admin/teachers', label: 'Teachers', icon: Users },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/dashboard/admin/courses', label: 'Courses', icon: BookOpen },
      { href: '/dashboard/admin/videos', label: 'Videos', icon: Video },
      { href: '/dashboard/admin/live', label: 'Live Classes', icon: PlayCircle },
      { href: '/dashboard/admin/materials', label: 'Study Materials', icon: Download },
      { href: '/dashboard/admin/announcements', label: 'Announcements', icon: MessageSquare },
    ],
  },
  {
    label: 'Finance',
    items: [
      { href: '/dashboard/admin/subscriptions', label: 'Subscriptions', icon: BookOpen },
      { href: '/dashboard/admin/payments', label: 'Payments', icon: CreditCard },
    ],
  },
  {
    label: 'Security',
    items: [
      { href: '/dashboard/admin/devices', label: 'Devices', icon: Cpu },
      { href: '/dashboard/admin/sessions', label: 'Sessions', icon: Activity },
      { href: '/dashboard/admin/security', label: 'Security Log', icon: Shield },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/dashboard/admin/analytics', label: 'Analytics', icon: BarChart2 },
      { href: '/dashboard/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        const u = res.data.data;
        if (!['ADMIN', 'STAFF'].includes(u.role)) {
          router.push('/dashboard/student');
        }
        setUser(u);
      })
      .catch(() => router.push('/auth/login'));
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out.');
      router.push('/auth/login');
    } catch {
      router.push('/auth/login');
    }
  };

  const displayName = user?.teacherProfile?.displayName || user?.email || 'Admin';
  const initials = getInitials(displayName);

  const flatItems = navGroups.flatMap((g) => g.items);
  const activeItem = flatItems.find((n) => pathname === n.href || pathname.startsWith(n.href + '/'));

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={cn(
        'fixed lg:sticky top-0 h-screen w-64 bg-slate-900 flex flex-col z-50 transition-transform duration-300',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}>
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size={40} tone="light" subtitle="Admin Panel" />
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-500 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 scrollbar-hide">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-1">
              <div className="px-5 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {group.label}
              </div>
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 px-4 py-2.5 mx-3 rounded-lg text-sm font-medium transition-all mb-0.5',
                      isActive
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white',
                    )}
                  >
                    <item.icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand-600 rounded-full flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{displayName}</div>
              <div className="text-slate-500 text-xs">{user?.role}</div>
            </div>
            <button onClick={handleLogout} className="text-slate-500 hover:text-danger-400" title="Logout">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-8 h-16 flex items-center gap-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-600">
            <Menu size={22} />
          </button>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900 text-sm hidden md:block">
              {activeItem?.label || 'Admin Dashboard'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2 text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg" aria-label="Notifications">
              <Bell size={20} />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-8 h-8 bg-brand-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">{initials}</span>
              </div>
              <span className="text-slate-700 font-medium hidden md:block">{displayName}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
