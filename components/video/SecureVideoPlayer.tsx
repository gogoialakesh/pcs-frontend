'use client';

import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import api from '@/lib/api';
import { getErrorMessage, getErrorCode } from '@/lib/utils';
import { logout } from '@/lib/auth';
import { AlertCircle, Loader2, Settings } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

/** Stub-provider videos have no real stream; play a sample so the flow can be tested. */
const STUB_SAMPLE_URL = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

interface SecureVideoPlayerProps {
  videoId?: string;
  /** Play this course's public preview instead — works without signing in. */
  coursePreviewId?: string;
  className?: string;
  onEnded?: () => void;
}

interface QualityLevel {
  index: number;
  height: number;
}

export default function SecureVideoPlayer({ videoId, coursePreviewId, className = '', onEnded }: SecureVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // The browser holds a session but was never registered as a device (e.g. the site address changed)
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [playback, setPlayback] = useState<any>(null);
  // R2: the signed file link can expire mid-video — re-authorize and continue from here.
  const [reloadKey, setReloadKey] = useState(0);
  const resumeAtRef = useRef<number | null>(null);
  const lastReloadRef = useRef(0);

  // Quality selection (hls.js only — Safari's native HLS picks automatically)
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState(-1);
  const [activeHeight, setActiveHeight] = useState<number | null>(null);
  const [showQuality, setShowQuality] = useState(false);

  // Waiting for data: shown after a short delay so brief hiccups don't flash,
  // with a reassuring note if it goes on. (The delay is usually the storage
  // server, not the viewer's internet, so the note doesn't blame their connection.)
  const [buffering, setBuffering] = useState(false);
  const [slowConnection, setSlowConnection] = useState(false);
  const bufferTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearBufferTimers = () => {
    bufferTimers.current.forEach(clearTimeout);
    bufferTimers.current = [];
  };
  const startBuffering = () => {
    if (bufferTimers.current.length) return;
    bufferTimers.current = [
      setTimeout(() => setBuffering(true), 400),
      setTimeout(() => setSlowConnection(true), 5000),
    ];
  };
  const stopBuffering = () => {
    clearBufferTimers();
    setBuffering(false);
    setSlowConnection(false);
  };
  useEffect(() => clearBufferTimers, []);

  // Autoplay only begins once the browser thinks the whole video can play without
  // stopping, which on a slow connection can take minutes. Start as soon as there
  // is something to show instead; stalls then show the loading overlay.
  const autoStartedRef = useRef(false);
  useEffect(() => { autoStartedRef.current = false; }, [playback]);
  const startWhenReady = () => {
    stopBuffering();
    const video = videoRef.current;
    if (autoStartedRef.current || !video) return;
    autoStartedRef.current = true;
    if (video.paused) video.play().catch(() => { /* blocked by the browser: the play button still works */ });
  };

  // 1. Authorize playback — the backend checks entitlement, device and concurrency
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setNeedsSignIn(false);
    setPlayback(null);

    // Previews open no playback session, so there is no token to heartbeat or end.
    api.get(coursePreviewId ? `/videos/course-preview/${coursePreviewId}` : `/videos/${videoId}/playback`)
      .then((res) => {
        if (isMounted) setPlayback(res.data.data);
        // Unmounted before the response (e.g. dev StrictMode double-run): close the session it opened.
        else if (res.data.data.tokenId) api.post(`/videos/${res.data.data.tokenId}/end`).catch(() => {});
      })
      .catch((err) => {
        if (!isMounted) return;
        if (getErrorCode(err) === 'DEVICE_NOT_REGISTERED') {
          setNeedsSignIn(true);
          setError('This device is not registered on your account yet. Sign in again to register it.');
        } else {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => { if (isMounted) setLoading(false); });

    return () => { isMounted = false; };
  }, [videoId, coursePreviewId, reloadKey]);

  // 2. Attach the stream
  useEffect(() => {
    const video = videoRef.current;
    if (!playback || !video) return;

    // R2: the original file, played directly from a short-lived signed link
    if (playback.provider === 'r2' && playback.signedUrl) {
      const resumeAt = resumeAtRef.current;
      resumeAtRef.current = null;
      if (resumeAt) {
        video.addEventListener('loadedmetadata', () => {
          video.currentTime = resumeAt;
          video.play().catch(() => {});
        }, { once: true });
      }
      video.src = playback.signedUrl;
      return;
    }

    if (playback.provider === 'stub' || !playback.hlsUrl) {
      video.src = STUB_SAMPLE_URL;
      return;
    }

    const src = new URL(playback.hlsUrl, API_BASE).toString();
    let destroyed = false;

    import('hls.js').then(({ default: HlsLib }) => {
      if (destroyed) return;
      if (HlsLib.isSupported()) {
        const hls = new HlsLib({ capLevelToPlayerSize: false, startLevel: -1 });
        hlsRef.current = hls;
        hls.on(HlsLib.Events.MANIFEST_PARSED, (_e, data) => {
          setLevels(
            data.levels
              .map((l, index) => ({ index, height: Math.min(l.width || l.height, l.height) }))
              .sort((a, b) => b.height - a.height),
          );
        });
        hls.on(HlsLib.Events.LEVEL_SWITCHED, (_e, data) => {
          const level = hls.levels[data.level];
          setActiveHeight(level ? Math.min(level.width || level.height, level.height) : null);
        });
        hls.on(HlsLib.Events.ERROR, (_e, data) => {
          if (data.fatal) setError('The video stream could not be loaded. Please try again.');
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
      } else {
        setError('This browser cannot play HLS video.');
      }
    });

    return () => {
      destroyed = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [playback]);

  // 3. Heartbeat keeps the playback session alive; failure means it was revoked
  useEffect(() => {
    const tokenId = playback?.tokenId;
    if (!tokenId) return;

    api.post(`/videos/${tokenId}/heartbeat`).catch(() => {});
    const interval = setInterval(async () => {
      try {
        await api.post(`/videos/${tokenId}/heartbeat`);
      } catch {
        setError('Playback stopped — this video was opened in another tab or device, or the session was ended.');
        hlsRef.current?.destroy();
        hlsRef.current = null;
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.removeAttribute('src');
        }
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      api.post(`/videos/${tokenId}/end`).catch(() => {});
    };
  }, [playback?.tokenId]);

  /** R2 playback failed (usually the signed link expired): get a fresh link once, then give up. */
  const handleMediaError = () => {
    if (playback?.provider !== 'r2') return;
    if (Date.now() - lastReloadRef.current < 30000) {
      setError('This video could not be played. If it was just uploaded, check that it is an MP4 (H.264) or WebM file.');
      return;
    }
    lastReloadRef.current = Date.now();
    resumeAtRef.current = videoRef.current?.currentTime || null;
    setReloadKey((k) => k + 1);
  };

  const chooseLevel = (index: number) => {
    if (hlsRef.current) hlsRef.current.currentLevel = index;
    setSelectedLevel(index);
    setShowQuality(false);
  };

  if (loading) {
    return (
      <div className={`aspect-video bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white ${className}`}>
        <Loader2 size={32} className="animate-spin mb-4 text-brand-500" />
        <p className="text-sm font-medium">Authorizing Secure Playback...</p>
      </div>
    );
  }

  if (error || !playback) {
    return (
      <div className={`aspect-video bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white p-6 text-center ${className}`}>
        <AlertCircle size={40} className="text-danger-500 mb-4" />
        <h3 className="text-lg font-bold mb-2">Playback Error</h3>
        <p className="text-sm text-slate-300 max-w-sm">{error || 'Unauthorized to view this content.'}</p>
        {needsSignIn && (
          <button
            type="button"
            className="btn-primary mt-5"
            onClick={async () => {
              await logout();
              window.location.href = `/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`;
            }}
          >
            Sign in again
          </button>
        )}
      </div>
    );
  }

  const label = (h: number) => (h >= 2160 ? '4K' : `${h}p`);

  return (
    <div className={`relative aspect-video bg-black rounded-xl overflow-hidden group ${className}`}>
      <video
        ref={videoRef}
        poster={playback.video?.thumbnailUrl ? new URL(playback.video.thumbnailUrl, API_BASE).toString() : undefined}
        className="absolute inset-0 w-full h-full object-contain"
        controls
        controlsList="nodownload"
        preload="auto"
        onContextMenu={(e) => e.preventDefault()}
        onEnded={() => { stopBuffering(); onEnded?.(); }}
        onError={() => { stopBuffering(); handleMediaError(); }}
        onLoadStart={startBuffering}
        onWaiting={startBuffering}
        onSeeking={startBuffering}
        // A seek within the loaded range fires no waiting/canplay/playing, only seeked.
        onSeeked={stopBuffering}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (!v.paused && !v.seeking && v.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && bufferTimers.current.length) stopBuffering();
        }}
        onCanPlay={startWhenReady}
        onPlaying={stopBuffering}
        onPause={stopBuffering}
        playsInline
        autoPlay
      >
        Your browser does not support HTML video.
      </video>

      {buffering && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/40 pointer-events-none" role="status" aria-live="polite">
          <Loader2 size={36} className="animate-spin text-white" />
          <p className="text-sm font-medium text-white">Loading video…</p>
          {slowConnection && (
            <p className="text-xs text-white/80 max-w-xs text-center px-4">
              This is taking a little longer than usual. The video will continue as soon as enough of it has loaded.
            </p>
          )}
        </div>
      )}

      {levels.length > 1 && (
        <div className="absolute top-3 left-3 z-20">
          <button
            onClick={() => setShowQuality(!showQuality)}
            className="flex items-center gap-1.5 bg-black/60 hover:bg-black/80 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg"
          >
            <Settings size={14} />
            {selectedLevel === -1 ? `Auto${activeHeight ? ` (${label(activeHeight)})` : ''}` : label(levels.find((l) => l.index === selectedLevel)?.height || 0)}
          </button>
          {showQuality && (
            <div className="mt-1 bg-black/85 rounded-lg py-1 text-xs text-white min-w-[110px]">
              {[{ index: -1, height: 0 }, ...levels].map((l) => (
                <button
                  key={l.index}
                  onClick={() => chooseLevel(l.index)}
                  className={`block w-full text-left px-3 py-1.5 hover:bg-white/10 ${selectedLevel === l.index ? 'text-brand-300 font-semibold' : ''}`}
                >
                  {l.index === -1 ? 'Auto' : label(l.height)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Per-user watermark for piracy deterrence */}
      <div className="absolute top-4 right-4 opacity-30 pointer-events-none select-none text-white text-xs font-mono drop-shadow-md z-10 text-right">
        {(playback.watermark?.text || (playback.tokenId ? [`CID: ${String(playback.tokenId).slice(0, 8)}`] : [])).map((line: string) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    </div>
  );
}
