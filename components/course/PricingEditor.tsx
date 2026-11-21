'use client';

import { useState } from 'react';
import { Tag, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

type DiscountMode = 'none' | 'percent' | 'amount' | 'final';

const MODES: { value: DiscountMode; label: string }[] = [
  { value: 'none', label: 'No discount' },
  { value: 'percent', label: '% off' },
  { value: 'amount', label: '₹ off' },
  { value: 'final', label: 'Final price' },
];

export default function PricingEditor({ course, onChanged }: { course: any; onChanged: () => void }) {
  const initialPrice = Number(course.price);
  const initialDiscount = course.discountPrice != null ? Number(course.discountPrice) : null;

  const [price, setPrice] = useState(String(initialPrice));
  const [mode, setMode] = useState<DiscountMode>(initialDiscount != null ? 'final' : 'none');
  const [value, setValue] = useState(initialDiscount != null ? String(initialDiscount) : '');
  const [saving, setSaving] = useState(false);

  const fullPrice = parseFloat(price);
  const input = parseFloat(value);

  let discountPrice: number | null = null;
  if (mode === 'percent') discountPrice = fullPrice * (1 - input / 100);
  if (mode === 'amount') discountPrice = fullPrice - input;
  if (mode === 'final') discountPrice = input;
  if (discountPrice != null) discountPrice = Math.round(discountPrice);

  let error = '';
  if (isNaN(fullPrice) || fullPrice < 0) error = 'Enter a valid original price.';
  else if (mode !== 'none' && (value === '' || isNaN(input) || input < 0)) error = 'Enter a discount value.';
  else if (mode === 'percent' && input > 100) error = 'Percentage cannot exceed 100.';
  else if (discountPrice != null && (discountPrice < 0 || discountPrice >= fullPrice)) {
    error = 'Discounted price must be lower than the original price.';
  }

  const finalPrice = discountPrice ?? fullPrice;
  const percentOff = discountPrice != null && fullPrice > 0 ? Math.round((1 - discountPrice / fullPrice) * 100) : 0;
  const dirty = fullPrice !== initialPrice || discountPrice !== initialDiscount;

  const changeMode = (next: DiscountMode) => {
    setMode(next);
    setValue(next === 'final' && initialDiscount != null ? String(initialDiscount) : '');
  };

  const save = async (override?: { discountPrice: null }) => {
    setSaving(true);
    try {
      await api.patch(`/courses/${course.id}`, {
        price: fullPrice,
        discountPrice: override ? override.discountPrice : discountPrice,
      });
      toast.success('Pricing updated');
      onChanged();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update pricing');
    } finally {
      setSaving(false);
    }
  };

  const removeDiscount = () => {
    setMode('none');
    setValue('');
    save({ discountPrice: null });
  };

  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag size={18} className="text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Pricing & Discount</h2>
        </div>
        {initialDiscount != null && (
          <button onClick={removeDiscount} disabled={saving} className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1">
            <Trash2 size={14} /> Remove discount
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Original Price (₹)</label>
            <input
              type="number"
              min={0}
              className="input-field"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Discount</label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => changeMode(m.value)}
                  className={`text-xs font-medium py-1.5 rounded-md transition-colors ${
                    mode === m.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode !== 'none' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {mode === 'percent' ? 'Percentage off (%)' : mode === 'amount' ? 'Amount off (₹)' : 'Selling price after discount (₹)'}
              </label>
              <input
                type="number"
                min={0}
                max={mode === 'percent' ? 100 : undefined}
                className="input-field"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Students will see</div>
            <div className="flex items-end gap-2 flex-wrap">
              <span className="text-3xl font-bold text-slate-900">
                {error ? '—' : finalPrice === 0 ? 'Free' : formatCurrency(finalPrice)}
              </span>
              {!error && discountPrice != null && (
                <>
                  <span className="text-slate-400 line-through mb-1">{formatCurrency(fullPrice)}</span>
                  <span className="text-green-700 text-sm font-semibold mb-1">{percentOff}% off</span>
                </>
              )}
            </div>
            {!error && discountPrice != null && (
              <p className="text-sm text-slate-500 mt-2">Students save {formatCurrency(fullPrice - discountPrice)}</p>
            )}
            {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
          </div>

          <button
            onClick={() => save()}
            disabled={saving || !!error || !dirty}
            className="btn-primary mt-5 disabled:opacity-50"
          >
            {saving ? 'Saving...' : dirty ? 'Save Pricing' : 'Saved'}
          </button>
        </div>
      </div>
    </div>
  );
}
