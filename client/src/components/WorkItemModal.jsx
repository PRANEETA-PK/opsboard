import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  toDateInputValue,
  TYPE_OPTIONS,
} from '../utils/constants';

const INITIAL_FORM = {
  title: '',
  description: '',
  type: 'task',
  priority: 'medium',
  status: 'open',
  serviceName: 'Core Platform',
  assigneeName: '',
  dueDate: '',
};

export function WorkItemModal({
  isOpen,
  initialItem,
  members,
  submitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialItem) {
      setForm({
        title: initialItem.title || '',
        description: initialItem.description || '',
        type: initialItem.type || 'task',
        priority: initialItem.priority || 'medium',
        status: initialItem.status || 'open',
        serviceName: initialItem.serviceName || 'Core Platform',
        assigneeName: initialItem.assigneeName || '',
        dueDate: toDateInputValue(initialItem.dueDate),
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [isOpen, initialItem]);

  if (!isOpen) return null;

  function validate() {
    const nextErrors = {};
    if (form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    }
    if (form.description.trim().length < 5) {
      nextErrors.description = 'Description must be at least 5 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      priority: form.priority,
      status: form.status,
      serviceName: form.serviceName.trim() || 'Core Platform',
      assigneeName: form.assigneeName.trim() || 'Unassigned',
      dueDate: form.dueDate || null,
    });
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-item-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h2 id="work-item-modal-title" className="text-lg font-semibold text-white">
            {initialItem ? 'Edit Work Item' : 'Create Work Item'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div className="mt-4 rounded-lg border border-rose-800 bg-rose-950/60 px-3.5 py-2.5 text-sm text-rose-200">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="item-title" className="block text-xs font-medium text-slate-300">
              Title *
            </label>
            <input
              id="item-title"
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Fix Redis connection pool exhaustion"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="item-description" className="block text-xs font-medium text-slate-300">
              Description *
            </label>
            <textarea
              id="item-description"
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe the impact, acceptance criteria, or triage steps..."
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-400">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="item-type" className="block text-xs font-medium text-slate-300">
                Type
              </label>
              <select
                id="item-type"
                value={form.type}
                onChange={(e) => updateField('type', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-priority" className="block text-xs font-medium text-slate-300">
                Priority
              </label>
              <select
                id="item-priority"
                value={form.priority}
                onChange={(e) => updateField('priority', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-status" className="block text-xs font-medium text-slate-300">
                Status
              </label>
              <select
                id="item-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="item-service" className="block text-xs font-medium text-slate-300">
                Service / Component
              </label>
              <input
                id="item-service"
                type="text"
                value={form.serviceName}
                onChange={(e) => updateField('serviceName', e.target.value)}
                placeholder="API Gateway"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="item-assignee" className="block text-xs font-medium text-slate-300">
                Assignee
              </label>
              <input
                id="item-assignee"
                type="text"
                list="team-members-datalist"
                value={form.assigneeName}
                onChange={(e) => updateField('assigneeName', e.target.value)}
                placeholder="Unassigned"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
              <datalist id="team-members-datalist">
                {members.map((member) => (
                  <option key={member.id} value={member.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="item-due" className="block text-xs font-medium text-slate-300">
                Target Due Date
              </label>
              <input
                id="item-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => updateField('dueDate', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : initialItem ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
