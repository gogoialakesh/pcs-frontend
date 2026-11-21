import { Radio, Video } from 'lucide-react';

/** A course is either RECORDED (uploaded videos) or LIVE (live classes and their recordings). */
export const COURSE_TYPES = [
  { value: 'RECORDED', label: 'Recorded Course', hint: 'Pre-recorded videos uploaded by the admin or teacher.' },
  { value: 'LIVE', label: 'Live Course', hint: 'Live classes only. Each class is recorded so students can watch it later.' },
] as const;

export const isLiveCourse = (course: { type?: string } | null | undefined) => course?.type === 'LIVE';

export default function CourseTypeBadge({ type, className = '' }: { type?: string; className?: string }) {
  const live = type === 'LIVE';
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
        live ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'
      } ${className}`}
    >
      {live ? <Radio size={11} /> : <Video size={11} />}
      {live ? 'Live Course' : 'Recorded Course'}
    </span>
  );
}
