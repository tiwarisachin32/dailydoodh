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
          : 'Unable to parse and preview CSV file.'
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
          : 'CSV import commit failed.'
      );
    },
  });

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setCommitResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_CLIENT_CSV_BYTES) {
      setErrorMsg('CSV file exceeds the maximum 2 MB limit.');
      return;
    }

    if (
      !file.name.toLowerCase().endsWith('.csv') &&
      file.type &&
      !file.type.includes('csv') &&
      !file.type.includes('text/plain')
    ) {
      setErrorMsg('Please select a valid .csv text file.');
      return;
    }

    try {
      const text = await file.text();
      setFileName(file.name);
      setCsvContent(text);
      previewMutation.mutate(text);
    } catch {
      setErrorMsg('Unable to read selected file.');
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
          : 'Unable to download CSV template.'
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
                Import Customers from CSV
              </h2>
              <p className="text-xs text-slate-500">
                Maximum 2 MB · Up to 500 rows per batch
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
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
                  Step 1 · Download Template
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Required columns: customer_name, mobile, address. Optional
                  employee_code, route_code & opening balance supported.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadTemplate()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-4 w-4 text-teal-700" />
                <span>Download CSV Template</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Step 2 · Choose CSV File
                </p>
                <p className="mt-1 text-xs text-slate-600 truncate">
                  {fileName
                    ? `Selected: ${fileName}`
                    : 'Select a .csv file to validate before importing.'}
                </p>
              </div>
              <label className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>
                  {previewMutation.isPending ? 'Validating...' : 'Select CSV File'}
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
                  <p className="text-[11px] text-slate-500">Total Rows</p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {preview.totalRows}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="text-[11px] text-emerald-800">Valid</p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {preview.validRows}
                  </p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                  <p className="text-[11px] text-red-800">Invalid</p>
                  <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                    {preview.invalidRows}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-[11px] text-amber-800">Possible Dupes</p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                    {preview.duplicateRowsInFile + preview.existingActiveMatches}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-600">Inactive Matches</p>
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
                    Capacity Required: {rowsToImportCount} · Available Plan
                    Capacity: {preview.availableCapacity} (of{' '}
                    {preview.customerLimit})
                  </p>
                  <p className="mt-0.5">
                    {exceedsCapacity
                      ? 'Selected valid rows exceed available subscription capacity. Upgrade your plan or reduce the CSV rows.'
                      : 'Inactive customer matches are never auto-reactivated during import. Existing active matches are skipped unless explicitly confirmed as shared family mobiles below.'}
                  </p>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Row</th>
                      <th className="px-3 py-2 font-semibold">Customer</th>
                      <th className="px-3 py-2 font-semibold">Mobile</th>
                      <th className="px-3 py-2 font-semibold">Result</th>
                      <th className="px-3 py-2 font-semibold">Notes</th>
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
                            <span className="text-emerald-700">VALID</span>
                          )}
                          {row.category === 'INVALID' && (
                            <span className="text-red-700">INVALID</span>
                          )}
                          {row.category === 'DUPLICATE_IN_FILE' && (
                            <span className="text-amber-700">DUPLICATE</span>
                          )}
                          {row.category === 'EXISTING_ACTIVE' && (
                            <span className="text-amber-700">EXISTS</span>
                          )}
                          {row.category === 'EXISTING_INACTIVE' && (
                            <span className="text-slate-600">INACTIVE MATCH</span>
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
                              <span>Import as shared family mobile</span>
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
                  Cancel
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
                    ? 'Importing...'
                    : `Import ${rowsToImportCount} Customer${
                        rowsToImportCount === 1 ? '' : 's'
                      }`}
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
                    Import Complete
                  </p>
                  <p className="mt-1 text-xs text-emerald-900">
                    Imported: <strong>{commitResult.importedCount}</strong> ·
                    Skipped: <strong>{commitResult.skippedCount}</strong> ·
                    Failed: <strong>{commitResult.failedCount}</strong>
                  </p>
                  {commitResult.importedCustomerCodes.length > 0 && (
                    <p className="mt-1.5 font-mono text-xs text-emerald-800">
                      Codes: {commitResult.importedCustomerCodes.slice(0, 10).join(', ')}
                      {commitResult.importedCustomerCodes.length > 10
                        ? ` +${commitResult.importedCustomerCodes.length - 10} more`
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
                      Row {s.rowNumber} skipped: {s.reason}
                    </p>
                  ))}
                  {commitResult.failedRows.map((f) => (
                    <p key={`fail-${f.rowNumber}`} className="text-red-700">
                      Row {f.rowNumber} failed: {f.reason}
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
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
