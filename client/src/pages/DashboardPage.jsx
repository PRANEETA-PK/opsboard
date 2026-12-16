import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient, parseApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FilterBar } from '../components/FilterBar';
import { KpiCards } from '../components/KpiCards';
import { Navbar } from '../components/Navbar';
import { WorkItemCard } from '../components/WorkItemCard';
import { WorkItemDetailModal } from '../components/WorkItemDetailModal';
import { WorkItemModal } from '../components/WorkItemModal';
import { useAuth } from '../context/AuthContext';

const DEFAULT_FILTERS = {
  type: 'all',
  status: 'all',
  priority: 'all',
  search: '',
  sort: 'newest',
  page: 1,
};

export function DashboardPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [toast, setToast] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadWorkItems = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await apiClient.get('/work-items', {
        params: {
          type: filters.type,
          status: filters.status,
          priority: filters.priority,
          search: debouncedSearch || undefined,
          sort: filters.sort,
          page: filters.page,
          limit: 10,
        },
      });
      const data = res.data.data;
      setItems(data.items || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setFetchError(parseApiError(err, 'Failed to load work items.').message);
    } finally {
      setLoading(false);
    }
  }, [filters.type, filters.status, filters.priority, filters.sort, filters.page, debouncedSearch]);

  useEffect(() => {
    loadWorkItems();
  }, [loadWorkItems]);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/auth/members')
      .then((res) => {
        if (active) setMembers(res.data?.data?.members || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function handleFilterChange(field, value) {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: field === 'page' ? value : 1,
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  function openCreateModal() {
    setEditingItem(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setFormError('');
    setFormOpen(true);
  }

  async function handleSaveItem(payload) {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (editingItem) {
        const res = await apiClient.put(`/work-items/${editingItem._id}`, payload);
        const updated = res.data.data.item;
        if (selectedItem?._id === updated._id) {
          setSelectedItem(updated);
        }
        showToast('Work item updated.');
      } else {
        await apiClient.post('/work-items', payload);
        showToast('Work item created.');
      }
      setFormOpen(false);
      await loadWorkItems();
    } catch (err) {
      setFormError(parseApiError(err, 'Failed to save work item.').message);
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleStatusChange(itemId, nextStatus) {
    setUpdatingId(itemId);
    try {
      const res = await apiClient.patch(`/work-items/${itemId}/status`, { status: nextStatus });
      const updated = res.data.data.item;
      if (selectedItem?._id === updated._id) {
        setSelectedItem(updated);
      }
      showToast(`Status updated to "${nextStatus.replace('_', ' ')}".`);
      await loadWorkItems();
    } catch (err) {
      showToast(parseApiError(err, 'Could not update status.').message, 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAddNote(itemId, message) {
    const res = await apiClient.post(`/work-items/${itemId}/notes`, { message });
    const updated = res.data.data.item;
    setSelectedItem(updated);
    setItems((prev) => prev.map((it) => (it._id === updated._id ? updated : it)));
    showToast('Operational note added.');
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/work-items/${deleteTarget._id}`);
      if (selectedItem?._id === deleteTarget._id) {
        setSelectedItem(null);
      }
      setDeleteTarget(null);
      showToast('Work item deleted.');
      await loadWorkItems();
    } catch (err) {
      showToast(parseApiError(err, 'Unable to delete item.').message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar onCreateNew={openCreateModal} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl ${
              toast.tone === 'error'
                ? 'border-rose-700 bg-rose-950 text-rose-200'
                : 'border-emerald-700 bg-emerald-950 text-emerald-200'
            }`}
          >
            {toast.message}
          </div>
        )}

        <KpiCards summary={summary} />

        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {fetchError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-rose-900/70 bg-rose-950/30 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-rose-400" />
            <p className="mt-2 text-sm font-medium text-rose-200">{fetchError}</p>
            <button
              type="button"
              onClick={loadWorkItems}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-700 bg-rose-900/40 px-3.5 py-2 text-xs font-medium text-rose-100 hover:bg-rose-900/70"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-28 animate-pulse rounded-xl border border-slate-800 bg-slate-900/50"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
            <Inbox className="h-10 w-10 text-slate-600" />
            <h2 className="mt-3 text-base font-medium text-slate-200">No matching work items</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Create a new task or incident, or clear your current filters to view all items.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Create Work Item
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Showing <strong className="text-slate-200">{items.length}</strong> of{' '}
                <strong className="text-slate-200">{pagination.total}</strong> matching items
              </span>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
            </div>

            {items.map((item) => (
              <WorkItemCard
                key={item._id}
                item={item}
                currentUser={user}
                onSelect={setSelectedItem}
                onEdit={openEditModal}
                onDelete={setDeleteTarget}
                onStatusChange={handleStatusChange}
                updatingId={updatingId}
              />
            ))}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => handleFilterChange('page', pagination.page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => handleFilterChange('page', pagination.page + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <WorkItemModal
        isOpen={formOpen}
        initialItem={editingItem}
        members={members}
        submitting={formSubmitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveItem}
      />

      <WorkItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onStatusChange={handleStatusChange}
        onAddNote={handleAddNote}
        updatingStatus={Boolean(selectedItem && updatingId === selectedItem._id)}
      />

      <ConfirmDialog
        item={deleteTarget}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
