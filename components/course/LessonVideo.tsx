'use client';

import { useEffect, useRef, useState } from 'react';
import { XCircle, UploadCloud, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';
import { formatFileSize } from '@/lib/materials';
import {
  uploadLessonVideo, hasResumableUpload, getVideoUploadProvider, VIDEO_ACCEPT, R2_VIDEO_ACCEPT,
  UploadProgress, VideoUploadProvider, formatDuration,
} from '@/lib/videoUpload';
import type { CompressProgress } from '@/lib/videoCompress';
import SecureVideoPlayer from '@/components/video/SecureVideoPlayer';
import toast from 'react-hot-toast';

/**
 * Status chip for a lesson's video. While the server is transcoding it polls
 * for progress and calls onSettled once the video is ready or has failed.
 */
export function LessonVideoStatus({ video, onSettled }: { video: any; onSettled: () => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  useEffect(() => {
    if (video.status !== 'PROCESSING') return;
    const timer = setInterval(async () => {
      try {
        const status = (await api.get(`/videos/${video.id}/status`)).data.data;
        if (status.status !== 'PROCESSING') {
          clearInterval(timer);
          if (status.status === 'READY') toast.success(`"${video.title}" is ready to stream`);
          else toast.error(`Processing failed for "${video.title}"`);
          onSettledRef.current();
        } else {
          setProgress(status.progress ?? null);
        }
      } catch { /* transient — keep polling */ }
    }, 4000);
    return () => clearInterval(timer);
  }, [video.id, video.status, video.title]);

  switch (video.status) {
    case 'PROCESSING':
      return (
        <span className="inline-flex items-center gap-1 text-blue-700">
          <Loader2 size={11} className="animate-spin" /> Processing{progress !== null ? ` ${progress}%` : '…'}
        </span>
      );
    case 'READY':
      return (
        <span className="inline-flex items-center gap-1 text-green-700">
          <CheckCircle2 size={11} /> Video ready{video.durationSeconds ? ` · ${formatDuration(video.durationSeconds)}` : ''}
        </span>
      );
    case 'UPLOADING':
      return <span className="inline-flex items-center gap-1 text-amber-700"><AlertTriangle size={11} /> Upload incomplete</span>;
    case 'FAILED':
      return <span className="inline-flex items-center gap-1 text-red-600"><AlertTriangle size={11} /> Video failed</span>;
    default:
      return <span>Video {String(video.status).toLowerCase()}</span>;
  }
}

/**
 * Upload (or replace / resume) the original file for a lesson. It goes
 * straight from the browser to storage: the R2 bucket (played as uploaded)
 * or Cloudflare Stream (encodes adaptive quality up to 1080p).
 */
export function VideoUploadModal({ lesson, onClose, onUploaded }: { lesson: any; onClose: () => void; onUploaded: () => void }) {
  const existing = lesson.video;
  const [title, setTitle] = useState(existing?.title || lesson.title || '');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  // R2: the video is first converted to a light, streamable MP4 in this browser.
  const [phase, setPhase] = useState<'compressing' | 'uploading' | null>(null);
  const [compress, setCompress] = useState<CompressProgress | null>(null);
  const [prepared, setPrepared] = useState<{ originalSize: number; uploadSize: number; compressed: boolean; skippedReason?: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  // An interrupted upload continues when the same file is chosen in the same browser.
  const [canResume, setCanResume] = useState(false);
  const [provider, setProvider] = useState<VideoUploadProvider | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isR2 = provider === 'r2';

  useEffect(() => {
    getVideoUploadProvider().then(setProvider).catch(() => setProvider('cloudflare_stream'));
  }, []);

  useEffect(() => {
    setCanResume(false);
    if (!file || existing?.status !== 'UPLOADING') return;
    hasResumableUpload(lesson.id, file).then(setCanResume).catch(() => {});
  }, [file, lesson.id, existing?.status]);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error('Choose a video file');
    if (!title.trim()) return toast.error('Title is required');

    abortRef.current = new AbortController();
    setUploading(true);
    setPrepared(null);
    setCompress(null);
    setProgress(null);
    setPhase(isR2 ? 'compressing' : 'uploading');
    if (!isR2) setProgress({ uploadedBytes: 0, totalBytes: file.size, bytesPerSecond: 0 });
    try {
      await uploadLessonVideo(lesson.id, file, {
        title: title.trim(),
        // Also covers a resume whose upload link expired: a fresh upload replaces the stale one.
        replace: !!existing,
        resumeVideoId: canResume ? existing.id : undefined,
        onProgress: setProgress,
        onCompressProgress: setCompress,
        onPrepared: (info) => {
          setPrepared(info);
          setPhase('uploading');
          setProgress({ uploadedBytes: 0, totalBytes: info.uploadSize, bytesPerSecond: 0 });
        },
        signal: abortRef.current.signal,
      });
      toast.success(isR2 ? 'Upload complete — the video is ready to play' : 'Upload complete — the video is now being processed');
      onUploaded();
    } catch (error: any) {
      if (abortRef.current?.signal.aborted) {
        toast('Upload paused. Choose the same file again to resume.');
        onUploaded();
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setUploading(false);
      setPhase(null);
    }
  };

  const compressPct = compress ? Math.floor(compress.progress * 100) : 0;

  const pct = progress ? Math.floor((progress.uploadedBytes / progress.totalBytes) * 100) : 0;
  const eta = progress && progress.bytesPerSecond > 0
    ? Math.round((progress.totalBytes - progress.uploadedBytes) / progress.bytesPerSecond)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {existing?.status === 'UPLOADING' ? 'Resume Video Upload' : existing ? 'Replace Video' : 'Upload Video'}
          </h2>
          <button onClick={() => (uploading ? abortRef.current?.abort() : onClose())} className="text-slate-400 hover:text-slate-600">
            <XCircle size={20} />
          </button>
        </div>
        <form onSubmit={start} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Video file *</label>
            <input
              type="file"
              accept={isR2 ? R2_VIDEO_ACCEPT : VIDEO_ACCEPT}
              disabled={uploading || !provider}
              className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-medium"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <p className="text-xs text-slate-400 mt-1">
              {isR2
                ? 'Upload the original recording (MP4, MOV…). Your browser first converts it to a light 720p MP4, so it uploads faster and students can watch smoothly on slower connections.'
                : 'Upload the original, best-quality file (MP4, MOV, MKV, WebM…). Students get adaptive quality up to 1080p.'}
              {' '}Large files upload in resumable pieces — you can pause and continue later.
            </p>
            {file && <p className="text-xs text-slate-600 mt-1">{file.name} · {formatFileSize(file.size)}</p>}
            {existing?.status === 'UPLOADING' && (
              <p className={`text-xs mt-2 rounded-lg px-2.5 py-2 ${canResume ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                {canResume
                  ? 'This file was partly uploaded — it will continue where it stopped.'
                  : 'An upload was interrupted. Choose the same file in this browser to resume, or a different one to start over.'}
              </p>
            )}
            {existing && existing.status !== 'UPLOADING' && (
              <p className="text-xs mt-2 rounded-lg px-2.5 py-2 bg-amber-50 text-amber-700">
                The current video will be deleted when the new upload starts.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
            <input type="text" className="input-field" value={title} disabled={uploading || canResume} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          {phase === 'compressing' && (
            <div>
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>Optimizing for streaming…</span>
                <span>
                  {compressPct}%
                  {compress && compress.durationSeconds > 0 && ` · ${formatDuration(compress.processedSeconds) || '0:00'} of ${formatDuration(compress.durationSeconds)}`}
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${compressPct}%` }} />
              </div>
              <p className="text-xs text-slate-500 mt-1">Converting to 720p in this browser. Keep this tab open; the upload starts right after.</p>
            </div>
          )}

          {prepared && phase === 'uploading' && (
            <p className={`text-xs rounded-lg px-2.5 py-2 ${prepared.compressed ? 'bg-green-50 text-green-700' : 'bg-slate-50 text-slate-600'}`}>
              {prepared.compressed
                ? `Optimized for streaming: ${formatFileSize(prepared.originalSize)} → ${formatFileSize(prepared.uploadSize)}`
                : `${prepared.skippedReason ?? ''} Uploading the original file.`}
            </p>
          )}

          {progress && phase !== 'compressing' && (
            <div>
              <div className="flex justify-between text-xs text-slate-600 mb-1">
                <span>{formatFileSize(progress.uploadedBytes)} / {formatFileSize(progress.totalBytes)}</span>
                <span>
                  {pct}%
                  {progress.bytesPerSecond > 0 && ` · ${formatFileSize(progress.bytesPerSecond)}/s`}
                  {eta !== null && pct < 100 && ` · ${formatDuration(eta)} left`}
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
              </div>
              {pct === 100 && uploading && <p className="text-xs text-slate-500 mt-1">{isR2 ? 'Finishing upload…' : 'Verifying file…'}</p>}
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            {uploading ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="btn-secondary">Pause</button>
            ) : (
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            )}
            <button type="submit" disabled={uploading || !file} className="btn-primary flex items-center gap-2">
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
              {phase === 'compressing' ? 'Optimizing…' : uploading ? 'Uploading…' : canResume ? 'Resume' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function VideoPreviewModal({ video, onClose }: { video: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between text-white mb-2">
          <h2 className="font-semibold truncate">{video.title}</h2>
          <button onClick={onClose} className="text-white/70 hover:text-white"><XCircle size={22} /></button>
        </div>
        <SecureVideoPlayer videoId={video.id} className="aspect-video" />
      </div>
    </div>
  );
}
