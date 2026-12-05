import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { LoadingState } from '../../components/LoadingState';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { DocumentSettingsRecord, ShopRecord } from '../../types/api';
import { SampleInvoicePreviewCard } from './SampleInvoicePreviewCard';
import { UpiPaymentQrSection } from './UpiPaymentQrSection';
import { WhatsAppSettingsSection } from './WhatsAppSettingsSection';

const PRIMARY_PRESET_COLORS = [
  { label: 'DailyDoodh Teal', hex: '#00897B' },
  { label: 'Pine Green', hex: '#0F766E' },
  { label: 'Dairy Blue', hex: '#1D4ED8' },
  { label: 'Indigo', hex: '#4338CA' },
  { label: 'Warm Amber', hex: '#B45309' },
  { label: 'Berry Red', hex: '#BE123C' },
] as const;

const ACCENT_PRESET_COLORS = [
  { label: 'Dark Slate', hex: '#0F172A' },
  { label: 'Charcoal', hex: '#1E293B' },
  { label: 'Deep Forest', hex: '#14532D' },
  { label: 'Midnight', hex: '#1E1B4B' },
  { label: 'Espresso', hex: '#431407' },
] as const;

const MAX_LOGO_BYTES = 1_048_576;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function hasUnsafeHtmlChars(value: string): boolean {
  return (
    value.includes('<') ||
    value.includes('>') ||
    /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i.test(value)
  );
}

interface BrandingFormState {
  displayName: string;
  tagline: string;
  businessAddress: string;
  contactMobile: string;
  whatsappNumber: string;
  primaryColor: string;
  accentColor: string;
  invoiceFooterNote: string;
  termsAndConditions: string;
  showLogo: boolean;
  showCustomerMobileAndAddress: boolean;
  showDeliverySummary: boolean;
  showPoweredByDailyDoodh: boolean;
  showPreviousBalanceOnInvoice: boolean;
  showPaymentInstructionsOnInvoice: boolean;
}

function toFormState(s: DocumentSettingsRecord): BrandingFormState {
  return {
    displayName: s.displayName ?? '',
    tagline: s.tagline ?? '',
    businessAddress: s.businessAddress ?? '',
    contactMobile: s.contactMobile ?? '',
    whatsappNumber: s.whatsappNumber ?? '',
    primaryColor: s.primaryColor || '#00897B',
    accentColor: s.accentColor || '#0F172A',
    invoiceFooterNote: s.invoiceFooterNote ?? '',
    termsAndConditions: s.termsAndConditions ?? '',
    showLogo: s.showLogo,
    showCustomerMobileAndAddress: s.showCustomerMobileAndAddress,
    showDeliverySummary: s.showDeliverySummary,
    showPoweredByDailyDoodh: s.showPoweredByDailyDoodh,
    showPreviousBalanceOnInvoice: s.showPreviousBalanceOnInvoice,
    showPaymentInstructionsOnInvoice: s.showPaymentInstructionsOnInvoice,
  };
}

function computeInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w));
  if (words.length === 0) return 'DD';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export interface DocumentBrandingSectionProps {
  shop?: ShopRecord;
  isReadOnly: boolean;
}

export function DocumentBrandingSection({
  shop,
  isReadOnly,
}: DocumentBrandingSectionProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const settingsQuery = useQuery({
    queryKey: ['shop-document-settings'],
    queryFn: () => shopApi.getDocumentSettings(),
  });

  const [form, setForm] = useState<BrandingFormState>({
    displayName: shop?.shopName ?? '',
    tagline: '',
    businessAddress: shop?.address ?? '',
    contactMobile: shop?.mobile ?? '',
    whatsappNumber: shop?.whatsappNumber ?? '',
    primaryColor: '#00897B',
    accentColor: '#0F172A',
    invoiceFooterNote: shop?.invoiceFooterNote ?? '',
    termsAndConditions: '',
    showLogo: true,
    showCustomerMobileAndAddress: true,
    showDeliverySummary: true,
    showPoweredByDailyDoodh: true,
    showPreviousBalanceOnInvoice: shop?.showPreviousBalanceOnInvoice ?? true,
    showPaymentInstructionsOnInvoice:
      shop?.showPaymentInstructionsOnInvoice ?? true,
  });

  const [savedSnapshot, setSavedSnapshot] = useState<BrandingFormState | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  useEffect(() => {
    if (settingsQuery.data) {
      const next = toFormState(settingsQuery.data);
      setForm(next);
      setSavedSnapshot(next);
      setLogoImgFailed(false);
    }
  }, [settingsQuery.data]);

  const invalidateBrandingQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-document-settings'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-profile'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      shopApi.updateDocumentSettings({
        displayName: form.displayName.trim() || null,
        tagline: form.tagline.trim() || null,
        businessAddress: form.businessAddress.trim() || null,
        contactMobile: form.contactMobile.trim() || null,
        whatsappNumber: form.whatsappNumber.trim() || null,
        primaryColor: form.primaryColor.trim().toUpperCase(),
        accentColor: form.accentColor.trim().toUpperCase(),
        invoiceFooterNote: form.invoiceFooterNote.trim() || null,
        termsAndConditions: form.termsAndConditions.trim() || null,
        showLogo: form.showLogo,
        showCustomerMobileAndAddress: form.showCustomerMobileAndAddress,
        showDeliverySummary: form.showDeliverySummary,
        showPoweredByDailyDoodh: form.showPoweredByDailyDoodh,
        showPreviousBalanceOnInvoice: form.showPreviousBalanceOnInvoice,
        showPaymentInstructionsOnInvoice:
          form.showPaymentInstructionsOnInvoice,
      }),
    onSuccess: async (updated) => {
      const next = toFormState(updated);
      setForm(next);
      setSavedSnapshot(next);
      setFeedback({
        type: 'success',
        message: 'Document branding settings saved. Future invoices will use this configuration.',
      });
      await invalidateBrandingQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to save document branding settings.',
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: () =>
      shopApi.updateDocumentSettings({
        resetToDefaults: true,
      }),
    onSuccess: async (updated) => {
      setConfirmResetOpen(false);
      const next = toFormState(updated);
      setForm(next);
      setSavedSnapshot(next);
      setFeedback({
        type: 'success',
        message:
          'Document branding reset to DailyDoodh defaults (teal #00897B and dark slate #0F172A).',
      });
      await invalidateBrandingQueries();
    },
    onError: (err) => {
      setConfirmResetOpen(false);
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to reset document branding defaults.',
      });
    },
  });

  const uploadLogoMutation = useMutation({
    mutationFn: (file: File) => shopApi.uploadDocumentLogo(file),
    onSuccess: async (updated) => {
      setLogoImgFailed(false);
      setFeedback({
        type: 'success',
        message: 'Shop logo uploaded and optimized for A4 invoices.',
      });
      queryClient.setQueryData(['shop-document-settings'], updated);
      await invalidateBrandingQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to upload shop logo.',
      });
    },
  });

  const removeLogoMutation = useMutation({
    mutationFn: () => shopApi.removeDocumentLogo(),
    onSuccess: async (updated) => {
      setLogoImgFailed(false);
      setFeedback({
        type: 'success',
        message:
          'Active shop logo removed. Historical invoices keep their original snapshotted logo.',
      });
      queryClient.setQueryData(['shop-document-settings'], updated);
      await invalidateBrandingQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to remove shop logo.',
      });
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isReadOnly) return;

    setFeedback(null);
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      setFeedback({
        type: 'error',
        message:
          'Unsupported file format. Please choose a PNG, JPEG, or WebP image (SVG is not allowed).',
      });
      return;
    }
    if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
      setFeedback({
        type: 'error',
        message: 'Logo file must be 1 MB or smaller.',
      });
      return;
    }

    uploadLogoMutation.mutate(file);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly) return;
    setFeedback(null);

    if (!HEX_COLOR_RE.test(form.primaryColor.trim())) {
      setFeedback({
        type: 'error',
        message: 'Primary color must be a valid 6-digit hex color like #00897B.',
      });
      return;
    }
    if (!HEX_COLOR_RE.test(form.accentColor.trim())) {
      setFeedback({
        type: 'error',
        message: 'Accent color must be a valid 6-digit hex color like #0F172A.',
      });
      return;
    }

    for (const [label, val] of [
      ['Shop display name', form.displayName],
      ['Business tagline', form.tagline],
      ['Business address', form.businessAddress],
      ['Custom invoice footer', form.invoiceFooterNote],
      ['Terms and conditions', form.termsAndConditions],
    ] as const) {
      if (hasUnsafeHtmlChars(val)) {
        setFeedback({
          type: 'error',
          message: `${label} cannot include HTML tags, angle brackets (< or >), or script text.`,
        });
        return;
      }
    }

    saveMutation.mutate();
  };

  if (settingsQuery.isLoading) {
    return <LoadingState label="Loading document branding settings" />;
  }

  if (settingsQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {settingsQuery.error instanceof Error
          ? settingsQuery.error.message
          : 'Unable to load document branding settings.'}
      </div>
    );
  }

  const settings = settingsQuery.data;
  const activeLogoSrc =
    settings?.logoUrl && !logoImgFailed
      ? `${settings.logoUrl}${settings.logoMeta?.id ? `?v=${encodeURIComponent(settings.logoMeta.id)}` : ''}`
      : null;

  const hasUnsavedChanges = savedSnapshot
    ? JSON.stringify(form) !== JSON.stringify(savedSnapshot)
    : false;

  const isBusy =
    saveMutation.isPending ||
    resetMutation.isPending ||
    uploadLogoMutation.isPending ||
    removeLogoMutation.isPending;

  return (
    <div className="space-y-6">
      {settings && (
        <UpiPaymentQrSection settings={settings} isReadOnly={isReadOnly} />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)] gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
        >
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

        {/* Logo Management */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Shop Logo
              </h2>
              <p className="text-xs text-slate-500">
                PNG, JPEG, or WebP up to 1 MB. Automatically optimized with metadata stripped.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="shrink-0">
              {activeLogoSrc ? (
                <img
                  src={activeLogoSrc}
                  alt="Uploaded shop logo"
                  onError={() => setLogoImgFailed(true)}
                  className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1"
                />
              ) : (
                <div
                  className="h-16 w-16 rounded-xl flex items-center justify-center font-bold text-lg"
                  style={{
                    backgroundColor: HEX_COLOR_RE.test(form.primaryColor)
                      ? form.primaryColor
                      : '#00897B',
                    color: '#FFFFFF',
                  }}
                >
                  {computeInitials(form.displayName)}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="text-xs text-slate-600">
                {settings?.logoMeta ? (
                  <span>
                    Active logo:{' '}
                    <span className="font-mono font-medium text-slate-800">
                      {settings.logoMeta.mimeType === 'image/png' ? 'PNG' : 'JPEG'}{' '}
                      · {settings.logoMeta.width}×{settings.logoMeta.height}px ·{' '}
                      {Math.max(1, Math.round(settings.logoMeta.byteSize / 1024))} KB
                    </span>
                  </span>
                ) : (
                  <span>
                    No logo uploaded. Invoices show your shop initials monogram (
                    <span className="font-semibold">
                      {computeInitials(form.displayName)}
                    </span>
                    ).
                  </span>
                )}
              </div>

              {!isReadOnly && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                    aria-label="Upload shop logo file"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                  >
                    {settings?.hasLogo ? (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {uploadLogoMutation.isPending
                        ? 'Uploading...'
                        : settings?.hasLogo
                        ? 'Replace Logo'
                        : 'Upload Logo'}
                    </span>
                  </button>

                  {settings?.hasLogo && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => removeLogoMutation.mutate()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {removeLogoMutation.isPending
                          ? 'Removing...'
                          : 'Remove Logo'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Business Identity on Documents */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Header &amp; Contact Details on Invoices
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Shop Display Name
              </label>
              <input
                type="text"
                maxLength={140}
                disabled={isReadOnly || isBusy}
                value={form.displayName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, displayName: e.target.value }))
                }
                placeholder={settings?.shopName ?? 'Shop display name'}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business Tagline (Optional)
              </label>
              <input
                type="text"
                maxLength={140}
                disabled={isReadOnly || isBusy}
                value={form.tagline}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tagline: e.target.value }))
                }
                placeholder="e.g., Farm-Fresh A2 Dairy Every Morning"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contact Number on Bills
              </label>
              <input
                type="tel"
                maxLength={16}
                disabled={isReadOnly || isBusy}
                value={form.contactMobile}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contactMobile: e.target.value }))
                }
                placeholder={settings?.defaultContactMobile ?? '10-digit mobile'}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                WhatsApp Number
              </label>
              <input
                type="tel"
                maxLength={16}
                disabled={isReadOnly || isBusy}
                value={form.whatsappNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                }
                placeholder="10-digit WhatsApp number"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Business Address on Bills
            </label>
            <textarea
              rows={2}
              maxLength={300}
              disabled={isReadOnly || isBusy}
              value={form.businessAddress}
              onChange={(e) =>
                setForm((f) => ({ ...f, businessAddress: e.target.value }))
              }
              placeholder={settings?.defaultBusinessAddress}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>
        </div>

        {/* Colors */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Brand Colors
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Primary color picker"
                  disabled={isReadOnly || isBusy}
                  value={
                    HEX_COLOR_RE.test(form.primaryColor)
                      ? form.primaryColor
                      : '#00897B'
                  }
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      primaryColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="h-11 w-12 shrink-0 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer disabled:opacity-50"
                />
                <input
                  type="text"
                  maxLength={7}
                  disabled={isReadOnly || isBusy}
                  value={form.primaryColor}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      primaryColor: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="#00897B"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase disabled:bg-slate-50"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {PRIMARY_PRESET_COLORS.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    disabled={isReadOnly || isBusy}
                    title={`${swatch.label} (${swatch.hex})`}
                    aria-label={`Select primary color ${swatch.label}`}
                    onClick={() =>
                      setForm((f) => ({ ...f, primaryColor: swatch.hex }))
                    }
                    className={`h-7 w-7 rounded-lg border transition-transform cursor-pointer ${
                      form.primaryColor.toUpperCase() === swatch.hex
                        ? 'ring-2 ring-offset-1 ring-slate-900 border-white scale-105'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Accent Heading Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Accent color picker"
                  disabled={isReadOnly || isBusy}
                  value={
                    HEX_COLOR_RE.test(form.accentColor)
                      ? form.accentColor
                      : '#0F172A'
                  }
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      accentColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="h-11 w-12 shrink-0 rounded-lg border border-slate-300 bg-white p-1 cursor-pointer disabled:opacity-50"
                />
                <input
                  type="text"
                  maxLength={7}
                  disabled={isReadOnly || isBusy}
                  value={form.accentColor}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      accentColor: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="#0F172A"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase disabled:bg-slate-50"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {ACCENT_PRESET_COLORS.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    disabled={isReadOnly || isBusy}
                    title={`${swatch.label} (${swatch.hex})`}
                    aria-label={`Select accent color ${swatch.label}`}
                    onClick={() =>
                      setForm((f) => ({ ...f, accentColor: swatch.hex }))
                    }
                    className={`h-7 w-7 rounded-lg border transition-transform cursor-pointer ${
                      form.accentColor.toUpperCase() === swatch.hex
                        ? 'ring-2 ring-offset-1 ring-slate-900 border-white scale-105'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer & Terms */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Footer &amp; Terms
          </h2>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Custom Invoice Footer
              </label>
              <textarea
                rows={2}
                maxLength={400}
                disabled={isReadOnly || isBusy}
                value={form.invoiceFooterNote}
                onChange={(e) =>
                  setForm((f) => ({ ...f, invoiceFooterNote: e.target.value }))
                }
                placeholder="e.g., Thank you for supporting local dairy farmers. Please pay by the 7th."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Terms and Conditions (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                disabled={isReadOnly || isBusy}
                value={form.termsAndConditions}
                onChange={(e) =>
                  setForm((f) => ({ ...f, termsAndConditions: e.target.value }))
                }
                placeholder="e.g., Empty glass bottles must be returned clean on the next delivery."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>
        </div>

        {/* Display Toggles */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Invoice Presentation Toggles
          </h2>
          <p className="text-xs text-slate-500">
            Mandatory financial totals, invoice amounts, balances, and void status always remain visible.
          </p>

          <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm">
            {[
              {
                key: 'showLogo' as const,
                label: 'Show Shop Logo / Monogram on Invoices',
              },
              {
                key: 'showCustomerMobileAndAddress' as const,
                label: 'Show Customer Mobile & Address',
              },
              {
                key: 'showDeliverySummary' as const,
                label: 'Show Billing & Delivery Summary Box',
              },
              {
                key: 'showPoweredByDailyDoodh' as const,
                label: 'Show "Powered by DailyDoodh" Branding',
              },
              {
                key: 'showPreviousBalanceOnInvoice' as const,
                label: 'Show Previous Dues & Advance Summary',
              },
              {
                key: 'showPaymentInstructionsOnInvoice' as const,
                label: 'Show UPI & Bank Payment Instructions',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex min-h-[38px] items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-slate-800 font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  disabled={isReadOnly || isBusy}
                  checked={form[item.key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [item.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-teal-700 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        {!isReadOnly && (
          <div className="pt-2 space-y-3">
            {confirmResetOpen && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Reset display overrides, colors (#00897B / #0F172A), footer, terms, and toggles to defaults?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmResetOpen(false)}
                    className="min-h-[36px] rounded-lg border border-amber-300 bg-white px-3 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => resetMutation.mutate()}
                    className="min-h-[36px] rounded-lg bg-amber-700 px-3 font-semibold text-white hover:bg-amber-800 cursor-pointer"
                  >
                    {resetMutation.isPending ? 'Resetting...' : 'Confirm Reset'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset to Defaults</span>
              </button>

              <button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save Branding Settings'}
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="xl:sticky xl:top-4">
        <SampleInvoicePreviewCard
          displayName={form.displayName}
          initials={computeInitials(form.displayName)}
          tagline={form.tagline}
          businessAddress={form.businessAddress}
          contactMobile={form.contactMobile}
          whatsappNumber={form.whatsappNumber}
          primaryColor={form.primaryColor}
          accentColor={form.accentColor}
          invoiceFooterNote={form.invoiceFooterNote}
          termsAndConditions={form.termsAndConditions}
          logoPreviewSrc={activeLogoSrc}
          showLogo={form.showLogo}
          showCustomerMobileAndAddress={form.showCustomerMobileAndAddress}
          showDeliverySummary={form.showDeliverySummary}
          showPoweredByDailyDoodh={form.showPoweredByDailyDoodh}
          showPreviousBalanceOnInvoice={form.showPreviousBalanceOnInvoice}
          showPaymentInstructionsOnInvoice={
            form.showPaymentInstructionsOnInvoice
          }
          upiId={settings?.upiId ?? shop?.upiId}
          upiDisplayName={
            settings?.effectiveUpiPayeeName ?? shop?.upiDisplayName
          }
          bankPaymentInstructions={
            settings?.bankPaymentInstructions ?? shop?.bankPaymentInstructions
          }
          enableUpiQr={settings?.enableUpiQr}
          showUpiQrOnInvoices={settings?.showUpiQrOnInvoices}
          upiQrDataUrl={settings?.upiQrDataUrl}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      </div>
      </div>

      {settings && (
        <WhatsAppSettingsSection settings={settings} isReadOnly={isReadOnly} />
      )}
    </div>
  );
}
