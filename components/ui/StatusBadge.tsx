const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'badge-success',
  SUCCESS: 'badge-success',
  READY: 'badge-success',
  PENDING: 'badge-warning',
  PROCESSING: 'badge-warning',
  EXPIRED: 'badge bg-slate-100 text-slate-600',
  REFUNDED: 'badge bg-slate-100 text-slate-600',
  CANCELLED: 'badge-danger',
  SUSPENDED: 'badge-danger',
  FAILED: 'badge-danger',
  DISPUTED: 'badge-danger',
  BLOCKED: 'badge-danger',
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={STATUS_STYLES[status] || 'badge bg-slate-100 text-slate-600'}>{status.toLowerCase()}</span>;
}
