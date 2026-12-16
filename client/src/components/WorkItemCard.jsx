import {
  AlertOctagon,
  Calendar,
  CheckSquare,
  MessageSquare,
  Pencil,
  Server,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  formatDate,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
} from '../utils/constants';

export function WorkItemCard({
  item,
  currentUser,
  onSelect,
  onEdit,
  onDelete,
  onStatusChange,
  updatingId,
}) {
  const isIncident = item.type === 'incident';
  const creatorId = item.createdBy?._id || item.createdBy?.id || item.createdBy;
  const canModify =
    currentUser &&
    (currentUser.role === 'lead' || String(creatorId) === String(currentUser.id));

  const nextStatus =
    item.status === 'open'
      ? 'in_progress'
      : item.status === 'in_progress'
        ? 'resolved'
        : 'open';

  const nextStatusLabel =
    item.status === 'open'
      ? 'Start Work'
      : item.status === 'in_progress'
        ? 'Mark Resolved'
        : 'Reopen';

  return (
    <article className="group rounded-xl border border-slate-800/90 bg-slate-900/70 p-4 transition hover:border-slate-700 hover:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                isIncident
                  ? 'bg-rose-950/80 text-rose-300 ring-1 ring-rose-800/70'
                  : 'bg-slate-800 text-slate-300 ring-1 ring-slate-700'
              }`}
            >
              {isIncident ? (
                <AlertOctagon className="h-3.5 w-3.5" />
              ) : (
                <CheckSquare className="h-3.5 w-3.5" />
              )}
              {isIncident ? 'Incident' : 'Task'}
            </span>

            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[item.priority]}`}
            >
              {PRIORITY_LABELS[item.priority]}
            </span>

            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[item.status]}`}
            >
              {STATUS_LABELS[item.status]}
            </span>

            <span className="inline-flex items-center gap-1 rounded-md bg-slate-950 px-2 py-0.5 text-xs text-slate-400 ring-1 ring-slate-800">
              <Server className="h-3 w-3 text-slate-500" />
              {item.serviceName || 'Core Platform'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(item)}
            className="mt-2.5 block text-left text-base font-semibold text-white transition hover:text-indigo-300"
          >
            {item.title}
          </button>

          <p className="mt-1 line-clamp-2 text-sm text-slate-400">{item.description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <UserCheck className="h-3.5 w-3.5 text-slate-500" />
              Assignee: <strong className="font-medium text-slate-200">{item.assigneeName || 'Unassigned'}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              Due: {formatDate(item.dueDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
              {item.notes?.length || 0} {item.notes?.length === 1 ? 'note' : 'notes'}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
          <button
            type="button"
            disabled={updatingId === item._id}
            onClick={() => onStatusChange(item._id, nextStatus)}
            className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-50"
          >
            {updatingId === item._id ? 'Updating...' : nextStatusLabel}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              Details
            </button>

            {canModify && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  title="Edit item"
                  aria-label={`Edit ${item.title}`}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  title="Delete item"
                  aria-label={`Delete ${item.title}`}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 transition hover:border-rose-800 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
