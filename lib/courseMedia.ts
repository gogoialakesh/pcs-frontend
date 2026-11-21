import api from './api';

export const THUMBNAIL_ACCEPT = 'image/jpeg,image/png,image/webp';
export const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

/** Uploads a course thumbnail straight to storage, then records it on the course. */
export async function uploadCourseThumbnail(courseId: string, file: File): Promise<void> {
  if (!THUMBNAIL_ACCEPT.split(',').includes(file.type)) throw new Error('Thumbnail must be a JPG, PNG or WebP image.');
  if (file.size > MAX_THUMBNAIL_BYTES) throw new Error('Thumbnail must be 5 MB or smaller.');

  const { data: { data: upload } } = await api.post(`/courses/${courseId}/thumbnail/upload-url`, {
    mimeType: file.type,
    fileSize: file.size,
  });
  const put = await fetch(upload.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': upload.contentType } })
    .catch(() => {
      throw new Error('Could not reach file storage. Check that the R2 bucket CORS policy allows PUT from this site.');
    });
  if (!put.ok) throw new Error(`Upload to storage failed (${put.status}).`);
  await api.post(`/courses/${courseId}/thumbnail`, {
    storageKey: upload.storageKey,
    uploadToken: upload.uploadToken,
    mimeType: file.type,
  });
}
