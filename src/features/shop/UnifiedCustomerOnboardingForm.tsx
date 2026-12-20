import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import { productApi } from '../../services/productApi';
import type {
  CustomerRecord,
  DeliveryRouteRecord,
  DeliveryShift,
  EmployeeProfileRecord,
  FulfilmentMode,
  HybridFulfilmentSchedule,
  OnboardCustomerPayload,
  OnboardCustomerResponse,
  OnboardingShiftSelection,
  OnboardingSubscriptionItemPayload,
  OpeningBalanceType,
  ProductRecord,
  ShopUsageSummary,
  SubscriptionFrequency,
  SubscriptionFulfilmentMode,
  SubscriptionPricingMode,
  WeekdayName,
} from '../../types/api';
import {
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatRatePerUnit,
  getTodayIstIsoDate,
  normalizeIndianDigits,
  parseDecimalQuantityToBase,
  parseRupeesInputToPaise,
} from '../../utils/formatters';
import {
  isHybridEntitled,
  isModuleEntitled,
} from '../../utils/moduleEntitlements';
import {
  calculateHalfUpLinePaiseClient,
  formatBaseQuantityForInput,
  formatPaiseForInput,
} from '../../utils/subscriptionEstimate';

interface DuplicateMatchItem {
  _id: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  addressLine1: string;
  status: string;
}

interface ExtraSubscriptionDraft {
  id: string;
  productId: string;
  quantityInput: string;
  shift: OnboardingShiftSelection;
  frequency: SubscriptionFrequency;
  selectedWeekdays: WeekdayName[];
  intervalDaysInput: string;
  pricingMode: SubscriptionPricingMode;
  fixedPriceRupees: string;
  startDate: string;
}

interface UnifiedCustomerOnboardingFormProps {
  usage?: ShopUsageSummary;
  employees: EmployeeProfileRecord[];
  routes: DeliveryRouteRecord[];
  defaultCity?: string;
  defaultState?: string;
  onClose: () => void;
  onSaved?: (saved: CustomerRecord) => void;
  onRequestReactivate?: (customerId: string) => void;
}

const WEEKDAY_OPTIONS: Array<{
  value: WeekdayName;
  shortKey: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
}> = [
  { value: 'MONDAY', shortKey: 'MON' },
  { value: 'TUESDAY', shortKey: 'TUE' },
  { value: 'WEDNESDAY', shortKey: 'WED' },
  { value: 'THURSDAY', shortKey: 'THU' },
  { value: 'FRIDAY', shortKey: 'FRI' },
  { value: 'SATURDAY', shortKey: 'SAT' },
  { value: 'SUNDAY', shortKey: 'SUN' },
];

function createIdempotencyKey(): string {
  return `onb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDefaultQuantityInput(product: ProductRecord | null): string {
  if (!product) return '1';
  if (product.displayUnit === 'LITRE') {
    const preferredMl = Math.max(500, product.minimumQuantityBase);
    const aligned =
      preferredMl >= product.minimumQuantityBase &&
      (preferredMl - product.minimumQuantityBase) % product.quantityStepBase === 0
        ? preferredMl
        : product.minimumQuantityBase;
    return formatBaseQuantityForInput(aligned, product.displayUnit);
  }
  return formatBaseQuantityForInput(
    product.minimumQuantityBase,
    product.displayUnit
  );
}

function validateProductQuantity(
  rawInput: string,
  product: ProductRecord | null,
  t: ReturnType<typeof useTranslation>['t']
): { ok: true; quantityBase: number } | { ok: false; error: string } {
  if (!product) {
    return {
      ok: false,
      error: t('shop:subscriptions.formModal.validation.selectActiveProduct'),
    };
  }
  const parsed = parseDecimalQuantityToBase(rawInput, product.displayUnit);
  if (!parsed.ok) return parsed;
  if (parsed.quantityBase < product.minimumQuantityBase) {
    return {
      ok: false,
      error: t('shop:subscriptions.formModal.validation.minQuantity', {
        min: formatQuantityWithUnit(
          product.minimumQuantityBase,
          product.baseUnit,
          product.displayUnit
        ),
      }),
    };
  }
  if (
    (parsed.quantityBase - product.minimumQuantityBase) %
      product.quantityStepBase !==
    0
  ) {
    return {
      ok: false,
      error: t('shop:subscriptions.formModal.validation.stepQuantity', {
        step: formatQuantityWithUnit(
          product.quantityStepBase,
          product.baseUnit,
          product.displayUnit
        ),
        min: formatQuantityWithUnit(
          product.minimumQuantityBase,
          product.baseUnit,
          product.displayUnit
        ),
      }),
    };
  }
  return parsed;
}

export function UnifiedCustomerOnboardingForm({
  usage,
  employees,
  routes,
  defaultCity,
  defaultState,
  onClose,
  onSaved,
  onRequestReactivate,
}: UnifiedCustomerOnboardingFormProps) {
  const { t } = useTranslation(['shop', 'common']);
  const { moduleEntitlements } = useAuth();
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  // Module capabilities
  const canHomeDelivery = isModuleEntitled(moduleEntitlements, 'DELIVERY');
  const canStorePickupOps = Boolean(
    moduleEntitlements?.modules.PICKUP.activeForOperations
  );
  const pickupEntitledButGated =
    Boolean(moduleEntitlements?.modules.PICKUP.entitled) && !canStorePickupOps;
  const canHybridOps =
    canHomeDelivery && canStorePickupOps && isHybridEntitled(moduleEntitlements);
  const canPos = isModuleEntitled(moduleEntitlements, 'POS');

  const availableFulfilmentModes = useMemo<SubscriptionFulfilmentMode[]>(() => {
    const modes: SubscriptionFulfilmentMode[] = [];
    if (canHomeDelivery) modes.push('HOME_DELIVERY');
    if (canStorePickupOps) modes.push('STORE_PICKUP');
    if (canHybridOps) modes.push('HYBRID');
    return modes;
  }, [canHomeDelivery, canHybridOps, canStorePickupOps]);

  const canCreateSubscriptionInShop = availableFulfilmentModes.length > 0;
  const defaultFulfilmentMode: SubscriptionFulfilmentMode =
    availableFulfilmentModes[0] ?? 'HOME_DELIVERY';

  const productsQuery = useQuery({
    queryKey: ['products', 'onboarding-select'],
    queryFn: () => productApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const activeSubscriptionProducts = useMemo(
    () =>
      (productsQuery.data?.items ?? []).filter(
        (p) => p.status === 'ACTIVE' && p.availableForSubscriptions !== false
      ),
    [productsQuery.data?.items]
  );

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'ACTIVE'),
    [employees]
  );
  const activeRoutes = useMemo(
    () => routes.filter((r) => r.status === 'ACTIVE'),
    [routes]
  );

  // Core state
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [routeId, setRouteId] = useState('');

  // Subscription state (enabled automatically when modules & products allow; owner can freely toggle to Customer Only)
  const [subscriptionTouched, setSubscriptionTouched] = useState(false);
  const [includeSubscription, setIncludeSubscription] = useState(
    canCreateSubscriptionInShop
  );
  const [productId, setProductId] = useState('');
  const [quantityInput, setQuantityInput] = useState('0.5');
  const [shift, setShift] = useState<OnboardingShiftSelection>('MORNING');
  const [startDate, setStartDate] = useState(todayIst);
  const [fulfilmentMode, setFulfilmentMode] =
    useState<SubscriptionFulfilmentMode>(defaultFulfilmentMode);

  // Progressive disclosure 1: Advanced schedule & custom pricing
  const [showScheduleAdvanced, setShowScheduleAdvanced] = useState(false);
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('DAILY');
  const [selectedWeekdays, setSelectedWeekdays] = useState<WeekdayName[]>([
    'MONDAY',
    'WEDNESDAY',
    'FRIDAY',
  ]);
  const [intervalDaysInput, setIntervalDaysInput] = useState('3');
  const [endDateExclusive, setEndDateExclusive] = useState('');
  const [pricingMode, setPricingMode] =
    useState<SubscriptionPricingMode>('STANDARD_RATE');
  const [fixedPriceRupees, setFixedPriceRupees] = useState('');
  const [subscriptionNotes, setSubscriptionNotes] = useState('');

  // Hybrid schedule state (only used if fulfilmentMode === 'HYBRID')
  const [hybridDefaultMode, setHybridDefaultMode] =
    useState<FulfilmentMode>('HOME_DELIVERY');
  const [hybridMorningDefault, setHybridMorningDefault] = useState<
    '' | FulfilmentMode
  >('');
  const [hybridEveningDefault, setHybridEveningDefault] = useState<
    '' | FulfilmentMode
  >('');
  const [hybridWeekdayModes, setHybridWeekdayModes] = useState<
    Partial<Record<WeekdayName, FulfilmentMode>>
  >({
    SATURDAY: 'STORE_PICKUP',
    SUNDAY: 'STORE_PICKUP',
  });

  // Progressive disclosure 2: Multiple products / subscriptions
  const [showMoreProducts, setShowMoreProducts] = useState(false);
  const [additionalSubs, setAdditionalSubs] = useState<ExtraSubscriptionDraft[]>(
    []
  );

  // Progressive disclosure 3: Opening balance
  const [showBalanceSection, setShowBalanceSection] = useState(false);
  const [openingBalanceType, setOpeningBalanceType] =
    useState<OpeningBalanceType>('NONE');
  const [openingBalanceRupees, setOpeningBalanceRupees] = useState('');
  const [openingBalanceAsOfDate, setOpeningBalanceAsOfDate] =
    useState(todayIst);
  const [openingBalanceNotes, setOpeningBalanceNotes] = useState('');

  // Progressive disclosure 4: Additional customer details
  const [showAdditionalCustomer, setShowAdditionalCustomer] = useState(false);
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [email, setEmail] = useState('');
  const [flatNumber, setFlatNumber] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [locality, setLocality] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState(defaultCity ?? '');
  const [stateVal, setStateVal] = useState(defaultState ?? '');
  const [postalCode, setPostalCode] = useState('');
  const [deliverySequence, setDeliverySequence] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [customerSince, setCustomerSince] = useState(todayIst);
  const [notes, setNotes] = useState('');

  // Duplicate & submission state
  const [allowSharedMobile, setAllowSharedMobile] = useState(false);
  const [duplicateResult, setDuplicateResult] = useState<{
    activeMatches: DuplicateMatchItem[];
    inactiveMatches: DuplicateMatchItem[];
  }>({ activeMatches: [], inactiveMatches: [] });
  const [formError, setFormError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] =
    useState<OnboardCustomerResponse | null>(null);

  // Sync default fulfilment mode if module capabilities resolve asynchronously
  useEffect(() => {
    if (!availableFulfilmentModes.includes(fulfilmentMode)) {
      setFulfilmentMode(availableFulfilmentModes[0] ?? 'HOME_DELIVERY');
    }
    if (!canCreateSubscriptionInShop) {
      setIncludeSubscription(false);
    }
  }, [availableFulfilmentModes, canCreateSubscriptionInShop, fulfilmentMode]);

  // Sync default active milk product once loaded
  useEffect(() => {
    if (productsQuery.isLoading) return;
    if (activeSubscriptionProducts.length === 0) {
      if (!subscriptionTouched) {
        setIncludeSubscription(false);
      }
      return;
    }
    if (
      !productId ||
      !activeSubscriptionProducts.some((p) => p._id === productId)
    ) {
      const first = activeSubscriptionProducts[0];
      setProductId(first._id);
      setQuantityInput(getDefaultQuantityInput(first));
      if (first.currentRate?.pricePaise && !fixedPriceRupees.trim()) {
        setFixedPriceRupees(formatPaiseForInput(first.currentRate.pricePaise));
      }
    }
  }, [
    activeSubscriptionProducts,
    fixedPriceRupees,
    productId,
    productsQuery.isLoading,
    subscriptionTouched,
  ]);

  const selectedProduct = useMemo(
    () =>
      activeSubscriptionProducts.find((p) => p._id === productId) ??
      activeSubscriptionProducts[0] ??
      null,
    [activeSubscriptionProducts, productId]
  );

  // Debounced duplicate check
  useEffect(() => {
    if (createdResult) return;
    const normMobile = normalizeIndianDigits(mobile);
    const normWa = sameAsMobile
      ? null
      : normalizeIndianDigits(whatsappNumber);
    const hasNameAndAddr =
      fullName.trim().length >= 2 && addressLine1.trim().length >= 3;

    if (!normMobile && !normWa && !hasNameAndAddr) {
      setDuplicateResult({ activeMatches: [], inactiveMatches: [] });
      return;
    }

    const timer = window.setTimeout(() => {
      void customerApi
        .checkDuplicate({
          mobile: normMobile ?? undefined,
          whatsappNumber: normWa ?? undefined,
          fullName: hasNameAndAddr ? fullName.trim() : undefined,
          addressLine1: hasNameAndAddr ? addressLine1.trim() : undefined,
        })
        .then((res) => {
          setDuplicateResult({
            activeMatches: res.activeMatches,
            inactiveMatches: res.inactiveMatches,
          });
        })
        .catch(() => {
          // Non-blocking check; server enforces safely
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [addressLine1, createdResult, fullName, mobile, sameAsMobile, whatsappNumber]);

  const parsedQty = useMemo(
    () => validateProductQuantity(quantityInput, selectedProduct, t),
    [quantityInput, selectedProduct, t]
  );

  const parsedFixedPrice = useMemo(() => {
    if (pricingMode !== 'CUSTOMER_FIXED_RATE') {
      return { ok: true as const, pricePaise: null };
    }
    return parseRupeesInputToPaise(fixedPriceRupees);
  }, [fixedPriceRupees, pricingMode]);

  const effectivePrimaryPricingPaise =
    pricingMode === 'CUSTOMER_FIXED_RATE'
      ? parsedFixedPrice.ok
        ? parsedFixedPrice.pricePaise
        : null
      : selectedProduct?.currentRate?.pricePaise ?? null;

  const primaryPerShiftChargePaise = useMemo(() => {
    if (
      !includeSubscription ||
      !selectedProduct ||
      !parsedQty.ok ||
      effectivePrimaryPricingPaise === null
    ) {
      return null;
    }
    return calculateHalfUpLinePaiseClient(
      parsedQty.quantityBase,
      effectivePrimaryPricingPaise,
      selectedProduct.pricingQuantityBase
    );
  }, [
    effectivePrimaryPricingPaise,
    includeSubscription,
    parsedQty,
    selectedProduct,
  ]);

  const shiftMultiplier = shift === 'BOTH' ? 2 : 1;
  const primaryDailyQtyBase =
    parsedQty.ok && includeSubscription
      ? parsedQty.quantityBase * shiftMultiplier
      : 0;
  const primaryDailyChargePaise =
    primaryPerShiftChargePaise !== null
      ? primaryPerShiftChargePaise * shiftMultiplier
      : null;

  const extraLinesEstimatePaise = useMemo(() => {
    if (!includeSubscription || additionalSubs.length === 0) {
      return { totalPaise: 0, hasMissingRate: false };
    }
    let total = 0;
    let hasMissingRate = false;
    for (const extra of additionalSubs) {
      const prod = activeSubscriptionProducts.find(
        (p) => p._id === extra.productId
      );
      const q = validateProductQuantity(extra.quantityInput, prod ?? null, t);
      if (!prod || !q.ok) continue;
      const ratePaise =
        extra.pricingMode === 'CUSTOMER_FIXED_RATE'
          ? (() => {
              const p = parseRupeesInputToPaise(extra.fixedPriceRupees);
              return p.ok ? p.pricePaise : null;
            })()
          : prod.currentRate?.pricePaise ?? null;
      if (ratePaise === null) {
        hasMissingRate = true;
        continue;
      }
      const perShift = calculateHalfUpLinePaiseClient(
        q.quantityBase,
        ratePaise,
        prod.pricingQuantityBase
      );
      total += perShift * (extra.shift === 'BOTH' ? 2 : 1);
    }
    return { totalPaise: total, hasMissingRate };
  }, [activeSubscriptionProducts, additionalSubs, includeSubscription, t]);

  const combinedDailyChargePaise =
    primaryDailyChargePaise !== null
      ? primaryDailyChargePaise + extraLinesEstimatePaise.totalPaise
      : null;

  const builtHybridSchedule = useMemo<HybridFulfilmentSchedule | null>(() => {
    if (fulfilmentMode !== 'HYBRID') return null;
    const shiftDefaults: HybridFulfilmentSchedule['shiftDefaults'] = {};
    if (hybridMorningDefault) shiftDefaults.MORNING = hybridMorningDefault;
    if (hybridEveningDefault) shiftDefaults.EVENING = hybridEveningDefault;
    const weekdayModes: Partial<Record<WeekdayName, FulfilmentMode>> = {};
    for (const [day, mode] of Object.entries(hybridWeekdayModes)) {
      if (mode === 'HOME_DELIVERY' || mode === 'STORE_PICKUP') {
        weekdayModes[day as WeekdayName] = mode;
      }
    }
    return {
      defaultMode: hybridDefaultMode,
      ...(Object.keys(shiftDefaults).length > 0 ? { shiftDefaults } : {}),
      ...(Object.keys(weekdayModes).length > 0 ? { weekdayModes } : {}),
    };
  }, [
    fulfilmentMode,
    hybridDefaultMode,
    hybridEveningDefault,
    hybridMorningDefault,
    hybridWeekdayModes,
  ]);

  const showAssignmentInPrimary =
    canHomeDelivery &&
    (!includeSubscription || fulfilmentMode !== 'STORE_PICKUP');

  const mutation = useMutation({
    mutationFn: async (payload: OnboardCustomerPayload) => {
      return customerApi.onboard(payload);
    },
    onSuccess: async (res) => {
      setCreatedResult(res);
      setFormError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-detail', res.customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', res.customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['shop-subscriptions-overview'],
        }),
        queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      ]);
      onSaved?.(res.customer);
    },
    onError: (err) => {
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

  const handlePrimaryProductChange = (newId: string) => {
    setProductId(newId);
    const nextProd = activeSubscriptionProducts.find((p) => p._id === newId);
    if (nextProd) {
      setQuantityInput(getDefaultQuantityInput(nextProd));
      if (pricingMode === 'CUSTOMER_FIXED_RATE') {
        setFixedPriceRupees(
          nextProd.currentRate
            ? formatPaiseForInput(nextProd.currentRate.pricePaise)
            : ''
        );
      }
    }
  };

  const addExtraSubscriptionRow = () => {
    const alternateProd =
      activeSubscriptionProducts.find((p) => p._id !== selectedProduct?._id) ??
      selectedProduct ??
      activeSubscriptionProducts[0];
    if (!alternateProd) return;
    setAdditionalSubs((prev) => [
      ...prev,
      {
        id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: alternateProd._id,
        quantityInput: getDefaultQuantityInput(alternateProd),
        shift: shift === 'MORNING' ? 'EVENING' : 'MORNING',
        frequency: 'DAILY',
        selectedWeekdays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
        intervalDaysInput: '3',
        pricingMode: 'STANDARD_RATE',
        fixedPriceRupees: alternateProd.currentRate
          ? formatPaiseForInput(alternateProd.currentRate.pricePaise)
          : '',
        startDate: startDate || todayIst,
      },
    ]);
  };

  const resetFormForAnother = () => {
    setCreatedResult(null);
    setIdempotencyKey(createIdempotencyKey());
    setFullName('');
    setMobile('');
    setAddressLine1('');
    setAssignedEmployeeId('');
    setRouteId('');
    setSubscriptionTouched(false);
    setIncludeSubscription(
      canCreateSubscriptionInShop && activeSubscriptionProducts.length > 0
    );
    if (activeSubscriptionProducts[0]) {
      setProductId(activeSubscriptionProducts[0]._id);
      setQuantityInput(getDefaultQuantityInput(activeSubscriptionProducts[0]));
    }
    setShift('MORNING');
    setStartDate(todayIst);
    setFulfilmentMode(defaultFulfilmentMode);
    setShowScheduleAdvanced(false);
    setFrequency('DAILY');
    setEndDateExclusive('');
    setPricingMode('STANDARD_RATE');
    setFixedPriceRupees('');
    setSubscriptionNotes('');
    setShowMoreProducts(false);
    setAdditionalSubs([]);
    setShowBalanceSection(false);
    setOpeningBalanceType('NONE');
    setOpeningBalanceRupees('');
    setOpeningBalanceAsOfDate(todayIst);
    setOpeningBalanceNotes('');
    setShowAdditionalCustomer(false);
    setSameAsMobile(true);
    setWhatsappNumber('');
    setAlternateMobile('');
    setEmail('');
    setFlatNumber('');
    setBuildingName('');
    setLocality('');
    setLandmark('');
    setAddressLine2('');
    setCity(defaultCity ?? '');
    setStateVal(defaultState ?? '');
    setPostalCode('');
    setDeliverySequence('');
    setDeliveryInstructions('');
    setCustomerSince(todayIst);
    setNotes('');
    setAllowSharedMobile(false);
    setDuplicateResult({ activeMatches: [], inactiveMatches: [] });
    setFormError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError(t('shop:customers.form.validation.nameTooShort'));
      return;
    }
    if (!normalizeIndianDigits(mobile)) {
      setFormError(t('shop:customers.form.validation.invalidMobile'));
      return;
    }
    if (
      !sameAsMobile &&
      whatsappNumber.trim() &&
      !normalizeIndianDigits(whatsappNumber)
    ) {
      setFormError(t('shop:customers.form.validation.invalidWhatsapp'));
      return;
    }
    if (addressLine1.trim().length < 2) {
      setFormError(t('shop:customers.form.validation.addressRequired'));
      return;
    }

    const openingBalancePaise =
      openingBalanceType === 'NONE'
        ? 0
        : Math.round(Number(openingBalanceRupees || 0) * 100);
    if (
      openingBalanceType !== 'NONE' &&
      (!Number.isFinite(openingBalancePaise) || openingBalancePaise <= 0)
    ) {
      setFormError(t('shop:customers.form.validation.invalidOpeningBalance'));
      return;
    }

    const seqNum = deliverySequence.trim()
      ? Number.parseInt(deliverySequence.trim(), 10)
      : null;
    if (seqNum !== null && (!Number.isInteger(seqNum) || seqNum < 1)) {
      setFormError(t('shop:customers.form.validation.invalidSequence'));
      return;
    }

    let primarySubscriptionPayload: OnboardingSubscriptionItemPayload | null =
      null;
    const extraPayloads: OnboardingSubscriptionItemPayload[] = [];

    if (includeSubscription && canCreateSubscriptionInShop) {
      if (!selectedProduct) {
        setFormError(
          t('shop:subscriptions.formModal.validation.selectActiveProduct')
        );
        return;
      }
      if (!parsedQty.ok) {
        setFormError(parsedQty.error);
        return;
      }
      if (!parsedFixedPrice.ok) {
        setFormError(parsedFixedPrice.error);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
        setFormError(
          t('shop:subscriptions.formModal.validation.validStartDate')
        );
        return;
      }
      const trimmedEnd = endDateExclusive.trim();
      if (trimmedEnd) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) {
          setFormError(
            t('shop:subscriptions.formModal.validation.validEndDate')
          );
          return;
        }
        if (trimmedEnd <= startDate.trim()) {
          setFormError(
            t('shop:subscriptions.formModal.validation.endDateAfterStart')
          );
          return;
        }
      }
      if (frequency === 'SELECTED_WEEKDAYS' && selectedWeekdays.length === 0) {
        setFormError(
          t('shop:subscriptions.formModal.validation.selectWeekday')
        );
        return;
      }
      const intervalDaysNum = Number(intervalDaysInput);
      if (
        frequency === 'EVERY_N_DAYS' &&
        (!Number.isInteger(intervalDaysNum) ||
          intervalDaysNum < 2 ||
          intervalDaysNum > 90)
      ) {
        setFormError(
          t('shop:subscriptions.formModal.validation.intervalDaysRange')
        );
        return;
      }

      primarySubscriptionPayload = {
        productId: selectedProduct._id,
        quantityBase: parsedQty.quantityBase,
        shift,
        frequency,
        selectedWeekdays:
          frequency === 'SELECTED_WEEKDAYS' ? selectedWeekdays : undefined,
        intervalDays:
          frequency === 'EVERY_N_DAYS' ? intervalDaysNum : undefined,
        fulfilmentMode,
        hybridFulfilmentSchedule:
          fulfilmentMode === 'HYBRID' ? builtHybridSchedule : undefined,
        pricingMode,
        fixedPricePaise:
          pricingMode === 'CUSTOMER_FIXED_RATE'
            ? parsedFixedPrice.pricePaise
            : undefined,
        startDate: startDate.trim(),
        endDateExclusive: trimmedEnd || undefined,
        notes: subscriptionNotes.trim() || undefined,
      };

      for (const extra of additionalSubs) {
        const extraProd = activeSubscriptionProducts.find(
          (p) => p._id === extra.productId
        );
        const qtyRes = validateProductQuantity(
          extra.quantityInput,
          extraProd ?? null,
          t
        );
        if (!extraProd || !qtyRes.ok) {
          setFormError(
            qtyRes.ok
              ? t('shop:subscriptions.formModal.validation.selectActiveProduct')
              : qtyRes.error
          );
          return;
        }
        const fixedRes =
          extra.pricingMode === 'CUSTOMER_FIXED_RATE'
            ? parseRupeesInputToPaise(extra.fixedPriceRupees)
            : { ok: true as const, pricePaise: null };
        if (!fixedRes.ok) {
          setFormError(fixedRes.error);
          return;
        }
        if (
          extra.frequency === 'SELECTED_WEEKDAYS' &&
          extra.selectedWeekdays.length === 0
        ) {
          setFormError(
            t('shop:subscriptions.formModal.validation.selectWeekday')
          );
          return;
        }
        const extraInterval = Number(extra.intervalDaysInput);
        if (
          extra.frequency === 'EVERY_N_DAYS' &&
          (!Number.isInteger(extraInterval) ||
            extraInterval < 2 ||
            extraInterval > 90)
        ) {
          setFormError(
            t('shop:subscriptions.formModal.validation.intervalDaysRange')
          );
          return;
        }

        extraPayloads.push({
          productId: extraProd._id,
          quantityBase: qtyRes.quantityBase,
          shift: extra.shift,
          frequency: extra.frequency,
          selectedWeekdays:
            extra.frequency === 'SELECTED_WEEKDAYS'
              ? extra.selectedWeekdays
              : undefined,
          intervalDays:
            extra.frequency === 'EVERY_N_DAYS' ? extraInterval : undefined,
          fulfilmentMode,
          hybridFulfilmentSchedule:
            fulfilmentMode === 'HYBRID' ? builtHybridSchedule : undefined,
          pricingMode: extra.pricingMode,
          fixedPricePaise:
            extra.pricingMode === 'CUSTOMER_FIXED_RATE'
              ? fixedRes.pricePaise
              : undefined,
          startDate: extra.startDate || startDate.trim(),
        });
      }
    }

    const derivedPreferredShift: DeliveryShift =
      includeSubscription && canCreateSubscriptionInShop
        ? shift === 'BOTH' ||
          extraPayloads.some((item) => item.shift === 'BOTH') ||
          (extraPayloads.some((item) => item.shift === 'MORNING') &&
            (shift === 'EVENING' ||
              extraPayloads.some((item) => item.shift === 'EVENING'))) ||
          (extraPayloads.some((item) => item.shift === 'EVENING') &&
            shift === 'MORNING')
          ? 'BOTH'
          : shift === 'EVENING'
          ? 'EVENING'
          : 'MORNING'
        : 'MORNING';

    const payload: OnboardCustomerPayload = {
      idempotencyKey,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      whatsappNumber: sameAsMobile
        ? mobile.trim()
        : whatsappNumber.trim() || null,
      alternateMobile: alternateMobile.trim() || null,
      email: email.trim() || null,
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim() || null,
      flatNumber: flatNumber.trim() || null,
      buildingName: buildingName.trim() || null,
      locality: locality.trim() || null,
      landmark: landmark.trim() || null,
      city: city.trim() || null,
      state: stateVal.trim() || null,
      postalCode: postalCode.trim() || null,
      assignedEmployeeId: assignedEmployeeId || null,
      routeId: routeId || null,
      deliverySequence: seqNum,
      preferredShift: derivedPreferredShift,
      deliveryInstructions: deliveryInstructions.trim() || null,
      customerSince: customerSince || undefined,
      openingBalanceType,
      openingBalancePaise,
      openingBalanceAsOfDate:
        openingBalanceType === 'NONE'
          ? null
          : openingBalanceAsOfDate || todayIst,
      openingBalanceNotes: openingBalanceNotes.trim() || null,
      notes: notes.trim() || null,
      allowSharedMobile,
      ...(primarySubscriptionPayload
        ? {
            subscription: primarySubscriptionPayload,
            ...(extraPayloads.length > 0
              ? { additionalSubscriptions: extraPayloads }
              : {}),
          }
        : {}),
    };

    mutation.mutate(payload);
  };

  const hasDuplicateWarning =
    !createdResult &&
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
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            {createdResult ? (
              <CheckCircle2
                className="h-5 w-5 text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <UserPlus className="h-5 w-5 text-teal-700" aria-hidden="true" />
            )}
            <div>
              <h2
                id="customer-form-title"
                className="text-base font-semibold text-slate-900"
              >
                {createdResult
                  ? t('shop:customers.onboarding.successTitle')
                  : t('shop:customers.form.addTitle')}
              </h2>
              {!createdResult && usage && (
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

        {/* Post-Creation Confirmation View */}
        {createdResult ? (
          <div className="p-5 space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {createdResult.customer.fullName}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    <span className="font-mono font-semibold text-emerald-900">
                      {createdResult.customer.customerCode}
                    </span>{' '}
                    · {formatMobileDisplay(createdResult.customer.mobile)}
                  </p>
                </div>
                <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white">
                  {createdResult.summary.subscriptionsCreatedCount > 0
                    ? t('shop:customers.onboarding.activeWithSubBadge', {
                        count: createdResult.summary.subscriptionsCreatedCount,
                      })
                    : t('shop:customers.onboarding.customerOnlyBadge')}
                </span>
              </div>
              <p className="text-xs text-slate-700">
                {createdResult.customer.addressLine1}
              </p>
            </div>

            {createdResult.summary.lines.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {t('shop:customers.onboarding.summaryHeading')}
                  </h3>
                  {createdResult.summary.estimatedDailyChargePaise !== null && (
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {t('shop:customers.onboarding.estimatedDailyTotal', {
                        amount: formatPaiseToInr(
                          createdResult.summary.estimatedDailyChargePaise
                        ),
                      })}
                    </span>
                  )}
                </div>

                <ul className="space-y-2">
                  {createdResult.summary.lines.map((line) => (
                    <li
                      key={line.subscriptionId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {line.productName}{' '}
                          <span className="font-mono text-slate-500">
                            ({line.subscriptionCode})
                          </span>
                        </p>
                        <p className="text-slate-600">
                          {t(`shop:customers.shifts.${line.deliveryShift}`)} ·{' '}
                          {formatQuantityWithUnit(
                            line.quantityBasePerShift,
                            line.baseUnit,
                            line.displayUnit
                          )}{' '}
                          ·{' '}
                          {line.fulfilmentMode === 'STORE_PICKUP'
                            ? t('shop:subscriptions.fulfilment.modeStorePickup')
                            : line.fulfilmentMode === 'HYBRID'
                            ? t('shop:subscriptions.fulfilment.modeHybrid')
                            : t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        {line.perShiftChargePaise !== null ? (
                          <span className="font-semibold text-slate-900">
                            {t('shop:customers.onboarding.perShiftAmount', {
                              amount: formatPaiseToInr(line.perShiftChargePaise),
                            })}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium">
                            {t('shop:customers.onboarding.ratePending')}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {createdResult.rateWarnings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    {createdResult.rateWarnings.map((w) => (
                      <p key={w}>{w}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.close')}
              </button>
              <button
                type="button"
                onClick={resetFormForAnother}
                className="min-h-[44px] rounded-xl border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
              >
                {t('shop:customers.onboarding.addAnotherBtn')}
              </button>
              <Link
                to={`/shop/customers/${createdResult.customer._id}`}
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                {t('shop:customers.onboarding.viewCustomerBtn')}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-5">
            {usage && usage.remainingCustomerSlots === 0 && (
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

            {/* 1. Essential Customer Details */}
            <section className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onb-fullName"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t('shop:customers.form.customerNameLabel')}
                  </label>
                  <input
                    id="onb-fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t('shop:customers.form.customerNamePlaceholder')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onb-mobile"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t('shop:customers.form.mobileLabel')}
                  </label>
                  <input
                    id="onb-mobile"
                    type="tel"
                    inputMode="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder={t('shop:customers.form.mobilePlaceholder')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="onb-address"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {t('shop:customers.form.addressLabel')}
                </label>
                <textarea
                  id="onb-address"
                  rows={2}
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder={t('shop:customers.form.addressPlaceholder')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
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

            {/* 2. Optional Initial Milk Subscription */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
              {!canCreateSubscriptionInShop ? (
                <div className="flex items-start gap-2.5 text-xs text-slate-700">
                  <Info className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {t('shop:customers.onboarding.customerOnlyModeTitle')}
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      {pickupEntitledButGated
                        ? t('shop:customers.onboarding.pickupGatedHint')
                        : canPos
                        ? t('shop:customers.onboarding.posOnlyHint')
                        : t('shop:customers.onboarding.noSubModulesHint')}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {t('shop:customers.onboarding.subscriptionToggleTitle')}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {t('shop:customers.onboarding.subscriptionToggleSubtitle')}
                      </p>
                    </div>
                    <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeSubscription}
                        onChange={(e) => {
                          setSubscriptionTouched(true);
                          setIncludeSubscription(e.target.checked);
                        }}
                        className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                      />
                      <span>
                        {includeSubscription
                          ? t('shop:customers.onboarding.subIncludedLabel')
                          : t('shop:customers.onboarding.subSkippedLabel')}
                      </span>
                    </label>
                  </div>

                  {includeSubscription && (
                    <>
                      {productsQuery.isLoading &&
                        activeSubscriptionProducts.length === 0 && (
                          <p className="text-xs text-slate-500">
                            {t(
                              'shop:subscriptions.formModal.loadingProductsBanner'
                            )}
                          </p>
                        )}

                      {!productsQuery.isLoading &&
                        activeSubscriptionProducts.length === 0 && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2.5">
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                              <div>
                                <p className="font-semibold">
                                  {t(
                                    'shop:customers.onboarding.noProductsTitle'
                                  )}
                                </p>
                                <p className="mt-0.5 text-amber-900">
                                  {t('shop:customers.onboarding.noProductsBody')}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Link
                                to="/shop/products"
                                onClick={onClose}
                                className="inline-flex min-h-[36px] items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950"
                              >
                                {t('shop:customers.onboarding.addProductLink')}
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setSubscriptionTouched(true);
                                  setIncludeSubscription(false);
                                }}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                              >
                                {t(
                                  'shop:customers.onboarding.saveCustomerOnlyBtn'
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                      {activeSubscriptionProducts.length > 0 && (
                        <div className="space-y-4">
                          {/* Product + Quantity */}
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="onb-product"
                                className="block text-xs font-medium text-slate-700 mb-1"
                              >
                                {t('shop:customers.onboarding.productLabel')}
                              </label>
                              <select
                                id="onb-product"
                                value={selectedProduct?._id ?? productId}
                                onChange={(e) =>
                                  handlePrimaryProductChange(e.target.value)
                                }
                                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                              >
                                {activeSubscriptionProducts.map((p) => (
                                  <option key={p._id} value={p._id}>
                                    {p.name} —{' '}
                                    {p.currentRate
                                      ? formatRatePerUnit(
                                          p.currentRate.pricePaise,
                                          p.baseUnit
                                        )
                                      : t(
                                          'shop:subscriptions.formModal.fields.noStandardRate'
                                        )}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="onb-qty"
                                className="block text-xs font-medium text-slate-700 mb-1"
                              >
                                {t(
                                  'shop:customers.onboarding.quantityPerShiftLabel',
                                  {
                                    unit: selectedProduct?.displayUnit ?? 'LITRE',
                                  }
                                )}
                              </label>
                              <input
                                id="onb-qty"
                                type="text"
                                inputMode="decimal"
                                value={quantityInput}
                                onChange={(e) =>
                                  setQuantityInput(e.target.value)
                                }
                                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm"
                              />
                              {!parsedQty.ok && (
                                <p className="mt-1 text-[11px] text-red-700">
                                  {parsedQty.error}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Shift + Start Date */}
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                              <span className="block text-xs font-medium text-slate-700 mb-1">
                                {t('shop:customers.onboarding.shiftLabel')}
                              </span>
                              <div className="grid grid-cols-3 gap-1.5">
                                {(['MORNING', 'EVENING', 'BOTH'] as const).map(
                                  (opt) => (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => setShift(opt)}
                                      className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold cursor-pointer ${
                                        shift === opt
                                          ? 'border-teal-700 bg-teal-700 text-white'
                                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      {t(`shop:customers.shifts.${opt}`)}
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="onb-startDate"
                                className="block text-xs font-medium text-slate-700 mb-1"
                              >
                                {t('shop:customers.onboarding.startDateLabel')}
                              </label>
                              <input
                                id="onb-startDate"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                              />
                            </div>
                          </div>

                          {/* Fulfilment Mode (only when multiple fulfilment modes are active) */}
                          {availableFulfilmentModes.length > 1 && (
                            <div>
                              <span className="block text-xs font-medium text-slate-700 mb-1">
                                {t('shop:customers.onboarding.fulfilmentLabel')}
                              </span>
                              <div
                                className={`grid gap-2 ${
                                  availableFulfilmentModes.length === 3
                                    ? 'grid-cols-3'
                                    : 'grid-cols-2'
                                }`}
                              >
                                {availableFulfilmentModes.map((mode) => (
                                  <button
                                    key={mode}
                                    type="button"
                                    onClick={() => setFulfilmentMode(mode)}
                                    className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                                      fulfilmentMode === mode
                                        ? 'border-teal-700 bg-teal-700 text-white'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {mode === 'STORE_PICKUP'
                                      ? t(
                                          'shop:subscriptions.fulfilment.modeStorePickup'
                                        )
                                      : mode === 'HYBRID'
                                      ? t(
                                          'shop:subscriptions.fulfilment.modeHybrid'
                                        )
                                      : t(
                                          'shop:subscriptions.fulfilment.modeHomeDelivery'
                                        )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {pickupEntitledButGated && (
                            <p className="text-[11px] text-slate-500">
                              {t('shop:customers.onboarding.pickupGatedHint')}
                            </p>
                          )}

                          {/* Live Clear Summary: Per Shift vs Total Daily + Estimated Daily Charge */}
                          {selectedProduct && parsedQty.ok && (
                            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-slate-800 space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-teal-950">
                                  {shift === 'BOTH'
                                    ? t(
                                        'shop:customers.onboarding.perShiftVsDailyBoth',
                                        {
                                          perShift: formatQuantityWithUnit(
                                            parsedQty.quantityBase,
                                            selectedProduct.baseUnit,
                                            selectedProduct.displayUnit
                                          ),
                                          dailyTotal: formatQuantityWithUnit(
                                            primaryDailyQtyBase,
                                            selectedProduct.baseUnit,
                                            selectedProduct.displayUnit
                                          ),
                                        }
                                      )
                                    : t(
                                        'shop:customers.onboarding.perShiftSingleSummary',
                                        {
                                          qty: formatQuantityWithUnit(
                                            parsedQty.quantityBase,
                                            selectedProduct.baseUnit,
                                            selectedProduct.displayUnit
                                          ),
                                          shift: t(
                                            `shop:customers.shifts.${shift}`
                                          ),
                                        }
                                      )}
                                </span>
                                <span className="font-bold text-teal-950 tabular-nums">
                                  {combinedDailyChargePaise !== null
                                    ? t(
                                        'shop:customers.onboarding.estimatedDailyTotal',
                                        {
                                          amount: formatPaiseToInr(
                                            combinedDailyChargePaise
                                          ),
                                        }
                                      )
                                    : t(
                                        'shop:customers.onboarding.ratePending'
                                      )}
                                </span>
                              </div>
                              {shift === 'BOTH' &&
                                primaryPerShiftChargePaise !== null && (
                                  <p className="text-[11px] text-teal-900 tabular-nums">
                                    {t(
                                      'shop:customers.onboarding.perShiftChargeBreakdown',
                                      {
                                        perShiftAmount: formatPaiseToInr(
                                          primaryPerShiftChargePaise
                                        ),
                                      }
                                    )}
                                  </p>
                                )}
                              <p className="text-[11px] text-slate-600">
                                {t(
                                  'shop:customers.onboarding.defaultFrequencyHint'
                                )}
                                {availableFulfilmentModes.length === 1 && (
                                  <>
                                    {' · '}
                                    {fulfilmentMode === 'STORE_PICKUP'
                                      ? t(
                                          'shop:subscriptions.fulfilment.modeStorePickup'
                                        )
                                      : t(
                                          'shop:subscriptions.fulfilment.modeHomeDelivery'
                                        )}
                                  </>
                                )}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </section>

            {/* 3. Delivery Employee & Route Assignment (shown when delivery applies) */}
            {showAssignmentInPrimary && (
              <section className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {t('shop:customers.onboarding.deliveryAssignmentHeading')}
                </h3>

                {activeEmployees.length === 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {t('shop:customers.onboarding.noEmployeesHint')}
                    </span>
                    <Link
                      to="/shop/employees"
                      onClick={onClose}
                      className="font-semibold text-teal-700 hover:underline whitespace-nowrap"
                    >
                      {t('shop:customers.onboarding.addEmployeesLink')}
                    </Link>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="onb-emp"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('shop:customers.form.assignedEmployeeLabel')}
                    </label>
                    <select
                      id="onb-emp"
                      value={assignedEmployeeId}
                      onChange={(e) => setAssignedEmployeeId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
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
                    <label
                      htmlFor="onb-route"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('shop:customers.form.deliveryRouteLabel')}
                    </label>
                    <select
                      id="onb-route"
                      value={routeId}
                      onChange={(e) => setRouteId(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">
                        {t('shop:customers.form.noRouteOption')}
                      </option>
                      {activeRoutes.map((route) => (
                        <option key={route._id} value={route._id}>
                          {route.routeCode} · {route.routeName} (
                          {route.locality})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* 4. Progressive Disclosure Accordions (Collapsed by Default) */}
            <div className="space-y-3">
              {/* Accordion A: Alternate-day, Custom Schedule, Hybrid & Custom Pricing */}
              {includeSubscription &&
                canCreateSubscriptionInShop &&
                activeSubscriptionProducts.length > 0 && (
                  <section className="rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowScheduleAdvanced((v) => !v)}
                      className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
                    >
                      <span>
                        {t('shop:customers.onboarding.scheduleAdvancedToggle')}
                      </span>
                      {showScheduleAdvanced ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </button>

                    {showScheduleAdvanced && (
                      <div className="border-t border-slate-200 p-4 space-y-3.5">
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {t(
                                'shop:subscriptions.formModal.fields.frequencyLabel'
                              )}
                            </label>
                            <select
                              value={frequency}
                              onChange={(e) =>
                                setFrequency(
                                  e.target.value as SubscriptionFrequency
                                )
                              }
                              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                              <option value="DAILY">
                                {t('common:frequencies.DAILY')}
                              </option>
                              <option value="ALTERNATE_DAYS">
                                {t('common:frequencies.ALTERNATE_DAYS')}
                              </option>
                              <option value="SELECTED_WEEKDAYS">
                                {t('common:frequencies.SELECTED_WEEKDAYS')}
                              </option>
                              <option value="WEEKDAYS">
                                {t('common:frequencies.WEEKDAYS')}
                              </option>
                              <option value="WEEKENDS">
                                {t('common:frequencies.WEEKENDS')}
                              </option>
                              <option value="EVERY_N_DAYS">
                                {t('common:frequencies.EVERY_N_DAYS_GENERIC')}
                              </option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {t('shop:customers.onboarding.endDateLabel')}
                            </label>
                            <input
                              type="date"
                              value={endDateExclusive}
                              onChange={(e) =>
                                setEndDateExclusive(e.target.value)
                              }
                              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                            />
                          </div>
                        </div>

                        {frequency === 'SELECTED_WEEKDAYS' && (
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1.5">
                              {t(
                                'shop:subscriptions.formModal.fields.selectDeliveryDaysLabel'
                              )}
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {WEEKDAY_OPTIONS.map((w) => {
                                const active = selectedWeekdays.includes(
                                  w.value
                                );
                                return (
                                  <button
                                    key={w.value}
                                    type="button"
                                    onClick={() =>
                                      setSelectedWeekdays((prev) =>
                                        prev.includes(w.value)
                                          ? prev.filter((d) => d !== w.value)
                                          : [...prev, w.value]
                                      )
                                    }
                                    className={`min-h-[38px] min-w-[46px] rounded-xl border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                      active
                                        ? 'border-teal-700 bg-teal-700 text-white'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {t(`common:weekdaysShort.${w.shortKey}`)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {frequency === 'EVERY_N_DAYS' && (
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {t(
                                'shop:subscriptions.formModal.fields.intervalDaysLabel'
                              )}
                            </label>
                            <input
                              type="number"
                              min={2}
                              max={90}
                              value={intervalDaysInput}
                              onChange={(e) =>
                                setIntervalDaysInput(e.target.value)
                              }
                              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {t(
                                'shop:subscriptions.formModal.fields.pricingModeLabel'
                              )}
                            </label>
                            <select
                              value={pricingMode}
                              onChange={(e) =>
                                setPricingMode(
                                  e.target.value as SubscriptionPricingMode
                                )
                              }
                              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                              <option value="STANDARD_RATE">
                                {t(
                                  'shop:subscriptions.formModal.fields.standardRateOption'
                                )}
                              </option>
                              <option value="CUSTOMER_FIXED_RATE">
                                {t(
                                  'shop:subscriptions.formModal.fields.customerFixedOption'
                                )}
                              </option>
                            </select>
                          </div>

                          {pricingMode === 'CUSTOMER_FIXED_RATE' && (
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">
                                {t(
                                  'shop:customers.onboarding.customRateRupeesLabel'
                                )}
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={fixedPriceRupees}
                                onChange={(e) =>
                                  setFixedPriceRupees(e.target.value)
                                }
                                placeholder="60"
                                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                              />
                            </div>
                          )}
                        </div>

                        {fulfilmentMode === 'HYBRID' && (
                          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <p className="text-xs font-semibold text-slate-800">
                              {t('shop:customers.onboarding.hybridScheduleTitle')}
                            </p>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                  {t(
                                    'shop:subscriptions.fulfilment.defaultModeLabel'
                                  )}
                                </label>
                                <select
                                  value={hybridDefaultMode}
                                  onChange={(e) =>
                                    setHybridDefaultMode(
                                      e.target.value as FulfilmentMode
                                    )
                                  }
                                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                                >
                                  <option value="HOME_DELIVERY">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeHomeDelivery'
                                    )}
                                  </option>
                                  <option value="STORE_PICKUP">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeStorePickup'
                                    )}
                                  </option>
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                  {t(
                                    'shop:subscriptions.fulfilment.morningDefaultLabel'
                                  )}
                                </label>
                                <select
                                  value={hybridMorningDefault}
                                  onChange={(e) =>
                                    setHybridMorningDefault(
                                      e.target.value as '' | FulfilmentMode
                                    )
                                  }
                                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                                >
                                  <option value="">
                                    {t(
                                      'shop:subscriptions.fulfilment.useDefaultOption'
                                    )}
                                  </option>
                                  <option value="HOME_DELIVERY">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeHomeDelivery'
                                    )}
                                  </option>
                                  <option value="STORE_PICKUP">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeStorePickup'
                                    )}
                                  </option>
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-700">
                                  {t(
                                    'shop:subscriptions.fulfilment.eveningDefaultLabel'
                                  )}
                                </label>
                                <select
                                  value={hybridEveningDefault}
                                  onChange={(e) =>
                                    setHybridEveningDefault(
                                      e.target.value as '' | FulfilmentMode
                                    )
                                  }
                                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                                >
                                  <option value="">
                                    {t(
                                      'shop:subscriptions.fulfilment.useDefaultOption'
                                    )}
                                  </option>
                                  <option value="HOME_DELIVERY">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeHomeDelivery'
                                    )}
                                  </option>
                                  <option value="STORE_PICKUP">
                                    {t(
                                      'shop:subscriptions.fulfilment.modeStorePickup'
                                    )}
                                  </option>
                                </select>
                              </div>
                            </div>
                            <div className="grid grid-cols-7 gap-1">
                              {WEEKDAY_OPTIONS.map((w) => {
                                const effective =
                                  hybridWeekdayModes[w.value] ??
                                  hybridDefaultMode;
                                const isPickup = effective === 'STORE_PICKUP';
                                return (
                                  <button
                                    key={w.value}
                                    type="button"
                                    onClick={() =>
                                      setHybridWeekdayModes((prev) => ({
                                        ...prev,
                                        [w.value]: isPickup
                                          ? 'HOME_DELIVERY'
                                          : 'STORE_PICKUP',
                                      }))
                                    }
                                    className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] font-semibold cursor-pointer ${
                                      isPickup
                                        ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                                        : 'border-teal-300 bg-teal-50 text-teal-900'
                                    }`}
                                  >
                                    <span>
                                      {t(`common:weekdaysShort.${w.shortKey}`)}
                                    </span>
                                    <span className="text-[9px] opacity-80">
                                      {isPickup
                                        ? t(
                                            'shop:subscriptions.fulfilment.shortPickup'
                                          )
                                        : t(
                                            'shop:subscriptions.fulfilment.shortDelivery'
                                          )}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {t('shop:customers.onboarding.subscriptionNotesLabel')}
                          </label>
                          <input
                            type="text"
                            value={subscriptionNotes}
                            onChange={(e) =>
                              setSubscriptionNotes(e.target.value)
                            }
                            className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </section>
                )}

              {/* Accordion B: Multiple Products / Additional Subscriptions */}
              {includeSubscription &&
                canCreateSubscriptionInShop &&
                activeSubscriptionProducts.length > 0 && (
                  <section className="rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowMoreProducts((v) => !v)}
                      className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
                    >
                      <span>
                        {t('shop:customers.onboarding.moreProductsToggle')}
                        {additionalSubs.length > 0
                          ? ` (${additionalSubs.length})`
                          : ''}
                      </span>
                      {showMoreProducts ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </button>

                    {showMoreProducts && (
                      <div className="border-t border-slate-200 p-4 space-y-3">
                        {additionalSubs.map((extra, idx) => (
                          <div
                            key={extra.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-700">
                                {t(
                                  'shop:customers.onboarding.additionalLineLabel',
                                  { index: idx + 1 }
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAdditionalSubs((prev) =>
                                    prev.filter((item) => item.id !== extra.id)
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>
                                  {t('shop:customers.onboarding.removeLineBtn')}
                                </span>
                              </button>
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              <select
                                value={extra.productId}
                                onChange={(e) => {
                                  const nextProd =
                                    activeSubscriptionProducts.find(
                                      (p) => p._id === e.target.value
                                    );
                                  setAdditionalSubs((prev) =>
                                    prev.map((item) =>
                                      item.id === extra.id
                                        ? {
                                            ...item,
                                            productId: e.target.value,
                                            quantityInput:
                                              getDefaultQuantityInput(
                                                nextProd ?? null
                                              ),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                              >
                                {activeSubscriptionProducts.map((p) => (
                                  <option key={p._id} value={p._id}>
                                    {p.name} ({p.displayUnit})
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={extra.quantityInput}
                                onChange={(e) =>
                                  setAdditionalSubs((prev) =>
                                    prev.map((item) =>
                                      item.id === extra.id
                                        ? {
                                            ...item,
                                            quantityInput: e.target.value,
                                          }
                                        : item
                                    )
                                  )
                                }
                                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
                              />
                              <select
                                value={extra.shift}
                                onChange={(e) =>
                                  setAdditionalSubs((prev) =>
                                    prev.map((item) =>
                                      item.id === extra.id
                                        ? {
                                            ...item,
                                            shift: e.target
                                              .value as OnboardingShiftSelection,
                                          }
                                        : item
                                    )
                                  )
                                }
                                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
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
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addExtraSubscriptionRow}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            {t('shop:customers.onboarding.addAnotherProductBtn')}
                          </span>
                        </button>
                      </div>
                    )}
                  </section>
                )}

              {/* Accordion C: Opening Balance Migration */}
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
                  <div className="border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.balanceTypeLabel')}
                      </label>
                      <select
                        value={openingBalanceType}
                        onChange={(e) => {
                          const next = e.target.value as OpeningBalanceType;
                          setOpeningBalanceType(next);
                          if (next === 'NONE') setOpeningBalanceRupees('');
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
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
                        disabled={openingBalanceType === 'NONE'}
                        value={openingBalanceRupees}
                        onChange={(e) =>
                          setOpeningBalanceRupees(e.target.value)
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
                        disabled={openingBalanceType === 'NONE'}
                        value={openingBalanceAsOfDate}
                        onChange={(e) =>
                          setOpeningBalanceAsOfDate(e.target.value)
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
                        disabled={openingBalanceType === 'NONE'}
                        value={openingBalanceNotes}
                        onChange={(e) => setOpeningBalanceNotes(e.target.value)}
                        placeholder={t(
                          'shop:customers.form.balanceNotesPlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Accordion D: Additional Customer Details */}
              <section className="rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAdditionalCustomer((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer"
                >
                  <span>{t('shop:customers.form.optionalContactToggle')}</span>
                  {showAdditionalCustomer ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>

                {showAdditionalCustomer && (
                  <div className="border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sameAsMobile}
                          onChange={(e) => setSameAsMobile(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-teal-700"
                        />
                        <span>{t('shop:customers.form.sameAsMobile')}</span>
                      </label>
                    </div>

                    {!sameAsMobile && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:customers.form.whatsappLabel')}
                        </label>
                        <input
                          type="tel"
                          inputMode="tel"
                          value={whatsappNumber}
                          onChange={(e) => setWhatsappNumber(e.target.value)}
                          placeholder={t(
                            'shop:customers.form.whatsappPlaceholder'
                          )}
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.alternateMobileLabel')}
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={alternateMobile}
                        onChange={(e) => setAlternateMobile(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.emailLabel')}
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.flatLabel')}
                      </label>
                      <input
                        type="text"
                        value={flatNumber}
                        onChange={(e) => setFlatNumber(e.target.value)}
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
                        value={buildingName}
                        onChange={(e) => setBuildingName(e.target.value)}
                        placeholder={t(
                          'shop:customers.form.buildingPlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.localityLabel')}
                      </label>
                      <input
                        type="text"
                        value={locality}
                        onChange={(e) => setLocality(e.target.value)}
                        placeholder={t(
                          'shop:customers.form.localityPlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.landmarkLabel')}
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder={t(
                          'shop:customers.form.landmarkPlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.addressLine2Label')}
                      </label>
                      <input
                        type="text"
                        value={addressLine2}
                        onChange={(e) => setAddressLine2(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.cityLabel')}
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.stateLabel')}
                      </label>
                      <input
                        type="text"
                        value={stateVal}
                        onChange={(e) => setStateVal(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.postalCodeLabel')}
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.stopSequenceLabel')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={deliverySequence}
                        onChange={(e) => setDeliverySequence(e.target.value)}
                        placeholder={t(
                          'shop:customers.form.stopSequencePlaceholder'
                        )}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.customerSinceLabel')}
                      </label>
                      <input
                        type="date"
                        value={customerSince}
                        onChange={(e) => setCustomerSince(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:customers.form.deliveryInstructionsLabel')}
                      </label>
                      <input
                        type="text"
                        value={deliveryInstructions}
                        onChange={(e) =>
                          setDeliveryInstructions(e.target.value)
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
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Single Primary Save Action */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-6 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {mutation.isPending
                  ? t('common:actions.saving')
                  : t('shop:customers.form.saveCustomer')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
