import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarOff,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileSpreadsheet,
  Lock,
  MapPin,
  Paintbrush,
  Plus,
  Repeat,
  RotateCcw,
  ShoppingBag,
  SkipForward,
  Sparkles,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { productApi } from '../../services/productApi';
import { routeApi } from '../../services/routeApi';
import { shopApi } from '../../services/shopApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  DeliveryShift,
  EmployeePermissions,
  OnboardingStepKey,
  OnboardingStepStatus,
} from '../../types/api';
import {
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
  formatPricingUnitLabel,
  getTodayIstIsoDate,
} from '../../utils/formatters';
import { getDefaultPermissionsForEntitledModules } from '../../utils/employeePermissions';
import { CustomerCsvImportModal } from './CustomerCsvImportModal';
import { CustomerFormModal } from './CustomerFormModal';
import { DocumentBrandingSection } from './DocumentBrandingSection';
import { ProductFormModal } from './ProductFormModal';
import { SubscriptionFormModal } from './SubscriptionFormModal';

function getStepIcon(key: OnboardingStepKey) {
  switch (key) {
    case 'SHOP_PROFILE':
      return Store;
    case 'SUBSCRIPTION_REVIEW':
      return CreditCard;
    case 'MILK_PRODUCTS':
      return ShoppingBag;
    case 'TEAM_AND_ROUTES':
      return UserCheck;
    case 'CUSTOMERS':
      return Users;
    case 'MILK_SUBSCRIPTIONS':
      return Repeat;
    case 'BRANDING_AND_LAUNCH':
      return Sparkles;
  }
}

export function ShopOnboardingWizardPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { subscriptionState, refreshSession } = useAuth();
  const isReadOnly = Boolean(subscriptionState?.isReadOnly);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  function stepStatusLabel(status: OnboardingStepStatus): string {
    return t(`shop:onboarding.wizard.stepStatus.${status}`);
  }

  function shiftLabel(shift: string): string {
    if (shift === 'MORNING') return t('shop:onboarding.wizard.step4.shiftMorning');
    if (shift === 'EVENING') return t('shop:onboarding.wizard.step4.shiftEvening');
    if (shift === 'BOTH') return t('shop:onboarding.wizard.step4.shiftBoth');
    return shift;
  }

  const onboardingQuery = useQuery({
    queryKey: ['shop-onboarding'],
    queryFn: () => shopApi.getOnboarding(),
  });

  const profileQuery = useQuery({
    queryKey: ['shop-profile'],
    queryFn: () => shopApi.getProfile(),
  });

  const productsQuery = useQuery({
    queryKey: ['products', 'onboarding-wizard'],
    queryFn: () => productApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'onboarding-wizard'],
    queryFn: () => shopEmployeeApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ACTIVE'],
    queryFn: () => routeApi.list('ACTIVE'),
  });

  const onboarding = onboardingQuery.data;
  const stepParam = Number(searchParams.get('step'));
  const [activeStep, setActiveStep] = useState<number>(1);
  const [initializedStep, setInitializedStep] = useState(false);

  // Step 1 Profile Draft (preserved on error)
  const [profileDraft, setProfileDraft] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    whatsappNumber: '',
    address: '',
    locality: '',
    city: '',
    state: '',
    postalCode: '',
    businessOpeningTime: '05:30',
    businessClosingTime: '21:00',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: true,
    morningDeliveryStartTime: '06:00',
    eveningDeliveryStartTime: '17:00',
  });
  const [profileHydrated, setProfileHydrated] = useState(false);

  // Step 4 Quick Route & Employee inline forms
  const [routeForm, setRouteForm] = useState({
    routeName: '',
    locality: '',
  });
  const [employeeForm, setEmployeeForm] = useState({
    fullName: '',
    mobile: '',
    preferredShift: 'MORNING' as DeliveryShift,
  });
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    mobile: string;
    employeeCode: string;
    temporaryPassword: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Modals reused cleanly inside wizard
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [subscriptionCustomerId, setSubscriptionCustomerId] = useState('');
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [showBrandingEditor, setShowBrandingEditor] = useState(false);

  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (
      Number.isInteger(stepParam) &&
      stepParam >= 1 &&
      stepParam <= 7
    ) {
      setActiveStep(stepParam);
      setInitializedStep(true);
      return;
    }
    if (onboarding && !initializedStep) {
      setActiveStep(
        onboarding.nextIncompleteStep ?? onboarding.currentStep ?? 1
      );
      setInitializedStep(true);
    }
  }, [onboarding, stepParam, initializedStep]);

  useEffect(() => {
    if (profileQuery.data?.shop && !profileHydrated) {
      const s = profileQuery.data.shop;
      setProfileDraft({
        shopName: s.shopName ?? '',
        ownerName: s.ownerName ?? '',
        mobile: s.mobile ?? '',
        whatsappNumber: s.whatsappNumber ?? '',
        address: s.address ?? '',
        locality: s.locality ?? '',
        city: s.city ?? '',
        state: s.state ?? '',
        postalCode: s.postalCode ?? '',
        businessOpeningTime: s.businessOpeningTime ?? '05:30',
        businessClosingTime: s.businessClosingTime ?? '21:00',
        morningDeliveryEnabled: s.morningDeliveryEnabled ?? true,
        eveningDeliveryEnabled: s.eveningDeliveryEnabled ?? true,
        morningDeliveryStartTime: s.morningDeliveryStartTime ?? '06:00',
        eveningDeliveryStartTime: s.eveningDeliveryStartTime ?? '17:00',
      });
      setProfileHydrated(true);
    }
  }, [profileQuery.data?.shop, profileHydrated]);

  useEffect(() => {
    if (
      onboarding?.recentCustomers &&
      onboarding.recentCustomers.length > 0 &&
      !subscriptionCustomerId
    ) {
      setSubscriptionCustomerId(onboarding.recentCustomers[0]._id);
    }
  }, [onboarding?.recentCustomers, subscriptionCustomerId]);

  async function invalidateAllOnboardingQueries() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-onboarding'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-profile'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
      queryClient.invalidateQueries({ queryKey: ['customers'] }),
    ]);
  }

  function goToStep(stepNumber: number) {
    const clamped = Math.max(1, Math.min(7, stepNumber));
    setActiveStep(clamped);
    setBanner(null);
    setSearchParams({ step: String(clamped) }, { replace: true });
  }

  const updateOnboardingMutation = useMutation({
    mutationFn: (payload: Parameters<typeof shopApi.updateOnboarding>[0]) =>
      shopApi.updateOnboarding(payload),
    onSuccess: async () => {
      await invalidateAllOnboardingQueries();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:onboarding.wizard.saveProgressError'),
      });
    },
  });

  const confirmProfileMutation = useMutation({
    mutationFn: async () => {
      if (!isReadOnly) {
        await shopApi.updateProfile({
          shopName: profileDraft.shopName.trim(),
          ownerName: profileDraft.ownerName.trim(),
          mobile: profileDraft.mobile.trim(),
          whatsappNumber: profileDraft.whatsappNumber.trim() || null,
          address: profileDraft.address.trim(),
          locality: profileDraft.locality.trim() || null,
          city: profileDraft.city.trim(),
          state: profileDraft.state.trim(),
          postalCode: profileDraft.postalCode.trim(),
          businessOpeningTime: profileDraft.businessOpeningTime.trim() || null,
          businessClosingTime: profileDraft.businessClosingTime.trim() || null,
          morningDeliveryEnabled: profileDraft.morningDeliveryEnabled,
          eveningDeliveryEnabled: profileDraft.eveningDeliveryEnabled,
          morningDeliveryStartTime:
            profileDraft.morningDeliveryStartTime.trim() || null,
          eveningDeliveryStartTime:
            profileDraft.eveningDeliveryStartTime.trim() || null,
        });
      }
      return shopApi.updateOnboarding({
        confirmProfile: true,
        currentStep: 2,
      });
    },
    onSuccess: async () => {
      await invalidateAllOnboardingQueries();
      void refreshSession();
      goToStep(2);
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:onboarding.wizard.saveProfileError'),
      });
    },
  });

  const quickRouteMutation = useMutation({
    mutationFn: async () => {
      const normalizedName = routeForm.routeName.trim().toLowerCase();
      const duplicate = (routesQuery.data ?? []).some(
        (r) => r.routeName.trim().toLowerCase() === normalizedName
      );
      if (duplicate) {
        throw new ApiClientError(
          409,
          'DUPLICATE_ROUTE_NAME',
          t('shop:onboarding.wizard.duplicateRouteError', {
            name: routeForm.routeName.trim(),
          })
        );
      }
      return routeApi.create({
        routeName: routeForm.routeName.trim(),
        locality: routeForm.locality.trim(),
      });
    },
    onSuccess: async () => {
      setRouteForm({ routeName: '', locality: '' });
      setBanner({
        type: 'success',
        message: t('shop:onboarding.wizard.routeCreatedSuccess'),
      });
      await invalidateAllOnboardingQueries();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:onboarding.wizard.routeCreateError'),
      });
    },
  });

  const quickEmployeeMutation = useMutation({
    mutationFn: () =>
      shopEmployeeApi.create({
        fullName: employeeForm.fullName.trim(),
        mobile: employeeForm.mobile.trim(),
        joiningDate: getTodayIstIsoDate(),
        preferredShift: employeeForm.preferredShift,
        generateTempPassword: true,
        permissions: getDefaultPermissionsForEntitledModules(
          onboarding?.moduleEntitlements
        ),
      }),
    onSuccess: async (res) => {
      setEmployeeForm({ fullName: '', mobile: '', preferredShift: 'MORNING' });
      setCreatedCredentials(
        res.temporaryPassword
          ? {
              name: res.employee.fullName,
              mobile: res.employee.mobile,
              employeeCode: res.employee.employeeCode,
              temporaryPassword: res.temporaryPassword,
            }
          : null
      );
      setCopiedCreds(false);
      setBanner({
        type: 'success',
        message: t('shop:onboarding.wizard.employeeAddedSuccess', {
          name: res.employee.fullName,
        }),
      });
      await invalidateAllOnboardingQueries();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:onboarding.wizard.employeeAddError'),
      });
    },
  });

  const launchMutation = useMutation({
    mutationFn: () => shopApi.updateOnboarding({ completeOnboarding: true }),
    onSuccess: async () => {
      await invalidateAllOnboardingQueries();
      navigate('/shop', { replace: true });
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('shop:onboarding.wizard.launchError'),
      });
    },
  });

  async function handleSaveAndExit() {
    setBanner(null);
    if (!isReadOnly) {
      try {
        await updateOnboardingMutation.mutateAsync({ currentStep: activeStep });
      } catch {
        // Error banner already shown
        return;
      }
    }
    navigate('/shop');
  }

  async function handleSkipStep(key: OnboardingStepKey, nextStepNum: number) {
    setBanner(null);
    try {
      await updateOnboardingMutation.mutateAsync({
        skipStep: key,
        currentStep: Math.min(7, nextStepNum),
      });
      goToStep(Math.min(7, nextStepNum));
    } catch {
      // Handled in mutation
    }
  }

  function handleProfileSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (confirmProfileMutation.isPending) return;
    setBanner(null);
    if (
      !profileDraft.shopName.trim() ||
      !profileDraft.ownerName.trim() ||
      !profileDraft.mobile.trim() ||
      !profileDraft.address.trim() ||
      !profileDraft.city.trim() ||
      !profileDraft.state.trim() ||
      !profileDraft.postalCode.trim()
    ) {
      setBanner({
        type: 'error',
        message: t('shop:onboarding.wizard.missingProfileRequired'),
      });
      return;
    }
    confirmProfileMutation.mutate();
  }

  function handleQuickRouteSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (quickRouteMutation.isPending || isReadOnly) return;
    setBanner(null);
    if (!routeForm.routeName.trim() || !routeForm.locality.trim()) {
      setBanner({
        type: 'error',
        message: t('shop:onboarding.wizard.missingRouteFields'),
      });
      return;
    }
    quickRouteMutation.mutate();
  }

  function handleQuickEmployeeSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (quickEmployeeMutation.isPending || isReadOnly) return;
    setBanner(null);
    if (!employeeForm.fullName.trim() || !employeeForm.mobile.trim()) {
      setBanner({
        type: 'error',
        message: t('shop:onboarding.wizard.missingEmployeeFields'),
      });
      return;
    }
    quickEmployeeMutation.mutate();
  }

  const canUseDeliveryModule =
    onboarding?.moduleEntitlements?.canUseHomeDelivery ?? true;
  const canUsePickupModule =
    onboarding?.moduleEntitlements?.canUseStorePickup ?? false;
  const canUseSubscriptionsModule = canUseDeliveryModule || canUsePickupModule;

  const currentStepInfo = onboarding?.steps.find(
    (s) => s.stepNumber === activeStep
  );
  const selectedSubCustomer =
    onboarding?.recentCustomers.find((c) => c._id === subscriptionCustomerId) ??
    null;

  return (
    <AppShell title={t('shop:onboarding.wizard.pageTitle')}>
      <div className="max-w-5xl mx-auto space-y-5">
        {(onboardingQuery.isLoading || profileQuery.isLoading) && (
          <LoadingState label={t('shop:onboarding.wizard.loadingLabel')} />
        )}

        {onboardingQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
            <span>
              {onboardingQuery.error instanceof Error
                ? onboardingQuery.error.message
                : t('shop:onboarding.wizard.loadError')}
            </span>
            <button
              type="button"
              onClick={() => void onboardingQuery.refetch()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-900 hover:bg-red-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common:actions.retry')}</span>
            </button>
          </div>
        )}

        {onboarding && (
          <>
            {/* Top Progress Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    {t('shop:onboarding.wizard.progressLine', {
                      code: onboarding.shopCode,
                      step: activeStep,
                      total: onboarding.totalStepsCount,
                      percent: onboarding.progressPercent,
                    })}
                  </p>
                  <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                    {t('shop:onboarding.wizard.heading', {
                      shopName: onboarding.shopName,
                    })}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('shop:onboarding.wizard.subtitle')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveAndExit}
                  disabled={updateOnboardingMutation.isPending}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t('shop:onboarding.wizard.saveAndResumeLater')}</span>
                </button>
              </div>

              {/* Overall progress bar */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all"
                  style={{ width: `${onboarding.progressPercent}%` }}
                />
              </div>

              {/* Step Switcher (Horizontal scrollable on mobile, clean grid on desktop) */}
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible">
                {onboarding.steps.map((step) => {
                  const Icon = getStepIcon(step.key);
                  const isCurrent = step.stepNumber === activeStep;
                  const isDone = step.status === 'COMPLETED';
                  const isSkipped = step.status === 'SKIPPED';
                  return (
                    <button
                      key={step.key}
                      type="button"
                      onClick={() => goToStep(step.stepNumber)}
                      className={`min-h-[56px] min-w-[132px] lg:min-w-0 shrink-0 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700'
                          : isDone
                          ? 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                          {step.stepNumber}/7
                        </span>
                        {isDone ? (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-700 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isCurrent ? 'text-teal-700' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-slate-900">
                        {t(
                          `shop:onboarding.wizard.shortTabs.${step.stepNumber}` as never
                        )}
                      </p>
                      <p
                        className={`text-[10px] font-medium ${
                          isDone
                            ? 'text-emerald-700'
                            : isSkipped
                            ? 'text-slate-500'
                            : 'text-slate-500'
                        }`}
                      >
                        {stepStatusLabel(step.status)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {isReadOnly && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5">
                <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {t('shop:onboarding.wizard.readOnlyBanner', {
                    status: subscriptionState?.effectiveStatus ?? '',
                  })}
                </span>
              </div>
            )}

            {banner && (
              <div
                role="alert"
                className={`rounded-2xl border p-4 text-sm flex items-start gap-2.5 ${
                  banner.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {banner.type === 'success' ? (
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
                <span>{banner.message}</span>
              </div>
            )}

            {/* Active Step Body */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              {currentStepInfo && (
                <div className="border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                      <span className="font-mono tabular-nums">
                        {t('shop:onboarding.wizard.stepMetaLine', {
                          step: currentStepInfo.stepNumber,
                        })}
                      </span>
                      <span>·</span>
                      <span>
                        {currentStepInfo.required
                          ? t('shop:onboarding.wizard.coreStep')
                          : t('shop:onboarding.wizard.optionalStep')}
                      </span>
                      <span>·</span>
                      <span>{stepStatusLabel(currentStepInfo.status)}</span>
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      {t(
                        `shop:onboarding.wizard.stepTitles.${currentStepInfo.key}`,
                        { defaultValue: currentStepInfo.title }
                      )}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {currentStepInfo.description}
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 1: SHOP PROFILE & SHIFTS */}
              {activeStep === 1 && (
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.shopName')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.shopName}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            shopName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.ownerName')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.ownerName}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            ownerName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.contactMobile')}
                      </label>
                      <input
                        type="tel"
                        disabled={isReadOnly}
                        value={profileDraft.mobile}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            mobile: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.whatsappNumber')}
                      </label>
                      <input
                        type="tel"
                        disabled={isReadOnly}
                        value={profileDraft.whatsappNumber}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        placeholder={t('shop:onboarding.wizard.step1.whatsappPlaceholder')}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.streetAddress')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.address}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            address: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.locality')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.locality}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            locality: e.target.value,
                          }))
                        }
                        placeholder={t('shop:onboarding.wizard.step1.localityPlaceholder')}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.city')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.city}
                        onChange={(e) =>
                          setProfileDraft((p) => ({ ...p, city: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.state')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.state}
                        onChange={(e) =>
                          setProfileDraft((p) => ({ ...p, state: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('shop:onboarding.wizard.step1.pinCode')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.postalCode}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            postalCode: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="text-sm font-semibold text-slate-800">
                          {t('shop:onboarding.wizard.step1.morningShift')}
                        </span>
                        <input
                          type="checkbox"
                          disabled={isReadOnly}
                          checked={profileDraft.morningDeliveryEnabled}
                          onChange={(e) =>
                            setProfileDraft((p) => ({
                              ...p,
                              morningDeliveryEnabled: e.target.checked,
                            }))
                          }
                          className="h-5 w-5 accent-teal-700"
                        />
                      </label>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          {t('shop:onboarding.wizard.step1.morningStartTime')}
                        </label>
                        <input
                          type="time"
                          disabled={
                            isReadOnly || !profileDraft.morningDeliveryEnabled
                          }
                          value={profileDraft.morningDeliveryStartTime}
                          onChange={(e) =>
                            setProfileDraft((p) => ({
                              ...p,
                              morningDeliveryStartTime: e.target.value,
                            }))
                          }
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="text-sm font-semibold text-slate-800">
                          {t('shop:onboarding.wizard.step1.eveningShift')}
                        </span>
                        <input
                          type="checkbox"
                          disabled={isReadOnly}
                          checked={profileDraft.eveningDeliveryEnabled}
                          onChange={(e) =>
                            setProfileDraft((p) => ({
                              ...p,
                              eveningDeliveryEnabled: e.target.checked,
                            }))
                          }
                          className="h-5 w-5 accent-teal-700"
                        />
                      </label>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          {t('shop:onboarding.wizard.step1.eveningStartTime')}
                        </label>
                        <input
                          type="time"
                          disabled={
                            isReadOnly || !profileDraft.eveningDeliveryEnabled
                          }
                          value={profileDraft.eveningDeliveryStartTime}
                          onChange={(e) =>
                            setProfileDraft((p) => ({
                              ...p,
                              eveningDeliveryStartTime: e.target.value,
                            }))
                          }
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <Link
                      to="/shop/settings"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      {t('shop:onboarding.wizard.step1.openFullSettings')}
                    </Link>
                    <button
                      type="submit"
                      disabled={confirmProfileMutation.isPending}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      <span>
                        {confirmProfileMutation.isPending
                          ? t('common:actions.saving')
                          : t('shop:onboarding.wizard.step1.confirmAndContinue')}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: SUBSCRIPTION PLAN & TRIAL */}
              {activeStep === 2 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">
                        {t('shop:onboarding.wizard.step2.selectedPlan')}
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {onboarding.subscriptionSummary.planName}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-teal-700 font-semibold tabular-nums">
                        {formatPaiseToInr(
                          onboarding.subscriptionSummary.monthlyPricePaise
                        )}
                        {t('shop:onboarding.wizard.step2.perMonthAfterTrial')}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">
                        {t('shop:onboarding.wizard.step2.subscriptionStatus')}
                      </p>
                      <div className="mt-1">
                        <StatusText
                          status={onboarding.subscriptionSummary.effectiveStatus}
                        />
                      </div>
                      <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                        {t('shop:onboarding.wizard.step2.daysRemaining', {
                          days: onboarding.subscriptionSummary.daysRemaining,
                        })}
                        {onboarding.subscriptionSummary.activeEndDate
                          ? t('shop:onboarding.wizard.step2.endsSuffix', {
                              date: formatIstDate(
                                onboarding.subscriptionSummary.activeEndDate
                              ),
                            })
                          : ''}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">
                        {t('shop:onboarding.wizard.step2.planCapacity')}
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {t('shop:onboarding.wizard.step2.customersCount', {
                          count: onboarding.subscriptionSummary.customerLimit,
                        })}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                        {t('shop:onboarding.wizard.step2.employeesCount', {
                          count: onboarding.subscriptionSummary.employeeLimit,
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-950 space-y-1.5">
                    <p className="font-semibold">
                      {t('shop:onboarding.wizard.step2.upiNoteTitle')}
                    </p>
                    <p>
                      {t('shop:onboarding.wizard.step2.upiNoteBodyPrefix')}
                      <strong>
                        {t('shop:onboarding.wizard.step2.upiNoteBodyStrong')}
                      </strong>
                      {t('shop:onboarding.wizard.step2.upiNoteBodySuffix')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>{t('common:actions.back')}</span>
                      </button>
                      <Link
                        to="/shop/subscription"
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {t('shop:onboarding.wizard.step2.viewBillingBtn')}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() =>
                          void handleSkipStep('SUBSCRIPTION_REVIEW', 3)
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('shop:onboarding.wizard.step2.skipForNow')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => {
                          void updateOnboardingMutation
                            .mutateAsync({
                              markSubscriptionReviewed: true,
                              currentStep: 3,
                            })
                            .then(() => goToStep(3))
                            .catch(() => undefined);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                      >
                        <span>
                          {t('shop:onboarding.wizard.step2.acknowledgeContinue')}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: MILK PRODUCTS & RATES */}
              {activeStep === 3 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {onboarding.summary.productsWithRateCount > 0
                          ? t('shop:onboarding.wizard.step3.configuredCount', {
                              count: onboarding.summary.productsWithRateCount,
                            })
                          : t('shop:onboarding.wizard.step3.addAtLeastOne')}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {t('shop:onboarding.wizard.step3.examplesHint')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => setProductModalOpen(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {t('shop:onboarding.wizard.step3.addProductBtn')}
                          </span>
                        </button>
                      )}
                      <Link
                        to="/shop/products"
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {t('shop:onboarding.wizard.step3.fullCatalogBtn')}
                      </Link>
                    </div>
                  </div>

                  {onboarding.recentProducts.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="px-4 py-2.5">
                              {t('shop:onboarding.wizard.step3.colProduct')}
                            </th>
                            <th className="px-4 py-2.5">
                              {t('shop:onboarding.wizard.step3.colUnit')}
                            </th>
                            <th className="px-4 py-2.5 text-right">
                              {t('shop:onboarding.wizard.step3.colCurrentRate')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {onboarding.recentProducts.map((prod) => (
                            <tr key={prod._id}>
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {prod.name}{' '}
                                <span className="font-mono font-normal text-slate-500">
                                  ({prod.productCode})
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {prod.displayUnit}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                {prod.currentRatePaise !== null
                                  ? `${formatPaiseToInr(
                                      prod.currentRatePaise
                                    )} / ${formatPricingUnitLabel(
                                      prod.baseUnit as 'ML' | 'GRAM' | 'PIECE' | 'PACKET'
                                    )}`
                                  : t('shop:onboarding.wizard.step3.rateMissing')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {onboarding.summary.productsWithoutRateCount > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center justify-between gap-3">
                      <span>
                        {t(
                          'shop:onboarding.wizard.step3.productsWithoutRateWarning',
                          { count: onboarding.summary.productsWithoutRateCount }
                        )}
                      </span>
                      <Link
                        to="/shop/products"
                        className="font-semibold underline whitespace-nowrap"
                      >
                        {t('shop:onboarding.wizard.step3.setRateCardLink')}
                      </Link>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t('common:actions.back')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        onboarding.summary.productsWithRateCount === 0 ||
                        updateOnboardingMutation.isPending
                      }
                      onClick={() => {
                        void updateOnboardingMutation
                          .mutateAsync({ currentStep: 4 })
                          .then(() => goToStep(4))
                          .catch(() => undefined);
                      }}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                    >
                      <span>{t('shop:onboarding.wizard.step3.continueBtn')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: DELIVERY EMPLOYEES, ROUTES & OPTIONAL HOLIDAYS */}
              {activeStep === 4 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {/* Quick Add Delivery Employee */}
                    <form
                      onSubmit={handleQuickEmployeeSubmit}
                      className="rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {t(
                            'shop:onboarding.wizard.step4.quickAddEmployeeTitle',
                            {
                              active: onboarding.summary.activeEmployeesCount,
                              limit:
                                onboarding.subscriptionSummary.employeeLimit,
                            }
                          )}
                        </h4>
                        <Link
                          to="/shop/employees"
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {t('shop:onboarding.wizard.step4.manageStaffLink')}
                        </Link>
                      </div>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={employeeForm.fullName}
                        onChange={(e) =>
                          setEmployeeForm((f) => ({
                            ...f,
                            fullName: e.target.value,
                          }))
                        }
                        placeholder={t(
                          'shop:onboarding.wizard.step4.riderNamePlaceholder'
                        )}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="tel"
                          disabled={isReadOnly}
                          value={employeeForm.mobile}
                          onChange={(e) =>
                            setEmployeeForm((f) => ({
                              ...f,
                              mobile: e.target.value,
                            }))
                          }
                          placeholder={t(
                            'shop:onboarding.wizard.step4.riderMobilePlaceholder'
                          )}
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                        />
                        <select
                          disabled={isReadOnly}
                          value={employeeForm.preferredShift}
                          onChange={(e) =>
                            setEmployeeForm((f) => ({
                              ...f,
                              preferredShift: e.target.value as DeliveryShift,
                            }))
                          }
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm bg-white"
                        >
                          <option value="MORNING">
                            {t('shop:onboarding.wizard.step4.shiftMorning')}
                          </option>
                          <option value="EVENING">
                            {t('shop:onboarding.wizard.step4.shiftEvening')}
                          </option>
                          <option value="BOTH">
                            {t('shop:onboarding.wizard.step4.shiftBoth')}
                          </option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={
                          isReadOnly || quickEmployeeMutation.isPending
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {quickEmployeeMutation.isPending
                            ? t('shop:onboarding.wizard.step4.addingRider')
                            : t('shop:onboarding.wizard.step4.addRiderBtn')}
                        </span>
                      </button>

                      {createdCredentials && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-1.5">
                          <p className="font-semibold">
                            {t(
                              'shop:onboarding.wizard.step4.credentialsTitle',
                              { name: createdCredentials.name }
                            )}
                          </p>
                          <p className="font-mono tabular-nums">
                            {t(
                              'shop:onboarding.wizard.step4.credentialsMobileLabel'
                            )}{' '}
                            {formatMobileDisplay(createdCredentials.mobile)} ·{' '}
                            {t(
                              'shop:onboarding.wizard.step4.credentialsTempPasswordLabel'
                            )}{' '}
                            <strong>{createdCredentials.temporaryPassword}</strong>
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(
                                t(
                                  'shop:onboarding.wizard.step4.copyCredentialsText',
                                  {
                                    mobile: createdCredentials.mobile,
                                    password:
                                      createdCredentials.temporaryPassword,
                                  }
                                )
                              );
                              setCopiedCreds(true);
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-emerald-800 hover:underline cursor-pointer"
                          >
                            {copiedCreds ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {copiedCreds
                                ? t('shop:onboarding.wizard.step4.copiedBtn')
                                : t(
                                    'shop:onboarding.wizard.step4.copyCredentialsBtn'
                                  )}
                            </span>
                          </button>
                        </div>
                      )}
                    </form>

                    {/* Quick Add Delivery Route (or Non-Delivery Notice) */}
                    {canUseDeliveryModule ? (
                    <form
                      onSubmit={handleQuickRouteSubmit}
                      className="rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {t(
                            'shop:onboarding.wizard.step4.quickAddRouteTitle',
                            { count: onboarding.summary.activeRoutesCount }
                          )}
                        </h4>
                        <Link
                          to="/shop/routes"
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {t('shop:onboarding.wizard.step4.manageRoutesLink')}
                        </Link>
                      </div>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={routeForm.routeName}
                        onChange={(e) =>
                          setRouteForm((f) => ({
                            ...f,
                            routeName: e.target.value,
                          }))
                        }
                        placeholder={t(
                          'shop:onboarding.wizard.step4.routeNamePlaceholder'
                        )}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={routeForm.locality}
                        onChange={(e) =>
                          setRouteForm((f) => ({
                            ...f,
                            locality: e.target.value,
                          }))
                        }
                        placeholder={t(
                          'shop:onboarding.wizard.step4.routeLocalityPlaceholder'
                        )}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={isReadOnly || quickRouteMutation.isPending}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                      >
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {quickRouteMutation.isPending
                            ? t('common:actions.saving')
                            : t('shop:onboarding.wizard.step4.addRouteBtn')}
                        </span>
                      </button>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <CalendarOff className="h-3.5 w-3.5 text-slate-500" />
                          {t(
                            'shop:onboarding.wizard.step4.optionalHolidaysLabel',
                            { count: onboarding.summary.scheduledHolidaysCount }
                          )}
                        </span>
                        <Link
                          to="/shop/holidays"
                          className="font-semibold text-teal-700 hover:underline"
                        >
                          {t(
                            'shop:onboarding.wizard.step4.configureHolidaysLink'
                          )}
                        </Link>
                      </div>
                    </form>
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 flex flex-col justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">
                            {t('shop:onboarding.wizard.step4.routesNotRequiredTitle')}
                          </h4>
                          <p className="mt-1 text-xs text-slate-600">
                            {t('shop:onboarding.wizard.step4.routesNotRequiredBody')}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                          <span className="text-slate-600 flex items-center gap-1.5">
                            <CalendarOff className="h-3.5 w-3.5 text-slate-500" />
                            {t(
                              'shop:onboarding.wizard.step4.optionalHolidaysLabel',
                              { count: onboarding.summary.scheduledHolidaysCount }
                            )}
                          </span>
                          <Link
                            to="/shop/holidays"
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {t(
                              'shop:onboarding.wizard.step4.configureHolidaysLink'
                            )}
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Existing Team & Routes summary */}
                  {(onboarding.recentEmployees.length > 0 ||
                    onboarding.recentRoutes.length > 0) && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="font-semibold text-slate-800 mb-1.5">
                          {t(
                            'shop:onboarding.wizard.step4.configuredStaffTitle',
                            { count: onboarding.summary.activeEmployeesCount }
                          )}
                        </p>
                        {onboarding.recentEmployees.length === 0 ? (
                          <p className="text-slate-500">
                            {t('shop:onboarding.wizard.step4.noStaffYet')}
                          </p>
                        ) : (
                          <ul className="space-y-1 text-slate-700">
                            {onboarding.recentEmployees.map((emp) => (
                              <li key={emp._id}>
                                {emp.fullName} · {emp.employeeCode} (
                                {shiftLabel(emp.preferredShift)})
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="font-semibold text-slate-800 mb-1.5">
                          {t(
                            'shop:onboarding.wizard.step4.configuredRoutesTitle',
                            { count: onboarding.summary.activeRoutesCount }
                          )}
                        </p>
                        {onboarding.recentRoutes.length === 0 ? (
                          <p className="text-slate-500">
                            {t('shop:onboarding.wizard.step4.noRoutesYet')}
                          </p>
                        ) : (
                          <ul className="space-y-1 text-slate-700">
                            {onboarding.recentRoutes.map((route) => (
                              <li key={route._id}>
                                {route.routeName} · {route.locality}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t('common:actions.back')}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => void handleSkipStep('TEAM_AND_ROUTES', 5)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('shop:onboarding.wizard.step2.skipForNow')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => {
                          void updateOnboardingMutation
                            .mutateAsync({ currentStep: 5 })
                            .then(() => goToStep(5))
                            .catch(() => undefined);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        <span>
                          {t('shop:onboarding.wizard.step4.continueBtn')}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: ADD CUSTOMERS (MANUAL OR CSV IMPORT) */}
              {activeStep === 5 && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        {t(
                          'shop:onboarding.wizard.step5.customersRegisteredCount',
                          {
                            count:
                              onboarding.summary.activeOrPausedCustomersCount,
                            limit: onboarding.subscriptionSummary.customerLimit,
                          }
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {t('shop:onboarding.wizard.step5.subtitle')}
                      </p>
                    </div>
                    {!isReadOnly && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setCustomerModalOpen(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {t('shop:onboarding.wizard.step5.addCustomerBtn')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCsvImportOpen(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <FileSpreadsheet
                            className="h-4 w-4 text-teal-700"
                            aria-hidden="true"
                          />
                          <span>
                            {t('shop:onboarding.wizard.step5.importCsvBtn')}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {onboarding.recentCustomers.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="px-4 py-2.5">
                              {t('shop:onboarding.wizard.step5.colCustomer')}
                            </th>
                            <th className="px-4 py-2.5">
                              {t('shop:onboarding.wizard.step5.colMobile')}
                            </th>
                            <th className="px-4 py-2.5">
                              {t('shop:onboarding.wizard.step5.colShift')}
                            </th>
                            <th className="px-4 py-2.5 text-right">
                              {t(
                                'shop:onboarding.wizard.step5.colOpeningBalance'
                              )}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {onboarding.recentCustomers.map((cust) => (
                            <tr key={cust._id}>
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {cust.fullName}{' '}
                                <span className="font-mono font-normal text-slate-500">
                                  ({cust.customerCode})
                                </span>
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-600 tabular-nums">
                                {formatMobileDisplay(cust.mobile)}
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {shiftLabel(cust.preferredShift)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                                {cust.openingBalancePaise > 0
                                  ? cust.openingBalanceType === 'ADVANCE'
                                    ? t('common:accountBalance.advanceAmount', {
                                        amount: formatPaiseToInr(
                                          cust.openingBalancePaise
                                        ),
                                      })
                                    : t('common:accountBalance.dueAmount', {
                                        amount: formatPaiseToInr(
                                          cust.openingBalancePaise
                                        ),
                                      })
                                  : t(
                                      'shop:onboarding.wizard.step5.openingNone'
                                    )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => goToStep(4)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>{t('common:actions.back')}</span>
                      </button>
                      <Link
                        to="/shop/customers"
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {t('shop:onboarding.wizard.step5.openRegisterLink')}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => void handleSkipStep('CUSTOMERS', 6)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('shop:onboarding.wizard.step2.skipForNow')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => {
                          void updateOnboardingMutation
                            .mutateAsync({ currentStep: 6 })
                            .then(() => goToStep(6))
                            .catch(() => undefined);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        <span>
                          {t('shop:onboarding.wizard.step5.continueBtn')}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: CUSTOMER MILK SUBSCRIPTIONS */}
              {activeStep === 6 && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 tabular-nums">
                          {t('shop:onboarding.wizard.step6.summaryCount', {
                            lines:
                              onboarding.summary
                                .activeOrPausedSubscriptionsCount,
                            customers:
                              onboarding.summary.subscribedCustomersCount,
                          })}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {t('shop:onboarding.wizard.step6.subtitle')}
                        </p>
                      </div>
                      <Link
                        to="/shop/subscriptions"
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {t('shop:onboarding.wizard.step6.viewAllLink')}
                      </Link>
                    </div>

                    {!canUseSubscriptionsModule ? (
                      <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                        <p className="font-semibold">
                          {t('shop:onboarding.wizard.step6.posOnlyNotRequiredTitle')}
                        </p>
                        <p className="mt-0.5">
                          {t('shop:onboarding.wizard.step6.posOnlyNotRequiredBody')}
                        </p>
                      </div>
                    ) : onboarding.summary.productsWithRateCount === 0 ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          {t('shop:onboarding.wizard.step6.needProductWarning')}
                        </span>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="font-semibold underline cursor-pointer"
                        >
                          {t('shop:onboarding.wizard.step6.goToStep3')}
                        </button>
                      </div>
                    ) : onboarding.recentCustomers.length === 0 ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
                        <span>
                          {t('shop:onboarding.wizard.step6.needCustomerWarning')}
                        </span>
                        <button
                          type="button"
                          onClick={() => goToStep(5)}
                          className="font-semibold underline cursor-pointer"
                        >
                          {t('shop:onboarding.wizard.step6.goToStep5')}
                        </button>
                      </div>
                    ) : (
                      !isReadOnly && (
                        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                          <select
                            aria-label={t(
                              'shop:onboarding.wizard.step6.selectCustomerAria'
                            )}
                            value={subscriptionCustomerId}
                            onChange={(e) =>
                              setSubscriptionCustomerId(e.target.value)
                            }
                            className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                          >
                            {onboarding.recentCustomers.map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.fullName} ({c.customerCode} · {c.mobile})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!selectedSubCustomer}
                            onClick={() => setSubscriptionModalOpen(true)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                          >
                            <Repeat className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {t(
                                'shop:onboarding.wizard.step6.assignSubscriptionBtn'
                              )}
                            </span>
                          </button>
                        </div>
                      )
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => goToStep(5)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t('common:actions.back')}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() =>
                          void handleSkipStep('MILK_SUBSCRIPTIONS', 7)
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('shop:onboarding.wizard.step2.skipForNow')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={updateOnboardingMutation.isPending}
                        onClick={() => {
                          void updateOnboardingMutation
                            .mutateAsync({ currentStep: 7 })
                            .then(() => goToStep(7))
                            .catch(() => undefined);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        <span>
                          {t('shop:onboarding.wizard.step6.reviewFinalizeBtn')}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 7: BRANDING, SHOP UPI QR, WHATSAPP TEMPLATES & LAUNCH */}
              {activeStep === 7 && (
                <div className="space-y-5">
                  {/* Readiness Summary Grid */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                    {onboarding.steps.slice(0, 6).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => goToStep(st.stepNumber)}
                        className="rounded-xl border border-slate-200 p-3.5 text-left hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {st.stepNumber}.{' '}
                            {t(`shop:onboarding.wizard.stepTitles.${st.key}`, {
                              defaultValue: st.title,
                            })}
                          </span>
                          <span
                            className={`font-semibold shrink-0 ${
                              st.status === 'COMPLETED'
                                ? 'text-emerald-700'
                                : st.status === 'SKIPPED'
                                ? 'text-slate-500'
                                : 'text-amber-700'
                            }`}
                          >
                            {stepStatusLabel(st.status)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{st.detailText}</p>
                      </button>
                    ))}
                  </div>

                  {/* Optional Shop Branding, UPI QR & WhatsApp Templates */}
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          <Paintbrush
                            className="h-4 w-4 text-teal-700"
                            aria-hidden="true"
                          />
                          <span>
                            {t('shop:onboarding.wizard.step7.optionalTitle')}
                          </span>
                        </h4>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {onboarding.summary.hasLogo
                            ? t('shop:onboarding.wizard.step7.logoUploaded')
                            : t('shop:onboarding.wizard.step7.noLogoYet')}{' '}
                          ·{' '}
                          {onboarding.summary.hasShopUpiQrConfigured
                            ? t('shop:onboarding.wizard.step7.upiQrReady')
                            : t('shop:onboarding.wizard.step7.upiOptional')}{' '}
                          ·{' '}
                          {onboarding.summary.hasCustomWhatsappTemplates
                            ? t('shop:onboarding.wizard.step7.customWaActive')
                            : t('shop:onboarding.wizard.step7.defaultWaActive')}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowBrandingEditor((v) => !v)}
                          className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {showBrandingEditor
                            ? t(
                                'shop:onboarding.wizard.step7.hideBrandingEditor'
                              )
                            : t(
                                'shop:onboarding.wizard.step7.customizeBrandingBtn'
                              )}
                        </button>
                        <Link
                          to="/shop/settings?tab=documents"
                          className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-teal-700 hover:bg-slate-50"
                        >
                          {t(
                            'shop:onboarding.wizard.step7.openDocSettingsLink'
                          )}
                        </Link>
                      </div>
                    </div>

                    {showBrandingEditor && profileQuery.data?.shop && (
                      <div className="pt-3 border-t border-slate-100">
                        <DocumentBrandingSection
                          shop={profileQuery.data.shop}
                          isReadOnly={isReadOnly}
                        />
                      </div>
                    )}
                  </div>

                  {onboarding.summary.productsWithRateCount === 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center justify-between gap-3">
                      <span>
                        {t(
                          'shop:onboarding.wizard.step7.launchBlockedWarning'
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(3)}
                        className="font-semibold underline whitespace-nowrap cursor-pointer"
                      >
                        {t('shop:onboarding.wizard.step6.goToStep3')}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => goToStep(6)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>{t('common:actions.back')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        launchMutation.isPending ||
                        isReadOnly ||
                        onboarding.summary.productsWithRateCount === 0
                      }
                      onClick={() => launchMutation.mutate()}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {launchMutation.isPending
                          ? t('shop:onboarding.wizard.step7.finishingSetup')
                          : t('shop:onboarding.wizard.step7.completeSetupBtn')}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {productModalOpen && (
        <ProductFormModal
          onClose={() => {
            setProductModalOpen(false);
            void invalidateAllOnboardingQueries();
          }}
        />
      )}

      {customerModalOpen && (
        <CustomerFormModal
          employees={employeesQuery.data?.items ?? []}
          routes={routesQuery.data ?? []}
          defaultCity={profileQuery.data?.shop.city}
          defaultState={profileQuery.data?.shop.state}
          onClose={() => {
            setCustomerModalOpen(false);
            void invalidateAllOnboardingQueries();
          }}
          onSaved={(saved) => {
            setSubscriptionCustomerId(saved._id);
            void invalidateAllOnboardingQueries();
          }}
        />
      )}

      {csvImportOpen && (
        <CustomerCsvImportModal
          onClose={() => {
            setCsvImportOpen(false);
            void invalidateAllOnboardingQueries();
          }}
        />
      )}

      {subscriptionModalOpen && selectedSubCustomer && (
        <SubscriptionFormModal
          customerId={selectedSubCustomer._id}
          customerName={selectedSubCustomer.fullName}
          customerPreferredShift={
            selectedSubCustomer.preferredShift as DeliveryShift
          }
          products={productsQuery.data?.items ?? []}
          productsLoading={productsQuery.isLoading}
          productsError={
            productsQuery.isError
              ? productsQuery.error instanceof Error
                ? productsQuery.error.message
                : t('shop:onboarding.wizard.loadProductsError')
              : null
          }
          onRetryProducts={() => void productsQuery.refetch()}
          onClose={() => {
            setSubscriptionModalOpen(false);
            void invalidateAllOnboardingQueries();
          }}
        />
      )}
    </AppShell>
  );
}
