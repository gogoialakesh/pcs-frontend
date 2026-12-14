'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, Pin } from 'lucide-react';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

// Last-opened time is kept per user in this browser, so the unread dot clears once seen
const seenKey = (userId: string) => `notifications_seen_at:${userId}`;

function readSeenAt(userId: string): number {
  try {
    return Number(localStorage.getItem(seenKey(userId))) || 0;
  } catch {
    return 0;
  }
}

export default function NotificationBell({ userId }: { userId?: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [seenAt, setSeenAt] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const load = () => {
    setLoading(true);
    api.get('/announcements/my')
      .then((res) => { setItems(res.data.data || []); setFailed(false); })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  };

  // Pick up new announcements without a page reload
  useEffect(() => {
    load();
    const interval = setInterval(load, 60_000);
    window.addEventListener('focus', load);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', load);
    };
  }, []);

  // Re-read on close so items stay highlighted while the panel is open
  useEffect(() => {
    if (userId && !open) setSeenAt(readSeenAt(userId));
  }, [userId, open]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = items.filter((a) => new Date(a.publishedAt).getTime() > seenAt).length;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      load();
      if (userId) {
        try { localStorage.setItem(seenKey(userId), String(Date.now())); } catch {}
      }
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        className="relative p-2 text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-danger-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Notifications</span>
            {items.length > 0 && <span className="text-xs text-slate-500">{items.length} total</span>}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">Loading...</p>
            ) : failed ? (
              <div className="text-center py-8">
                <p className="text-sm text-slate-500 mb-2">Couldn&apos;t load notifications.</p>
                <button onClick={load} className="text-sm text-brand-600 hover:text-brand-700 font-medium">Try again</button>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-8 px-4">
                <Bell size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm text-slate-500">You&apos;re all caught up.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {items.map((a) => {
                  const isNew = new Date(a.publishedAt).getTime() > seenAt;
                  return (
                    <li key={a.id} className={`px-4 py-3 ${isNew ? 'bg-brand-50/60' : ''}`}>
                      <div className="flex items-start gap-2">
                        {isNew && <span className="mt-1.5 w-2 h-2 rounded-full bg-brand-600 shrink-0" />}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {a.isPinned && <Pin size={12} className="text-saffron-500 shrink-0" />}
                            <span className="text-sm font-medium text-slate-900 truncate">{a.title}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-3 whitespace-pre-line">{a.content}</p>
                          <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(a.publishedAt)}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
