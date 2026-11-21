'use client';

import { useEffect, useState } from 'react';
import { 
  ShieldAlert, Activity, Users, AlertTriangle, MonitorX, Lock, 
  RefreshCw, Clock, Search 
} from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function AdminSecurityDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [statsRes, eventsRes] = await Promise.all([
        api.get('/security/stats'),
        api.get('/security/events')
      ]);
      setStats(statsRes.data.data);
      setEvents(eventsRes.data.data || []);
    } catch (error) {
      console.error('Failed to load security data:', error);
      toast.error('Failed to load security overview');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64 text-slate-500">Loading security overview...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 font-display">Security Overview</h1>
            <p className="text-slate-500 mt-1">Monitor platform-wide anomalies, concurrent sessions, and potential threats</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary text-sm px-4 py-2.5"
          >
            <RefreshCw size={16} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>

        {/* High-Level Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card p-5 border-l-4 border-l-brand-500">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <Activity size={18} className="text-brand-600" />
                <span className="text-sm font-medium">Total Events Logged</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.totalEvents.toLocaleString()}</div>
            </div>
            
            <div className="card p-5 border-l-4 border-l-red-500">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <ShieldAlert size={18} className="text-red-600" />
                <span className="text-sm font-medium">Critical Threats</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.criticalEvents.toLocaleString()}</div>
            </div>
            
            <div className="card p-5 border-l-4 border-l-amber-500">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <Lock size={18} className="text-amber-600" />
                <span className="text-sm font-medium">Failed Logins (All Time)</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.failedLogins.toLocaleString()}</div>
            </div>

            <div className="card p-5 border-l-4 border-l-purple-500">
              <div className="flex items-center gap-3 text-slate-500 mb-2">
                <MonitorX size={18} className="text-purple-600" />
                <span className="text-sm font-medium">Concurrent Violations</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.concurrentViolations.toLocaleString()}</div>
            </div>
          </div>
        )}

        {/* Global Security Events Feed */}
        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600" /> Suspicious Activity Stream
            </h3>
            <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
              Showing last 100 events
            </span>
          </div>
          
          <div className="overflow-x-auto">
            {events.length === 0 ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                <ShieldAlert size={40} className="text-slate-300 mb-3" />
                No suspicious activity detected recently.
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 font-medium">Severity</th>
                    <th className="px-6 py-3 font-medium">Event Type</th>
                    <th className="px-6 py-3 font-medium">User</th>
                    <th className="px-6 py-3 font-medium">Description</th>
                    <th className="px-6 py-3 font-medium">IP Address</th>
                    <th className="px-6 py-3 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border
                          ${event.severity === 'CRITICAL' ? 'bg-red-50 text-red-700 border-red-200' : 
                            event.severity === 'WARN' ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                            'bg-slate-50 text-slate-700 border-slate-200'}
                        `}>
                          {event.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900 truncate max-w-[200px]" title={event.type}>
                        {event.type.replace(/_/g, ' ')}
                      </td>
                      <td className="px-6 py-4">
                        {event.user ? (
                          <div className="flex flex-col">
                            <span className="text-slate-900">{event.user.email}</span>
                            <span className="text-xs text-slate-500">{event.user.role}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">System / Unknown</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={event.description}>
                        {event.description}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500">
                        {event.ipAddress || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock size={14} className="text-slate-400" />
                          {formatDateTime(event.createdAt)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>
    </AdminLayout>
  );
}
