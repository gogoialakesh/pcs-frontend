'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CreditCard, KeyRound, Receipt, Shield } from 'lucide-react';
import StudentLayout from '@/components/layout/StudentLayout';
import StatusBadge from '@/components/ui/StatusBadge';
import api from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function StudentSettings() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/subscriptions/my'),
      api.get('/payments/history'),
      api.get('/auth/me'),
    ])
      .then(([subs, pays, me]) => {
        setSubscriptions(subs.data.data || []);
        setPayments(pays.data.data || []);
        setEmail(me.data.data?.email || '');
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  const sendPasswordReset = async () => {
    setSendingReset(true);
    try {
      await api.post('/auth/forgot-password', { email });
      toast.success(`Password reset link sent to ${email}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Settings</h1>
          <p className="text-slate-500 mt-1">Account security, subscriptions and billing</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
              <KeyRound size={20} />
            </div>
            <h2 className="font-semibold text-slate-900">Password</h2>
            <p className="text-sm text-slate-500 mt-1 mb-4">We&apos;ll email you a secure link to set a new password.</p>
            <button onClick={sendPasswordReset} disabled={sendingReset || !email} className="btn-secondary">
              {sendingReset ? 'Sending...' : 'Send reset link'}
            </button>
          </div>
          <div className="card p-6">
            <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center mb-3">
              <Shield size={20} />
            </div>
            <h2 className="font-semibold text-slate-900">Devices & Activity</h2>
            <p className="text-sm text-slate-500 mt-1 mb-4">Review registered devices and recent sign-in activity.</p>
            <Link href="/dashboard/student/security" className="btn-secondary inline-flex">Manage devices</Link>
          </div>
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-2">
            <CreditCard size={18} className="text-brand-600" />
            <h2 className="font-semibold text-slate-900">Subscriptions</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading...</div>
          ) : subscriptions.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No subscriptions yet.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {subscriptions.map((s) => (
                <li key={s.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 truncate">{s.course?.title}</div>
                    <div className="text-xs text-slate-500">
                      {s.startDate ? `${formatDate(s.startDate)} – ${s.endDate ? formatDate(s.endDate) : 'ongoing'}` : 'Not started'}
                      {' · '}{formatCurrency(Number(s.amount), s.currency)}
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-2">
            <Receipt size={18} className="text-brand-600" />
            <h2 className="font-semibold text-slate-900">Payment History</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading...</div>
          ) : payments.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No payments yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Date</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Course</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Order</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Amount</th>
                    <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDate(p.createdAt)}</td>
                      <td className="px-6 py-3 text-sm text-slate-900">{p.courseTitle || '—'}</td>
                      <td className="px-6 py-3 text-xs text-slate-500 font-mono">{p.providerOrderId || p.id.slice(0, 8)}</td>
                      <td className="px-6 py-3 text-sm text-slate-900">{formatCurrency(Number(p.amount), p.currency)}</td>
                      <td className="px-6 py-3"><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
