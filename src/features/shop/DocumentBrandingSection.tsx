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
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { DocumentSettingsRecord, ShopRecord } from '../../types/api';
import { SampleInvoicePreviewCard } from './SampleInvoicePreviewCard';
import { UpiPaymentQrSection } from './UpiPaymentQrSection';
import { WhatsAppSettingsSection } from './WhatsAppSettingsSection';

const PRIMARY_PRESET_COLORS = [
  { labelKey: 'dailyDoodhTeal', hex: '#00897B' },
  { labelKey: 'pineGreen', hex: '#0F766E' },
  { labelKey: 'dairyBlue', hex: '#1D4ED8' },
  { labelKey: 'indigo', hex: '#4338CA' },
  { labelKey: 'warmAmber', hex: '#B45309' },
  { labelKey: 'berryRed', hex: '#BE123C' },
] as const;

const ACCENT_PRESET_COLORS = [
  { labelKey: 'darkSlate', hex: '#0F172A' },
  { labelKey: 'charcoal', hex: '#1E293B' },
  { labelKey: 'deepForest', hex: '#14532D' },
  { labelKey: 'midnight', hex: '#1E1B4B' },
  { labelKey: 'espresso', hex: '#431407' },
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
  const { t } = useTranslation(['shop', 'common']);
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
        message: t('shop:settings.branding.saveSuccess'),
      });
      await invalidateBrandingQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:settings.branding.saveError'),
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
        message: t('shop:settings.branding.resetSuccess'),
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
            : t('shop:settings.branding.resetError'),
      });
    },
  });

  const uploadLogoMutation = useMutation({
    mutationFn: (file: File) => shopApi.uploadDocumentLogo(file),
    onSuccess: async (updated) => {
      setLogoImgFailed(false);
      setFeedback({
        type: 'success',
        message: t('shop:settings.branding.uploadLogoSuccess'),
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
            : t('shop:settings.branding.uploadLogoError'),
      });
    },
  });

  const removeLogoMutation = useMutation({
    mutationFn: () => shopApi.removeDocumentLogo(),
    onSuccess: async (updated) => {
      setLogoImgFailed(false);
      setFeedback({
        type: 'success',
        message: t('shop:settings.branding.removeLogoSuccess'),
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
            : t('shop:settings.branding.removeLogoError'),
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
        message: t('shop:settings.branding.invalidFileFormat'),
      });
      return;
    }
    if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.branding.fileTooLarge'),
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
        message: t('shop:settings.branding.invalidPrimaryColor'),
      });
      return;
    }
    if (!HEX_COLOR_RE.test(form.accentColor.trim())) {
      setFeedback({
        type: 'error',
        message: t('shop:settings.branding.invalidAccentColor'),
      });
      return;
    }

    for (const [labelKey, val] of [
      ['displayName', form.displayName],
      ['tagline', form.tagline],
      ['businessAddress', form.businessAddress],
      ['invoiceFooterNote', form.invoiceFooterNote],
      ['termsAndConditions', form.termsAndConditions],
    ] as const) {
      if (hasUnsafeHtmlChars(val)) {
        setFeedback({
          type: 'error',
          message: t('shop:settings.branding.unsafeHtmlError', {
            label: t(`shop:settings.branding.labelsForSafety.${labelKey}`),
          }),
        });
        return;
      }
    }

    saveMutation.mutate();
  };

  if (settingsQuery.isLoading) {
    return <LoadingState label={t('shop:settings.branding.loadingLabel')} />;
  }

  if (settingsQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {settingsQuery.error instanceof Error
          ? settingsQuery.error.message
          : t('shop:settings.branding.loadError')}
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
                {t('shop:settings.branding.logoTitle')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:settings.branding.logoHelper')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="shrink-0">
              {activeLogoSrc ? (
                <img
                  src={activeLogoSrc}
                  alt={t('shop:settings.branding.uploadedLogoAlt')}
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
                    {t('shop:settings.branding.activeLogoLabel')}{' '}
                    <span className="font-mono font-medium text-slate-800">
                      {settings.logoMeta.mimeType === 'image/png' ? 'PNG' : 'JPEG'}{' '}
                      · {settings.logoMeta.width}×{settings.logoMeta.height}px ·{' '}
                      {Math.max(1, Math.round(settings.logoMeta.byteSize / 1024))} KB
                    </span>
                  </span>
                ) : (
                  <span>
                    {t('shop:settings.branding.noLogoPrefix')}
                    <span className="font-semibold">
                      {computeInitials(form.displayName)}
                    </span>
                    {t('shop:settings.branding.noLogoSuffix')}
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
                    aria-label={t('shop:settings.branding.uploadInputAria')}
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
                        ? t('shop:settings.branding.uploading')
                        : settings?.hasLogo
                        ? t('shop:settings.branding.replaceLogo')
                        : t('shop:settings.branding.uploadLogo')}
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
                          ? t('shop:settings.branding.removing')
                          : t('shop:settings.branding.removeLogo')}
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
            {t('shop:settings.branding.headerSectionTitle')}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.shopDisplayName')}
              </label>
              <input
                type="text"
                maxLength={140}
                disabled={isReadOnly || isBusy}
                value={form.displayName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, displayName: e.target.value }))
                }
                placeholder={
                  settings?.shopName ??
                  t('shop:settings.branding.shopDisplayNamePlaceholder')
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.businessTagline')}
              </label>
              <input
                type="text"
                maxLength={140}
                disabled={isReadOnly || isBusy}
                value={form.tagline}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tagline: e.target.value }))
                }
                placeholder={t(
                  'shop:settings.branding.businessTaglinePlaceholder'
                )}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.contactNumberOnBills')}
              </label>
              <input
                type="tel"
                maxLength={16}
                disabled={isReadOnly || isBusy}
                value={form.contactMobile}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contactMobile: e.target.value }))
                }
                placeholder={
                  settings?.defaultContactMobile ??
                  t('shop:settings.branding.contactNumberPlaceholder')
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.whatsappNumber')}
              </label>
              <input
                type="tel"
                maxLength={16}
                disabled={isReadOnly || isBusy}
                value={form.whatsappNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                }
                placeholder={t('shop:settings.branding.whatsappPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('shop:settings.branding.businessAddressOnBills')}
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
            {t('shop:settings.branding.brandColorsTitle')}
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                {t('shop:settings.branding.primaryBrandColor')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t('shop:settings.branding.primaryColorPickerAria')}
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
                {PRIMARY_PRESET_COLORS.map((swatch) => {
                  const swatchLabel = t(
                    `shop:settings.branding.presets.${swatch.labelKey}`
                  );
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      disabled={isReadOnly || isBusy}
                      title={`${swatchLabel} (${swatch.hex})`}
                      aria-label={t(
                        'shop:settings.branding.selectPrimaryColorAria',
                        { label: swatchLabel }
                      )}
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
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                {t('shop:settings.branding.accentHeadingColor')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t('shop:settings.branding.accentColorPickerAria')}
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
                {ACCENT_PRESET_COLORS.map((swatch) => {
                  const swatchLabel = t(
                    `shop:settings.branding.presets.${swatch.labelKey}`
                  );
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      disabled={isReadOnly || isBusy}
                      title={`${swatchLabel} (${swatch.hex})`}
                      aria-label={t(
                        'shop:settings.branding.selectAccentColorAria',
                        { label: swatchLabel }
                      )}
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
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer & Terms */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            {t('shop:settings.branding.footerTermsTitle')}
          </h2>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.customInvoiceFooter')}
              </label>
              <textarea
                rows={2}
                maxLength={400}
                disabled={isReadOnly || isBusy}
                value={form.invoiceFooterNote}
                onChange={(e) =>
                  setForm((f) => ({ ...f, invoiceFooterNote: e.target.value }))
                }
                placeholder={t(
                  'shop:settings.branding.customInvoiceFooterPlaceholder'
                )}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('shop:settings.branding.termsAndConditions')}
              </label>
              <textarea
                rows={3}
                maxLength={600}
                disabled={isReadOnly || isBusy}
                value={form.termsAndConditions}
                onChange={(e) =>
                  setForm((f) => ({ ...f, termsAndConditions: e.target.value }))
                }
                placeholder={t('shop:settings.branding.termsPlaceholder')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>
        </div>

        {/* Display Toggles */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            {t('shop:settings.branding.togglesTitle')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('shop:settings.branding.togglesHelper')}
          </p>

          <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm">
            {(
              [
                'showLogo',
                'showCustomerMobileAndAddress',
                'showDeliverySummary',
                'showPoweredByDailyDoodh',
                'showPreviousBalanceOnInvoice',
                'showPaymentInstructionsOnInvoice',
              ] as const
            ).map((key) => (
              <label
                key={key}
                className="flex min-h-[38px] items-center justify-between gap-3 cursor-pointer"
              >
                <span className="text-slate-800 font-medium">
                  {t(`shop:settings.branding.toggles.${key}`)}
                </span>
                <input
                  type="checkbox"
                  disabled={isReadOnly || isBusy}
                  checked={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.checked }))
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
                <span>{t('shop:settings.branding.confirmResetText')}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmResetOpen(false)}
                    className="min-h-[36px] rounded-lg border border-amber-300 bg-white px-3 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    {t('common:actions.cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => resetMutation.mutate()}
                    className="min-h-[36px] rounded-lg bg-amber-700 px-3 font-semibold text-white hover:bg-amber-800 cursor-pointer"
                  >
                    {resetMutation.isPending
                      ? t('shop:settings.branding.resetting')
                      : t('shop:settings.branding.confirmReset')}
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
                <span>{t('shop:settings.branding.resetToDefaults')}</span>
              </button>

              <button
                type="submit"
                disabled={isBusy}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {saveMutation.isPending
                  ? t('common:actions.saving')
                  : t('shop:settings.branding.saveBrandingButton')}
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
