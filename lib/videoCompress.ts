/**
 * Shrinks a lesson video in the browser before it is uploaded to R2.
 *
 * R2 plays files exactly as uploaded, and phone recordings run at 15–20 Mbit/s
 * (sometimes HEVC, which many browsers cannot play). Students then need 2+ MB/s
 * to watch without buffering, and uploads take ages. This re-encodes to H.264
 * 720p at ~2 Mbit/s with the MP4 index at the front, using the browser's own
 * hardware encoder (WebCodecs) via mediabunny.
 *
 * The result is written to the Origin Private File System, so long lectures
 * never have to fit in memory, and an interrupted upload resumes with the exact
 * same bytes instead of compressing again.
 */

/** Shorter side of the output, in pixels: 1280×720 landscape, 720×1280 portrait. */
const TARGET_SHORT_SIDE = 720;
/** ~250 KB/s to watch: clear enough for slides and board work, light enough for slow connections. */
const TARGET_VIDEO_BITRATE = 2_000_000;
const MAX_FRAME_RATE = 30;
/** A key frame every 2 s keeps seeking quick. */
const KEY_FRAME_INTERVAL = 2;
/** H.264 files already this light are uploaded as they are. */
const LIGHT_ENOUGH_BITRATE = 2_500_000;
/** Without OPFS the output is built in memory, so only for files that comfortably fit. */
const MAX_IN_MEMORY_OUTPUT = 1024 * 1024 * 1024;

const OPFS_DIR = 'lesson-video-compress';
const markerKey = (cacheKey: string) => `video-compress:${cacheKey}`;

export interface CompressProgress {
  /** 0 to 1. */
  progress: number;
  processedSeconds: number;
  durationSeconds: number;
}

export interface PreparedVideo {
  /** What to upload: the converted (compressed or MP4-rewrapped) copy, or the original. */
  file: File;
  compressed: boolean;
  /** Why the original is uploaded instead, for showing to the admin. */
  skippedReason?: string;
}

interface Marker {
  name: string;
  size: number;
}

function readMarker(cacheKey: string): Marker | null {
  try {
    const raw = localStorage.getItem(markerKey(cacheKey));
    return raw ? (JSON.parse(raw) as Marker) : null;
  } catch {
    return null;
  }
}

function writeMarker(cacheKey: string, marker: Marker | null) {
  try {
    if (marker) localStorage.setItem(markerKey(cacheKey), JSON.stringify(marker));
    else localStorage.removeItem(markerKey(cacheKey));
  } catch { /* storage unavailable: compression still works, just not reused on resume */ }
}

async function opfsDir(): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (!navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(OPFS_DIR, { create: true });
  } catch {
    return null;
  }
}

const outputName = (original: File) => `${original.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`;

/** The finished compressed copy of this file from an earlier attempt, if it is still stored. */
export async function findCompressedVideo(cacheKey: string, original: File): Promise<File | null> {
  const marker = readMarker(cacheKey);
  const dir = marker && (await opfsDir());
  if (!marker || !dir) return null;
  try {
    const stored = await (await dir.getFileHandle(marker.name)).getFile();
    if (stored.size !== marker.size) return null;
    return new File([stored], outputName(original), { type: 'video/mp4', lastModified: stored.lastModified });
  } catch {
    writeMarker(cacheKey, null);
    return null;
  }
}

/** Removes the stored compressed copy once its upload has finished. */
export async function discardCompressedVideo(cacheKey: string) {
  const marker = readMarker(cacheKey);
  writeMarker(cacheKey, null);
  const dir = marker && (await opfsDir());
  if (dir && marker) await dir.removeEntry(marker.name).catch(() => {});
}

/** A finished copy nobody has resumed uploading in this long is given up on. */
const KEEP_FINISHED_MS = 7 * 24 * 60 * 60 * 1000;
/** An unfinished copy this old is from a tab that closed mid-conversion. */
const KEEP_UNFINISHED_MS = 24 * 60 * 60 * 1000;

/**
 * Frees browser storage held by copies from abandoned attempts: unfinished ones
 * (tab closed mid-conversion) and finished ones whose upload was never resumed.
 */
async function pruneStaleCopies(keepCacheKey: string) {
  const dir = await opfsDir();
  if (!dir) return;
  const finished = new Map<string, string>(); // stored file name → marker key
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith('video-compress:')) continue;
      const marker = readMarker(key.slice('video-compress:'.length));
      if (marker) finished.set(marker.name, key);
    }
  } catch { /* storage unavailable: treat every copy as unfinished */ }

  // The copy this upload may be about to resume is never pruned.
  const keepName = readMarker(keepCacheKey)?.name;
  const now = Date.now();
  // TypeScript's DOM types do not include directory iteration yet.
  const entries = (dir as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries();
  for await (const [name, entry] of entries) {
    if (entry.kind !== 'file' || name === keepName) continue;
    try {
      const { lastModified } = await (entry as FileSystemFileHandle).getFile();
      const markerKeyFor = finished.get(name);
      const maxAge = markerKeyFor ? KEEP_FINISHED_MS : KEEP_UNFINISHED_MS;
      if (now - lastModified < maxAge) continue;
      await dir.removeEntry(name);
      if (markerKeyFor) localStorage.removeItem(markerKeyFor);
    } catch { /* in use by another tab, or already gone */ }
  }
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** Containers R2 can serve to every browser as they are; anything else (.mov, .mkv) must be rewritten as MP4. */
const PLAYABLE_CONTAINER = /\.(mp4|m4v|webm)$/i;

/**
 * Returns the file to upload: a compressed copy when that helps and this browser
 * can do it, otherwise the original (with the reason).
 */
export async function prepareVideoForUpload(
  file: File,
  opts: { cacheKey: string; onProgress?: (p: CompressProgress) => void; signal?: AbortSignal },
): Promise<PreparedVideo> {
  void pruneStaleCopies(opts.cacheKey).catch(() => {});
  const previous = await findCompressedVideo(opts.cacheKey, file);
  if (previous) return { file: previous, compressed: true };

  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') {
    return { file, compressed: false, skippedReason: 'This browser cannot convert video. Use Chrome, Edge or Safari for smaller, faster uploads.' };
  }

  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error('This file has no video track.');
    const durationSeconds = await input.computeDuration();
    const width = video.displayWidth;
    const height = video.displayHeight;
    const bitrate = durationSeconds > 0 ? (file.size * 8) / durationSeconds : Infinity;
    const playableContainer = PLAYABLE_CONTAINER.test(file.name);

    const lightEnough = video.codec === 'avc' && bitrate <= LIGHT_ENOUGH_BITRATE && Math.min(width, height) <= 1080;
    if (lightEnough && playableContainer) {
      return { file, compressed: false, skippedReason: 'Already light enough to stream.' };
    }
    // Light H.264 in a .mov/.mkv: copy the video stream into an MP4 instead of re-encoding it.
    const remuxOnly = lightEnough;

    const scale = Math.min(1, TARGET_SHORT_SIDE / Math.min(width, height));
    const outWidth = even(width * scale);
    const outHeight = even(height * scale);
    const quality = new mb.Quality({ bitrate: TARGET_VIDEO_BITRATE });
    if (!remuxOnly) {
      const [canDecode, canEncode] = await Promise.all([
        video.canDecode(),
        mb.canEncodeVideo('avc', { width: outWidth, height: outHeight, quality }),
      ]);
      if (!canDecode || !canEncode) {
        return { file, compressed: false, skippedReason: 'This browser cannot convert this video. Try Chrome or Edge for smaller, faster uploads.' };
      }
    }

    const stats = await video.computePacketStats(120);
    const dir = await opfsDir();
    const name = `${crypto.randomUUID()}.mp4`;
    let handle: FileSystemFileHandle | null = null;
    let writable: FileSystemWritableFileStream | null = null;
    let target: InstanceType<typeof mb.StreamTarget> | InstanceType<typeof mb.BufferTarget>;
    let fastStart: 'reserve' | 'in-memory';

    // Safari before 26 has OPFS but no createWritable() on the main thread.
    if (dir && 'createWritable' in FileSystemFileHandle.prototype) {
      try {
        handle = await dir.getFileHandle(name, { create: true });
        writable = await handle.createWritable();
      } catch {
        if (handle) await dir.removeEntry(name).catch(() => {});
        handle = null;
        writable = null;
      }
    }
    if (writable) {
      target = new mb.StreamTarget(writable, { chunked: true });
      fastStart = 'reserve';
    } else {
      if ((durationSeconds * TARGET_VIDEO_BITRATE) / 8 > MAX_IN_MEMORY_OUTPUT) {
        return { file, compressed: false, skippedReason: 'This video is too long to convert in this browser. Try Chrome or Edge.' };
      }
      target = new mb.BufferTarget();
      fastStart = 'in-memory';
    }

    // Closes and deletes the partly written copy when the conversion is not run.
    const abandon = async () => {
      await writable?.abort().catch(() => {});
      if (handle) await dir!.removeEntry(name).catch(() => {});
    };

    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart }), target });
    let conversion: Awaited<ReturnType<typeof mb.Conversion.init>>;
    try {
      conversion = await mb.Conversion.init({
        input,
        output,
        video: remuxOnly
          ? { codec: 'avc' }
          : {
              codec: 'avc',
              width: outWidth,
              height: outHeight,
              fit: 'contain',
              quality,
              keyFrameInterval: KEY_FRAME_INTERVAL,
              // Bake rotation into the frames: some players ignore rotation metadata.
              allowTransformationMetadata: false,
              ...(stats.averagePacketRate > MAX_FRAME_RATE + 1 ? { frameRate: MAX_FRAME_RATE } : {}),
              forceTranscode: true,
            },
        // AAC audio is copied as is; anything else is converted to AAC.
        audio: { codec: 'aac' },
      });
    } catch (err) {
      await abandon();
      throw err;
    }
    if (!conversion.isValid) {
      await abandon();
      const reasons = conversion.discardedTracks.map((t) => t.reason).join(', ');
      return { file, compressed: false, skippedReason: `This video cannot be converted (${reasons}).` };
    }
    // Without an AAC encoder (e.g. Firefox) mediabunny drops the audio and the
    // conversion stays valid: never upload a lecture without its sound. An extra
    // track (commentary, spatial audio) being dropped is fine as long as one survives.
    const hasAudio = (await input.getAudioTracks()).length > 0;
    const keepsAudio = conversion.utilizedTracks.some((t) => t.isAudioTrack());
    const droppedAudio = conversion.discardedTracks.find((t) => t.track.isAudioTrack());
    if (hasAudio && !keepsAudio) {
      await abandon();
      return {
        file,
        compressed: false,
        skippedReason: `This browser cannot convert this video's sound (${droppedAudio?.reason ?? 'unsupported'}). Try Chrome, Edge or Safari for smaller, faster uploads.`,
      };
    }

    conversion.onProgress = (progress, processedSeconds) => opts.onProgress?.({ progress, processedSeconds, durationSeconds });
    const onAbort = () => { conversion.cancel(); };
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    try {
      await conversion.execute();
    } catch (err) {
      await abandon();
      if (opts.signal?.aborted || err instanceof mb.ConversionCanceledError) {
        throw new DOMException('Upload paused', 'AbortError');
      }
      throw err;
    } finally {
      opts.signal?.removeEventListener('abort', onAbort);
    }

    let result: File;
    if (handle) {
      const stored = await handle.getFile();
      writeMarker(opts.cacheKey, { name, size: stored.size });
      result = new File([stored], outputName(file), { type: 'video/mp4', lastModified: stored.lastModified });
    } else {
      const buffer = (target as InstanceType<typeof mb.BufferTarget>).buffer!;
      result = new File([buffer], outputName(file), { type: 'video/mp4' });
    }

    // Keep the original when re-encoding would not make it meaningfully smaller,
    // unless the original's container cannot be streamed as it is.
    if (playableContainer && result.size >= file.size * 0.9) {
      await discardCompressedVideo(opts.cacheKey);
      return { file, compressed: false, skippedReason: 'Already light enough to stream.' };
    }
    return { file: result, compressed: true };
  } finally {
    input.dispose();
  }
}
