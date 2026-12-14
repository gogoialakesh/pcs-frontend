'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, IndianRupee, Radio, Receipt, ShoppingBag } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import StatusBadge from '@/components/ui/StatusBadge';
import api from '@/lib/api';
import { formatCurrency, formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUSES = ['', 'SUCCESS', 'PENDING', 'FAILED', 'REFUNDED', 'DISPUTED'];
const PAGE_SIZE = 20;

// Live courses are sold as subscriptions; recorded courses are one-time purchases.
type Category = '' | 'subscription' | 'purchase';
const CATEGORIES: { value: Category; label: string; hint?: string; countKey: 'all' | 'subscription' | 'purchase' }[] = [
  { value: '', label: 'All payments', countKey: 'all' },
  { value: 'subscription', label: 'Subscribed', hint: 'Live classes', countKey: 'subscription' },
  { value: 'purchase', label: 'Purchased', hint: 'One-time courses', countKey: 'purchase' },
];
const REVENUE_LABEL: Record<Category, string> = {
  '': 'Total Revenue',
  subscription: 'Subscription Revenue',
  purchase: 'Purchase Revenue',
};

function TypeBadge({ courseType }: { courseType: 'LIVE' | 'RECORDED' | null }) {
  if (courseType === 'LIVE') {
    return <span className="badge-brand gap-1 whitespace-nowrap"><Radio size={12} /> Subscription</span>;
  }
  if (courseType === 'RECORDED') {
    return <span className="badge bg-slate-100 text-slate-700 gap-1 whitespace-nowrap"><ShoppingBag size={12} /> One-time</span>;
  }
  return null; // course was deleted, so its type is unknown
}

export default function AdminPayments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<'all' | 'subscription' | 'purchase', number> | null>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [category, setCategory] = useState<Category>('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Each effect ignores responses to requests it has since replaced, so switching
  // tabs quickly never shows one tab's figures under another tab's label.
  useEffect(() => {
    let current = true;
    const qs = category ? `?category=${category}` : '';
    api.get(`/payments/admin/revenue${qs}`)
      .then((res) => { if (current) setRevenue(res.data.data); })
      .catch(() => { if (current) setRevenue(null); }); // ADMIN-only; staff simply don't see the summary
    return () => { current = false; };
  }, [category]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (status) qs.set('status', status);
    if (category) qs.set('category', category);
    api.get(`/payments/admin/all?${qs}`)
      .then((res) => {
        if (!current) return;
        setPayments(res.data.data.data || []);
        setTotal(res.data.data.pagination?.total || 0);
        setCounts(res.data.data.counts || null);
      })
      .catch((error) => { if (current) toast.error(getErrorMessage(error)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [category, status, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Payments</h1>
          <p className="text-slate-500 mt-1">All transactions across the platform</p>
        </div>

        {/* Subscribed = live classes, Purchased = one-time (recorded) courses */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Payment type">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="tab"
              aria-selected={category === c.value}
              onClick={() => { setCategory(c.value); setPage(1); }}
              className={`text-sm font-medium px-4 py-1.5 rounded-full border transition-colors inline-flex items-center gap-2 ${
                category === c.value ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <span>
                {c.label}
                {c.hint && <span className={category === c.value ? 'text-white/80' : 'text-slate-400'}> · {c.hint}</span>}
              </span>
              {counts && (
                <span className={`text-xs rounded-full px-2 py-0.5 ${category === c.value ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                  {counts[c.countKey]}
                </span>
              )}
            </button>
          ))}
        </div>

        {revenue && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: REVENUE_LABEL[category], value: formatCurrency(Number(revenue.totalRevenue)), icon: IndianRupee, color: 'text-green-600 bg-green-50' },
              { label: 'Successful Payments', value: revenue.totalPayments, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
              { label: 'Transactions (filtered)', value: total, icon: Receipt, color: 'text-purple-600 bg-purple-50' },
            ].map((s) => (
              <div key={s.label} className="card p-5 flex items-center gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}><s.icon size={20} /></div>
                <div>
                  <div className="text-xl font-bold text-slate-900 font-display">{s.value}</div>
                  <div className="text-sm text-slate-500">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="card">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3">
            <label className="text-sm text-slate-500">Status</label>
            <select className="input-field max-w-[200px]" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {STATUSES.map((s) => <option key={s} value={s}>{s || 'All'}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading payments...</div>
            ) : payments.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                {category === 'subscription' ? 'No live class subscriptions found.'
                  : category === 'purchase' ? 'No one-time course purchases found.'
                  : 'No payments found.'}
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Date</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Student</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Order / Payment ID</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Provider</th>
                    <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Amount</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {payments.map((p) => {
                    const sp = p.user?.studentProfile;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDateTime(p.createdAt)}</td>
                        <td className="px-6 py-3 text-sm">
                          <div className="font-medium text-slate-900">{sp ? `${sp.firstName} ${sp.lastName}` : '—'}</div>
                          <div className="text-xs text-slate-500">{p.user?.email}</div>
                        </td>
                        <td className="px-6 py-3 text-sm text-slate-900">
                          <div>{p.courseTitle || '—'}</div>
                          <div className="mt-1"><TypeBadge courseType={p.courseType} /></div>
                          {p.failureReason && <div className="text-xs text-red-600">{p.failureReason}</div>}
                        </td>
                        <td className="px-6 py-3 text-xs font-mono text-slate-500">
                          <div>{p.providerOrderId || '—'}</div>
                          {p.providerPaymentId && <div>{p.providerPaymentId}</div>}
                        </td>
                        <td className="px-6 py-3 text-sm text-slate-600 capitalize">
                          {p.provider} {p.webhookVerified && <span className="badge-success ml-1">verified</span>}
                        </td>
                        <td className="px-6 py-3 text-sm text-right font-medium text-slate-900">{formatCurrency(Number(p.amount), p.currency)}</td>
                        <td className="px-6 py-3"><StatusBadge status={p.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-500">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Previous</button>
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
