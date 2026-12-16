export const TYPE_OPTIONS = [
  { value: 'task', label: 'Task' },
  { value: 'incident', label: 'Incident' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

export const PRIORITY_STYLES = {
  low: 'bg-slate-800 text-slate-300 border-slate-700',
  medium: 'bg-sky-950/70 text-sky-300 border-sky-800/70',
  high: 'bg-amber-950/70 text-amber-300 border-amber-800/70',
  critical: 'bg-rose-950/80 text-rose-300 border-rose-700/80',
};

export const STATUS_STYLES = {
  open: 'bg-indigo-950/80 text-indigo-300 border-indigo-800/70',
  in_progress: 'bg-amber-950/70 text-amber-300 border-amber-800/70',
  resolved: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70',
};

export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export function formatDate(value) {
  if (!value) return 'No due date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}
