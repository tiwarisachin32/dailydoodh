import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  Download,
  Eye,
  FileText,
  MessageCircle,
  Printer,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../../components/LoadingState';
import { StatusText } from '../../../components/StatusText';
import { normalizeLocale } from '../../../i18n';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type {
  CustomerStatus,
  StatementBalanceLabel,
} from '../../../types/api';
import {
  formatPaiseToInr,
  formatSignedPaiseAccountLabel,
  getTodayIstIsoDate,
} from '../../../utils/formatters';
import { DocumentPdfPreviewModal } from './DocumentPdfPreviewModal';
import {
  WhatsAppShareModal,
  type WhatsAppShareTarget,
} from './WhatsAppShareModal';

export interface AccountStatementCustomerTarget {
  _id: string;
  customerCode: string;
  fullName: string;
  status: CustomerStatus;
  mobile?: string | null;
  whatsappNumber?: string | null;
}

type StatementPreset =
  | 'current_month'
  | 'previous_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'current_fy'
  | 'custom';

interface AccountStatementModalProps {
  customer: AccountStatementCustomerTarget;
  initialFromDate?: string;
  initialToDate?: string;
  onClose: () => void;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getMonthStartOffset(
  year: number,
  month: number,
  offsetMonths: number
): { year: number; month: number } {
  const zeroIndexed = year * 12 + (month - 1) + offsetMonths;
  const targetYear = Math.floor(zeroIndexed / 12);
  const targetMonth = (((zeroIndexed % 12) + 12) % 12) + 1;
  return { year: targetYear, month: targetMonth };
}

function getDaysInCalendarMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function computePresetRange(
  preset: Exclude<StatementPreset, 'custom'>,
  todayIst: string
): { fromDate: string; toDate: string } {
  const [yStr, mStr] = todayIst.split('-');
  const year = Number(yStr);
  const month = Number(mStr);

  if (preset === 'current_month') {
    return {
      fromDate: `${yStr}-${mStr}-01`,
      toDate: todayIst,
    };
  }

  if (preset === 'previous_month') {
    const prev = getMonthStartOffset(year, month, -1);
    const lastDay = getDaysInCalendarMonth(prev.year, prev.month);
    return {
      fromDate: `${prev.year}-${pad2(prev.month)}-01`,
      toDate: `${prev.year}-${pad2(prev.month)}-${pad2(lastDay)}`,
    };
  }

  if (preset === 'last_3_months') {
    const start = getMonthStartOffset(year, month, -2);
    return {
      fromDate: `${start.year}-${pad2(start.month)}-01`,
      toDate: todayIst,
    };
  }

  if (preset === 'last_6_months') {
    const start = getMonthStartOffset(year, month, -5);
    return {
      fromDate: `${start.year}-${pad2(start.month)}-01`,
      toDate: todayIst,
    };
  }

  // current_fy (April to March in IST)
  const fyStartYear = month >= 4 ? year : year - 1;
  return {
    fromDate: `${fyStartYear}-04-01`,
    toDate: todayIst,
  };
}

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12 || !d || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function computeMaxAllowedToDate(fromDate: string): string | null {
  if (!isValidIsoCalendarDate(fromDate)) return null;
  const [y, m, d] = fromDate.split('-').map(Number);
  const targetYear = y + 1;
  const maxDay = getDaysInCalendarMonth(targetYear, m);
  const clampedDay = Math.min(d, maxDay);
  const dt = new Date(Date.UTC(targetYear, m - 1, clampedDay) - 86400000);
  const resY = dt.getUTCFullYear();
  const resM = pad2(dt.getUTCMonth() + 1);
  const resD = pad2(dt.getUTCDate());
  return `${resY}-${resM}-${resD}`;
}

function formatStatementDisplayDate(isoDate: string, language = 'en-IN'): string {
  if (!isValidIsoCalendarDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const normalized = normalizeLocale(language);
  const intlLocale =
    normalized === 'en-IN' ? 'en-IN' : `${normalized}-u-nu-latn`;
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function formatBalanceMagnitudeAndTag(
  netPaise: number,
  label?: StatementBalanceLabel
): { text: string; toneClass: string } {
  const resolved = formatSignedPaiseAccountLabel(netPaise);
  if (label === 'DUE' || resolved.tone === 'due') {
    return { text: resolved.text, toneClass: 'text-red-700' };
  }
  if (label === 'ADVANCE' || resolved.tone === 'advance') {
    return { text: resolved.text, toneClass: 'text-emerald-700' };
  }
  return { text: resolved.text, toneClass: 'text-slate-900' };
}

export function AccountStatementModal({
  customer,
  initialFromDate,
  initialToDate,
  onClose,
}: AccountStatementModalProps) {
  const { t, i18n } = useTranslation(['finance', 'common']);
  const todayIst = useMemo(() => getTodayIstIsoDate(), []);
  const hasValidInitialRange = Boolean(
    initialFromDate &&
      initialToDate &&
      isValidIsoCalendarDate(initialFromDate) &&
      isValidIsoCalendarDate(initialToDate) &&
      initialFromDate <= initialToDate
  );

  const defaultRange = useMemo(
    () =>
      hasValidInitialRange
        ? {
            fromDate: initialFromDate!,
            toDate: initialToDate!,
          }
        : computePresetRange('current_month', todayIst),
    [hasValidInitialRange, initialFromDate, initialToDate, todayIst]
  );

  const [preset, setPreset] = useState<StatementPreset>(
    hasValidInitialRange ? 'custom' : 'current_month'
  );
  const [fromDate, setFromDate] = useState(defaultRange.fromDate);
  const [toDate, setToDate] = useState(defaultRange.toDate);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pdfPreviewState, setPdfPreviewState] = useState<{
    autoPrint: boolean;
  } | null>(null);
  const [whatsappTarget, setWhatsappTarget] =
    useState<WhatsAppShareTarget | null>(null);

  const rangeValidationError = useMemo(() => {
    if (!fromDate || !toDate) {
      return t('finance:accounts.statementModal.validation.datesRequired');
    }
    if (!isValidIsoCalendarDate(fromDate) || !isValidIsoCalendarDate(toDate)) {
      return t('finance:accounts.statementModal.validation.invalidFormat');
    }
    if (fromDate > toDate) {
      return t('finance:accounts.statementModal.validation.startAfterEnd');
    }
    const maxToDate = computeMaxAllowedToDate(fromDate);
    if (maxToDate && toDate > maxToDate) {
      return t('finance:accounts.statementModal.validation.maxRangeExceeded', {
        date: formatStatementDisplayDate(maxToDate, i18n.language),
      });
    }
    return null;
  }, [fromDate, toDate, i18n.language, t]);

  const statementQuery = useQuery({
    queryKey: ['customer-account-statement', customer._id, fromDate, toDate],
    queryFn: () =>
      financeApi.getCustomerAccountStatement(customer._id, {
        fromDate,
        toDate,
      }),
    enabled: rangeValidationError === null,
    retry: false,
  });

  const statement = statementQuery.data;

  const handleSelectPreset = (nextPreset: Exclude<StatementPreset, 'custom'>) => {
    const computed = computePresetRange(nextPreset, todayIst);
    setPreset(nextPreset);
    setFromDate(computed.fromDate);
    setToDate(computed.toDate);
    setActionError(null);
  };

  const handleDownloadPdf = async () => {
    if (rangeValidationError || !statement || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    setActionError(null);
    try {
      await financeApi.downloadCustomerAccountStatementPdf(customer._id, {
        fromDate,
        toDate,
      });
    } catch (err) {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : t('finance:accounts.statementModal.pdfError')
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const fetchStatementPdf = useCallback(
    (signal?: AbortSignal) =>
      financeApi.getCustomerAccountStatementPdf(customer._id, {
        fromDate,
        toDate,
        signal,
      }),
    [customer._id, fromDate, toDate]
  );

  const downloadStatementFallbackPdf = useCallback(
    () =>
      financeApi.downloadCustomerAccountStatementPdf(customer._id, {
        fromDate,
        toDate,
      }),
    [customer._id, fromDate, toDate]
  );

  const canExportOrShare =
    rangeValidationError === null &&
    !statementQuery.isLoading &&
    !statementQuery.isError &&
    Boolean(statement);

  const openingFormatted = statement
    ? formatBalanceMagnitudeAndTag(
        statement.summary.openingBalanceBeforeRangePaise,
        statement.summary.openingBalanceBeforeRangeLabel
      )
    : null;
  const closingFormatted = statement
    ? formatBalanceMagnitudeAndTag(
        statement.summary.closingBalanceAtEndDatePaise,
        statement.summary.closingBalanceAtEndDateLabel
      )
    : null;
  const currentFormatted = statement
    ? formatBalanceMagnitudeAndTag(
        statement.summary.currentAccountBalancePaise,
        statement.summary.currentAccountBalanceLabel
      )
    : null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label={t('finance:accounts.statementModal.ariaLabel', {
          name: customer.fullName,
        })}
      >
        <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 sm:px-5 py-3.5 bg-white">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <FileText className="h-4 w-4 text-teal-700 shrink-0" />
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {t('finance:accounts.statementModal.title')}
                </h2>
                <StatusText status={customer.status} />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {customer.fullName}
                </span>{' '}
                · <span className="font-mono">{customer.customerCode}</span> ·{' '}
                {t('finance:accounts.statementModal.istPeriod')}{' '}
                <span className="font-mono text-slate-800">
                  {formatStatementDisplayDate(fromDate, i18n.language)} –{' '}
                  {formatStatementDisplayDate(toDate, i18n.language)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('finance:accounts.statementModal.closeAria')}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Date Controls */}
          <div className="border-b border-slate-200 bg-slate-50/80 px-4 sm:px-5 py-3 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'current_month',
                  'previous_month',
                  'last_3_months',
                  'last_6_months',
                  'current_fy',
                ] as Array<Exclude<StatementPreset, 'custom'>>
              ).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    preset === key
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {t(`finance:accounts.statementModal.presets.${key}`)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPreset('custom')}
                className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  preset === 'custom'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t('finance:accounts.statementModal.presets.custom')}
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="statement-from-date"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  {t('finance:accounts.statementModal.fromDateLabel')}
                </label>
                <div className="relative flex items-center">
                  <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    id="statement-from-date"
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      setPreset('custom');
                      setFromDate(e.target.value);
                      setActionError(null);
                    }}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white pl-8 pr-2.5 font-mono text-sm sm:text-xs text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="statement-to-date"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  {t('finance:accounts.statementModal.toDateLabel')}
                </label>
                <div className="relative flex items-center">
                  <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    id="statement-to-date"
                    type="date"
                    value={toDate}
                    onChange={(e) => {
                      setPreset('custom');
                      setToDate(e.target.value);
                      setActionError(null);
                    }}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white pl-8 pr-2.5 font-mono text-sm sm:text-xs text-slate-900"
                  />
                </div>
              </div>
              <p className="pb-1 text-[11px] text-slate-500">
                {t('finance:accounts.statementModal.maxRangeHint')}
              </p>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {rangeValidationError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{rangeValidationError}</span>
              </div>
            )}

            {actionError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {rangeValidationError === null && statementQuery.isLoading && (
              <LoadingState label={t('finance:accounts.statementModal.loading')} />
            )}

            {rangeValidationError === null && statementQuery.isError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {t('finance:accounts.statementModal.loadErrorTitle')}
                  </p>
                  <p className="mt-1">
                    {statementQuery.error instanceof Error
                      ? statementQuery.error.message
                      : t('finance:accounts.statementModal.loadErrorFallback')}
                  </p>
                </div>
              </div>
            )}

            {rangeValidationError === null &&
              statement &&
              openingFormatted &&
              closingFormatted &&
              currentFormatted && (
                <>
                  {statement.unmigratedOpeningBalance.present && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {t('finance:accounts.statementModal.unmigratedOpening.title')}
                        </p>
                        <p className="mt-0.5">
                          {t('finance:accounts.statementModal.unmigratedOpening.body', {
                            amount: formatPaiseToInr(
                              statement.unmigratedOpeningBalance.amountPaise
                            ),
                            type: statement.unmigratedOpeningBalance.type,
                            asOf: statement.unmigratedOpeningBalance.asOfDate
                              ? t(
                                  'finance:accounts.statementModal.unmigratedOpening.asOfSuffix',
                                  { date: statement.unmigratedOpeningBalance.asOfDate }
                                )
                              : '',
                          })}
                        </p>
                      </div>
                    </div>
                  )}

                  {statement.summary.hasClosingVsCurrentDifference && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {t('finance:accounts.statementModal.laterActivity.title', {
                            date: formatStatementDisplayDate(
                              statement.period.toDate,
                              i18n.language
                            ),
                          })}
                        </p>
                        <p className="mt-0.5">
                          {t('finance:accounts.statementModal.laterActivity.bodyPrefix')}{' '}
                          <span className="font-mono font-semibold">
                            {statement.period.toDate}
                          </span>{' '}
                          {t('finance:accounts.statementModal.laterActivity.bodyWas')}{' '}
                          <span className="font-mono font-semibold">
                            {closingFormatted.text}
                          </span>
                          {t('finance:accounts.statementModal.laterActivity.bodyWhereas')}{' '}
                          <span className="font-mono font-semibold">
                            {currentFormatted.text}
                          </span>
                          .
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Financial Summary Cards */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('finance:accounts.statementModal.summary.openingBalance')}
                      </p>
                      <p
                        className={`mt-1 font-mono text-sm font-bold tabular-nums ${openingFormatted.toneClass}`}
                      >
                        {openingFormatted.text}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {t('finance:accounts.statementModal.summary.beforeDate', {
                          date: statement.period.fromDate,
                        })}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('finance:accounts.statementModal.summary.billedNet')}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(statement.summary.totalBilledPaise)}
                      </p>
                      {statement.summary.voidedInvoiceReversalsPaise > 0 && (
                        <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                          {t('finance:accounts.statementModal.summary.gross', {
                            amount: formatPaiseToInr(
                              statement.summary.postedInvoicesPaise
                            ),
                          })}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('finance:accounts.statementModal.summary.paymentsNet')}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                        {formatPaiseToInr(statement.summary.totalPaymentsPaise)}
                      </p>
                      {statement.summary.paymentReversalsPaise > 0 && (
                        <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                          {t('finance:accounts.statementModal.summary.reversals', {
                            amount: formatPaiseToInr(
                              statement.summary.paymentReversalsPaise
                            ),
                          })}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('finance:accounts.statementModal.summary.adjustmentsNet')}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {statement.summary.totalAdjustmentsNetPaise >= 0
                          ? formatPaiseToInr(
                              statement.summary.totalAdjustmentsNetPaise
                            )
                          : `−${formatPaiseToInr(Math.abs(statement.summary.totalAdjustmentsNetPaise))}`}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {t('finance:accounts.statementModal.summary.debitCreditHint')}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('finance:accounts.statementModal.summary.refundsIssued')}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(statement.summary.totalRefundsPaise)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {t('finance:accounts.statementModal.summary.periodTotal')}
                      </p>
                    </div>

                    <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                      <p className="text-[11px] font-medium text-teal-900">
                        {t('finance:accounts.statementModal.summary.closingBalance')}
                      </p>
                      <p
                        className={`mt-1 font-mono text-sm font-bold tabular-nums ${closingFormatted.toneClass}`}
                      >
                        {closingFormatted.text}
                      </p>
                      <p className="mt-0.5 text-[10px] text-teal-800">
                        {t('finance:accounts.statementModal.summary.asOfDate', {
                          date: statement.period.toDate,
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Chronological Transactions */}
                  <div className="rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 border-b border-slate-200">
                      <h3 className="text-xs font-semibold text-slate-800">
                        {t('finance:accounts.statementModal.ledger.heading')}
                      </h3>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {t('finance:accounts.statementModal.ledger.transactionsCount', {
                          count: statement.summary.transactionsCount,
                        })}
                      </span>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">
                              {t('finance:accounts.statementModal.ledger.columns.date')}
                            </th>
                            <th className="px-3 py-2.5 font-semibold">
                              {t('finance:accounts.statementModal.ledger.columns.reference')}
                            </th>
                            <th className="px-3 py-2.5 font-semibold">
                              {t('finance:accounts.statementModal.ledger.columns.description')}
                            </th>
                            <th className="px-3 py-2.5 font-semibold text-right">
                              {t('finance:accounts.statementModal.ledger.columns.debit')}
                            </th>
                            <th className="px-3 py-2.5 font-semibold text-right">
                              {t('finance:accounts.statementModal.ledger.columns.credit')}
                            </th>
                            <th className="px-3 py-2.5 font-semibold text-right">
                              {t(
                                'finance:accounts.statementModal.ledger.columns.runningBalance'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          <tr className="bg-slate-50/70 font-medium text-slate-700">
                            <td className="px-3 py-2.5 font-mono text-[11px]">
                              {statement.period.fromDate}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                              {t('finance:accounts.statementModal.ledger.openingTag')}
                            </td>
                            <td className="px-3 py-2.5">
                              {t(
                                'finance:accounts.statementModal.ledger.openingDescription',
                                { date: statement.period.fromDate }
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-400">
                              —
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-400">
                              —
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${openingFormatted.toneClass}`}
                            >
                              {openingFormatted.text}
                            </td>
                          </tr>

                          {statement.transactions.length === 0 ? (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-3 py-6 text-center text-xs text-slate-500"
                              >
                                {t('finance:accounts.statementModal.ledger.emptyRange', {
                                  fromDate: statement.period.fromDate,
                                  toDate: statement.period.toDate,
                                })}
                              </td>
                            </tr>
                          ) : (
                            statement.transactions.map((tx) => {
                              const runFmt = formatBalanceMagnitudeAndTag(
                                tx.runningBalancePaise,
                                tx.runningBalanceLabel
                              );
                              return (
                                <tr key={tx._id} className="hover:bg-slate-50/60">
                                  <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap text-slate-700">
                                    {tx.businessDate}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap">
                                    <span className="font-semibold text-slate-800">
                                      {tx.referenceNumber}
                                    </span>
                                    {tx.referenceNumber !== tx.entryNumber && (
                                      <span className="block text-[10px] text-slate-400">
                                        {tx.entryNumber}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-700">
                                    {tx.description}
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-700 whitespace-nowrap">
                                    {tx.debitPaise > 0
                                      ? formatPaiseToInr(tx.debitPaise)
                                      : '—'}
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                                    {tx.creditPaise > 0
                                      ? formatPaiseToInr(tx.creditPaise)
                                      : '—'}
                                  </td>
                                  <td
                                    className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${runFmt.toneClass}`}
                                  >
                                    {runFmt.text}
                                  </td>
                                </tr>
                              );
                            })
                          )}

                          <tr className="bg-slate-100/90 font-semibold text-slate-900 border-t-2 border-slate-300">
                            <td className="px-3 py-2.5 font-mono text-[11px]">
                              {statement.period.toDate}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                              {t('finance:accounts.statementModal.ledger.closingTag')}
                            </td>
                            <td className="px-3 py-2.5">
                              {t(
                                'finance:accounts.statementModal.ledger.closingDescription',
                                { date: statement.period.toDate }
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-800 whitespace-nowrap">
                              {formatPaiseToInr(
                                statement.summary.periodDebitsPaise
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-800 whitespace-nowrap">
                              {formatPaiseToInr(
                                statement.summary.periodCreditsPaise
                              )}
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${closingFormatted.toneClass}`}
                            >
                              {closingFormatted.text}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Card List */}
                    <div className="sm:hidden divide-y divide-slate-200 bg-white">
                      <div className="bg-slate-50 px-3.5 py-3 text-xs flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {t('finance:accounts.statementModal.summary.openingBalance')}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {t('finance:accounts.statementModal.summary.beforeDate', {
                              date: statement.period.fromDate,
                            })}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums ${openingFormatted.toneClass}`}
                        >
                          {openingFormatted.text}
                        </span>
                      </div>

                      {statement.transactions.length === 0 ? (
                        <div className="px-3.5 py-5 text-center text-xs text-slate-500">
                          {t('finance:accounts.statementModal.ledger.emptyMobile')}
                        </div>
                      ) : (
                        statement.transactions.map((tx) => {
                          const runFmt = formatBalanceMagnitudeAndTag(
                            tx.runningBalancePaise,
                            tx.runningBalanceLabel
                          );
                          return (
                            <div
                              key={tx._id}
                              className="px-3.5 py-3 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] text-slate-500">
                                  {tx.businessDate} · {tx.referenceNumber}
                                </span>
                                <span
                                  className={`font-mono font-semibold tabular-nums ${
                                    tx.debitPaise > 0
                                      ? 'text-red-700'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {tx.debitPaise > 0
                                    ? t('finance:accounts.statementModal.ledger.mobileDebit', {
                                        amount: formatPaiseToInr(tx.debitPaise),
                                      })
                                    : t(
                                        'finance:accounts.statementModal.ledger.mobileCredit',
                                        { amount: formatPaiseToInr(tx.creditPaise) }
                                      )}
                                </span>
                              </div>
                              <p className="text-slate-800">{tx.description}</p>
                              <p
                                className={`font-mono text-[11px] font-semibold tabular-nums ${runFmt.toneClass}`}
                              >
                                {t('finance:accounts.statementModal.ledger.mobileBalance', {
                                  balance: runFmt.text,
                                })}
                              </p>
                            </div>
                          );
                        })
                      )}

                      <div className="bg-slate-100 px-3.5 py-3 text-xs flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {t('finance:accounts.statementModal.summary.closingBalance')}
                          </p>
                          <p className="font-mono text-[11px] text-slate-600">
                            {t('finance:accounts.statementModal.ledger.mobileTotals', {
                              debits: formatPaiseToInr(
                                statement.summary.periodDebitsPaise
                              ),
                              credits: formatPaiseToInr(
                                statement.summary.periodCreditsPaise
                              ),
                            })}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums ${closingFormatted.toneClass}`}
                        >
                          {closingFormatted.text}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-4 sm:px-5 py-3.5 pb-safe">
            <p className="text-[11px] text-slate-500">
              {t('finance:accounts.statementModal.footer.readOnlyNote')}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canExportOrShare}
                onClick={() => setPdfPreviewState({ autoPrint: false })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 text-teal-700" />
                <span>{t('finance:accounts.statementModal.footer.previewPdf')}</span>
              </button>

              <button
                type="button"
                disabled={!canExportOrShare}
                onClick={() => setPdfPreviewState({ autoPrint: true })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t('finance:accounts.statementModal.footer.printA4')}</span>
              </button>

              <button
                type="button"
                disabled={!canExportOrShare || isDownloadingPdf}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {isDownloadingPdf
                    ? t('finance:accounts.statementModal.footer.downloading')
                    : t('finance:accounts.statementModal.footer.downloadPdf')}
                </span>
              </button>

              <button
                type="button"
                disabled={!canExportOrShare}
                onClick={() =>
                  setWhatsappTarget({
                    type: 'ACCOUNT_STATEMENT',
                    customerId: customer._id,
                    fromDate,
                    toDate,
                    titleHint: t('finance:accounts.statementModal.footer.shareHint', {
                      name: customer.fullName,
                    }),
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{t('finance:accounts.statementModal.footer.shareWhatsapp')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {pdfPreviewState && (
        <DocumentPdfPreviewModal
          title={t('finance:accounts.statementModal.pdfPreview.title', {
            name: customer.fullName,
          })}
          subtitle={t('finance:accounts.statementModal.pdfPreview.subtitle', {
            code: customer.customerCode,
            fromDate,
            toDate,
          })}
          ariaLabel={t('finance:accounts.statementModal.pdfPreview.ariaLabel', {
            name: customer.fullName,
          })}
          defaultFilename={`DailyDoodh-Statement-${customer.customerCode}-${fromDate}-to-${toDate}.pdf`}
          loadingText={t('finance:accounts.statementModal.pdfPreview.loadingText')}
          errorTitle={t('finance:accounts.statementModal.pdfPreview.errorTitle')}
          fallbackErrorText={t(
            'finance:accounts.statementModal.pdfPreview.fallbackError'
          )}
          fetchPdf={fetchStatementPdf}
          downloadFallbackPdf={downloadStatementFallbackPdf}
          autoPrint={pdfPreviewState.autoPrint}
          onClose={() => setPdfPreviewState(null)}
        />
      )}

      {whatsappTarget && (
        <WhatsAppShareModal
          target={whatsappTarget}
          onClose={() => setWhatsappTarget(null)}
        />
      )}
    </>
  );
}
