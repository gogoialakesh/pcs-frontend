'use client';

import { useEffect, useState } from 'react';
import { Video, Clock, Users, LogIn, Monitor } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import LiveClassRoom from '@/components/live/LiveClassRoom';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function StudentLiveDashboard() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // LiveRoom state
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState<any | null>(null);

  const loadClasses = async () => {
    try {
      // Get all live classes for the student's enrolled courses
      const res = await api.get('/live/student/upcoming');
      setClasses(res.data.data);
    } catch (error) {
      console.error('Failed to load upcoming classes:', error);
      toast.error('Failed to load your upcoming classes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleJoinClass = async (c: any) => {
    try {
      const res = await api.post(`/live/${c.id}/join`);
      const { token } = res.data.data;
      
      setActiveToken(token);
      setActiveClass(c);
      toast.success('Joined class successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to join class. The teacher might not have started it yet.');
    }
  };

  if (activeToken && activeClass) {
    const serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || 'wss://apsc-fo3b9eqo.livekit.cloud';
    
    return (
      <DashboardLayout role="STUDENT">
        <div className="flex flex-col h-[calc(100vh-6rem)]">
          <div className="flex items-center justify-between mb-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                {activeClass.title}
              </h2>
              <p className="text-sm text-slate-500">{activeClass.course?.title}</p>
            </div>
            <button 
              onClick={() => {
                setActiveToken(null);
                setActiveClass(null);
                loadClasses();
              }}
              className="btn-secondary px-4 py-2"
            >
              Leave Class
            </button>
          </div>
          
          <div className="flex-1 bg-black rounded-xl overflow-hidden shadow-2xl">
            <LiveClassRoom
              token={activeToken}
              serverUrl={serverUrl}
              isTeacher={false} // Student mode
              onDisconnected={() => {
                setActiveToken(null);
                setActiveClass(null);
                loadClasses();
                toast.success('You have left the class');
              }}
            />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="STUDENT">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">Live Classes</h1>
          <p className="text-slate-500 mt-1">Join interactive live sessions from your enrolled courses</p>
        </div>

        <div className="card">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Video size={18} className="text-brand-600" /> Upcoming & Live Classes
            </h3>
          </div>
          
          <div className="p-6">
            {loading ? (
              <div className="text-center py-12 text-slate-500">Checking for live classes...</div>
            ) : classes.length === 0 ? (
              <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                <Monitor size={48} className="mx-auto text-slate-300 mb-3" />
                <h4 className="text-slate-900 font-medium mb-1">No Classes Right Now</h4>
                <p className="text-sm">You don&apos;t have any upcoming live classes for your enrolled courses.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classes.map((c: any) => (
                  <div key={c.id} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                    <div className="p-5 flex-1">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 truncate max-w-[150px]">
                          {c.course?.title || 'General'}
                        </span>
                        {c.status === 'LIVE' ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                            LIVE NOW
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                            UPCOMING
                          </span>
                        )}
                      </div>
                      
                      <h4 className="font-bold text-slate-900 mb-2 line-clamp-2">{c.title}</h4>
                      
                      <div className="space-y-2 mt-4 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Clock size={16} className="text-slate-400" />
                          <span>{formatDateTime(c.scheduledStart)}</span>
                        </div>
                        {c.teacher && (
                          <div className="flex items-center gap-2">
                            <Users size={16} className="text-slate-400" />
                            <span>{c.teacher.firstName} {c.teacher.lastName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="p-4 border-t border-slate-100 bg-slate-50">
                      {c.status === 'LIVE' ? (
                        <button 
                          onClick={() => handleJoinClass(c)}
                          className="w-full btn-primary py-2.5 justify-center flex items-center gap-2"
                        >
                          <LogIn size={18} /> Join Class
                        </button>
                      ) : (
                        <button disabled className="w-full btn-secondary py-2.5 justify-center cursor-not-allowed opacity-50">
                          Waiting for teacher...
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
