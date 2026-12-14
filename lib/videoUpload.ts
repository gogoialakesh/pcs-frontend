import * as tus from 'tus-js-client';
import api, { tokenStore, getDeviceId } from './api';
import { CompressProgress, discardCompressedVideo, findCompressedVideo, prepareVideoForUpload } from './videoCompress';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

/** Cloudflare Stream re-encodes, so it accepts most source formats. */
export const VIDEO_ACCEPT = '.mp4,.mov,.m4v,.mkv,.webm,.avi,.mpg,.mpeg,.mts,.m2ts';
/** R2: the browser converts uploads to a streamable MP4 first, so phone recordings (MOV/HEVC) are fine too. */
export const R2_VIDEO_ACCEPT = '.mp4,.m4v,.mov,.mkv,.webm,video/mp4,video/webm,video/quicktime';
/** What R2 can store when the browser could not convert the file. */
const R2_PLAYABLE_TYPES = /\.(mp4|m4v|webm)$/i;

export type VideoUploadProvider = 'r2' | 'cloudflare_stream';

/** Cloudflare Stream: chunks must be multiples of 256 KiB, at least 5 MB; 50 MB is its recommendation. */
const CHUNK_SIZE = 50 * 1024 * 1024;

/**
 * R2: parts sent in parallel, and presigned part URLs requested per batch.
 * The R2 endpoint speaks HTTP/1.1, so each part gets its own connection; 6 is
 * the browser's per-host limit. One connection to R2 is much slower than
 * several, which is why parts are small (see R2_MIN_PART_BYTES on the server).
 */
const R2_CONCURRENCY = 6;
const R2_URL_BATCH = 20;
const R2_RETRY_DELAYS = [1000, 3000, 7000, 15000];

export interface UploadProgress {
  uploadedBytes: number;
  totalBytes: number;
  /** Bytes per second, averaged over this upload session. */
  bytesPerSecond: number;
}

interface UploadOptions {
  title: string;
  /** Replace the lesson's current video (or a stale interrupted upload). */
  replace?: boolean;
  /** The lesson's interrupted upload to continue, if this is the same file. */
  resumeVideoId?: string;
  onProgress?: (p: UploadProgress) => void;
  /** R2 only: progress of converting the video to a streamable MP4 before the upload. */
  onCompressProgress?: (p: CompressProgress) => void;
  /** R2 only: the file that will actually be uploaded, once known. */
  onPrepared?: (info: { originalSize: number; uploadSize: number; compressed: boolean; skippedReason?: string }) => void;
  signal?: AbortSignal;
}

/** Identifies the admin's chosen file, for reusing its compressed copy on resume. */
const compressKey = (lessonId: string, file: File) => `${lessonId}:${file.name}:${file.size}:${file.lastModified}`;

let providerPromise: Promise<VideoUploadProvider> | null = null;

/** Where the server sends new uploads (VIDEO_PROVIDER): R2 or Cloudflare Stream. */
export function getVideoUploadProvider(): Promise<VideoUploadProvider> {
  providerPromise ??= api
    .get('/videos/upload-config')
    .then((res) => (res.data.data.provider === 'r2' ? 'r2' : 'cloudflare_stream') as VideoUploadProvider)
    .catch((err) => {
      providerPromise = null;
      throw err;
    });
  return providerPromise;
}

/** True if this browser holds an interrupted upload of this exact file for the lesson. */
export async function hasResumableUpload(lessonId: string, file: File): Promise<boolean> {
  if ((await getVideoUploadProvider()) === 'r2') {
    // The upload was of the compressed copy, if one was made.
    const compressed = await findCompressedVideo(compressKey(lessonId, file), file);
    return !!readR2Resume(lessonId, compressed ?? file);
  }
  const upload = new tus.Upload(file, { endpoint: `${API_BASE}/videos/lessons/${lessonId}/tus` });
  return (await upload.findPreviousUploads()).length > 0;
}

/**
 * Uploads the original video straight from the browser — to the R2 bucket or
 * to Cloudflare Stream, whichever the server is configured for. The API only
 * hands out upload URLs, so file size is not limited by the hosting platform.
 * Resolves with the video id once the file is uploaded.
 */
export async function uploadLessonVideo(lessonId: string, file: File, opts: UploadOptions): Promise<string> {
  if ((await getVideoUploadProvider()) !== 'r2') return uploadToStream(lessonId, file, opts);

  // R2 serves the file as is, so first make it light enough to stream.
  const key = compressKey(lessonId, file);
  const prepared = await prepareVideoForUpload(file, { cacheKey: key, onProgress: opts.onCompressProgress, signal: opts.signal });
  if (!prepared.compressed && !R2_PLAYABLE_TYPES.test(file.name)) {
    throw new Error(`${prepared.skippedReason ?? 'This video could not be converted.'} Or export it as an MP4 (H.264) and upload that.`);
  }
  opts.onPrepared?.({
    originalSize: file.size,
    uploadSize: prepared.file.size,
    compressed: prepared.compressed,
    skippedReason: prepared.skippedReason,
  });
  const videoId = await uploadToR2(lessonId, prepared.file, opts);
  if (prepared.compressed) await discardCompressedVideo(key);
  return videoId;
}

// ── R2: multipart upload, one presigned PUT per part ─────────

interface R2Resume {
  videoId: string;
  uploadId: string;
  partSize: number;
}

const r2ResumeKey = (lessonId: string, file: File) =>
  `r2-video-upload:${lessonId}:${file.name}:${file.size}:${file.lastModified}`;

function readR2Resume(lessonId: string, file: File): R2Resume | null {
  try {
    const raw = localStorage.getItem(r2ResumeKey(lessonId, file));
    return raw ? (JSON.parse(raw) as R2Resume) : null;
  } catch {
    return null;
  }
}

function writeR2Resume(lessonId: string, file: File, state: R2Resume | null) {
  try {
    if (state) localStorage.setItem(r2ResumeKey(lessonId, file), JSON.stringify(state));
    else localStorage.removeItem(r2ResumeKey(lessonId, file));
  } catch { /* storage unavailable — upload still works, just not resumable */ }
}

function videoMimeType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  return ext === 'webm' ? 'video/webm' : ext === 'm4v' ? 'video/x-m4v' : ext === 'mp4' ? 'video/mp4' : 'application/octet-stream';
}

/** Length of the video in seconds, read locally from the file (null if the browser can't tell). */
function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const finish = (seconds: number | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      resolve(seconds);
    };
    const timer = setTimeout(() => finish(null), 15000);
    video.preload = 'metadata';
    video.onloadedmetadata = () => finish(Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : null);
    video.onerror = () => finish(null);
    video.src = url;
  });
}

class PartUploadError extends Error {
  constructor(readonly status: number) {
    super(status ? `Upload to storage failed (${status}).` : 'Could not reach file storage. Check that the R2 bucket CORS policy allows PUT from this site.');
  }
}

const abortError = () => new DOMException('Upload paused', 'AbortError');

/** PUTs one part with XHR (fetch cannot report upload progress). */
function putPart(url: string, body: Blob, signal: AbortSignal | undefined, onProgress: (loaded: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    xhr.open('PUT', url);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new PartUploadError(xhr.status)));
    xhr.onerror = () => reject(new PartUploadError(0));
    xhr.onabort = () => reject(abortError());
    xhr.onloadend = () => signal?.removeEventListener('abort', onAbort);
    xhr.send(body);
  });
}

async function uploadToR2(lessonId: string, file: File, opts: UploadOptions): Promise<string> {
  const durationPromise = readVideoDuration(file);

  // Continue an interrupted upload of this same file, if the server still has it.
  let state = opts.resumeVideoId ? readR2Resume(lessonId, file) : null;
  if (state && state.videoId !== opts.resumeVideoId) state = null;
  const stored = new Map<number, number>();
  if (state) {
    try {
      const { data: { data } } = await api.get(`/videos/${state.videoId}/r2/parts`, { params: { uploadId: state.uploadId } });
      for (const p of data.parts) stored.set(p.partNumber, p.size);
    } catch {
      state = null; // expired or already gone — start over
    }
  }
  if (!state) {
    const { data: { data } } = await api.post(`/videos/lessons/${lessonId}/r2`, {
      title: opts.title,
      fileName: file.name,
      mimeType: videoMimeType(file),
      fileSize: file.size,
      replace: !!opts.replace,
    });
    state = { videoId: data.videoId, uploadId: data.uploadId, partSize: data.partSize };
    writeR2Resume(lessonId, file, state);
  }
  const { videoId, uploadId, partSize } = state;

  const totalParts = Math.max(1, Math.ceil(file.size / partSize));
  const partBytes = (n: number) => Math.min(partSize, file.size - (n - 1) * partSize);
  const pending: number[] = [];
  let doneBytes = 0;
  for (let n = 1; n <= totalParts; n++) {
    if (stored.get(n) === partBytes(n)) doneBytes += partBytes(n);
    else pending.push(n);
  }

  // Progress
  const inFlight = new Map<number, number>();
  const started = Date.now();
  const startBytes = doneBytes;
  const report = () => {
    let sent = doneBytes;
    inFlight.forEach((b) => { sent += b; });
    const elapsed = (Date.now() - started) / 1000;
    opts.onProgress?.({
      uploadedBytes: sent,
      totalBytes: file.size,
      bytesPerSecond: elapsed > 0 ? (sent - startBytes) / elapsed : 0,
    });
  };
  report();

  // Presigned part URLs, fetched in batches as the workers need them.
  const urls = new Map<number, string>();
  let urlRequest: Promise<void> | null = null;
  const urlFor = async (n: number): Promise<string> => {
    while (!urls.has(n)) {
      urlRequest ??= (async () => {
        const batch = pending.slice(pending.indexOf(n)).filter((p) => !urls.has(p)).slice(0, R2_URL_BATCH);
        const { data: { data } } = await api.post(`/videos/${videoId}/r2/parts`, { uploadId, partNumbers: batch });
        for (const [p, url] of Object.entries(data.urls as Record<string, string>)) urls.set(Number(p), url);
      })().finally(() => { urlRequest = null; });
      await urlRequest;
    }
    return urls.get(n)!;
  };

  const uploadPart = async (n: number) => {
    const start = (n - 1) * partSize;
    const body = file.slice(start, start + partBytes(n));
    for (let attempt = 0; ; attempt++) {
      try {
        await putPart(await urlFor(n), body, opts.signal, (loaded) => { inFlight.set(n, loaded); report(); });
        break;
      } catch (err) {
        inFlight.delete(n);
        if (err instanceof DOMException || attempt >= R2_RETRY_DELAYS.length) throw err;
        if (err instanceof PartUploadError && err.status === 403) urls.delete(n); // URL expired — get a fresh one
        await new Promise((r) => setTimeout(r, R2_RETRY_DELAYS[attempt]));
        if (opts.signal?.aborted) throw abortError();
      }
    }
    inFlight.delete(n);
    doneBytes += partBytes(n);
    report();
  };

  // Worker pool; on the first failure the others finish their current part and stop.
  let next = 0;
  let failure: unknown = null;
  const worker = async () => {
    while (next < pending.length && !failure) {
      if (opts.signal?.aborted) { failure ??= abortError(); break; }
      const n = pending[next++];
      try {
        await uploadPart(n);
      } catch (err) {
        failure ??= err;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(R2_CONCURRENCY, pending.length) }, worker));
  if (failure) throw failure; // the saved resume state lets the same file continue later

  const durationSeconds = await durationPromise;
  await api.post(`/videos/${videoId}/upload/complete`, { uploadId, ...(durationSeconds ? { durationSeconds } : {}) });
  writeR2Resume(lessonId, file, null);
  return videoId;
}

// ── Cloudflare Stream: tus (resumable, chunked) ──────────────

async function uploadToStream(lessonId: string, file: File, opts: UploadOptions): Promise<string> {
  // Make sure the access token is fresh before tus talks to the API directly.
  await api.get('/auth/me');

  let videoId = opts.resumeVideoId;
  const started = Date.now();
  let startBytes: number | null = null;

  await new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${API_BASE}/videos/lessons/${lessonId}/tus`,
      chunkSize: CHUNK_SIZE,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      removeFingerprintOnSuccess: true,
      metadata: {
        title: opts.title,
        filename: file.name,
        ...(opts.replace ? { replace: '1' } : {}),
      },
      // Credentials go only to our API — never to the Stream upload URL.
      onBeforeRequest(req) {
        if (req.getURL().startsWith(API_BASE)) {
          req.setHeader('Authorization', `Bearer ${tokenStore.get()}`);
          req.setHeader('X-Device-ID', getDeviceId());
        }
      },
      onAfterResponse(_req, res) {
        const id = res.getHeader('X-Video-Id');
        if (id) videoId = id;
      },
      onProgress(sent, total) {
        if (startBytes === null) startBytes = sent;
        const elapsed = (Date.now() - started) / 1000;
        opts.onProgress?.({
          uploadedBytes: sent,
          totalBytes: total,
          bytesPerSecond: elapsed > 0 ? (sent - startBytes) / elapsed : 0,
        });
      },
      onSuccess: () => resolve(),
      onError: (err) => reject(err),
    });

    opts.signal?.addEventListener('abort', () => {
      // Keeps the stored fingerprint, so choosing the same file later resumes.
      upload.abort().finally(() => reject(new DOMException('Upload paused', 'AbortError')));
    });

    upload.findPreviousUploads().then((previous) => {
      if (opts.resumeVideoId && previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    });
  });

  if (!videoId) throw new Error('Upload finished but the video could not be identified. Please refresh.');
  await api.post(`/videos/${videoId}/upload/complete`);
  return videoId;
}

export function formatDuration(seconds?: number | null) {
  if (!seconds) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
