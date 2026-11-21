import api from './api';
import { getErrorMessage } from './utils';
import toast from 'react-hot-toast';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

/**
 * Open a study material in a new tab via a short-lived signed URL.
 * The tab is opened synchronously (inside the click) so popup blockers allow it,
 * then pointed at the signed URL once the backend issues it.
 */
export async function openMaterial(materialId: string) {
  const tab = window.open('', '_blank');
  try {
    const res = await api.get(`/materials/${materialId}/signed-url`);
    const url = new URL(res.data.data.url, API_BASE).toString();
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (error) {
    tab?.close();
    toast.error(getErrorMessage(error));
  }
}

export function formatFileSize(bytes?: number | null) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
