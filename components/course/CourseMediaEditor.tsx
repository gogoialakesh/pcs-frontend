'use client';

import { useState } from 'react';
import { ImageIcon, PlayCircle, UploadCloud, Loader2, Eye } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage, mediaUrl } from '@/lib/utils';
import { uploadCourseThumbnail, THUMBNAIL_ACCEPT } from '@/lib/courseMedia';
import { formatDuration } from '@/lib/videoUpload';
import { VideoPreviewModal } from './LessonVideo';
import toast from 'react-hot-toast';

/**
 * Thumbnail and public preview video for a course. Both are required before
 * the course can be published (the backend enforces this too).
 */
export default function CourseMediaEditor({ course, onChanged }: { course: any; onChanged: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [savingPreview, setSavingPreview] = useState(false);
  const [watching, setWatching] = useState<any>(null);

  // Any lesson of the course whose video has finished processing can be the preview.
  const videoLessons = (course.subjects || []).flatMap((s: any) =>
    s.modules.flatMap((m: any) =>
      m.lessons
        .filter((l: any) => l.video?.status === 'READY')
        .map((l: any) => ({ ...l, path: `${s.title} › ${m.title}` })),
    ),
  );
  const previewLesson = videoLessons.find((l: any) => l.id === course.previewLessonId);

  const onThumbnailChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      await uploadCourseThumbnail(course.id, file);
      toast.success('Thumbnail updated');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const choosePreview = async (lessonId: string) => {
    setSavingPreview(true);
    try {
      await api.patch(`/courses/${course.id}`, { previewLessonId: lessonId || null });
      toast.success(lessonId ? 'Preview video set' : 'Preview video removed');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingPreview(false);
    }
  };

  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon size={18} className="text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Thumbnail & Preview Video</h2>
        </div>
        {!course.isPublished && (!course.thumbnailUrl || (!previewLesson && course.type !== 'LIVE')) && (
          <span className="text-xs font-medium bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">Required to publish</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="text-sm font-medium text-slate-700">Thumbnail *</div>
          <div className="aspect-video rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
            {course.thumbnailUrl ? (
              <img src={mediaUrl(course.thumbnailUrl)} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={36} className="text-slate-300" />
            )}
          </div>
          <label className={`btn-secondary w-full justify-center cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            {uploading ? <Loader2 size={16} className="mr-2 animate-spin" /> : <UploadCloud size={16} className="mr-2" />}
            {uploading ? 'Uploading…' : course.thumbnailUrl ? 'Replace thumbnail' : 'Upload thumbnail'}
            <input type="file" accept={THUMBNAIL_ACCEPT} className="hidden" onChange={onThumbnailChosen} disabled={uploading} />
          </label>
          <p className="text-xs text-slate-400">JPG, PNG or WebP, up to 5 MB. 16:9 works best (e.g. 1280×720).</p>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-medium text-slate-700">
            {course.type === 'LIVE' ? 'Preview video (optional — choose a class recording once one exists)' : 'Preview video *'}
          </div>
          <button
            type="button"
            onClick={() => previewLesson && setWatching(previewLesson.video)}
            disabled={!previewLesson}
            className="relative aspect-video w-full rounded-xl bg-slate-900 overflow-hidden flex items-center justify-center group disabled:cursor-default"
          >
            {course.thumbnailUrl && (
              <img src={mediaUrl(course.thumbnailUrl)} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />
            )}
            {previewLesson ? (
              <PlayCircle size={48} className="relative text-white group-hover:scale-110 transition-transform" />
            ) : (
              <span className="relative text-sm text-slate-300 px-4">No preview video chosen</span>
            )}
          </button>
          <select
            className="input-field"
            value={course.previewLessonId || ''}
            disabled={savingPreview}
            onChange={(e) => choosePreview(e.target.value)}
          >
            <option value="">{videoLessons.length ? 'Choose a lesson video…' : 'No ready lesson videos yet'}</option>
            {videoLessons.map((l: any) => (
              <option key={l.id} value={l.id}>
                {l.title}{l.video.durationSeconds ? ` (${formatDuration(l.video.durationSeconds)})` : ''} — {l.path}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400">
            Anyone can watch the preview on the course page, without enrolling or signing in. To use a dedicated
            trailer, add a video lesson for it in the curriculum below, upload the video, then choose it here.
          </p>
          {previewLesson && (
            <button type="button" onClick={() => setWatching(previewLesson.video)} className="text-sm text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <Eye size={14} /> Watch preview
            </button>
          )}
        </div>
      </div>

      {watching && <VideoPreviewModal video={watching} onClose={() => setWatching(null)} />}
    </div>
  );
}
