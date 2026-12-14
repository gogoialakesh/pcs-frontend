'use client';

import { useState, useEffect } from 'react';
import { Smartphone, Download, WifiOff, RefreshCw, PlayCircle, HardDrive, CheckCircle, ShieldCheck, AlertTriangle } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { getDeviceId } from '@/lib/api';
import { formatDateTime, getErrorCode, getErrorMessage } from '@/lib/utils';

function readLocalDownloads(): any[] {
  try {
    return JSON.parse(localStorage.getItem('mock_mobile_downloads') || '[]');
  } catch {
    return [];
  }
}

function writeLocalDownloads(list: any[]) {
  try { localStorage.setItem('mock_mobile_downloads', JSON.stringify(list)); } catch {}
}

export default function MobileSimulatorDashboard() {
  const [downloadedVideos, setDownloadedVideos] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [airplaneMode, setAirplaneMode] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<any | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<any | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    loadMockCourses();
    setDownloadedVideos(readLocalDownloads());
    syncWithServer();
  }, []);

  // Drop local copies the server has revoked (e.g. the student switched their
  // offline device elsewhere) — mirrors what the real app's heartbeat does.
  const syncWithServer = async () => {
    try {
      const [statusRes, downloadsRes] = await Promise.all([
        api.get('/offline/device'),
        api.get('/offline/my-downloads'),
      ]);
      const status = statusRes.data.data;
      setDeviceStatus(status);

      const activeHere = new Set(
        status.isThisDevice ? (downloadsRes.data.data || []).map((d: any) => d.videoId) : [],
      );
      const local = readLocalDownloads();
      const kept = local.filter((v) => activeHere.has(v.id));
      if (kept.length < local.length) {
        toast(`${local.length - kept.length} download(s) removed — your offline device was changed.`, { icon: '⚠️' });
        writeLocalDownloads(kept);
        setDownloadedVideos(kept);
      }
    } catch {
      // Status is informational; downloads still enforce the rule server-side
    }
  };

  const handleSwitchDevice = async () => {
    const name = deviceStatus?.offlineDevice?.name || 'your other device';
    if (!confirm(`Make this your offline device?\n\nAll downloads on ${name} will stop working.`)) return;
    setSwitching(true);
    try {
      const res = await api.post('/offline/device/switch');
      toast.success(res.data.data.message);
      await syncWithServer();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSwitching(false);
    }
  };

  const loadMockCourses = async () => {
    try {
      // In a real scenario, this would fetch from a mobile-specific endpoint
      const res = await api.get('/courses/my/enrolled');
      const trees = await Promise.all(
        (res.data.data || []).map((enrollment: any) =>
          api.get(`/student/courses/${enrollment.course.id}/learn`).then((r) => r.data.data).catch(() => null)
        )
      );

      // Flatten out video lessons to show as downloadable
      const mockLessons = trees.filter(Boolean).flatMap((course: any) =>
        course.subjects.flatMap((s: any) =>
          s.modules.flatMap((m: any) =>
            m.lessons.filter((l: any) => l.video).map((l: any) => ({
              id: l.video.id,
              title: l.title,
              courseName: course.title,
              durationSeconds: l.video.durationSeconds,
            }))
          )
        )
      );
      
      setCourses(mockLessons);
    } catch (error) {
      console.error('Failed to load courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (video: any) => {
    try {
      toast.loading('Requesting offline license...', { id: 'download' });
      
      // Important: We must send the device ID to tie the offline license to this specific device
      const deviceId = getDeviceId();
      
      const res = await api.post(`/videos/${video.id}/offline-download`, {}, {
        headers: { 'X-Device-Id': deviceId }
      });
      
      const { offlineLicenseToken, expiresAt, videoUrl } = res.data.data;

      const newDownload = {
        ...video,
        downloadedAt: new Date().toISOString(),
        offlineLicenseToken,
        expiresAt,
        videoUrl // Mock local storage URL
      };
      
      const updatedDownloads = [...downloadedVideos.filter((v) => v.id !== video.id), newDownload];
      setDownloadedVideos(updatedDownloads);
      writeLocalDownloads(updatedDownloads);

      toast.success('Video downloaded securely for offline viewing!', { id: 'download' });
      syncWithServer();
    } catch (error: any) {
      if (getErrorCode(error) === 'OFFLINE_DEVICE_LIMIT') {
        toast.dismiss('download');
        await syncWithServer();
        toast.error('Downloads are locked to your other device. Use "Switch to this device" above.', { duration: 6000 });
        return;
      }
      toast.error(getErrorMessage(error) || 'Failed to download video', { id: 'download' });
    }
  };

  const handlePlay = (video: any) => {
    if (airplaneMode) {
      toast.success(`Playing offline using local DRM license: ${String(video.offlineLicenseToken || '').substring(0, 15)}...`);
    } else {
      toast.success('Playing video...');
    }
    setPlayingVideo(video);
  };

  const handleSync = async () => {
    if (airplaneMode) {
      toast.error('Cannot sync in Airplane Mode!');
      return;
    }
    
    try {
      toast.loading('Syncing offline playback data...', { id: 'sync' });
      
      // Simulate sending offline playback telemetry to the server
      const syncData = downloadedVideos.map(v => ({
        videoId: v.id,
        deviceId: getDeviceId(),
        watchDurationSeconds: 120 // mock value
      }));
      
      await api.post('/videos/offline-sync', { data: syncData });
      
      toast.success('Offline playback synchronized successfully!', { id: 'sync' });
    } catch (error) {
      toast.error('Failed to sync offline data', { id: 'sync' });
    }
  };

  const handleClearDownloads = () => {
    setDownloadedVideos([]);
    writeLocalDownloads([]);
    toast.success('Cleared simulated local storage');
  };

  const isDownloaded = (videoId: string) => downloadedVideos.some(v => v.id === videoId);

  return (
    <DashboardLayout role="STUDENT">
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-8 text-white relative overflow-hidden">
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2 mb-2">
                <Smartphone size={24} className="text-brand-400" /> Mobile Offline Simulator
              </h1>
              <p className="text-slate-300 max-w-2xl">
                This dashboard demonstrates how your future native mobile app (Flutter/React Native) will request secure DRM licenses to download videos for offline viewing without violating the concurrent session limits.
              </p>
            </div>
            
            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-3 bg-slate-800/50 p-3 rounded-xl border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors">
                <div className="relative">
                  <input 
                    type="checkbox" 
                    className="sr-only" 
                    checked={airplaneMode}
                    onChange={(e) => setAirplaneMode(e.target.checked)}
                  />
                  <div className={`block w-10 h-6 rounded-full transition-colors ${airplaneMode ? 'bg-amber-500' : 'bg-slate-600'}`}></div>
                  <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${airplaneMode ? 'translate-x-4' : ''}`}></div>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-sm">
                  {airplaneMode ? <WifiOff size={16} className="text-amber-400" /> : <WifiOff size={16} className="text-slate-400" />}
                  Airplane Mode
                </div>
              </label>
            </div>
          </div>
          
          {/* Decorative background elements */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-brand-500/10 blur-3xl"></div>
        </div>

        {/* Offline device (one per student) */}
        {deviceStatus && (
          deviceStatus.offlineDevice && !deviceStatus.isThisDevice ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex gap-3">
                <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Downloads are on another device</div>
                  <p className="text-sm text-slate-600 mt-0.5">
                    You can download on only one device. Your downloads ({deviceStatus.offlineDevice.downloadCount}) are on{' '}
                    <span className="font-medium">{deviceStatus.offlineDevice.name}</span>
                    {deviceStatus.offlineDevice.lastActiveAt && <> · last active {formatDateTime(deviceStatus.offlineDevice.lastActiveAt)}</>}.
                    Switching removes them from that device.
                  </p>
                </div>
              </div>
              <button onClick={handleSwitchDevice} disabled={switching || airplaneMode} className="btn-primary text-sm whitespace-nowrap self-start sm:self-auto">
                {switching ? 'Switching...' : 'Switch to this device'}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex gap-3 items-start">
              <ShieldCheck size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                {deviceStatus.isThisDevice
                  ? <>This is your offline device. You can download here; downloads are limited to one device per student.</>
                  : <>No downloads yet. The first device you download on becomes your offline device — you can download on only one device at a time.</>}
              </p>
            </div>
          )
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Left Column: Cloud/Available Videos */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle size={20} className="text-green-600" /> Available for Download
            </h2>
            
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {airplaneMode ? (
                <div className="p-12 text-center flex flex-col items-center">
                  <WifiOff size={48} className="text-slate-300 mb-3" />
                  <h3 className="font-semibold text-slate-900">No Internet Connection</h3>
                  <p className="text-slate-500 text-sm mt-1">Disable Airplane Mode to fetch cloud videos.</p>
                </div>
              ) : loading ? (
                <div className="p-12 text-center text-slate-500">Loading your courses...</div>
              ) : courses.length === 0 ? (
                <div className="p-12 text-center text-slate-500">No videos available to download.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {courses.map(video => (
                    <div key={video.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div>
                        <div className="font-semibold text-slate-900">{video.title}</div>
                        <div className="text-xs text-slate-500 mt-1">{video.courseName}</div>
                      </div>
                      
                      {isDownloaded(video.id) ? (
                        <span className="text-xs font-medium text-green-700 bg-green-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle size={14} /> Downloaded
                        </span>
                      ) : (
                        <button 
                          onClick={() => handleDownload(video)}
                          className="p-2 text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                          title="Download for offline viewing"
                        >
                          <Download size={20} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Local Mobile Storage */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <HardDrive size={20} className="text-blue-600" /> Local Storage (Mock)
              </h2>
              
              <div className="flex gap-2">
                <button 
                  onClick={handleSync}
                  className="btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
                >
                  <RefreshCw size={14} /> Sync
                </button>
                <button 
                  onClick={handleClearDownloads}
                  className="btn-secondary px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {downloadedVideos.length === 0 ? (
                <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                  <Download size={40} className="text-slate-200 mb-3" />
                  <p>Your local device storage is empty.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {downloadedVideos.map(video => (
                    <div key={video.id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold text-slate-900">{video.title}</div>
                        <button 
                          onClick={() => handlePlay(video)}
                          className="flex items-center gap-1.5 text-sm font-medium text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <PlayCircle size={16} /> Play Offline
                        </button>
                      </div>
                      
                      <div className="bg-slate-900 text-green-400 p-2.5 rounded-lg font-mono text-[10px] break-all leading-tight">
                        <div className="text-slate-500 mb-1">{'// Stored Secure License Token'}</div>
                        {video.offlineLicenseToken}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Simulated Player */}
            {playingVideo && (
              <div className="bg-black rounded-xl aspect-video flex items-center justify-center text-white relative overflow-hidden shadow-xl mt-4">
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="bg-red-600 text-xs font-bold px-2 py-1 rounded">LIVE MOCK</span>
                  {airplaneMode && <span className="bg-amber-500 text-xs font-bold px-2 py-1 rounded text-black flex items-center gap-1"><WifiOff size={12}/> OFFLINE</span>}
                </div>
                <div className="text-center">
                  <PlayCircle size={48} className="mx-auto mb-4 text-brand-500 opacity-80" />
                  <h3 className="font-bold text-lg">{playingVideo.title}</h3>
                  <p className="text-slate-400 text-sm mt-2">
                    Playing using {airplaneMode ? 'local offline license' : 'network stream'}
                  </p>
                </div>
              </div>
            )}
          </div>
          
        </div>
      </div>
    </DashboardLayout>
  );
}
