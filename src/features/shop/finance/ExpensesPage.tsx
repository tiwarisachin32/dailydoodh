import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  FolderCog,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../hooks/useAuth';
import { AppShell } from '../../../layouts/AppShell';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type {
  ExpenseCategoryRecord,
  ExpenseRecord,
  PaymentMethod,
} from '../../../types/api';
import {
  formatPaiseToInr,
  formatPaymentMethodLabel,
} from '../../../utils/formatters';
import { ExpenseFormModal } from './ExpenseFormModal';

export function ExpensesPage() {
  const { subscriptionState } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [paymentMethod, setPaymentMethod] = useState<'ALL' | PaymentMethod>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCat, setEditingCat] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [reverseTarget, setReverseTarget] = useState<ExpenseRecord | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [reverseConfirm, setReverseConfirm] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const categoriesQuery = useQuery({
    queryKey: ['expense-categories'],
    queryFn: () => financeApi.listExpenseCategories(),
  });

  const expensesQuery = useQuery({
    queryKey: [
      'shop-expenses',
      debouncedSearch,
      fromDate,
      toDate,
      categoryFilter,
      paymentMethod,
      statusFilter,
      page,
    ],
    queryFn: () =>
      financeApi.listExpenses({
        search: debouncedSearch || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        expenseCategoryId:
          categoryFilter === 'ALL' ? undefined : categoryFilter,
        paymentMethod: paymentMethod === 'ALL' ? undefined : paymentMethod,
        expenseStatus: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        limit: 25,
      }),
  });

  const invalidateExpenses = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-expenses'] }),
      queryClient.invalidateQueries({ queryKey: ['expense-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
    ]);
  };

  const initializeDefaultsMutation = useMutation({
    mutationFn: () => financeApi.initializeDefaultExpenseCategories(),
    onSuccess: async () => {
      setBannerError(null);
      await invalidateExpenses();
    },
    onError: (err) => {
      setBannerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to initialize default expense categories.'
      );
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => financeApi.createExpenseCategory(name),
    onSuccess: async () => {
      setNewCategoryName('');
      setBannerError(null);
      await invalidateExpenses();
    },
    onError: (err) => {
      setBannerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create expense category.'
      );
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      name?: string;
      status?: 'ACTIVE' | 'INACTIVE';
    }) =>
      financeApi.updateExpenseCategory(payload.id, {
        name: payload.name,
        status: payload.status,
      }),
    onSuccess: async () => {
      setEditingCat(null);
      setBannerError(null);
      await invalidateExpenses();
    },
    onError: (err) => {
      setBannerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update expense category.'
      );
    },
  });

  const reverseMutation = useMutation({
    mutationFn: (exp: ExpenseRecord) =>
      financeApi.reverseExpense(exp._id, {
        expectedVersion: exp.version,
        reason: reverseReason.trim(),
        confirm: true,
      }),
    onSuccess: async () => {
      setReverseTarget(null);
      setReverseReason('');
      setReverseConfirm(false);
      setBannerError(null);
      await invalidateExpenses();
    },
    onError: (err) => {
      setBannerError(
        err instanceof ApiClientError ? err.message : 'Unable to reverse expense.'
      );
      setReverseTarget(null);
    },
  });

  const categories = categoriesQuery.data ?? [];

  return (
    <AppShell title="Shop Expenses">
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                Shop Expense Register
              </h1>
              <p className="text-xs text-slate-600">
                Record milk procurement, fuel, packaging, rent, and miscellaneous expenses with cash/UPI tracking.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isReadOnly && categories.length === 0 && !categoriesQuery.isLoading && (
                <button
                  type="button"
                  disabled={initializeDefaultsMutation.isPending}
                  onClick={() => initializeDefaultsMutation.mutate()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {initializeDefaultsMutation.isPending
                      ? 'Initializing...'
                      : 'Load Default Categories'}
                  </span>
                </button>
              )}
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setCategoriesOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FolderCog className="h-4 w-4" />
                  <span>Categories</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void financeApi.exportExpensesCsv({
                    search: debouncedSearch || undefined,
                    fromDate: fromDate || undefined,
                    toDate: toDate || undefined,
                    expenseCategoryId:
                      categoryFilter === 'ALL' ? undefined : categoryFilter,
                    paymentMethod:
                      paymentMethod === 'ALL' ? undefined : paymentMethod,
                    expenseStatus:
                      statusFilter === 'ALL' ? undefined : statusFilter,
                  })
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setFormOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Expense</span>
                </button>
              )}
            </div>
          </div>

          {expensesQuery.data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Total Posted Expenses (Filtered)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(expensesQuery.data.totalPostedPaise)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Matching Entries
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {expensesQuery.data.pagination.total}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">
                  Active Categories
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums">
                  {categories.filter((c) => c.status === 'ACTIVE').length}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-6">
            <div className="relative sm:col-span-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expense #, vendor, note..."
                className="min-h-[38px] w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs"
              />
            </div>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
            />
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value as 'ALL' | PaymentMethod);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2 text-xs bg-white"
              >
                <option value="ALL">Mode</option>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2 text-xs bg-white"
              >
                <option value="ALL">Status</option>
                <option value="POSTED">Posted</option>
                <option value="REVERSED">Reversed</option>
              </select>
            </div>
          </div>

          {bannerError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {bannerError}
            </div>
          )}

          {expensesQuery.isLoading && <LoadingState label="Loading expenses" />}

          {expensesQuery.data && expensesQuery.data.items.length === 0 && (
            <EmptyState
              title="No expenses found"
              description="Record shop procurement, delivery fuel, packaging, or utility costs here."
            />
          )}

          {expensesQuery.data && expensesQuery.data.items.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Expense #</th>
                      <th className="px-3.5 py-2.5 font-semibold">Date</th>
                      <th className="px-3.5 py-2.5 font-semibold">Category</th>
                      <th className="px-3.5 py-2.5 font-semibold">Vendor / Details</th>
                      <th className="px-3.5 py-2.5 font-semibold">Mode</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Amount
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expensesQuery.data.items.map((exp) => (
                      <tr key={exp._id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">
                          {exp.expenseNumber}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                          {exp.expenseDate}
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-slate-800">
                          {exp.categoryNameSnapshot}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <p className="text-slate-900">
                            {exp.vendorName || '—'}
                          </p>
                          {(exp.description || exp.referenceNumber) && (
                            <p className="text-[11px] text-slate-500">
                              {[exp.referenceNumber, exp.description]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5">
                          {formatPaymentMethodLabel(exp.paymentMethod)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatPaiseToInr(exp.amountPaise)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={
                              exp.expenseStatus === 'POSTED'
                                ? 'font-semibold text-emerald-700'
                                : 'font-semibold text-slate-500'
                            }
                          >
                            {exp.expenseStatus}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {!isReadOnly && exp.expenseStatus === 'POSTED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReverseTarget(exp);
                                setReverseReason('');
                                setReverseConfirm(false);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reverse</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {expensesQuery.data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span className="tabular-nums">
                    Page {expensesQuery.data.pagination.page} of{' '}
                    {expensesQuery.data.pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= expensesQuery.data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {formOpen && (
        <ExpenseFormModal
          categories={categories}
          onClose={() => setFormOpen(false)}
        />
      )}

      {categoriesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Manage Expense Categories
              </h3>
              <button
                type="button"
                onClick={() => setCategoriesOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (newCategoryName.trim().length < 2) return;
                createCategoryMutation.mutate(newCategoryName.trim());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                minLength={2}
                maxLength={60}
                required
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New custom category name..."
                className="flex-1 min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <button
                type="submit"
                disabled={createCategoryMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                Add
              </button>
            </form>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Missing standard dairy categories?
              </span>
              <button
                type="button"
                disabled={initializeDefaultsMutation.isPending}
                onClick={() => initializeDefaultsMutation.mutate()}
                className="font-semibold text-teal-700 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {initializeDefaultsMutation.isPending
                  ? 'Loading...'
                  : 'Load Default Categories'}
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {categories.map((cat: ExpenseCategoryRecord) => (
                <div
                  key={cat._id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  {editingCat?.id === cat._id ? (
                    <form
                      onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        if (editingCat.name.trim().length < 2) return;
                        updateCategoryMutation.mutate({
                          id: cat._id,
                          name: editingCat.name.trim(),
                        });
                      }}
                      className="flex flex-1 items-center gap-2"
                    >
                      <input
                        type="text"
                        value={editingCat.name}
                        onChange={(e) =>
                          setEditingCat({ id: cat._id, name: e.target.value })
                        }
                        className="flex-1 min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="min-h-[34px] rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCat(null)}
                        className="min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <p className="font-semibold text-slate-900">{cat.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {cat.categoryCode} · {cat.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCat({ id: cat._id, name: cat.name })
                          }
                          className="text-xs font-semibold text-slate-700 hover:text-teal-700 cursor-pointer"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCategoryMutation.mutate({
                              id: cat._id,
                              status:
                                cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                            })
                          }
                          className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                        >
                          {cat.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {reverseTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!reverseConfirm) return;
              reverseMutation.mutate(reverseTarget);
            }}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Reverse Expense ({reverseTarget.expenseNumber})
              </h3>
              <button
                type="button"
                onClick={() => setReverseTarget(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reversal Reason *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g., Duplicate fuel bill entry"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={reverseConfirm}
                onChange={(e) => setReverseConfirm(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-red-700"
              />
              <span>I confirm reversing this expense entry.</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  !reverseConfirm ||
                  reverseReason.trim().length < 3 ||
                  reverseMutation.isPending
                }
                className="min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {reverseMutation.isPending
                  ? 'Reversing...'
                  : 'Confirm Reversal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
