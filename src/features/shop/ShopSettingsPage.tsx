import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LoadingState } from '../../components/LoadingState';
import { NotificationPreferencesCard } from '../../components/notifications/NotificationPreferencesCard';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { PaymentAllocationStrategy } from '../../types/api';
import { formatIstDate } from '../../utils/formatters';
import { getShopModuleState } from '../../utils/moduleEntitlements';
import { DocumentBrandingSection } from './DocumentBrandingSection';

export function ShopSettingsPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { subscriptionState, moduleEntitlements, refreshSession } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    searchParams.get('tab') === 'documents' ? 'documents' : 'general';
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shop-profile'],
    queryFn: () => shopApi.getProfile(),
  });

  const posFoundationQuery = useQuery({
    queryKey: ['shop-pos-foundation'],
    queryFn: () => shopApi.getPosFoundation(),
    enabled: activeTab === 'general',
  });

  const [form, setForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    whatsappNumber: '',
    email: '',
    address: '',
    locality: '',
    city: '',
    state: '',
    postalCode: '',
    upiId: '',
    upiDisplayName: '',
    logoUrl: '',
    businessOpeningTime: '05:30',
    businessClosingTime: '21:00',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: true,
    morningDeliveryStartTime: '06:00',
    eveningDeliveryStartTime: '17:00',
    defaultDeliveryInstructions: '',
    invoicePrefix: 'INV',
    paymentReceiptPrefix: 'PAY',
    expensePrefix: 'EXP',
    defaultInvoiceDueDays: '7',
    defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST' as PaymentAllocationStrategy,
    allowEmployeePaymentCollection: false,
    showPreviousBalanceOnInvoice: true,
    showPaymentInstructionsOnInvoice: true,
    bankPaymentInstructions: '',
    invoiceFooterNote: '',
    posEnabled: false,
    posAllowDiscounts: false,
    posMaxDiscountPercent: '0',
    posAllowRegisteredCustomerAssociation: true,
    posAllowWalkInCredit: false,
    posDefaultReceiptPrefix: 'POS',
    posNotes: '',
  });
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (data?.shop) {
      setForm({
        shopName: data.shop.shopName,
        ownerName: data.shop.ownerName,
        mobile: data.shop.mobile,
        whatsappNumber: data.shop.whatsappNumber ?? '',
        email: data.shop.email,
        address: data.shop.address,
        locality: data.shop.locality ?? '',
        city: data.shop.city,
        state: data.shop.state,
        postalCode: data.shop.postalCode,
        upiId: data.shop.upiId ?? '',
        upiDisplayName: data.shop.upiDisplayName ?? '',
        logoUrl: data.shop.logoUrl ?? '',
        businessOpeningTime: data.shop.businessOpeningTime ?? '05:30',
        businessClosingTime: data.shop.businessClosingTime ?? '21:00',
        morningDeliveryEnabled: data.shop.morningDeliveryEnabled ?? true,
        eveningDeliveryEnabled: data.shop.eveningDeliveryEnabled ?? true,
        morningDeliveryStartTime: data.shop.morningDeliveryStartTime ?? '06:00',
        eveningDeliveryStartTime: data.shop.eveningDeliveryStartTime ?? '17:00',
        defaultDeliveryInstructions: data.shop.defaultDeliveryInstructions ?? '',
        invoicePrefix: data.shop.invoicePrefix ?? 'INV',
        paymentReceiptPrefix: data.shop.paymentReceiptPrefix ?? 'PAY',
        expensePrefix: data.shop.expensePrefix ?? 'EXP',
        defaultInvoiceDueDays: String(data.shop.defaultInvoiceDueDays ?? 7),
        defaultPaymentAllocationStrategy:
          data.shop.defaultPaymentAllocationStrategy ?? 'OLDEST_DUE_FIRST',
        allowEmployeePaymentCollection:
          data.shop.allowEmployeePaymentCollection ?? false,
        showPreviousBalanceOnInvoice:
          data.shop.showPreviousBalanceOnInvoice ?? true,
        showPaymentInstructionsOnInvoice:
          data.shop.showPaymentInstructionsOnInvoice ?? true,
        bankPaymentInstructions: data.shop.bankPaymentInstructions ?? '',
        invoiceFooterNote: data.shop.invoiceFooterNote ?? '',
        posEnabled: data.shop.posSettings?.enabled ?? false,
        posAllowDiscounts: data.shop.posSettings?.allowDiscounts ?? false,
        posMaxDiscountPercent: String(
          data.shop.posSettings?.maxDiscountPercent ?? 0
        ),
        posAllowRegisteredCustomerAssociation:
          data.shop.posSettings?.allowRegisteredCustomerAssociation ?? true,
        posAllowWalkInCredit:
          data.shop.posSettings?.allowWalkInCredit ?? false,
        posDefaultReceiptPrefix:
          data.shop.posSettings?.defaultReceiptPrefix ?? 'POS',
        posNotes: data.shop.posSettings?.posNotes ?? '',
      });
    }
  }, [data?.shop]);

  const mutation = useMutation({
    mutationFn: () => {
      const dueDaysNum = Number(form.defaultInvoiceDueDays);
      return shopApi.updateProfile({
        shopName: form.shopName,
        ownerName: form.ownerName,
        mobile: form.mobile,
        whatsappNumber: form.whatsappNumber.trim() || null,
        email: form.email,
        address: form.address,
        locality: form.locality.trim() || null,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        upiId: form.upiId.trim() || null,
        upiDisplayName: form.upiDisplayName.trim() || null,
        ...(form.logoUrl.trim().startsWith('/api/')
          ? {}
          : { logoUrl: form.logoUrl.trim() || null }),
        businessOpeningTime: form.businessOpeningTime.trim() || null,
        businessClosingTime: form.businessClosingTime.trim() || null,
        morningDeliveryEnabled: form.morningDeliveryEnabled,
        eveningDeliveryEnabled: form.eveningDeliveryEnabled,
        morningDeliveryStartTime: form.morningDeliveryStartTime.trim() || null,
        eveningDeliveryStartTime: form.eveningDeliveryStartTime.trim() || null,
        defaultDeliveryInstructions:
          form.defaultDeliveryInstructions.trim() || null,
        invoicePrefix: form.invoicePrefix.trim() || 'INV',
        paymentReceiptPrefix: form.paymentReceiptPrefix.trim() || 'PAY',
        expensePrefix: form.expensePrefix.trim() || 'EXP',
        defaultInvoiceDueDays: Number.isInteger(dueDaysNum)
          ? Math.max(0, Math.min(90, dueDaysNum))
          : 7,
        defaultPaymentAllocationStrategy: form.defaultPaymentAllocationStrategy,
        allowEmployeePaymentCollection: form.allowEmployeePaymentCollection,
        showPreviousBalanceOnInvoice: form.showPreviousBalanceOnInvoice,
        showPaymentInstructionsOnInvoice: form.showPaymentInstructionsOnInvoice,
        bankPaymentInstructions: form.bankPaymentInstructions.trim() || null,
        invoiceFooterNote: form.invoiceFooterNote.trim() || null,
        posSettings: {
          enabled: form.posEnabled,
          allowDiscounts: form.posAllowDiscounts,
          maxDiscountPercent: Math.max(
            0,
            Math.min(100, Math.round(Number(form.posMaxDiscountPercent) || 0))
          ),
          allowRegisteredCustomerAssociation:
            form.posAllowRegisteredCustomerAssociation,
          allowWalkInCredit: form.posAllowWalkInCredit,
          defaultReceiptPrefix:
            form.posDefaultReceiptPrefix.trim().toUpperCase() || 'POS',
          posNotes: form.posNotes.trim() || null,
        },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['shop-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-document-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-pos-foundation'] });
      void refreshSession();
      setFeedback({
        type: 'success',
        message: t('shop:settings.updateSuccess'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:settings.updateError'),
      });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isReadOnly) return;
    setFeedback(null);
    const trimmedPrefix = form.posDefaultReceiptPrefix.trim();
    if (!/^[A-Za-z0-9_-]{2,12}$/.test(trimmedPrefix)) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.posValidation.invalidPrefix'),
      });
      return;
    }
    const maxDisc = Number(form.posMaxDiscountPercent);
    if (!Number.isFinite(maxDisc) || maxDisc < 0 || maxDisc > 100) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.posValidation.invalidMaxDiscount'),
      });
      return;
    }
    if (/[<>]/.test(form.posNotes)) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.posValidation.unsafeNotes'),
      });
      return;
    }
    mutation.mutate();
  }

  const readOnlyStatusLabel = subscriptionState?.effectiveStatus
    ? t(`common:status.${subscriptionState.effectiveStatus}`, {
        defaultValue: subscriptionState.effectiveStatus,
      })
    : t('common:status.READ_ONLY');

  return (
    <AppShell title={t('shop:settings.pageTitle')}>
      {isLoading && <LoadingState label={t('shop:settings.loadingLabel')} />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : t('shop:settings.loadError')}
        </div>
      )}

      {data && (
        <div
          className={`${
            activeTab === 'documents' ? 'max-w-6xl' : 'max-w-3xl'
          } space-y-6`}
        >
          <div
            role="tablist"
            aria-label={t('shop:settings.tabsAriaLabel')}
            className="inline-flex w-full sm:w-auto rounded-xl border border-slate-200 bg-white p-1 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'general'}
              onClick={() => setSearchParams({})}
              className={`flex-1 sm:flex-none min-h-[40px] rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'general'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t('shop:settings.tabs.general')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'documents'}
              onClick={() => setSearchParams({ tab: 'documents' })}
              className={`flex-1 sm:flex-none min-h-[40px] rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'documents'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t('shop:settings.tabs.documents')}
            </button>
          </div>

          {isReadOnly && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {t('shop:settings.readOnlyBanner', {
                  status: readOnlyStatusLabel,
                })}
              </span>
            </div>
          )}

          {activeTab === 'documents' ? (
            <DocumentBrandingSection shop={data.shop} isReadOnly={isReadOnly} />
          ) : (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <LanguageSelector idPrefix="shop-settings-lang" />
              </section>

              <NotificationPreferencesCard />

              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
              >
            {feedback && (
              <div
                className={`rounded-xl border p-3.5 text-sm flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="h-4 w-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                {t('shop:settings.sections.businessContact')}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.shopName')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.shopName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, shopName: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.ownerName')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.ownerName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, ownerName: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.contactMobile')}
                  </label>
                  <input
                    type="tel"
                    disabled={isReadOnly}
                    value={form.mobile}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, mobile: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.whatsappNumber')}
                  </label>
                  <input
                    type="tel"
                    disabled={isReadOnly}
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                    }
                    placeholder={t('shop:settings.fields.whatsappPlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.contactEmail')}
                  </label>
                  <input
                    type="email"
                    disabled={isReadOnly}
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.shopLogo')}
                  </label>
                  {form.logoUrl.startsWith('/api/shop/document-settings/logo/') ? (
                    <div className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                      <span>{t('shop:settings.fields.managedViaDocuments')}</span>
                      <button
                        type="button"
                        onClick={() => setSearchParams({ tab: 'documents' })}
                        className="font-semibold text-teal-700 hover:underline cursor-pointer"
                      >
                        {t('shop:settings.fields.manageLogo')}
                      </button>
                    </div>
                  ) : (
                    <input
                      type="url"
                      disabled={isReadOnly}
                      value={form.logoUrl}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, logoUrl: e.target.value }))
                      }
                      placeholder={t('shop:settings.fields.logoPlaceholder')}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.shopAddress')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.address}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, address: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.locality')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.locality}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, locality: e.target.value }))
                    }
                    placeholder={t('shop:settings.fields.localityPlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.city')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.city}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, city: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.state')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.state}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, state: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.pinCode')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.postalCode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, postalCode: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                {t('shop:settings.sections.upiDetails')}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.upiId')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.upiId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, upiId: e.target.value }))
                    }
                    placeholder={t('shop:settings.fields.upiIdPlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.upiDisplayName')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.upiDisplayName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, upiDisplayName: e.target.value }))
                    }
                    placeholder={t('shop:settings.fields.upiDisplayNamePlaceholder')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                {t('shop:settings.sections.timingsShifts')}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.businessOpeningTime')}
                  </label>
                  <input
                    type="time"
                    disabled={isReadOnly}
                    value={form.businessOpeningTime}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        businessOpeningTime: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.businessClosingTime')}
                  </label>
                  <input
                    type="time"
                    disabled={isReadOnly}
                    value={form.businessClosingTime}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        businessClosingTime: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-sm font-medium text-slate-800">
                      {t('shop:settings.fields.morningDeliveryEnabled')}
                    </span>
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={form.morningDeliveryEnabled}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          morningDeliveryEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-teal-700"
                    />
                  </label>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {t('shop:settings.fields.morningStartTime')}
                    </label>
                    <input
                      type="time"
                      disabled={isReadOnly || !form.morningDeliveryEnabled}
                      value={form.morningDeliveryStartTime}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          morningDeliveryStartTime: e.target.value,
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-sm font-medium text-slate-800">
                      {t('shop:settings.fields.eveningDeliveryEnabled')}
                    </span>
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={form.eveningDeliveryEnabled}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          eveningDeliveryEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-teal-700"
                    />
                  </label>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {t('shop:settings.fields.eveningStartTime')}
                    </label>
                    <input
                      type="time"
                      disabled={isReadOnly || !form.eveningDeliveryEnabled}
                      value={form.eveningDeliveryStartTime}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          eveningDeliveryStartTime: e.target.value,
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('shop:settings.fields.defaultDeliveryInstructions')}
                </label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={form.defaultDeliveryInstructions}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      defaultDeliveryInstructions: e.target.value,
                    }))
                  }
                  placeholder={t(
                    'shop:settings.fields.defaultDeliveryInstructionsPlaceholder'
                  )}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                {t('shop:settings.sections.billingFinance')}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.invoicePrefix')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    minLength={2}
                    maxLength={12}
                    pattern="^[A-Za-z0-9_-]+$"
                    value={form.invoicePrefix}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, invoicePrefix: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.paymentReceiptPrefix')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    minLength={2}
                    maxLength={12}
                    pattern="^[A-Za-z0-9_-]+$"
                    value={form.paymentReceiptPrefix}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        paymentReceiptPrefix: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.expensePrefix')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    minLength={2}
                    maxLength={12}
                    pattern="^[A-Za-z0-9_-]+$"
                    value={form.expensePrefix}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, expensePrefix: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.defaultInvoiceDueDays')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    disabled={isReadOnly}
                    value={form.defaultInvoiceDueDays}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        defaultInvoiceDueDays: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.defaultAllocationStrategy')}
                  </label>
                  <select
                    disabled={isReadOnly}
                    value={form.defaultPaymentAllocationStrategy}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        defaultPaymentAllocationStrategy: e.target
                          .value as PaymentAllocationStrategy,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm bg-white disabled:bg-slate-50"
                  >
                    <option value="OLDEST_DUE_FIRST">
                      {t('shop:settings.fields.allocationOldestDueFirst')}
                    </option>
                    <option value="MANUAL">
                      {t('shop:settings.fields.allocationManual')}
                    </option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-sm">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.allowEmployeePaymentCollection')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.allowEmployeePaymentCollection}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        allowEmployeePaymentCollection: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.showPreviousBalanceOnInvoice')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.showPreviousBalanceOnInvoice}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        showPreviousBalanceOnInvoice: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.showPaymentInstructionsOnInvoice')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.showPaymentInstructionsOnInvoice}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        showPaymentInstructionsOnInvoice: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.bankPaymentInstructions')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    disabled={isReadOnly}
                    value={form.bankPaymentInstructions}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        bankPaymentInstructions: e.target.value,
                      }))
                    }
                    placeholder={t(
                      'shop:settings.fields.bankPaymentInstructionsPlaceholder'
                    )}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.invoiceFooterNote')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    disabled={isReadOnly}
                    value={form.invoiceFooterNote}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        invoiceFooterNote: e.target.value,
                      }))
                    }
                    placeholder={t(
                      'shop:settings.fields.invoiceFooterNotePlaceholder'
                    )}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  {t('shop:settings.sections.posSettings')}
                </h2>
                <Link
                  to="/shop/pos"
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  {t('shop:settings.fields.openPosOverview')}
                </Link>
              </div>

              {(() => {
                const effectiveEntitlements =
                  data.moduleEntitlements ?? moduleEntitlements;
                const posEntitlement = getShopModuleState(
                  effectiveEntitlements,
                  'POS'
                );
                const posPlatformEntitled = posEntitlement
                  ? posEntitlement.entitled
                  : Boolean(posFoundationQuery.data?.entitled);
                const posBlockedByPlatform = Boolean(
                  (effectiveEntitlements || posFoundationQuery.data) &&
                    !posPlatformEntitled
                );
                const disableTurnOnPos =
                  isReadOnly || (posBlockedByPlatform && !form.posEnabled);

                return (
                  <>
                    {posBlockedByPlatform && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 space-y-1">
                        <p className="font-semibold">
                          {t('shop:settings.modules.posNotEntitledTitle', {
                            status: t(
                              `shop:modules.statuses.${
                                posEntitlement?.entitlementStatus ??
                                posFoundationQuery.data?.entitlementStatus ??
                                'NOT_ENTITLED'
                              }`
                            ),
                          })}
                        </p>
                        <p>
                          {posEntitlement?.blockingReason ||
                            posFoundationQuery.data?.blockingReason ||
                            t('shop:settings.modules.posNotEntitledBody')}
                        </p>
                        {posEntitlement?.upcomingEntitlement && (
                          <p>
                            {t('shop:subscription.modules.upcomingNotice', {
                              date: formatIstDate(
                                posEntitlement.upcomingEntitlement.effectiveFrom
                              ),
                            })}
                          </p>
                        )}
                        <Link
                          to="/shop/subscription"
                          className="inline-block font-semibold underline"
                        >
                          {t('shop:settings.modules.viewModuleAccessLink')}
                        </Link>
                      </div>
                    )}

                    {!posBlockedByPlatform &&
                      posFoundationQuery.data &&
                      !posFoundationQuery.data.featureEnabled && (
                        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                          {t('shop:settings.fields.posGatePausedNote')}
                        </p>
                      )}

                    <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-sm">
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <span className="text-slate-800 font-medium">
                          {t('shop:settings.fields.posEnabled')}
                        </span>
                        <input
                          type="checkbox"
                          disabled={disableTurnOnPos}
                          checked={form.posEnabled}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              posEnabled: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-teal-700 disabled:opacity-50"
                        />
                      </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.posAllowDiscounts')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.posAllowDiscounts}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        posAllowDiscounts: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.posAllowCustomerAssociation')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.posAllowRegisteredCustomerAssociation}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        posAllowRegisteredCustomerAssociation:
                          e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    {t('shop:settings.fields.posAllowWalkInCredit')}
                  </span>
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.posAllowWalkInCredit}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        posAllowWalkInCredit: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-700"
                  />
                </label>
                    </div>
                  </>
                );
              })()}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.posReceiptPrefix')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    minLength={2}
                    maxLength={12}
                    pattern="^[A-Za-z0-9_-]+$"
                    value={form.posDefaultReceiptPrefix}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        posDefaultReceiptPrefix: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('shop:settings.fields.posMaxDiscountPercent')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={isReadOnly || !form.posAllowDiscounts}
                    value={form.posMaxDiscountPercent}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        posMaxDiscountPercent: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('shop:settings.fields.posNotes')}
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  disabled={isReadOnly}
                  value={form.posNotes}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      posNotes: e.target.value,
                    }))
                  }
                  placeholder={t('shop:settings.fields.posNotesPlaceholder')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <span className="block text-slate-500">
                  {t('shop:settings.meta.timezone')}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.shop.timezone}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">
                  {t('shop:settings.meta.currency')}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.shop.currency}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">
                  {t('shop:settings.meta.customerBilling')}
                </span>
                <span className="font-semibold text-slate-900">
                  {t('shop:settings.meta.calendarMonthValue')}
                </span>
              </div>
            </div>

            {!isReadOnly && (
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {mutation.isPending
                    ? t('common:actions.saving')
                    : t('shop:settings.saveButton')}
                </button>
              </div>
            )}
          </form>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
