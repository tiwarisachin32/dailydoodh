import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { DocumentSettingsRecord } from '../../types/api';

type TemplateKey =
  | 'monthlyInvoice'
  | 'paymentReceipt'
  | 'refundReceipt'
  | 'outstandingReminder'
  | 'advanceBalance'
  | 'accountStatement';

interface WhatsAppTemplatesFormState {
  includeUpiPaymentInstructions: boolean;
  templates: Record<TemplateKey, string>;
}

const TEMPLATE_KEYS: TemplateKey[] = [
  'monthlyInvoice',
  'paymentReceipt',
  'refundReceipt',
  'outstandingReminder',
  'advanceBalance',
  'accountStatement',
];

const FALLBACK_DEFAULT_TEMPLATES: Record<TemplateKey, string> = {
  monthlyInvoice: [
    'Hello {{customerName}}, your monthly dairy bill {{invoiceNumber}} for {{billingMonth}} from {{shopName}} is ready.',
    'Bill Amount: {{invoiceAmount}}',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Due Date: {{dueDate}}',
  ].join('\n'),
  paymentReceipt: [
    'Hello {{customerName}}, thank you! {{shopName}} received your payment of {{paymentAmount}}.',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Available Advance Balance: {{advanceBalance}}',
  ].join('\n'),
  refundReceipt: [
    'Hello {{customerName}}, {{shopName}} has processed a refund of {{refundAmount}} to your account.',
    'Remaining Advance Balance: {{advanceBalance}}',
    'Current Net Balance: {{currentOutstandingBalance}}',
  ].join('\n'),
  outstandingReminder: [
    'Hello {{customerName}}, friendly payment reminder from {{shopName}}.',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Reference Bill: {{invoiceNumber}} ({{billingMonth}}) · Due Date: {{dueDate}}',
  ].join('\n'),
  advanceBalance: [
    'Hello {{customerName}}, account update from {{shopName}}.',
    'Your current available advance balance is {{advanceBalance}}.',
    'Thank you for your continued support!',
  ].join('\n'),
  accountStatement: [
    'Hello {{customerName}}, your customer account statement for {{statementPeriod}} from {{shopName}} is ready.',
    'Current Net Balance: {{currentOutstandingBalance}}',
    'Thank you for choosing {{shopName}}!',
  ].join('\n'),
};

const FALLBACK_PLACEHOLDERS = [
  '{{customerName}}',
  '{{shopName}}',
  '{{invoiceNumber}}',
  '{{billingMonth}}',
  '{{statementPeriod}}',
  '{{invoiceAmount}}',
  '{{currentOutstandingBalance}}',
  '{{paymentAmount}}',
  '{{refundAmount}}',
  '{{advanceBalance}}',
  '{{dueDate}}',
  '{{upiId}}',
];

type TranslateFn = (key: string, opts?: Record<string, string>) => string;

function validateTemplateClient(
  template: string,
  allowedPlaceholders: Set<string>,
  t: TranslateFn
): string | null {
  const trimmed = template.trim();
  if (trimmed.length > 1000) {
    return t('shop:settings.whatsapp.maxLengthError');
  }
  if (
    trimmed.includes('<') ||
    trimmed.includes('>') ||
    /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(
      trimmed
    )
  ) {
    return t('shop:settings.whatsapp.unsafeHtmlError');
  }
  const strippedPairs = trimmed.replace(/\{\{[^{}]*\}\}/g, '');
  if (strippedPairs.includes('{{') || strippedPairs.includes('}}')) {
    return t('shop:settings.whatsapp.unclosedBracesError', {
      token: '{{placeholder}}',
    });
  }
  const matches = trimmed.match(/\{\{[^{}]*\}\}/g) ?? [];
  const unknown = matches.filter((m) => !allowedPlaceholders.has(m));
  if (unknown.length > 0) {
    return t('shop:settings.whatsapp.unsupportedPlaceholdersError', {
      list: Array.from(new Set(unknown)).join(', '),
    });
  }
  return null;
}

function toWhatsAppFormState(
  settings: DocumentSettingsRecord
): WhatsAppTemplatesFormState {
  const wa = settings.whatsappSharing;
  return {
    includeUpiPaymentInstructions: wa?.includeUpiPaymentInstructions ?? true,
    templates: {
      monthlyInvoice:
        wa?.templates.monthlyInvoice ??
        FALLBACK_DEFAULT_TEMPLATES.monthlyInvoice,
      paymentReceipt:
        wa?.templates.paymentReceipt ??
        FALLBACK_DEFAULT_TEMPLATES.paymentReceipt,
      refundReceipt:
        wa?.templates.refundReceipt ?? FALLBACK_DEFAULT_TEMPLATES.refundReceipt,
      outstandingReminder:
        wa?.templates.outstandingReminder ??
        FALLBACK_DEFAULT_TEMPLATES.outstandingReminder,
      advanceBalance:
        wa?.templates.advanceBalance ??
        FALLBACK_DEFAULT_TEMPLATES.advanceBalance,
      accountStatement:
        wa?.templates.accountStatement ??
        FALLBACK_DEFAULT_TEMPLATES.accountStatement,
    },
  };
}

export interface WhatsAppSettingsSectionProps {
  settings: DocumentSettingsRecord;
  isReadOnly: boolean;
}

export function WhatsAppSettingsSection({
  settings,
  isReadOnly,
}: WhatsAppSettingsSectionProps) {
  const { t } = useTranslation('shop');
  const queryClient = useQueryClient();
  const [form, setForm] = useState<WhatsAppTemplatesFormState>(() =>
    toWhatsAppFormState(settings)
  );
  const [activeKey, setActiveKey] = useState<TemplateKey>('monthlyInvoice');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const defaultTemplates: Record<TemplateKey, string> = {
    ...FALLBACK_DEFAULT_TEMPLATES,
    ...(settings.whatsappSharing?.defaultTemplates ?? {}),
    accountStatement:
      settings.whatsappSharing?.defaultTemplates?.accountStatement ??
      FALLBACK_DEFAULT_TEMPLATES.accountStatement,
  };
  const supportedPlaceholders =
    settings.whatsappSharing?.supportedPlaceholders ?? FALLBACK_PLACEHOLDERS;

  useEffect(() => {
    setForm(toWhatsAppFormState(settings));
  }, [settings.whatsappSharing]);

  const saveMutation = useMutation({
    mutationFn: () =>
      shopApi.updateDocumentSettings({
        whatsappIncludeUpiInstructions: form.includeUpiPaymentInstructions,
        whatsappTemplates: {
          monthlyInvoice: form.templates.monthlyInvoice.trim() || null,
          paymentReceipt: form.templates.paymentReceipt.trim() || null,
          refundReceipt: form.templates.refundReceipt.trim() || null,
          outstandingReminder: form.templates.outstandingReminder.trim() || null,
          advanceBalance: form.templates.advanceBalance.trim() || null,
          accountStatement: form.templates.accountStatement.trim() || null,
        },
      }),
    onSuccess: (updated) => {
      setForm(toWhatsAppFormState(updated));
      queryClient.setQueryData(['shop-document-settings'], updated);
      setFeedback({
        type: 'success',
        message: t('settings.whatsapp.saveSuccess'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('settings.whatsapp.saveError'),
      });
    },
  });

  const handleInsertPlaceholder = (token: string) => {
    if (isReadOnly) return;
    setForm((prev) => {
      const existing = prev.templates[activeKey];
      const separator =
        existing.length === 0 || existing.endsWith(' ') || existing.endsWith('\n')
          ? ''
          : ' ';
      return {
        ...prev,
        templates: {
          ...prev.templates,
          [activeKey]: `${existing}${separator}${token}`,
        },
      };
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly) return;
    setFeedback(null);

    const allowedSet = new Set(supportedPlaceholders);
    for (const key of TEMPLATE_KEYS) {
      const err = validateTemplateClient(
        form.templates[key],
        allowedSet,
        t as unknown as TranslateFn
      );
      if (err) {
        setFeedback({
          type: 'error',
          message: `${t(`settings.whatsapp.templates.${key}.label`)}: ${err}`,
        });
        return;
      }
    }

    saveMutation.mutate();
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <MessageCircle
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-slate-900">
              {t('settings.whatsapp.heading')}
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            {t('settings.whatsapp.subtitle')}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border p-3.5 text-sm flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="flex min-h-[42px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm cursor-pointer">
          <div>
            <p className="font-medium text-slate-900">
              {t('settings.whatsapp.includeUpiTitle')}
            </p>
            <p className="text-xs text-slate-500">
              {settings.upiId
                ? t('settings.whatsapp.includeUpiActiveHint', {
                    upiId: settings.upiId,
                    payee: settings.effectiveUpiPayeeName ?? '',
                  })
                : t('settings.whatsapp.includeUpiMissingHint')}
            </p>
          </div>
          <input
            type="checkbox"
            disabled={isReadOnly || saveMutation.isPending}
            checked={form.includeUpiPaymentInstructions}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                includeUpiPaymentInstructions: e.target.checked,
              }))
            }
            className="h-4 w-4 accent-teal-700 shrink-0"
          />
        </label>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            {t('settings.whatsapp.placeholdersTitle')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {supportedPlaceholders.map((token) => (
              <button
                key={token}
                type="button"
                disabled={isReadOnly}
                onClick={() => handleInsertPlaceholder(token)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-medium text-slate-700 hover:border-teal-600 hover:text-teal-800 disabled:opacity-50 cursor-pointer"
              >
                {token}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {TEMPLATE_KEYS.map((key) => (
            <div
              key={key}
              className={`rounded-xl border p-4 space-y-2 ${
                activeKey === key
                  ? 'border-teal-600/60 bg-teal-50/20'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <label
                    htmlFor={`wa-template-${key}`}
                    className="block text-xs font-semibold text-slate-900"
                  >
                    {t(`settings.whatsapp.templates.${key}.label`)}
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t(`settings.whatsapp.templates.${key}.description`)}
                  </p>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        templates: {
                          ...prev.templates,
                          [key]: defaultTemplates[key],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{t('settings.whatsapp.defaultButton')}</span>
                  </button>
                )}
              </div>

              <textarea
                id={`wa-template-${key}`}
                rows={4}
                maxLength={1000}
                disabled={isReadOnly || saveMutation.isPending}
                onFocus={() => setActiveKey(key)}
                value={form.templates[key]}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    templates: {
                      ...prev.templates,
                      [key]: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-sans text-slate-800 disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="text-[11px] text-slate-400 text-right tabular-nums">
                {form.templates[key].length}/1000
              </p>
            </div>
          ))}
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  templates: { ...defaultTemplates },
                }))
              }
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('settings.whatsapp.resetAllButton')}</span>
            </button>

            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="min-h-[42px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {saveMutation.isPending
                ? t('settings.whatsapp.savingButton')
                : t('settings.whatsapp.saveButton')}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
