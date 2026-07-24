import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';

const STATUS_CONFIG = {
  UPLOADED: {
    label: 'Đang chờ',
    icon: Clock,
    className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    iconClassName: '',
  },
  PROCESSING: {
    label: 'Đang xử lý...',
    icon: Loader2,
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    iconClassName: 'animate-spin',
  },
  READY: {
    label: 'Sẵn sàng',
    icon: CheckCircle2,
    className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    iconClassName: '',
  },
  FAILED: {
    label: 'Thất bại',
    icon: XCircle,
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    iconClassName: '',
  },
};

/**
 * Badge hiển thị trạng thái xử lý của tài liệu.
 *
 * @param {{ status: 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' }} props
 */
export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.UPLOADED;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${config.className}`}
    >
      <Icon className={`h-3 w-3 ${config.iconClassName}`} />
      {config.label}
    </span>
  );
}
