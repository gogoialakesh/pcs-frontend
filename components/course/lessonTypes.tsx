import { Video, FileText, Monitor, ClipboardList } from 'lucide-react';

// Must match the backend LessonType enum. QUIZ/TEST are hidden until a quiz model exists.
export const LESSON_TYPES = [
  { value: 'RECORDED_VIDEO', label: 'Recorded Video' },
  { value: 'LIVE_CLASS', label: 'Live Class' },
  { value: 'PDF', label: 'PDF / Document' },
  { value: 'NOTES', label: 'Notes' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
];

export function LessonIcon({ type, size = 14 }: { type: string; size?: number }) {
  if (type === 'RECORDED_VIDEO') return <Video size={size} />;
  if (type === 'LIVE_CLASS') return <Monitor size={size} />;
  if (type === 'ASSIGNMENT') return <ClipboardList size={size} />;
  return <FileText size={size} />;
}

export function lessonTypeLabel(type: string) {
  return LESSON_TYPES.find((t) => t.value === type)?.label || type.replace('_', ' ').toLowerCase();
}
