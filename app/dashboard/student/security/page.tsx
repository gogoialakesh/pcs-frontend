'use client';

import { useEffect, useState } from 'react';
import { Shield, Monitor, Smartphone, Globe, LogOut, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function StudentSecurityDashboard() {
  const [devices, setDevices] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSecurityData = async () => {
    try {
      const [devicesRes, activityRes] = await Promise.all([
        api.get('/security/devices'),
        api.get('/security/my-activity')
      ]);
      setDevices(devicesRes.data.data || []);
      setActivity(activityRes.data.data || []);
    } catch (error) {
      console.error('Failed to load security data:', error);
      toast.error('Failed to load security settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSecurityData();
  }, []);

  const handleRevokeDevice = async (deviceId: string) => {
    try {
      await api.delete(`/security/devices/${deviceId}`);
      toast.success('Device signed out successfully');
      loadSecurityData();
    } catch (error) {
      toast.error('Failed to sign out device');
    }
  };

  const getDeviceIcon = (type: string) => {
    if (type === 'MOBILE') return <Smartphone size={20} />;
    if (type === 'TABLET') return <Monitor size={20} />;
    return <Globe size={20} />;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'text-red-600 bg-red-50 border-red-200';
      case 'WARN': return 'text-amber-600 bg-amber-50 border-amber-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return <AlertTriangle size={16} className="text-red-600" />;
      case 'WARN': return <AlertTriangle size={16} className="text-amber-600" />;
      default: return <CheckCircle size={16} className="text-green-600" />;
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="STUDENT">
        <div className="flex items-center justify-center h-64 text-slate-500">Loading security settings...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="STUDENT">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Security & Devices</h1>
          <p className="text-slate-500 mt-1">Manage your active sessions and review recent account activity</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Active Devices */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Monitor size={20} className="text-brand-600" /> Active Devices
            </h2>
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 bg-slate-50 border-b border-slate-200 text-sm text-slate-500">
                You are currently logged into {devices.length} out of 2 allowed devices.
              </div>
              <div className="divide-y divide-slate-100">
                {devices.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">No active devices found.</div>
                ) : (
                  devices.map((device) => (
                    <div key={device.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                          {getDeviceIcon(device.deviceType)}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{device.deviceName || device.deviceType}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono">{device.lastIpAddress || 'Unknown IP'}</span>
                            <span>•</span>
                            <span>Active: {formatDateTime(device.lastActiveAt)}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRevokeDevice(device.id)}
                        className="text-sm font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Shield size={20} className="text-purple-600" /> Recent Security Activity
            </h2>
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                {activity.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">No recent security events.</div>
                ) : (
                  activity.map((event) => (
                    <div key={event.id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">{getSeverityIcon(event.severity)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${getSeverityColor(event.severity)}`}>
                              {event.type.replace(/_/g, ' ')}
                            </span>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock size={12} /> {formatDateTime(event.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 truncate">{event.description}</p>
                          {event.ipAddress && (
                            <p className="text-xs text-slate-500 mt-1 font-mono">IP: {event.ipAddress}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
