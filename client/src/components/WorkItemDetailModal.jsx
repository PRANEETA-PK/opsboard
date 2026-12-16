import { Calendar, MessageSquarePlus, Server, User, X } from 'lucide-react';
import { useState } from 'react';
import {
  formatDate,
  formatDateTime,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_OPTIONS,
  STATUS_STYLES,
} from '../utils/constants';

export function WorkItemDetailModal({
  item,
  onClose,
  onStatusChange,
  onAddNote,
  updatingStatus,
}) {
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  if (!item) return null;

  async function handleNoteSubmit(e) {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (trimmed.length < 2) {
      setNoteError('Please enter at least 2 characters.');
      return;
    }
    setNoteError('');
    setSubmittingNote(true);
    try {
      await onAddNote(item._id, trimmed);
      setNoteText('');
    } catch (err) {
      setNoteError(err.message || 'Could not add note.');
    } finally {
      setSubmittingNote(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium capitalize text-slate-300">
                {item.type}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[item.priority]}`}
              >
                {PRIORITY_LABELS[item.priority]}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[item.status]}`}
              >
                {item.status.replace('_', ' ')}
              </span>
            </div>
            <h2 id="detail-modal-title" className="mt-2.5 text-xl font-semibold text-white">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
              {item.description}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs sm:grid-cols-3">
            <div className="flex items-center gap-2 text-slate-300">
              <Server className="h-4 w-4 text-slate-500" />
              <div>
                <p className="text-slate-500">Service</p>
                <p className="font-medium text-slate-200">{item.serviceName || 'Core Platform'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <User className="h-4 w-4 text-slate-500" />
              <div>
                <p className="text-slate-500">Assignee</p>
                <p className="font-medium text-slate-200">{item.assigneeName || 'Unassigned'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Calendar className="h-4 w-4 text-slate-500" />
              <div>
                <p className="text-slate-500">Due Date</p>
                <p className="font-medium text-slate-200">{formatDate(item.dueDate)}</p>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="detail-status" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workflow Status
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={updatingStatus || item.status === opt.value}
                  onClick={() => onStatusChange(item._id, opt.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    item.status === opt.value
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600 hover:text-white'
                  } disabled:cursor-default`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {item.resolvedAt && (
              <p className="mt-2 text-xs text-emerald-400">
                Resolved on {formatDateTime(item.resolvedAt)}
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Activity &amp; Resolution Notes ({item.notes?.length || 0})
            </h3>

            <div className="mt-3 space-y-2.5">
              {(item.notes || []).length === 0 ? (
                <p className="text-xs text-slate-500">No notes added yet.</p>
              ) : (
                item.notes.map((note, idx) => (
                  <div
                    key={note._id || idx}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-medium text-slate-200">{note.authorName}</span>
                      <span>{formatDateTime(note.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-300">{note.message}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleNoteSubmit} className="mt-4 space-y-2">
              <label htmlFor="new-note-input" className="block text-xs font-medium text-slate-300">
                Add Investigation or Resolution Note
              </label>
              <div className="flex gap-2">
                <input
                  id="new-note-input"
                  type="text"
                  value={noteText}
                  onChange={(e) => {
                    setNoteText(e.target.value);
                    if (noteError) setNoteError('');
                  }}
                  placeholder="Share findings, mitigation steps, or verification results..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingNote}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  {submittingNote ? 'Posting...' : 'Add Note'}
                </button>
              </div>
              {noteError && <p className="text-xs text-rose-400">{noteError}</p>}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
