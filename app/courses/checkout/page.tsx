'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, CheckCircle2, Lock, ArrowRight, BookOpen, Clock, AlertTriangle } from 'lucide-react';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import { formatCurrency, getErrorMessage, getErrorCode, mediaUrl } from '@/lib/utils';
import toast from 'react-hot-toast';

const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

type Method = 'razorpay' | 'mock';

/** Loads Razorpay Checkout once; resolves false if the script is blocked or offline. */
function loadRazorpay(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function Checkout() {
  const courseId = useSearchParams().get('id') ?? '';
  const router = useRouter();
  
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [config, setConfig] = useState<{ razorpay: boolean; mock: boolean } | null>(null);
  const [method, setMethod] = useState<Method>('razorpay');

  useEffect(() => {
    if (!courseId) {
      router.replace('/courses');
      return;
    }
    // Buying needs an account — come back here after signing in.
    if (!Cookies.get('refresh_token')) {
      router.replace(`/auth/login?redirect=${encodeURIComponent(`/courses/checkout?id=${courseId}`)}`);
      return;
    }
    const fetchCourse = async () => {
      try {
        const res = await api.get(`/courses/public/${courseId}`);
        setCourse(res.data.data);
      } catch (error) {
        toast.error('Failed to load course details');
        router.push('/courses');
      } finally {
        setLoading(false);
      }
    };
    if (courseId) fetchCourse();
    api.get('/payments/config')
      .then((res) => {
        setConfig(res.data.data);
        if (!res.data.data.razorpay && res.data.data.mock) setMethod('mock');
      })
      .catch(() => setConfig({ razorpay: false, mock: false }));
  }, [courseId, router]);

  const openCourse = (message: string) => {
    toast.success(message, { id: 'payment' });
    router.push(`/dashboard/student/courses/view?id=${courseId}`);
  };

  /** Shared error handling: an existing enrollment just opens the course. */
  const handleError = (error: any) => {
    if (getErrorCode(error) === 'ALREADY_ENROLLED') {
      openCourse('You are already enrolled — opening the course');
      return;
    }
    toast.error(getErrorMessage(error), { id: 'payment' });
    setProcessing(false);
  };

  const handleRazorpay = async () => {
    setProcessing(true);
    toast.loading('Preparing secure payment...', { id: 'payment' });
    try {
      const { data: { data: order } } = await api.post('/payments/create-order', { courseId });
      if (order.free) {
        openCourse('Enrolled! Opening your course…');
        return;
      }
      if (!(await loadRazorpay())) {
        throw new Error('Could not load the payment window. Check your connection or disable ad blockers and try again.');
      }
      toast.dismiss('payment');

      const checkout = new (window as any).Razorpay({
        key: order.razorpayKeyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'PCS Academy',
        description: order.courseName,
        prefill: order.prefill,
        theme: { color: '#1d4ed8' },
        handler: async (response: any) => {
          toast.loading('Confirming your payment...', { id: 'payment' });
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            openCourse('Payment successful! Opening your course…');
          } catch (error) {
            // The webhook still grants access if the payment went through.
            toast.error(`${getErrorMessage(error)} If you were charged, access will be granted shortly — check Settings › Payment History.`, { id: 'payment', duration: 8000 });
            setProcessing(false);
          }
        },
        modal: { ondismiss: () => setProcessing(false) },
      });
      checkout.on('payment.failed', (response: any) => {
        toast.error(response.error?.description || 'Payment failed. You can try again.', { id: 'payment' });
      });
      checkout.open();
    } catch (error) {
      handleError(error);
    }
  };

  const handleMockPurchase = async () => {
    try {
      setProcessing(true);
      toast.loading('Processing test payment...', { id: 'payment' });
      await api.post('/payments/mock-purchase', { courseId });
      openCourse('Enrolled! Opening your course…');
    } catch (error) {
      handleError(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500 animate-pulse">Loading checkout...</div>
      </div>
    );
  }

  if (!course) return null;

  const fullPrice = Number(course.price);
  const discount = course.discountPrice != null && Number(course.discountPrice) < fullPrice ? Number(course.discountPrice) : null;
  const price = discount ?? fullPrice;
  const money = (n: number) => formatCurrency(n, course.currency);

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-10">
          <ShieldCheck size={48} className="mx-auto text-brand-600 mb-4" />
          <h1 className="text-3xl font-bold text-slate-900 font-display">Secure Checkout</h1>
          <p className="text-slate-500 mt-2">Complete your enrollment to access the course instantly.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          {/* Left Column: Order Summary */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
              </div>
              <div className="p-6">
                <div className="flex gap-4">
                  <div className="w-24 h-24 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                    {course.thumbnailUrl ? (
                      <img src={mediaUrl(course.thumbnailUrl)} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <BookOpen size={32} />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 line-clamp-2 leading-tight">{course.title}</h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5"><Clock size={16} /> {course.durationMonths} months access</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 border-t border-slate-100 pt-6 space-y-3">
                  <div className="flex justify-between text-slate-600">
                    <span>Course Price</span>
                    <span>{money(fullPrice)}</span>
                  </div>
                  {discount != null && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-{money(fullPrice - discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xl font-bold text-slate-900 pt-3 border-t border-slate-100">
                    <span>Total Amount</span>
                    <span>{money(price)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 text-blue-800 p-4 rounded-xl flex gap-3 border border-blue-100">
              <CheckCircle2 className="flex-shrink-0 text-blue-600" />
              <div className="text-sm">
                <span className="font-bold block mb-0.5">100% Satisfaction Guarantee</span>
                Get full access to all lectures, live classes, and study materials instantly after payment.
              </div>
            </div>
          </div>

          {/* Right Column: Payment Actions */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sticky top-6">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Lock size={18} className="text-slate-400" /> Payment Method
              </h2>

              {price === 0 ? (
                <p className="text-sm text-slate-600">This course is free — no payment needed.</p>
              ) : !config ? (
                <p className="text-sm text-slate-500 animate-pulse">Loading payment options...</p>
              ) : !config.razorpay && !config.mock ? (
                <div className="p-4 rounded-xl bg-amber-50 text-amber-800 text-sm flex gap-2">
                  <AlertTriangle size={18} className="flex-shrink-0" />
                  Online payment is not available right now. Please contact support to enroll.
                </div>
              ) : (
                <div className="space-y-4">
                  {config.razorpay && (
                    <button
                      type="button"
                      onClick={() => setMethod('razorpay')}
                      className={`w-full text-left p-4 rounded-xl ${method === 'razorpay' ? 'border-2 border-brand-500 bg-brand-50' : 'border border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="font-semibold text-slate-900 flex items-center justify-between mb-1">
                        UPI / Card / Net Banking / Wallets
                        <div className={`w-4 h-4 rounded-full ${method === 'razorpay' ? 'border-4 border-brand-500 bg-white' : 'border-2 border-slate-300'}`}></div>
                      </div>
                      <div className="text-xs text-slate-500">Secure payment via Razorpay</div>
                    </button>
                  )}
                  {config.mock && (
                    <button
                      type="button"
                      onClick={() => setMethod('mock')}
                      className={`w-full text-left p-4 rounded-xl relative ${method === 'mock' ? 'border-2 border-brand-500 bg-brand-50' : 'border border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="absolute top-0 right-0 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg rounded-tr-lg uppercase">
                        Test Mode
                      </div>
                      <div className="font-semibold text-slate-900 flex items-center justify-between mb-1">
                        Test Purchase
                        <div className={`w-4 h-4 rounded-full ${method === 'mock' ? 'border-4 border-brand-500 bg-white' : 'border-2 border-slate-300'}`}></div>
                      </div>
                      <div className="text-xs text-slate-500 leading-snug">
                        Development only — grants access without charging. Not counted as revenue.
                      </div>
                    </button>
                  )}
                </div>
              )}

              <div className="mt-8">
                <button
                  onClick={price === 0 || method === 'razorpay' ? handleRazorpay : handleMockPurchase}
                  disabled={processing || (price > 0 && (!config || (!config.razorpay && !config.mock)))}
                  className="w-full btn-primary py-3.5 text-base justify-center relative group overflow-hidden disabled:opacity-50"
                >
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
                  <span className="relative flex items-center gap-2">
                    {processing ? 'Processing...' : price === 0 ? 'Enroll for Free' : `Pay ${money(price)}${method === 'mock' ? ' (Test)' : ''}`}
                    {!processing && <ArrowRight size={18} />}
                  </span>
                </button>
                <div className="text-center mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                  <Lock size={12} /> Payments are 100% secure and encrypted
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// useSearchParams() requires a Suspense boundary for static prerendering
export default function CheckoutPage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
