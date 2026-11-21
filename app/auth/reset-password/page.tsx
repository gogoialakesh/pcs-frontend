'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';
import BrandLogo from '@/components/ui/BrandLogo';

// Mirrors the backend ResetPasswordDto rules
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !PASSWORD_RULE.test(password)) {
      return setError('Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number.');
    }
    if (password !== confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      toast.success('Password updated. Please sign in.');
      router.push('/auth/login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="text-center">
        <AlertCircle size={40} className="mx-auto text-amber-500 mb-3" />
        <p className="text-sm text-slate-600 mb-4">This reset link is missing its token. Request a new one.</p>
        <Link href="/auth/forgot-password" className="btn-primary inline-flex">Request new link</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
          <AlertCircle size={18} className="text-danger-500 mt-0.5 shrink-0" />
          <p className="text-sm text-danger-600">{error}</p>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">New password</label>
        <div className="relative">
          <input
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            className="input-field pr-12"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1">At least 8 characters with upper & lower case letters and a number.</p>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm new password</label>
        <input
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          className="input-field"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
      </div>
      <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
        {submitting ? 'Updating...' : 'Set new password'}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <BrandLogo size={64} tone="light" />
          </Link>
          <h1 className="text-2xl font-bold text-white">Choose a new password</h1>
        </div>
        <div className="card p-8 shadow-2xl">
          <Suspense fallback={<div className="text-center text-slate-500 text-sm">Loading...</div>}>
            <ResetPasswordForm />
          </Suspense>
          <div className="mt-6 text-center">
            <Link href="/auth/login" className="text-sm text-brand-600 hover:text-brand-700 font-medium">Back to sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
