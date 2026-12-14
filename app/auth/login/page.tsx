'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, AlertCircle, LogIn, Monitor, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { login, getRoleHomepage } from '@/lib/auth';
import { getErrorMessage, getErrorCode, describeDevice, formatDateTime } from '@/lib/utils';
import BrandLogo from '@/components/ui/BrandLogo';
import { BRAND } from '@/lib/brand';
import ResendVerificationButton from '@/components/auth/ResendVerificationButton';
import { getDeviceId } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

interface RegisteredDevice {
  id: string;
  deviceName?: string | null;
  deviceType?: string;
  lastActiveAt?: string | null;
}

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
  ACCOUNT_DEACTIVATED: 'Your account has been deactivated. Please contact support.',
  ACCOUNT_LOCKED: 'Your account is temporarily locked. Please try again after 30 minutes.',
  MAX_DEVICES_EXCEEDED: 'You have reached the maximum number of registered devices. Please remove an existing device.',
  DEVICE_BLOCKED: 'This device has been blocked. Please contact support.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expired = searchParams.get('expired');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Set when the account is already signed in on the maximum number of devices
  const [deviceLimit, setDeviceLimit] = useState<{ maxDevices: number; devices: RegisteredDevice[] } | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  // Email of an account that signed in correctly but has not verified its address yet
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm, replaceDeviceId?: string) => {
    setIsLoading(true);
    setReplacingId(replaceDeviceId ?? null);
    setErrorMessage(null);
    setUnverifiedEmail(null);
    try {
      // Creates the ID on first visit, so the device registered at login is the
      // same one the API client identifies itself as afterwards.
      const deviceId = getDeviceId() || undefined;

      const { user } = await login({
        email: data.email,
        password: data.password,
        deviceId,
        deviceName: navigator.userAgent?.substring(0, 100),
        deviceType: 'WEB',
        replaceDeviceId,
      });

      toast.success(`Welcome back, ${user.studentProfile?.firstName || user.email}!`);
      // Only same-site paths, never an external URL
      const redirect = searchParams.get('redirect');
      router.push(redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : getRoleHomepage(user.role));
    } catch (error: any) {
      const code = getErrorCode(error);
      const limit = error?.response?.data?.data;
      if (code === 'MAX_DEVICES_EXCEEDED' && Array.isArray(limit?.devices) && limit.devices.length > 0) {
        // Offer to sign out one of the registered devices instead of a dead end
        setDeviceLimit({ maxDevices: limit.maxDevices, devices: limit.devices });
        return;
      }
      setDeviceLimit(null);
      if (code === 'EMAIL_NOT_VERIFIED') setUnverifiedEmail(data.email);
      const msg = code && ERROR_MESSAGES[code]
        ? ERROR_MESSAGES[code]
        : getErrorMessage(error);
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      setReplacingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <BrandLogo size={64} tone="light" />
          </Link>
          <h1 className="text-2xl font-bold text-white">Welcome back</h1>
          <p className="text-slate-300 mt-1">Sign in to continue your preparation</p>
        </div>

        <div className="card p-8 shadow-2xl">
          {expired && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800">Your session has expired. Please log in again.</p>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <AlertCircle size={18} className="text-danger-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-danger-600">{errorMessage}</p>
                {unverifiedEmail && <ResendVerificationButton email={unverifiedEmail} className="mt-2" />}
              </div>
            </div>
          )}

          {deviceLimit && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    You are already signed in on {deviceLimit.maxDevices} devices
                  </p>
                  <p className="text-sm text-amber-800 mt-0.5">
                    Sign out of one of them to continue on this device.
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {deviceLimit.devices.map((device) => (
                  <li key={device.id} className="flex items-center gap-3 bg-white border border-amber-200 rounded-lg p-3">
                    <span className="text-slate-500 shrink-0">
                      {device.deviceType === 'WEB' ? <Monitor size={18} /> : <Smartphone size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {describeDevice(device.deviceName, device.deviceType === 'WEB' ? 'Web browser' : 'Mobile device')}
                      </div>
                      <div className="text-xs text-slate-500">
                        {device.lastActiveAt ? `Last active ${formatDateTime(device.lastActiveAt)}` : 'Not used recently'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => onSubmit(getValues(), device.id)}
                      className="shrink-0 text-xs font-semibold text-danger-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 disabled:opacity-50"
                    >
                      {replacingId === device.id ? 'Signing out…' : 'Sign out & continue'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email address
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={`input-field ${errors.email ? 'border-danger-500 focus:ring-danger-500' : ''}`}
              />
              {errors.email && (
                <p className="text-xs text-danger-500 mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <Link href="/auth/forgot-password" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`input-field pr-12 ${errors.password ? 'border-danger-500 focus:ring-danger-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-danger-500 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full mt-2"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogIn size={18} />
                  Sign In
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <Link href="/auth/register" className="text-brand-600 hover:text-brand-700 font-semibold">
                Create one free
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          By signing in, you agree to the {BRAND.name} ({BRAND.shortName}){' '}
          <Link href="/terms" className="text-slate-300 underline underline-offset-2 hover:text-white">Terms of Service</Link>
          {' '}and{' '}
          <Link href="/privacy" className="text-slate-300 underline underline-offset-2 hover:text-white">Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
