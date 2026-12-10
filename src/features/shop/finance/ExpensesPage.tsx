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
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['finance', 'common']);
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
          : t('finance:expensesReports.expenses.page.errors.initDefaults')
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
          : t('finance:expensesReports.expenses.page.errors.createCategory')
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
          : t('finance:expensesReports.expenses.page.errors.updateCategory')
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
        err instanceof ApiClientError
          ? err.message
          : t('finance:expensesReports.expenses.page.errors.reverseExpense')
      );
      setReverseTarget(null);
    },
  });

  const categories = categoriesQuery.data ?? [];

  return (
    <AppShell title={t('finance:expensesReports.expenses.page.pageTitle')}>
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                {t('finance:expensesReports.expenses.page.heading')}
              </h1>
              <p className="text-xs text-slate-600">
                {t('finance:expensesReports.expenses.page.subtitle')}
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
                      ? t('finance:expensesReports.expenses.page.actions.initializing')
                      : t('finance:expensesReports.expenses.page.actions.loadDefaults')}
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
                  <span>
                    {t('finance:expensesReports.expenses.page.actions.categories')}
                  </span>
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
                <span>
                  {t('finance:expensesReports.expenses.page.actions.exportCsv')}
                </span>
              </button>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setFormOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {t('finance:expensesReports.expenses.page.actions.addExpense')}
                  </span>
                </button>
              )}
            </div>
          </div>

          {expensesQuery.data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:expensesReports.expenses.page.kpi.totalPosted')}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(expensesQuery.data.totalPostedPaise)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:expensesReports.expenses.page.kpi.matchingEntries')}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {expensesQuery.data.pagination.total}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">
                  {t('finance:expensesReports.expenses.page.kpi.activeCategories')}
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
                placeholder={t(
                  'finance:expensesReports.expenses.page.filters.searchPlaceholder'
                )}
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
              aria-label={t(
                'finance:expensesReports.expenses.page.filters.fromDateAria'
              )}
              className="min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label={t('finance:expensesReports.expenses.page.filters.toDateAria')}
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
              <option value="ALL">
                {t('finance:expensesReports.expenses.page.filters.allCategories')}
              </option>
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
                <option value="ALL">
                  {t('finance:expensesReports.expenses.page.filters.mode')}
                </option>
                <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                <option value="BANK_TRANSFER">
                  {t('finance:expensesReports.expenses.page.filters.bankShort')}
                </option>
                <option value="CHEQUE">{t('common:paymentMethods.CHEQUE')}</option>
                <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-[38px] rounded-xl border border-slate-300 px-2 text-xs bg-white"
              >
                <option value="ALL">
                  {t('finance:expensesReports.expenses.page.filters.status')}
                </option>
                <option value="POSTED">
                  {t('finance:expensesReports.expenses.status.POSTED')}
                </option>
                <option value="REVERSED">
                  {t('finance:expensesReports.expenses.status.REVERSED')}
                </option>
              </select>
            </div>
          </div>

          {bannerError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {bannerError}
            </div>
          )}

          {expensesQuery.isLoading && (
            <LoadingState label={t('finance:expensesReports.expenses.page.loading')} />
          )}

          {expensesQuery.data && expensesQuery.data.items.length === 0 && (
            <EmptyState
              title={t('finance:expensesReports.expenses.page.empty.title')}
              description={t(
                'finance:expensesReports.expenses.page.empty.description'
              )}
            />
          )}

          {expensesQuery.data && expensesQuery.data.items.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t(
                          'finance:expensesReports.expenses.page.table.expenseNumber'
                        )}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:expensesReports.expenses.page.table.date')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:expensesReports.expenses.page.table.category')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t(
                          'finance:expensesReports.expenses.page.table.vendorDetails'
                        )}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:expensesReports.expenses.page.table.mode')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:expensesReports.expenses.page.table.amount')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('finance:expensesReports.expenses.page.table.status')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('finance:expensesReports.expenses.page.table.action')}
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
                            {t(
                              `finance:expensesReports.expenses.status.${exp.expenseStatus}`,
                              { defaultValue: exp.expenseStatus }
                            )}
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
                              <span>
                                {t(
                                  'finance:expensesReports.expenses.page.table.reverse'
                                )}
                              </span>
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
                    {t('finance:expensesReports.expenses.page.pagination.summary', {
                      page: expensesQuery.data.pagination.page,
                      totalPages: expensesQuery.data.pagination.totalPages,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:expensesReports.expenses.page.pagination.previous')}
                    </button>
                    <button
                      type="button"
                      disabled={page >= expensesQuery.data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {t('finance:expensesReports.expenses.page.pagination.next')}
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
                {t('finance:expensesReports.expenses.page.categoriesModal.title')}
              </h3>
              <button
                type="button"
                onClick={() => setCategoriesOpen(false)}
                aria-label={t('common:actions.close')}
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
                placeholder={t(
                  'finance:expensesReports.expenses.page.categoriesModal.newPlaceholder'
                )}
                className="flex-1 min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
              />
              <button
                type="submit"
                disabled={createCategoryMutation.isPending}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {t('finance:expensesReports.expenses.page.categoriesModal.add')}
              </button>
            </form>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">
                {t(
                  'finance:expensesReports.expenses.page.categoriesModal.missingPrompt'
                )}
              </span>
              <button
                type="button"
                disabled={initializeDefaultsMutation.isPending}
                onClick={() => initializeDefaultsMutation.mutate()}
                className="font-semibold text-teal-700 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {initializeDefaultsMutation.isPending
                  ? t(
                      'finance:expensesReports.expenses.page.categoriesModal.loading'
                    )
                  : t(
                      'finance:expensesReports.expenses.page.categoriesModal.loadDefaults'
                    )}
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
                        {t('common:actions.save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCat(null)}
                        className="min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs cursor-pointer"
                      >
                        {t('common:actions.cancel')}
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <p className="font-semibold text-slate-900">{cat.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {cat.categoryCode} ·{' '}
                          {t(`common:status.${cat.status}`, {
                            defaultValue: cat.status,
                          })}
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
                          {t(
                            'finance:expensesReports.expenses.page.categoriesModal.rename'
                          )}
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
                          {cat.status === 'ACTIVE'
                            ? t(
                                'finance:expensesReports.expenses.page.categoriesModal.deactivate'
                              )
                            : t(
                                'finance:expensesReports.expenses.page.categoriesModal.activate'
                              )}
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
                {t('finance:expensesReports.expenses.page.reverseModal.title', {
                  number: reverseTarget.expenseNumber,
                })}
              </h3>
              <button
                type="button"
                onClick={() => setReverseTarget(null)}
                aria-label={t('common:actions.close')}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t(
                  'finance:expensesReports.expenses.page.reverseModal.reasonLabel'
                )}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder={t(
                  'finance:expensesReports.expenses.page.reverseModal.reasonPlaceholder'
                )}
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
              <span>
                {t(
                  'finance:expensesReports.expenses.page.reverseModal.confirmLabel'
                )}
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReverseTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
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
                  ? t(
                      'finance:expensesReports.expenses.page.reverseModal.submitting'
                    )
                  : t('finance:expensesReports.expenses.page.reverseModal.submit')}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
