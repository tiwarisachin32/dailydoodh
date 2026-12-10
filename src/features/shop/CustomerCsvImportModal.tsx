import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import type { CsvImportPreviewResponse } from '../../types/api';

const MAX_CLIENT_CSV_BYTES = 2 * 1024 * 1024;

interface CustomerCsvImportModalProps {
  onClose: () => void;
}

export function CustomerCsvImportModal({
  onClose,
}: CustomerCsvImportModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const [fileName, setFileName] = useState<string>('');
  const [csvContent, setCsvContent] = useState<string>('');
  const [preview, setPreview] = useState<CsvImportPreviewResponse | null>(null);
  const [allowSharedRows, setAllowSharedRows] = useState<Set<number>>(new Set());
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    crypto.randomUUID()
  );
  const [commitResult, setCommitResult] = useState<{
    idempotentReplay: boolean;
    importedCount: number;
    skippedCount: number;
    failedCount: number;
    skippedRows: Array<{ rowNumber: number; reason: string }>;
    failedRows: Array<{ rowNumber: number; reason: string }>;
    importedCustomerCodes: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewMutation = useMutation({
    mutationFn: (rawCsv: string) => customerApi.previewCsvImport(rawCsv),
    onSuccess: (data) => {
      setPreview(data);
      setAllowSharedRows(new Set());
      setIdempotencyKey(crypto.randomUUID());
      setErrorMsg(null);
    },
    onError: (err) => {
      setPreview(null);
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.csvImport.errors.previewFailed')
      );
    },
  });

  const commitMutation = useMutation({
    mutationFn: () =>
      customerApi.commitCsvImport({
        csvContent,
        idempotencyKey,
        allowSharedMobileRows: Array.from(allowSharedRows),
      }),
    onSuccess: async (res) => {
      setCommitResult(res);
      setErrorMsg(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      ]);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.csvImport.errors.commitFailed')
      );
    },
  });

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setCommitResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_CLIENT_CSV_BYTES) {
      setErrorMsg(t('shop:customers.csvImport.errors.fileTooLarge'));
      return;
    }

    if (
      !file.name.toLowerCase().endsWith('.csv') &&
      file.type &&
      !file.type.includes('csv') &&
      !file.type.includes('text/plain')
    ) {
      setErrorMsg(t('shop:customers.csvImport.errors.invalidFileType'));
      return;
    }

    try {
      const text = await file.text();
      setFileName(file.name);
      setCsvContent(text);
      previewMutation.mutate(text);
    } catch {
      setErrorMsg(t('shop:customers.csvImport.errors.readFailed'));
    }
  };

  const toggleSharedRow = (rowNumber: number) => {
    setAllowSharedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowNumber)) next.delete(rowNumber);
      else next.add(rowNumber);
      return next;
    });
  };

  const handleDownloadTemplate = async () => {
    try {
      await customerApi.downloadTemplate();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.csvImport.errors.templateFailed')
      );
    }
  };

  const rowsToImportCount = preview
    ? preview.validRows + allowSharedRows.size
    : 0;
  const exceedsCapacity = preview
    ? rowsToImportCount > preview.availableCapacity
    : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-teal-700" />
            <div>
              <h2
                id="csv-import-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:customers.csvImport.title')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:customers.csvImport.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Step 1 & 2: Template & File Upload */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  {t('shop:customers.csvImport.step1Title')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {t('shop:customers.csvImport.step1Description')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadTemplate()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-4 w-4 text-teal-700" />
                <span>{t('shop:customers.csvImport.downloadTemplate')}</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  {t('shop:customers.csvImport.step2Title')}
                </p>
                <p className="mt-1 text-xs text-slate-600 truncate">
                  {fileName
                    ? t('shop:customers.csvImport.selectedFile', { fileName })
                    : t('shop:customers.csvImport.selectPrompt')}
                </p>
              </div>
              <label className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>
                  {previewMutation.isPending
                    ? t('shop:customers.csvImport.validating')
                    : t('shop:customers.csvImport.selectFileButton')}
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {errorMsg && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
              role="alert"
            >
              {errorMsg}
            </div>
          )}

          {/* Step 3: Validation Preview */}
          {preview && !commitResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('shop:customers.csvImport.totalRows')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {preview.totalRows}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="text-[11px] text-emerald-800">
                    {t('shop:customers.csvImport.valid')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {preview.validRows}
                  </p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                  <p className="text-[11px] text-red-800">
                    {t('shop:customers.csvImport.invalid')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                    {preview.invalidRows}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-[11px] text-amber-800">
                    {t('shop:customers.csvImport.possibleDupes')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                    {preview.duplicateRowsInFile + preview.existingActiveMatches}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-600">
                    {t('shop:customers.csvImport.inactiveMatches')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-800 tabular-nums">
                    {preview.inactiveCustomerMatches}
                  </p>
                </div>
              </div>

              <div
                className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                  exceedsCapacity
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : 'border-sky-200 bg-sky-50 text-sky-900'
                }`}
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {t('shop:customers.csvImport.capacitySummary', {
                      required: rowsToImportCount,
                      available: preview.availableCapacity,
                      limit: preview.customerLimit,
                    })}
                  </p>
                  <p className="mt-0.5">
                    {exceedsCapacity
                      ? t('shop:customers.csvImport.capacityExceeded')
                      : t('shop:customers.csvImport.capacityInfo')}
                  </p>
                </div>
              </div>

              <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">
                        {t('shop:customers.csvImport.table.row')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('shop:customers.csvImport.table.customer')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('shop:customers.csvImport.table.mobile')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('shop:customers.csvImport.table.result')}
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        {t('shop:customers.csvImport.table.notes')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.rows.map((row) => (
                      <tr key={row.rowNumber}>
                        <td className="px-3 py-2 font-mono text-slate-500">
                          {row.rowNumber}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {row.customerName || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-700">
                          {row.mobile || '—'}
                        </td>
                        <td className="px-3 py-2 font-semibold">
                          {row.category === 'VALID' && (
                            <span className="text-emerald-700">
                              {t('shop:customers.csvImport.categories.VALID')}
                            </span>
                          )}
                          {row.category === 'INVALID' && (
                            <span className="text-red-700">
                              {t('shop:customers.csvImport.categories.INVALID')}
                            </span>
                          )}
                          {row.category === 'DUPLICATE_IN_FILE' && (
                            <span className="text-amber-700">
                              {t(
                                'shop:customers.csvImport.categories.DUPLICATE_IN_FILE'
                              )}
                            </span>
                          )}
                          {row.category === 'EXISTING_ACTIVE' && (
                            <span className="text-amber-700">
                              {t(
                                'shop:customers.csvImport.categories.EXISTING_ACTIVE'
                              )}
                            </span>
                          )}
                          {row.category === 'EXISTING_INACTIVE' && (
                            <span className="text-slate-600">
                              {t(
                                'shop:customers.csvImport.categories.EXISTING_INACTIVE'
                              )}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-600 space-y-1">
                          {row.errors.map((err, idx) => (
                            <p key={idx} className="text-red-700">
                              {err}
                            </p>
                          ))}
                          {row.warnings.map((warn, idx) => (
                            <p key={idx} className="text-amber-800">
                              {warn}
                            </p>
                          ))}
                          {row.category === 'EXISTING_ACTIVE' && (
                            <label className="inline-flex items-center gap-1.5 text-slate-800 font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={allowSharedRows.has(row.rowNumber)}
                                onChange={() => toggleSharedRow(row.rowNumber)}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700"
                              />
                              <span>
                                {t('shop:customers.csvImport.importSharedMobile')}
                              </span>
                            </label>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="button"
                  disabled={
                    commitMutation.isPending ||
                    rowsToImportCount === 0 ||
                    exceedsCapacity
                  }
                  onClick={() => commitMutation.mutate()}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {commitMutation.isPending
                    ? t('shop:customers.csvImport.importing')
                    : t('shop:customers.csvImport.importButton', {
                        count: rowsToImportCount,
                      })}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Result Summary */}
          {commitResult && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950">
                    {t('shop:customers.csvImport.completeTitle')}
                  </p>
                  <p className="mt-1 text-xs text-emerald-900">
                    {t('shop:customers.csvImport.completeStats', {
                      imported: commitResult.importedCount,
                      skipped: commitResult.skippedCount,
                      failed: commitResult.failedCount,
                    })}
                  </p>
                  {commitResult.importedCustomerCodes.length > 0 && (
                    <p className="mt-1.5 font-mono text-xs text-emerald-800">
                      {t('shop:customers.csvImport.codesPrefix', {
                        codes: commitResult.importedCustomerCodes
                          .slice(0, 10)
                          .join(', '),
                      })}
                      {commitResult.importedCustomerCodes.length > 10
                        ? t('shop:customers.csvImport.codesMore', {
                            count: commitResult.importedCustomerCodes.length - 10,
                          })
                        : ''}
                    </p>
                  )}
                </div>
              </div>

              {(commitResult.skippedRows.length > 0 ||
                commitResult.failedRows.length > 0) && (
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                  {commitResult.skippedRows.map((s) => (
                    <p key={`skip-${s.rowNumber}`} className="text-amber-800">
                      {t('shop:customers.csvImport.rowSkipped', {
                        row: s.rowNumber,
                        reason: s.reason,
                      })}
                    </p>
                  ))}
                  {commitResult.failedRows.map((f) => (
                    <p key={`fail-${f.rowNumber}`} className="text-red-700">
                      {t('shop:customers.csvImport.rowFailed', {
                        row: f.rowNumber,
                        reason: f.reason,
                      })}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  {t('common:actions.done')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
