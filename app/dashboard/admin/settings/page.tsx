'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import toast from 'react-hot-toast';

// How each setting key is edited; unknown keys fall back to a text field.
const FIELD_TYPES: Record<string, 'text' | 'email' | 'number' | 'boolean'> = {
  supportEmail: 'email',
  maxDevicesPerStudent: 'number',
  offlineExpiryDays: 'number',
  playbackTokenTtlMinutes: 'number',
  allowRegistrations: 'boolean',
  maintenanceMode: 'boolean',
};

const LABELS: Record<string, string> = {
  platformName: 'Platform name',
  supportEmail: 'Support email',
  supportPhone: 'Support phone',
  maxDevicesPerStudent: 'Max devices per student',
  offlineExpiryDays: 'Offline download validity (days)',
  playbackTokenTtlMinutes: 'Playback token lifetime (minutes)',
  allowRegistrations: 'Allow new registrations',
  maintenanceMode: 'Maintenance mode',
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<any[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [forbidden, setForbidden] = useState(false);

  const apply = (rows: any[]) => {
    setSettings(rows);
    setValues(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  };

  useEffect(() => {
    api.get('/admin/settings')
      .then((res) => apply(res.data.data || []))
      .catch((error) => {
        if (error.response?.status === 403) setForbidden(true);
        else toast.error(getErrorMessage(error));
      })
      .finally(() => setLoading(false));
  }, []);

  const changed = settings.filter((s) => values[s.key] !== s.value);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changed.length) return;
    setSaving(true);
    try {
      const res = await api.put('/admin/settings', {
        settings: Object.fromEntries(changed.map((s) => [s.key, values[s.key]])),
      });
      apply(res.data.data || []);
      toast.success('Settings saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Platform Settings</h1>
          <p className="text-slate-500 mt-1">Changes are recorded in the security log.</p>
        </div>

        {loading ? (
          <div className="card p-12 text-center text-slate-500">Loading settings...</div>
        ) : forbidden ? (
          <div className="card p-12 text-center text-slate-500">Only administrators can view platform settings.</div>
        ) : (
          <form onSubmit={handleSave} className="card divide-y divide-slate-100">
            {settings.map((s) => {
              const type = FIELD_TYPES[s.key] || 'text';
              return (
                <div key={s.key} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900">{LABELS[s.key] || s.key}</div>
                    <div className="text-xs text-slate-500">{s.description}</div>
                    {s.updatedAt && <div className="text-[11px] text-slate-400 mt-0.5">Updated {formatDateTime(s.updatedAt)}</div>}
                  </div>
                  {type === 'boolean' ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={values[s.key] === 'true'}
                      onClick={() => setValues({ ...values, [s.key]: values[s.key] === 'true' ? 'false' : 'true' })}
                      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${values[s.key] === 'true' ? 'bg-brand-600' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${values[s.key] === 'true' ? 'translate-x-5' : ''}`} />
                    </button>
                  ) : (
                    <input
                      type={type}
                      min={type === 'number' ? 1 : undefined}
                      className="input-field sm:max-w-[240px]"
                      value={values[s.key] ?? ''}
                      onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
                      required
                    />
                  )}
                </div>
              );
            })}
            <div className="p-5 flex items-center justify-between gap-3 bg-slate-50">
              <span className="text-sm text-slate-500">{changed.length ? `${changed.length} unsaved change${changed.length > 1 ? 's' : ''}` : 'All changes saved'}</span>
              <button type="submit" disabled={saving || !changed.length} className="btn-primary disabled:opacity-50">
                <Check size={16} className="mr-2" /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
