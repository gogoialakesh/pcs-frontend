'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { verifyEmail } from '@/lib/auth';
import { getErrorMessage } from '@/lib/utils';
import BrandLogo from '@/components/ui/BrandLogo';

function VerifyEmail() {
  const token = useSearchParams().get('token');
  const [status, setStatus] = useState<'verifying' | 'verified' | 'failed'>('verifying');
  const [message, setMessage] = useState('');
  // The link works once, so the request must not be repeated (dev StrictMode runs effects twice)
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setStatus('failed');
      setMessage('This verification link is incomplete. Open the link from your email again.');
      return;
    }
    verifyEmail(token)
      .then(() => setStatus('verified'))
      .catch((err) => {
        setStatus('failed');
        setMessage(getErrorMessage(err));
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <BrandLogo size={64} tone="light" />
          </Link>
          <h1 className="text-2xl font-bold text-white">Email verification</h1>
        </div>

        <div className="card p-8 shadow-2xl text-center">
          {status === 'verifying' && (
            <>
              <Loader2 size={40} className="mx-auto text-brand-600 animate-spin mb-3" />
              <p className="text-sm text-slate-600">Verifying your email address…</p>
            </>
          )}

          {status === 'verified' && (
            <>
              <CheckCircle2 size={44} className="mx-auto text-green-500 mb-3" />
              <h2 className="font-semibold text-slate-900 mb-1">Your email is verified</h2>
              <p className="text-sm text-slate-500 mb-6">You can sign in to your account now.</p>
              <Link href="/auth/login" className="btn-primary w-full inline-flex justify-center">Sign in</Link>
            </>
          )}

          {status === 'failed' && (
            <>
              <AlertCircle size={44} className="mx-auto text-danger-500 mb-3" />
              <h2 className="font-semibold text-slate-900 mb-1">We could not verify your email</h2>
              <p className="text-sm text-slate-500 mb-6">{message}</p>
              <p className="text-sm text-slate-500">
                Sign in with your email and password to get a new link.
              </p>
              <Link href="/auth/login" className="btn-primary w-full inline-flex justify-center mt-4">Go to sign in</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
