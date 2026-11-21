'use client';

import { useState } from 'react';
import { resendVerification } from '@/lib/auth';
import { getErrorMessage } from '@/lib/utils';

/** Sends a fresh verification link. The API answers the same whether or not the account exists. */
export default function ResendVerificationButton({ email, className = '' }: { email: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  const resend = async () => {
    setState('sending');
    setError(null);
    try {
      await resendVerification(email);
      setState('sent');
    } catch (err) {
      setError(getErrorMessage(err));
      setState('idle');
    }
  };

  return (
    <div className={className}>
      {state === 'sent' ? (
        <p className="text-sm text-green-700">A new link has been sent. Check your inbox and spam folder.</p>
      ) : (
        <button
          type="button"
          onClick={resend}
          disabled={state === 'sending' || !email}
          className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50"
        >
          {state === 'sending' ? 'Sending…' : 'Resend verification email'}
        </button>
      )}
      {error && <p className="text-xs text-danger-600 mt-1">{error}</p>}
    </div>
  );
}
