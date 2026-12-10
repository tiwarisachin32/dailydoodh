import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { customerApi } from '../../../services/customerApi';
import type { CustomerRecord } from '../../../types/api';
import {
  buildPaymentCustomerListFilters,
  getCustomerStatusBadgeStyle,
  isCustomerOpeningBalancePending,
  PAYMENT_CUSTOMER_PAGE_SIZE,
} from './paymentCustomerSelectionUtils';

interface PaymentCustomerSelectorProps {
  selectedCustomerId: string;
  selectedCustomer: CustomerRecord | null;
  fallbackCustomerName?: string;
  lockedByInvoice: boolean;
  onSelectCustomer: (customer: CustomerRecord) => void;
  onClearInvoiceLock?: () => void;
}

export function PaymentCustomerSelector({
  selectedCustomerId,
  selectedCustomer,
  fallbackCustomerName,
  lockedByInvoice,
  onSelectCustomer,
  onClearInvoiceLock,
}: PaymentCustomerSelectorProps) {
  const { t } = useTranslation(['finance', 'common']);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pickerOpen, setPickerOpen] = useState(() => !selectedCustomerId);

  useEffect(() => {
    setPickerOpen(!selectedCustomerId);
  }, [selectedCustomerId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalized = searchInput.trim();
      setDebouncedSearch(normalized);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const customersQuery = useQuery({
    queryKey: ['customers', 'payment-modal', debouncedSearch, page],
    queryFn: ({ signal }) =>
      customerApi.list(
        buildPaymentCustomerListFilters({
          search: debouncedSearch || undefined,
          page,
          limit: PAYMENT_CUSTOMER_PAGE_SIZE,
        }),
        { signal }
      ),
    enabled: !lockedByInvoice && (!selectedCustomerId || pickerOpen),
  });

  const items = customersQuery.data?.items ?? [];
  const pagination = customersQuery.data?.pagination;

  if (lockedByInvoice && selectedCustomerId) {
    const displayName =
      selectedCustomer?.fullName ||
      fallbackCustomerName ||
      t('finance:payments.selector.selectedCustomerFallback');
    const statusBadge = selectedCustomer
      ? getCustomerStatusBadgeStyle(selectedCustomer.status)
      : null;

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="block text-xs font-medium text-slate-700">
            {t('finance:payments.selector.customerLabel')}
          </span>
          {onClearInvoiceLock && (
            <button
              type="button"
              onClick={() => {
                onClearInvoiceLock();
                setPickerOpen(true);
              }}
              className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              {t('finance:payments.selector.clearInvoiceLock')}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-slate-900">
                {displayName}
              </span>
              {selectedCustomer?.customerCode && (
                <span className="font-mono text-xs text-slate-600">
                  ({selectedCustomer.customerCode})
                </span>
              )}
              {statusBadge && (
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
                >
                  {statusBadge.label}
                </span>
              )}
            </div>
            {selectedCustomer?.mobile && (
              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                {selectedCustomer.mobile}
                {selectedCustomer.locality ? ` · ${selectedCustomer.locality}` : ''}
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200/80 px-2 py-1 text-[11px] font-medium text-slate-700">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>{t('finance:payments.selector.tiedToInvoice')}</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="payment-customer-search"
          className="block text-xs font-medium text-slate-700"
        >
          {t('finance:payments.selector.customerLabel')}
        </label>
        {selectedCustomerId && !pickerOpen && (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            {t('finance:payments.selector.changeCustomer')}
          </button>
        )}
        {selectedCustomerId && pickerOpen && (
          <button
            type="button"
            onClick={() => setPickerOpen(false)}
            className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
          >
            {t('finance:payments.selector.keepSelected')}
          </button>
        )}
      </div>

      {selectedCustomerId && !pickerOpen && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/50 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <UserCheck
                className="h-4 w-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-slate-900 truncate">
                {selectedCustomer?.fullName ||
                  fallbackCustomerName ||
                  t('finance:payments.selector.selectedCustomerFallback')}
              </span>
              {selectedCustomer?.customerCode && (
                <span className="font-mono text-xs text-slate-600">
                  {selectedCustomer.customerCode}
                </span>
              )}
              {selectedCustomer && (
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                    getCustomerStatusBadgeStyle(selectedCustomer.status).className
                  }`}
                >
                  {getCustomerStatusBadgeStyle(selectedCustomer.status).label}
                </span>
              )}
            </div>
            {selectedCustomer && (
              <p className="mt-0.5 font-mono text-[11px] text-slate-600 truncate">
                {selectedCustomer.mobile}
                {selectedCustomer.locality
                  ? ` · ${selectedCustomer.locality}`
                  : selectedCustomer.addressLine1
                  ? ` · ${selectedCustomer.addressLine1}`
                  : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[36px] shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {t('finance:payments.selector.switchCustomer')}
          </button>
        </div>
      )}

      {(!selectedCustomerId || pickerOpen) && (
        <div className="rounded-xl border border-slate-300 bg-white overflow-hidden">
          <div className="relative border-b border-slate-200 bg-slate-50/70 p-2">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="payment-customer-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('finance:payments.selector.searchPlaceholder')}
              aria-label={t('finance:payments.selector.searchAria')}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setPage(1);
                }}
                aria-label={t('finance:payments.selector.clearSearchAria')}
                className="absolute right-4 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {customersQuery.isLoading && (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-xs text-slate-600">
              <RefreshCw className="h-4 w-4 animate-spin text-teal-700" />
              <span>{t('finance:payments.selector.loading')}</span>
            </div>
          )}

          {customersQuery.isError && (
            <div className="m-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
              <span>
                {customersQuery.error instanceof Error
                  ? customersQuery.error.message
                  : t('finance:payments.selector.loadError')}
              </span>
              <button
                type="button"
                onClick={() => void customersQuery.refetch()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('common:actions.retry')}</span>
              </button>
            </div>
          )}

          {!customersQuery.isLoading &&
            !customersQuery.isError &&
            customersQuery.data &&
            items.length === 0 && (
              <div className="px-4 py-5 text-center text-xs text-slate-600 space-y-2">
                {debouncedSearch ? (
                  <>
                    <p>
                      {t('finance:payments.selector.noMatches', {
                        query: debouncedSearch,
                      })}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setDebouncedSearch('');
                        setPage(1);
                      }}
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {t('finance:payments.selector.clearSearch')}
                    </button>
                  </>
                ) : (
                  <p>{t('finance:payments.selector.noCustomersYet')}</p>
                )}
              </div>
            )}

          {!customersQuery.isLoading && !customersQuery.isError && items.length > 0 && (
            <>
              <div
                role="listbox"
                aria-label={t('finance:payments.selector.listboxAria')}
                className="max-h-56 overflow-y-auto divide-y divide-slate-100"
              >
                {items.map((c) => {
                  const isSelected = c._id === selectedCustomerId;
                  const statusBadge = getCustomerStatusBadgeStyle(c.status);
                  const openingPending = isCustomerOpeningBalancePending(c);
                  return (
                    <button
                      key={c._id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectCustomer(c);
                        setPickerOpen(false);
                      }}
                      className={`w-full min-h-[48px] px-3 py-2.5 text-left flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50/80'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-900">
                            {c.fullName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {c.customerCode}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-600 truncate">
                          {c.mobile}
                          {c.locality
                            ? ` · ${c.locality}`
                            : c.addressLine1
                            ? ` · ${c.addressLine1}`
                            : ''}
                        </p>
                        {openingPending && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>{t('finance:payments.selector.openingPending')}</span>
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-teal-700 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <span className="tabular-nums">
                    {t('finance:payments.selector.pagination', {
                      page: pagination.page,
                      totalPages: pagination.totalPages,
                      count: pagination.total,
                    })}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1 || customersQuery.isFetching}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>{t('finance:payments.selector.prev')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        page >= pagination.totalPages || customersQuery.isFetching
                      }
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <span>{t('finance:payments.selector.next')}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
