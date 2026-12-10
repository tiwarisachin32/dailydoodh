import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { ExpenseCategoryRecord, PaymentMethod } from '../../../types/api';
import { getTodayIstIsoDate, parseRupeesInputToPaise } from '../../../utils/formatters';

interface ExpenseFormModalProps {
  categories: ExpenseCategoryRecord[];
  onClose: () => void;
}

export function ExpenseFormModal({ categories, onClose }: ExpenseFormModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const queryClient = useQueryClient();
  const activeCategories = categories.filter((c) => c.status === 'ACTIVE');
  const [operationId] = useState(() => crypto.randomUUID());
  const [expenseCategoryId, setExpenseCategoryId] = useState(
    activeCategories[0]?._id ?? ''
  );
  const [expenseDate, setExpenseDate] = useState(getTodayIstIsoDate());
  const [amountRupees, setAmountRupees] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [vendorName, setVendorName] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (amountPaise: number) =>
      financeApi.createExpense({
        expenseCategoryId,
        expenseDate,
        amountPaise,
        paymentMethod,
        vendorName: vendorName.trim() || null,
        referenceNumber: referenceNumber.trim() || null,
        description: description.trim() || null,
        operationId,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-expenses'] }),
        queryClient.invalidateQueries({ queryKey: ['expenses'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('finance:expensesReports.expenses.formModal.validation.submitError')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!expenseCategoryId) {
      setErrorMsg(
        t('finance:expensesReports.expenses.formModal.validation.selectCategory')
      );
      return;
    }
    const parsed = parseRupeesInputToPaise(amountRupees);
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    if (paymentMethod === 'CHEQUE' && !referenceNumber.trim()) {
      setErrorMsg(
        t('finance:expensesReports.expenses.formModal.validation.chequeRefRequired')
      );
      return;
    }
    mutation.mutate(parsed.pricePaise);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="expense-modal-title"
            className="text-base font-semibold text-slate-900"
          >
            {t('finance:expensesReports.expenses.formModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('finance:expensesReports.expenses.formModal.fields.category')}
            </label>
            <select
              required
              value={expenseCategoryId}
              onChange={(e) => setExpenseCategoryId(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              {activeCategories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.categoryCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:expensesReports.expenses.formModal.fields.amount')}
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder={t(
                  'finance:expensesReports.expenses.formModal.fields.amountPlaceholder'
                )}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:expensesReports.expenses.formModal.fields.date')}
              </label>
              <input
                type="date"
                required
                max={getTodayIstIsoDate()}
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:expensesReports.expenses.formModal.fields.paidVia')}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                <option value="BANK_TRANSFER">
                  {t('common:paymentMethods.BANK_TRANSFER')}
                </option>
                <option value="CHEQUE">{t('common:paymentMethods.CHEQUE')}</option>
                <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:expensesReports.expenses.formModal.fields.vendorLabel')}
              </label>
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder={t(
                  'finance:expensesReports.expenses.formModal.fields.vendorPlaceholder'
                )}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {paymentMethod === 'CHEQUE'
                  ? t(
                      'finance:expensesReports.expenses.formModal.fields.chequeReferenceLabel'
                    )
                  : t(
                      'finance:expensesReports.expenses.formModal.fields.referenceLabel'
                    )}
              </label>
              <input
                type="text"
                required={paymentMethod === 'CHEQUE'}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={
                  paymentMethod === 'CHEQUE'
                    ? t(
                        'finance:expensesReports.expenses.formModal.fields.chequeReferencePlaceholder'
                      )
                    : t(
                        'finance:expensesReports.expenses.formModal.fields.referencePlaceholder'
                      )
                }
                className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('finance:expensesReports.expenses.formModal.fields.descriptionLabel')}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t(
                'finance:expensesReports.expenses.formModal.fields.descriptionPlaceholder'
              )}
              className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {mutation.isPending
                ? t('finance:expensesReports.expenses.formModal.saving')
                : t('finance:expensesReports.expenses.formModal.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
