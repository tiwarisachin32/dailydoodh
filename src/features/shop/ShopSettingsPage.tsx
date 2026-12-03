import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { PaymentAllocationStrategy } from '../../types/api';
import { DocumentBrandingSection } from './DocumentBrandingSection';

export function ShopSettingsPage() {
  const { subscriptionState, refreshSession } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    searchParams.get('tab') === 'documents' ? 'documents' : 'general';
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shop-profile'],
    queryFn: () => shopApi.getProfile(),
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
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['shop-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-document-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] });
      void refreshSession();
      setFeedback({
        type: 'success',
        message: 'Shop settings updated successfully.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update shop settings.',
      });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isReadOnly) return;
    setFeedback(null);
    mutation.mutate();
  }

  return (
    <AppShell title="Shop Settings">
      {isLoading && <LoadingState label="Loading shop settings" />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : 'Unable to load shop settings.'}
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
            aria-label="Shop Settings Sections"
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
              General &amp; Operations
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
              Documents &amp; Branding
            </button>
          </div>

          {isReadOnly && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Your shop is currently in read-only mode (
                {subscriptionState?.effectiveStatus}). Settings cannot be
                modified until the subscription is renewed or reactivated.
              </span>
            </div>
          )}

          {activeTab === 'documents' ? (
            <DocumentBrandingSection shop={data.shop} isReadOnly={isReadOnly} />
          ) : (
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
                Business & Contact Details
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Shop Name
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
                    Owner Name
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
                    Contact Mobile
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
                    WhatsApp Business Number
                  </label>
                  <input
                    type="tel"
                    disabled={isReadOnly}
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                    }
                    placeholder="10-digit WhatsApp number"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Contact Email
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
                    Shop Logo
                  </label>
                  {form.logoUrl.startsWith('/api/shop/document-settings/logo/') ? (
                    <div className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-600">
                      <span>Managed via Documents &amp; Branding tab</span>
                      <button
                        type="button"
                        onClick={() => setSearchParams({ tab: 'documents' })}
                        className="font-semibold text-teal-700 hover:underline cursor-pointer"
                      >
                        Manage Logo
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
                      placeholder="Upload securely in Documents & Branding tab"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Shop Address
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
                    Locality / Area
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.locality}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, locality: e.target.value }))
                    }
                    placeholder="e.g., Kothrud, Sector 14"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    City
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
                    State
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
                    PIN Code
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
                UPI Details (For Future Monthly Receipts)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.upiId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, upiId: e.target.value }))
                    }
                    placeholder="yourshop@upi"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    UPI Account Display Name
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={form.upiDisplayName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, upiDisplayName: e.target.value }))
                    }
                    placeholder="e.g., Kaveri Dairy Farm"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Timings & Delivery Shifts
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Business Opening Time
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
                    Business Closing Time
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
                      Morning Delivery Enabled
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
                      Morning Start Time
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
                      Evening Delivery Enabled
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
                      Evening Start Time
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
                  Default Delivery Instructions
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
                  placeholder="Default note shown to delivery staff when customer has no custom instructions"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Billing, Invoicing &amp; Finance Settings
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Bill / Invoice Prefix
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
                    Payment Receipt Prefix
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
                    Expense Prefix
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
                    Default Invoice Due Days (0–90)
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
                    Default Payment Allocation Strategy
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
                      Oldest Due First (FIFO)
                    </option>
                    <option value="MANUAL">Manual Allocation Default</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-sm">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-800 font-medium">
                    Allow Delivery Employees to Collect Customer Payments (for permitted staff)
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
                    Show Previous Balance &amp; Advance Summary on Monthly Milk Bills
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
                    Show UPI &amp; Bank Payment Instructions on Monthly Milk Bills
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
                    Bank / UPI Payment Instructions (for Bills)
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
                    placeholder="Optional bank account / payment note printed on customer bills"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Monthly Bill Footer Note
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
                    placeholder="e.g., Thank you for your patronage. Please pay by the 7th."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <span className="block text-slate-500">Timezone</span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.shop.timezone}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Currency</span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.shop.currency}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Customer Billing</span>
                <span className="font-semibold text-slate-900">
                  Calendar Month (28/29/30/31d)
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
                  {mutation.isPending ? 'Saving...' : 'Save Shop Settings'}
                </button>
              </div>
            )}
          </form>
          )}
        </div>
      )}
    </AppShell>
  );
}
