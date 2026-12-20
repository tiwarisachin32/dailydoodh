import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lock,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import type {
  CustomerRecord,
  DeliveryRouteRecord,
  DeliveryShift,
  EmployeeProfileRecord,
  OpeningBalanceType,
  ShopUsageSummary,
} from '../../types/api';
import {
  formatMobileDisplay,
  getTodayIstIsoDate,
  normalizeIndianDigits,
} from '../../utils/formatters';
import { UnifiedCustomerOnboardingForm } from './UnifiedCustomerOnboardingForm';

interface DuplicateMatchItem {
  _id: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  addressLine1: string;
  status: string;
}

interface CustomerFormModalProps {
  customer?: CustomerRecord | null;
  usage?: ShopUsageSummary;
  employees: EmployeeProfileRecord[];
  routes: DeliveryRouteRecord[];
  defaultCity?: string;
  defaultState?: string;
  onClose: () => void;
  onSaved?: (saved: CustomerRecord) => void;
  onRequestReactivate?: (customerId: string) => void;
}

function buildInitialState(
  customer: CustomerRecord | null | undefined,
  defaultCity?: string,
  defaultState?: string
) {
  const sameAsMobile =
    !customer ||
    !customer.whatsappNumber ||
    customer.whatsappNumber === customer.mobile;
  return {
    fullName: customer?.fullName ?? '',
    mobile: customer?.mobile ?? '',
    sameAsMobile,
    whatsappNumber: customer?.whatsappNumber ?? '',
    alternateMobile: customer?.alternateMobile ?? '',
    email: customer?.email ?? '',
    addressLine1: customer?.addressLine1 ?? '',
    addressLine2: customer?.addressLine2 ?? '',
    flatNumber: customer?.flatNumber ?? '',
    buildingName: customer?.buildingName ?? '',
    locality: customer?.locality ?? '',
    landmark: customer?.landmark ?? '',
    city: customer?.city ?? defaultCity ?? '',
    state: customer?.state ?? defaultState ?? '',
    postalCode: customer?.postalCode ?? '',
    assignedEmployeeId: customer?.assignedEmployeeId ?? '',
    routeId: customer?.routeId ?? '',
    deliverySequence:
      customer?.deliverySequence !== null &&
      customer?.deliverySequence !== undefined
        ? String(customer.deliverySequence)
        : '',
    preferredShift: (customer?.preferredShift ?? 'MORNING') as DeliveryShift,
    deliveryInstructions: customer?.deliveryInstructions ?? '',
    customerSince: customer?.customerSince ?? getTodayIstIsoDate(),
    openingBalanceType: (customer?.openingBalanceType ??
      'NONE') as OpeningBalanceType,
    openingBalanceRupees:
      customer && customer.openingBalancePaise > 0
        ? String(customer.openingBalancePaise / 100)
        : '',
    openingBalanceAsOfDate:
      customer?.openingBalanceAsOfDate ?? getTodayIstIsoDate(),
    openingBalanceNotes: customer?.openingBalanceNotes ?? '',
    notes: customer?.notes ?? '',
  };
}

export function CustomerFormModal(props: CustomerFormModalProps) {
  if (!props.customer) {
    return (
      <UnifiedCustomerOnboardingForm
        usage={props.usage}
        employees={props.employees}
        routes={props.routes}
        defaultCity={props.defaultCity}
        defaultState={props.defaultState}
        onClose={props.onClose}
        onSaved={props.onSaved}
        onRequestReactivate={props.onRequestReactivate}
      />
    );
  }
  return <CustomerEditFormModal {...props} />;
}

function CustomerEditFormModal({
  customer,
  usage,
  employees,
  routes,
  defaultCity,
  defaultState,
  onClose,
  onSaved,
  onRequestReactivate,
}: CustomerFormModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const isEdit = Boolean(customer);
  const queryClient = useQueryClient();

  const [form, setForm] = useState(() =>
    buildInitialState(customer, defaultCity, defaultState)
  );
  const [allowSharedMobile, setAllowSharedMobile] = useState(false);
  const [showOptionalContact, setShowOptionalContact] = useState(isEdit);
  const [showAssignmentSection, setShowAssignmentSection] = useState(isEdit);
  const [showBalanceSection, setShowBalanceSection] = useState(
    Boolean(customer && customer.openingBalanceType !== 'NONE')
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [duplicateResult, setDuplicateResult] = useState<{
    activeMatches: DuplicateMatchItem[];
    inactiveMatches: DuplicateMatchItem[];
  }>({ activeMatches: [], inactiveMatches: [] });

  const activeEmployees = employees.filter((e) => e.status === 'ACTIVE');
  const activeRoutes = routes.filter((r) => r.status === 'ACTIVE');

  // Debounced duplicate check on mobile/whatsapp/name+address
  useEffect(() => {
    if (isEdit) return;
    const normMobile = normalizeIndianDigits(form.mobile);
    const normWa = form.sameAsMobile
      ? null
      : normalizeIndianDigits(form.whatsappNumber);
    const hasNameAndAddr =
      form.fullName.trim().length >= 2 && form.addressLine1.trim().length >= 3;

    if (!normMobile && !normWa && !hasNameAndAddr) {
      setDuplicateResult({ activeMatches: [], inactiveMatches: [] });
      return;
    }

    const timer = window.setTimeout(() => {
      void customerApi
        .checkDuplicate({
          mobile: normMobile ?? undefined,
          whatsappNumber: normWa ?? undefined,
          fullName: hasNameAndAddr ? form.fullName.trim() : undefined,
          addressLine1: hasNameAndAddr ? form.addressLine1.trim() : undefined,
        })
        .then((res) => {
          setDuplicateResult({
            activeMatches: res.activeMatches,
            inactiveMatches: res.inactiveMatches,
          });
        })
        .catch(() => {
          // Non-blocking check; backend enforces safely on save
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    isEdit,
    form.mobile,
    form.sameAsMobile,
    form.whatsappNumber,
    form.fullName,
    form.addressLine1,
  ]);

  const mutation = useMutation({
    mutationFn: async (vars: { addAnother: boolean }) => {
      const openingBalancePaise =
        form.openingBalanceType === 'NONE'
          ? 0
          : Math.round(Number(form.openingBalanceRupees || 0) * 100);

      if (
        form.openingBalanceType !== 'NONE' &&
        (!Number.isFinite(openingBalancePaise) || openingBalancePaise <= 0)
      ) {
        throw new Error(
          t('shop:customers.form.validation.invalidOpeningBalance')
        );
      }

      const seqNum = form.deliverySequence.trim()
        ? Number.parseInt(form.deliverySequence.trim(), 10)
        : null;
      if (seqNum !== null && (!Number.isInteger(seqNum) || seqNum < 1)) {
        throw new Error(t('shop:customers.form.validation.invalidSequence'));
      }

      const basePayload = {
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        whatsappNumber: form.sameAsMobile
          ? form.mobile.trim()
          : form.whatsappNumber.trim() || null,
        alternateMobile: form.alternateMobile.trim() || null,
        email: form.email.trim() || null,
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || null,
        flatNumber: form.flatNumber.trim() || null,
        buildingName: form.buildingName.trim() || null,
        locality: form.locality.trim() || null,
        landmark: form.landmark.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        postalCode: form.postalCode.trim() || null,
        assignedEmployeeId: form.assignedEmployeeId || null,
        routeId: form.routeId || null,
        deliverySequence: seqNum,
        preferredShift: form.preferredShift,
        deliveryInstructions: form.deliveryInstructions.trim() || null,
        customerSince: form.customerSince || undefined,
        notes: form.notes.trim() || null,
      };

      const openingBalanceFields = customer?.openingBalanceConsumed
        ? {}
        : {
            openingBalanceType: form.openingBalanceType,
            openingBalancePaise,
            openingBalanceAsOfDate:
              form.openingBalanceType === 'NONE'
                ? null
                : form.openingBalanceAsOfDate || getTodayIstIsoDate(),
            openingBalanceNotes: form.openingBalanceNotes.trim() || null,
          };

      if (isEdit && customer) {
        const updated = await customerApi.update(customer._id, {
          ...basePayload,
          ...openingBalanceFields,
        });
        return { customer: updated, addAnother: false };
      }

      const created = await customerApi.create({
        ...basePayload,
        ...openingBalanceFields,
        allowSharedMobile,
      });
      return { customer: created, addAnother: vars.addAnother };
    },
    onSuccess: async ({ customer: saved, addAnother }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-detail', saved._id] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-opening-balance-history', saved._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-assignment-history', saved._id],
        }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
      ]);
      onSaved?.(saved);

      if (addAnother) {
        setForm(buildInitialState(null, defaultCity, defaultState));
        setAllowSharedMobile(false);
        setDuplicateResult({ activeMatches: [], inactiveMatches: [] });
        setFormError(null);
        setSuccessBanner(
          t('shop:customers.form.savedAddAnotherSuccess', {
            name: saved.fullName,
            code: saved.customerCode,
          })
        );
      } else {
        onClose();
      }
    },
    onError: (err) => {
      setSuccessBanner(null);
      if (err instanceof ApiClientError) {
        setFormError(err.message);
        const details = err.details as
          | {
              activeMatches?: DuplicateMatchItem[];
              inactiveMatches?: DuplicateMatchItem[];
            }
          | undefined;
        if (details?.activeMatches || details?.inactiveMatches) {
          setDuplicateResult({
            activeMatches: details.activeMatches ?? [],
            inactiveMatches: details.inactiveMatches ?? [],
          });
        }
      } else if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError(t('shop:customers.form.validation.saveError'));
      }
    },
  });

  const handleSubmit = (e: FormEvent, addAnother = false) => {
    e.preventDefault();
    setFormError(null);
    setSuccessBanner(null);

    if (form.fullName.trim().length < 2) {
      setFormError(t('shop:customers.form.validation.nameTooShort'));
      return;
    }
    if (!normalizeIndianDigits(form.mobile)) {
      setFormError(t('shop:customers.form.validation.invalidMobile'));
      return;
    }
    if (
      !form.sameAsMobile &&
      form.whatsappNumber.trim() &&
      !normalizeIndianDigits(form.whatsappNumber)
    ) {
      setFormError(t('shop:customers.form.validation.invalidWhatsapp'));
      return;
    }
    if (form.addressLine1.trim().length < 2) {
      setFormError(t('shop:customers.form.validation.addressRequired'));
      return;
    }

    mutation.mutate({ addAnother });
  };

  const hasDuplicateWarning =
    !isEdit &&
    (duplicateResult.activeMatches.length > 0 ||
      duplicateResult.inactiveMatches.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-form-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="customer-form-title"
                className="text-base font-semibold text-slate-900"
              >
                {isEdit
                  ? t('shop:customers.form.editTitle', {
                      code: customer?.customerCode ?? '',
                    })
                  : t('shop:customers.form.addTitle')}
              </h2>
              {!isEdit && usage && (
                <p className="text-xs text-slate-500 tabular-nums">
                  {t('shop:customers.form.slotsAvailable', {
                    remaining: usage.remainingCustomerSlots,
                    limit: usage.customerLimit,
                  })}
                </p>
              )}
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

        <form onSubmit={(e) => handleSubmit(e, false)} className="p-5 space-y-5">
          {successBanner && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              {successBanner}
            </div>
          )}

          {!isEdit && usage && usage.remainingCustomerSlots === 0 && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 flex items-start gap-2.5"
              role="alert"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {t('shop:customers.form.limitReachedTitle')}
                </p>
                <p className="mt-0.5">
                  {t('shop:customers.form.limitReachedBody', {
                    limit: usage.customerLimit,
                  })}
                </p>
              </div>
            </div>
          )}

          {formError && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              role="alert"
            >
              {formError}
            </div>
          )}

          {/* Required Core Fields */}
          <section className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t('shop:customers.form.essentialDetails')}
            </h3>

            <div>
              <label
                htmlFor="cust-fullName"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t('shop:customers.form.customerNameLabel')}
              </label>
              <input
                id="cust-fullName"
                type="text"
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, fullName: e.target.value }))
                }
                placeholder={t('shop:customers.form.customerNamePlaceholder')}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cust-mobile"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t('shop:customers.form.mobileLabel')}
                </label>
                <input
                  id="cust-mobile"
                  type="tel"
                  inputMode="tel"
                  required
                  value={form.mobile}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, mobile: e.target.value }))
                  }
                  placeholder={t('shop:customers.form.mobilePlaceholder')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sameAsMobile}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        sameAsMobile: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>{t('shop:customers.form.sameAsMobile')}</span>
                </label>
              </div>
            </div>

            {!form.sameAsMobile && (
              <div>
                <label
                  htmlFor="cust-whatsapp"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t('shop:customers.form.whatsappLabel')}
                </label>
                <input
                  id="cust-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                  }
                  placeholder={t('shop:customers.form.whatsappPlaceholder')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="cust-address"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t('shop:customers.form.addressLabel')}
              </label>
              <textarea
                id="cust-address"
                rows={2}
                required
                value={form.addressLine1}
                onChange={(e) =>
                  setForm((f) => ({ ...f, addressLine1: e.target.value }))
                }
                placeholder={t('shop:customers.form.addressPlaceholder')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
          </section>

          {/* Duplicate / Inactive Match Warning */}
          {hasDuplicateWarning && (
            <section
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-xs text-amber-950"
              role="alert"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                <div className="space-y-1.5 flex-1">
                  {duplicateResult.inactiveMatches.length > 0 && (
                    <div>
                      <p className="font-semibold">
                        {t('shop:customers.form.inactiveDuplicateTitle')}
                      </p>
                      <p className="text-amber-900">
                        {t('shop:customers.form.inactiveDuplicateHint')}
                      </p>
                      <ul className="mt-1.5 space-y-1.5">
                        {duplicateResult.inactiveMatches.map((m) => (
                          <li
                            key={m._id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2 border border-amber-200"
                          >
                            <span>
                              <span className="font-mono font-semibold">
                                {m.customerCode}
                              </span>{' '}
                              · {m.fullName} · {formatMobileDisplay(m.mobile)}
                            </span>
                            {onRequestReactivate && (
                              <button
                                type="button"
                                onClick={() => onRequestReactivate(m._id)}
                                className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                              >
                                {t('shop:customers.form.reactivateInstead')}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {duplicateResult.activeMatches.length > 0 && (
                    <div>
                      <p className="font-semibold">
                        {t('shop:customers.form.activeDuplicateTitle')}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {duplicateResult.activeMatches.map((m) => (
                          <li key={m._id}>
                            <span className="font-mono font-semibold">
                              {m.customerCode}
                            </span>{' '}
                            · {m.fullName} ({m.status}) ·{' '}
                            {formatMobileDisplay(m.mobile)} — {m.addressLine1}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <label className="flex items-start gap-2 pt-1.5 font-medium text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowSharedMobile}
                      onChange={(e) => setAllowSharedMobile(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-700"
                    />
                    <span>{t('shop:customers.form.allowSharedMobile')}</span>
                  </label>
                </div>
              </div>
            </section>
          )}

          {/* Collapsible Optional Address & Contact */}
          <section className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setShowOptionalContact((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              <span>{t('shop:customers.form.optionalContactToggle')}</span>
              {showOptionalContact ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {showOptionalContact && (
              <div className="border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.flatLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.flatNumber}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, flatNumber: e.target.value }))
                    }
                    placeholder={t('shop:customers.form.flatPlaceholder')}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.buildingLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.buildingName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, buildingName: e.target.value }))
                    }
                    placeholder={t('shop:customers.form.buildingPlaceholder')}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.localityLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.locality}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, locality: e.target.value }))
                    }
                    placeholder={t('shop:customers.form.localityPlaceholder')}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.landmarkLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.landmark}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, landmark: e.target.value }))
                    }
                    placeholder={t('shop:customers.form.landmarkPlaceholder')}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.addressLine2Label')}
                  </label>
                  <input
                    type="text"
                    value={form.addressLine2}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, addressLine2: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.cityLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, city: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.stateLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, state: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.postalCodeLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, postalCode: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.alternateMobileLabel')}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={form.alternateMobile}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        alternateMobile: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.emailLabel')}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Collapsible Delivery Route & Staff Assignment */}
          <section className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setShowAssignmentSection((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              <span>{t('shop:customers.form.assignmentToggle')}</span>
              {showAssignmentSection ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {showAssignmentSection && (
              <div className="border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.preferredShiftLabel')}
                  </label>
                  <select
                    value={form.preferredShift}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        preferredShift: e.target.value as DeliveryShift,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="MORNING">
                      {t('shop:customers.shifts.MORNING')}
                    </option>
                    <option value="EVENING">
                      {t('shop:customers.shifts.EVENING')}
                    </option>
                    <option value="BOTH">
                      {t('shop:customers.shifts.BOTH')}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.customerSinceLabel')}
                  </label>
                  <input
                    type="date"
                    value={form.customerSince}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, customerSince: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.assignedEmployeeLabel')}
                  </label>
                  <select
                    value={form.assignedEmployeeId}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        assignedEmployeeId: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">
                      {t('shop:customers.form.unassignedOption')}
                    </option>
                    {activeEmployees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.employeeCode} · {emp.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.deliveryRouteLabel')}
                  </label>
                  <select
                    value={form.routeId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, routeId: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">
                      {t('shop:customers.form.noRouteOption')}
                    </option>
                    {activeRoutes.map((route) => (
                      <option key={route._id} value={route._id}>
                        {route.routeCode} · {route.routeName} ({route.locality})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.stopSequenceLabel')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.deliverySequence}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        deliverySequence: e.target.value,
                      }))
                    }
                    placeholder={t('shop:customers.form.stopSequencePlaceholder')}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.deliveryInstructionsLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.deliveryInstructions}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        deliveryInstructions: e.target.value,
                      }))
                    }
                    placeholder={t(
                      'shop:customers.form.deliveryInstructionsPlaceholder'
                    )}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:customers.form.internalNotesLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Collapsible Opening Balance Migration */}
          <section className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setShowBalanceSection((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              <span>{t('shop:customers.form.openingBalanceToggle')}</span>
              {showBalanceSection ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {showBalanceSection && (
              <div className="border-t border-slate-200 p-4 space-y-3.5">
                {customer?.openingBalanceConsumed ? (
                  <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <Lock className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
                    <p>{t('shop:customers.form.openingBalanceLocked')}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.balanceTypeLabel')}
                      </label>
                      <select
                        value={form.openingBalanceType}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            openingBalanceType: e.target
                              .value as OpeningBalanceType,
                            openingBalanceRupees:
                              e.target.value === 'NONE'
                                ? ''
                                : f.openingBalanceRupees,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="NONE">
                          {t('shop:customers.form.balanceNoneOption')}
                        </option>
                        <option value="DUE">
                          {t('shop:customers.form.balanceDueOption')}
                        </option>
                        <option value="ADVANCE">
                          {t('shop:customers.form.balanceAdvanceOption')}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.amountInrLabel')}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={form.openingBalanceType === 'NONE'}
                        value={form.openingBalanceRupees}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            openingBalanceRupees: e.target.value,
                          }))
                        }
                        placeholder="0.00"
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.asOfDateLabel')}
                      </label>
                      <input
                        type="date"
                        disabled={form.openingBalanceType === 'NONE'}
                        value={form.openingBalanceAsOfDate}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            openingBalanceAsOfDate: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.balanceNotesLabel')}
                      </label>
                      <input
                        type="text"
                        disabled={form.openingBalanceType === 'NONE'}
                        value={form.openingBalanceNotes}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            openingBalanceNotes: e.target.value,
                          }))
                        }
                        placeholder={t(
                          'shop:customers.form.balanceNotesPlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={(e) => handleSubmit(e, true)}
                className="min-h-[44px] rounded-xl border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {mutation.isPending
                  ? t('common:actions.saving')
                  : t('shop:customers.form.saveAndAddAnother')}
              </button>
            )}
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {mutation.isPending
                ? t('common:actions.saving')
                : isEdit
                ? t('shop:customers.form.saveChanges')
                : t('shop:customers.form.saveCustomer')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
