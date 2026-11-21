'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, AlertCircle, UserPlus, CheckCircle, MailCheck } from 'lucide-react';
import { register as registerUser } from '@/lib/auth';
import { getErrorMessage } from '@/lib/utils';
import BrandLogo from '@/components/ui/BrandLogo';
import { getDeviceId } from '@/lib/api';
import ResendVerificationButton from '@/components/auth/ResendVerificationButton';

const TARGET_EXAMS = [
  { value: 'UPSC', label: 'UPSC Civil Services (IAS/IPS/IFS)' },
  { value: 'MPSC', label: 'MPSC (Maharashtra)' },
  { value: 'UPPSC', label: 'UPPSC (Uttar Pradesh)' },
  { value: 'BPSC', label: 'BPSC (Bihar)' },
  { value: 'RPSC', label: 'RPSC (Rajasthan)' },
  { value: 'OTHER', label: 'Other State PSC' },
];

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name is required').max(50),
  lastName: z.string().min(2, 'Last name is required').max(50),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/\d/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
  targetExam: z.string().optional(),
  agreeToTerms: z.boolean().refine((v) => v === true, 'You must agree to the terms'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

const passwordChecks = (password: string) => [
  { label: 'At least 8 characters', pass: password.length >= 8 },
  { label: 'One uppercase letter', pass: /[A-Z]/.test(password) },
  { label: 'One lowercase letter', pass: /[a-z]/.test(password) },
  { label: 'One number', pass: /\d/.test(password) },
];

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Set once the account exists and the verification email has gone out
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { agreeToTerms: false },
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      // Creates the ID on first visit, so the device registered at login is the
      // same one the API client identifies itself as afterwards.
      const deviceId = getDeviceId() || undefined;

      const { email } = await registerUser({
        email: data.email,
        phone: data.phone,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        targetExam: data.targetExam,
        deviceId,
      });

      setVerificationSentTo(email);
    } catch (error: any) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const checks = passwordChecks(watchedPassword || '');

  if (verificationSentTo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-4">
              <BrandLogo size={64} tone="light" />
            </Link>
            <h1 className="text-2xl font-bold text-white">Verify your email</h1>
          </div>
          <div className="card p-8 shadow-2xl text-center">
            <MailCheck size={44} className="mx-auto text-brand-600 mb-3" />
            <h2 className="font-semibold text-slate-900 mb-1">Check your inbox</h2>
            <p className="text-sm text-slate-500">
              We sent a verification link to{' '}
              <span className="font-medium text-slate-700">{verificationSentTo}</span>. Open it to activate your
              account, then sign in. The link expires in 24 hours.
            </p>
            <ResendVerificationButton email={verificationSentTo} className="mt-5" />
            <div className="mt-6">
              <Link href="/auth/login" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <BrandLogo size={64} tone="light" />
          </Link>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="text-slate-300 mt-1">Join thousands of UPSC aspirants</p>
        </div>

        <div className="card p-8 shadow-2xl">
          {errorMessage && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <AlertCircle size={18} className="text-danger-500 mt-0.5 shrink-0" />
              <p className="text-sm text-danger-600">{errorMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Name row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">First Name</label>
                <input
                  {...register('firstName')}
                  placeholder="Rahul"
                  className={`input-field ${errors.firstName ? 'border-danger-500' : ''}`}
                />
                {errors.firstName && (
                  <p className="text-xs text-danger-500 mt-1">{errors.firstName.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Last Name</label>
                <input
                  {...register('lastName')}
                  placeholder="Sharma"
                  className={`input-field ${errors.lastName ? 'border-danger-500' : ''}`}
                />
                {errors.lastName && (
                  <p className="text-xs text-danger-500 mt-1">{errors.lastName.message}</p>
                )}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={`input-field ${errors.email ? 'border-danger-500' : ''}`}
              />
              {errors.email && <p className="text-xs text-danger-500 mt-1">{errors.email.message}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Mobile Number
              </label>
              <div className="flex gap-2">
                <div className="flex items-center px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-sm">+91</div>
                <input
                  {...register('phone')}
                  type="tel"
                  placeholder="9876543210"
                  className={`input-field flex-1 ${errors.phone ? 'border-danger-500' : ''}`}
                />
              </div>
              {errors.phone && <p className="text-xs text-danger-500 mt-1">{errors.phone.message}</p>}
            </div>

            {/* Target exam */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Target Exam <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <select {...register('targetExam')} className="input-field">
                <option value="">Select your target exam</option>
                {TARGET_EXAMS.map((e) => (
                  <option key={e.value} value={e.value}>{e.label}</option>
                ))}
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  className={`input-field pr-12 ${errors.password ? 'border-danger-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {/* Password strength indicator */}
              {watchedPassword && (
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  {checks.map((c) => (
                    <div key={c.label} className="flex items-center gap-1.5">
                      <CheckCircle
                        size={12}
                        className={c.pass ? 'text-success-500' : 'text-slate-300'}
                      />
                      <span className={`text-xs ${c.pass ? 'text-success-600' : 'text-slate-400'}`}>
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {errors.password && <p className="text-xs text-danger-500 mt-1">{errors.password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm Password</label>
              <div className="relative">
                <input
                  {...register('confirmPassword')}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  className={`input-field pr-12 ${errors.confirmPassword ? 'border-danger-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-danger-500 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            {/* Terms */}
            <div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  {...register('agreeToTerms')}
                  type="checkbox"
                  className="mt-1 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-sm text-slate-600">
                  I agree to the{' '}
                  <a href="/terms" target="_blank" rel="noopener" className="text-brand-600 hover:underline">Terms of Service</a>
                  {' '}and{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className="text-brand-600 hover:underline">Privacy Policy</a>
                </span>
              </label>
              {errors.agreeToTerms && (
                <p className="text-xs text-danger-500 mt-1">{errors.agreeToTerms.message}</p>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating account...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <UserPlus size={18} />
                  Create Account
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-brand-600 hover:text-brand-700 font-semibold">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
