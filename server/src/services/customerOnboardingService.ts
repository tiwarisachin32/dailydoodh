import type { Types } from 'mongoose';
import {
  DELIVERY_SHIFTS,
  OPENING_BALANCE_TYPES,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FREQUENCIES,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_PRICING_MODES,
  type DeliveryShift,
  type OpeningBalanceType,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionFulfilmentMode,
  type SubscriptionPricingMode,
  type WeekdayName,
} from '../constants/domain.ts';
import { AuditLogModel } from '../models/AuditLog.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../models/CustomerAssignmentHistory.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { OpeningBalanceHistoryModel } from '../models/OpeningBalanceHistory.ts';
import { ShopModel } from '../models/Shop.ts';
import { AppError } from '../utils/errors.ts';
import type { HybridFulfilmentSchedule } from '../utils/fulfilmentResolver.ts';
import {
  createCustomerWithinSession,
  prepareCustomerCreationData,
  type CreateCustomerInput,
} from './customerService.ts';
import {
  createCustomerSubscriptionWithinSession,
  prepareCustomerSubscriptionCreationData,
  type CreateCustomerSubscriptionInput,
  type PreparedSubscriptionCreationData,
} from './customerSubscriptionService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { loadResolvedShopModuleEntitlements } from './moduleEntitlementService.ts';
import {
  releaseCustomerCapacity,
  runCapacityTransaction,
} from './shopCounterService.ts';

export type OnboardingShiftSelection = 'MORNING' | 'EVENING' | 'BOTH';

export interface OnboardingSubscriptionItemInput {
  productId: string;
  quantityBase: number;
  frequency?: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate?: string;
  shift?: OnboardingShiftSelection;
  deliveryShift?: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  pricingMode?: SubscriptionPricingMode;
  fixedPricePaise?: number | null;
  startDate?: string;
  endDateExclusive?: string | null;
  notes?: string | null;
  changeReason?: string;
}

export interface UnifiedCustomerOnboardingInput {
  idempotencyKey?: string;
  // Core customer profile
  fullName: string;
  mobile: string;
  whatsappNumber?: string | null;
  alternateMobile?: string | null;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  flatNumber?: string | null;
  buildingName?: string | null;
  locality?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  assignedEmployeeId?: string | null;
  routeId?: string | null;
  deliverySequence?: number | null;
  preferredShift?: DeliveryShift;
  deliveryInstructions?: string | null;
  customerSince?: string;
  openingBalancePaise?: number;
  openingBalanceType?: OpeningBalanceType;
  openingBalanceAsOfDate?: string | null;
  openingBalanceNotes?: string | null;
  notes?: string | null;
  allowSharedMobile?: boolean;
  // Optional subscriptions (0, 1, or many; single item supports shift: 'BOTH')
  subscription?: OnboardingSubscriptionItemInput | null;
  additionalSubscriptions?: OnboardingSubscriptionItemInput[];
  subscriptions?: OnboardingSubscriptionItemInput[];
}

export interface OnboardedSubscriptionLineSummary {
  subscriptionId: string;
  subscriptionCode: string;
  productId: string;
  productName: string;
  displayUnit: string;
  baseUnit: string;
  pricingQuantityBase: number;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode: SubscriptionFulfilmentMode;
  quantityBasePerShift: number;
  effectiveRate: {
    pricePaise: number;
    pricingQuantityBase: number;
    source: 'STANDARD_RATE' | 'CUSTOMER_FIXED_RATE';
  } | null;
  perShiftChargePaise: number | null;
  rateWarning: string | null;
}

export interface UnifiedCustomerOnboardingResult {
  idempotentReplay: boolean;
  customer: Record<string, unknown>;
  subscriptions: Array<Record<string, unknown>>;
  revisions: Array<Record<string, unknown>>;
  rateWarnings: string[];
  summary: {
    customerCode: string;
    subscriptionsCreatedCount: number;
    shiftsCreated: SubscriptionDeliveryShift[];
    totalDailyQuantityBase: number;
    estimatedDailyChargePaise: number | null;
    hasMissingRates: boolean;
    lines: OnboardedSubscriptionLineSummary[];
  };
}

function dateRangesOverlap(
  aStart: string,
  aEndExcl: string | null | undefined,
  bStart: string,
  bEndExcl: string | null | undefined
): boolean {
  if (aEndExcl && aEndExcl <= bStart) return false;
  if (bEndExcl && bEndExcl <= aStart) return false;
  return true;
}

function expandSubscriptionItems(
  input: UnifiedCustomerOnboardingInput
): CreateCustomerSubscriptionInput[] {
  const combinedRaw: OnboardingSubscriptionItemInput[] = [];
  if (input.subscription) {
    combinedRaw.push(input.subscription);
  }
  if (Array.isArray(input.additionalSubscriptions)) {
    combinedRaw.push(...input.additionalSubscriptions);
  }
  if (Array.isArray(input.subscriptions)) {
    combinedRaw.push(...input.subscriptions);
  }

  const expanded: CreateCustomerSubscriptionInput[] = [];

  for (const item of combinedRaw) {
    const requestedShift: OnboardingShiftSelection =
      item.shift ?? item.deliveryShift ?? SUBSCRIPTION_DELIVERY_SHIFTS.MORNING;

    const targetShifts: SubscriptionDeliveryShift[] =
      requestedShift === 'BOTH'
        ? [
            SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
            SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
          ]
        : [
            requestedShift === SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
              ? SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
              : SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          ];

    for (const shift of targetShifts) {
      expanded.push({
        productId: item.productId,
        quantityBase: item.quantityBase,
        frequency: item.frequency ?? SUBSCRIPTION_FREQUENCIES.DAILY,
        selectedWeekdays: item.selectedWeekdays,
        intervalDays: item.intervalDays ?? null,
        recurrenceAnchorDate: item.recurrenceAnchorDate,
        deliveryShift: shift,
        fulfilmentMode:
          item.fulfilmentMode ?? SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY,
        hybridFulfilmentSchedule: item.hybridFulfilmentSchedule ?? null,
        pricingMode:
          item.pricingMode ?? SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
        fixedPricePaise: item.fixedPricePaise ?? null,
        startDate: item.startDate,
        endDateExclusive: item.endDateExclusive ?? null,
        notes: item.notes ?? null,
        changeReason: item.changeReason || 'Initial subscription on onboarding',
      });
    }
  }

  return expanded;
}

function derivePreferredShift(
  explicitShift: DeliveryShift | undefined,
  expandedSubs: CreateCustomerSubscriptionInput[]
): DeliveryShift {
  if (explicitShift) {
    return explicitShift;
  }
  if (expandedSubs.length === 0) {
    return DELIVERY_SHIFTS.MORNING;
  }
  const hasMorning = expandedSubs.some(
    (s) => s.deliveryShift === SUBSCRIPTION_DELIVERY_SHIFTS.MORNING
  );
  const hasEvening = expandedSubs.some(
    (s) => s.deliveryShift === SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
  );
  if (hasMorning && hasEvening) {
    return DELIVERY_SHIFTS.BOTH;
  }
  if (hasEvening) {
    return DELIVERY_SHIFTS.EVENING;
  }
  return DELIVERY_SHIFTS.MORNING;
}

export async function onboardCustomerUnified(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: UnifiedCustomerOnboardingInput
): Promise<UnifiedCustomerOnboardingResult> {
  const operationType = 'CUSTOMER_ONBOARD';
  const idempotencyPayload = {
    fullName: input.fullName,
    mobile: input.mobile,
    whatsappNumber: input.whatsappNumber ?? null,
    alternateMobile: input.alternateMobile ?? null,
    email: input.email ?? null,
    addressLine1: input.addressLine1,
    addressLine2: input.addressLine2 ?? null,
    flatNumber: input.flatNumber ?? null,
    buildingName: input.buildingName ?? null,
    locality: input.locality ?? null,
    landmark: input.landmark ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    postalCode: input.postalCode ?? null,
    assignedEmployeeId: input.assignedEmployeeId ?? null,
    routeId: input.routeId ?? null,
    deliverySequence: input.deliverySequence ?? null,
    preferredShift: input.preferredShift ?? null,
    deliveryInstructions: input.deliveryInstructions ?? null,
    customerSince: input.customerSince ?? null,
    openingBalancePaise: input.openingBalancePaise ?? 0,
    openingBalanceType: input.openingBalanceType ?? OPENING_BALANCE_TYPES.NONE,
    openingBalanceAsOfDate: input.openingBalanceAsOfDate ?? null,
    openingBalanceNotes: input.openingBalanceNotes ?? null,
    notes: input.notes ?? null,
    allowSharedMobile: Boolean(input.allowSharedMobile),
    subscription: input.subscription ?? null,
    additionalSubscriptions: input.additionalSubscriptions ?? [],
    subscriptions: input.subscriptions ?? [],
  };

  const fastReplay = await checkIdempotentReplay<
    Omit<UnifiedCustomerOnboardingResult, 'idempotentReplay'>
  >({
    shopId,
    actorUserId,
    operationType,
    idempotencyKey: input.idempotencyKey,
    payload: idempotencyPayload,
  });

  if (fastReplay.replayed) {
    return {
      ...fastReplay.response,
      idempotentReplay: true,
    };
  }

  const expandedSubscriptions = expandSubscriptionItems(input);

  const shop = await ShopModel.findById(shopId)
    .select('city state storePickupSettings')
    .lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  const preparedSubscriptions: PreparedSubscriptionCreationData[] = [];
  if (expandedSubscriptions.length > 0) {
    const resolvedEntitlements = await loadResolvedShopModuleEntitlements({
      shopId,
      shop,
    });
    const shopPickupEnabled = Boolean(shop.storePickupSettings?.enabled);

    for (const subInput of expandedSubscriptions) {
      const preparedSub = await prepareCustomerSubscriptionCreationData(
        shopId,
        subInput,
        {
          resolvedEntitlements,
          shopPickupEnabled,
        }
      );
      preparedSubscriptions.push(preparedSub);
    }

    // Fail-fast check for overlapping (productId, deliveryShift, date range) inside the same request batch
    for (let i = 0; i < preparedSubscriptions.length; i += 1) {
      const a = preparedSubscriptions[i];
      for (let j = i + 1; j < preparedSubscriptions.length; j += 1) {
        const b = preparedSubscriptions[j];
        if (
          a.input.productId === b.input.productId &&
          a.input.deliveryShift === b.input.deliveryShift &&
          dateRangesOverlap(
            a.startDate,
            a.endDateExclusive,
            b.startDate,
            b.endDateExclusive
          )
        ) {
          throw new AppError(
            409,
            'OVERLAPPING_CUSTOMER_SUBSCRIPTION',
            `Duplicate ${a.input.deliveryShift.toLowerCase()} subscription specified for the same product with overlapping dates.`
          );
        }
      }
    }
  }

  const customerInput: CreateCustomerInput = {
    fullName: input.fullName,
    mobile: input.mobile,
    whatsappNumber: input.whatsappNumber,
    alternateMobile: input.alternateMobile,
    email: input.email,
    addressLine1: input.addressLine1,
    addressLine2: input.addressLine2,
    flatNumber: input.flatNumber,
    buildingName: input.buildingName,
    locality: input.locality,
    landmark: input.landmark,
    city: input.city,
    state: input.state,
    postalCode: input.postalCode,
    latitude: input.latitude,
    longitude: input.longitude,
    assignedEmployeeId: input.assignedEmployeeId,
    routeId: input.routeId,
    deliverySequence: input.deliverySequence,
    preferredShift: derivePreferredShift(
      input.preferredShift,
      expandedSubscriptions
    ),
    deliveryInstructions: input.deliveryInstructions,
    customerSince: input.customerSince,
    openingBalancePaise: input.openingBalancePaise,
    openingBalanceType: input.openingBalanceType,
    openingBalanceAsOfDate: input.openingBalanceAsOfDate,
    openingBalanceNotes: input.openingBalanceNotes,
    notes: input.notes,
    allowSharedMobile: input.allowSharedMobile,
  };

  const preparedCustomer = await prepareCustomerCreationData(
    shopId,
    customerInput
  );

  return runCapacityTransaction(async (session) => {
    const txReplay = await checkIdempotentReplay<
      Omit<UnifiedCustomerOnboardingResult, 'idempotentReplay'>
    >({
      shopId,
      actorUserId,
      operationType,
      idempotencyKey: input.idempotencyKey,
      payload: idempotencyPayload,
      session,
    });

    if (txReplay.replayed) {
      return {
        ...txReplay.response,
        idempotentReplay: true,
      };
    }

    let createdCustomerId: Types.ObjectId | null = null;
    let capacityReserved = false;
    const createdSubIds: Types.ObjectId[] = [];

    try {
      const customer = await createCustomerWithinSession({
        shopId,
        actorUserId,
        prepared: preparedCustomer,
        session,
        auditAction: 'CUSTOMER_CREATED',
        extraAuditMetadata: {
          unifiedOnboarding: true,
          initialSubscriptionsRequested: preparedSubscriptions.length,
        },
        deferCompensationToCaller: true,
      });
      createdCustomerId = customer._id;
      capacityReserved = true;

      const createdSubscriptions: Array<Record<string, unknown>> = [];
      const createdRevisions: Array<Record<string, unknown>> = [];
      const rateWarnings: string[] = [];
      const summaryLines: OnboardedSubscriptionLineSummary[] = [];

      let totalDailyQuantityBase = 0;
      let dailyChargeSumPaise = 0;
      let linesWithCharge = 0;
      let hasMissingRates = false;

      for (const preparedSub of preparedSubscriptions) {
        const created = await createCustomerSubscriptionWithinSession({
          shopId,
          customer: {
            _id: customer._id,
            customerCode: customer.customerCode,
            status: customer.status,
          },
          actorUserId,
          prepared: preparedSub,
          session,
          skipExistingDbOverlapCheck: true,
        });

        createdSubIds.push(created.subscription._id as Types.ObjectId);
        createdSubscriptions.push(
          created.subscription as unknown as Record<string, unknown>
        );
        createdRevisions.push(
          created.revision as unknown as Record<string, unknown>
        );

        if (created.rateWarning) {
          rateWarnings.push(created.rateWarning);
          hasMissingRates = true;
        }
        if (created.perShiftChargePaise !== null) {
          dailyChargeSumPaise += created.perShiftChargePaise;
          linesWithCharge += 1;
        } else {
          hasMissingRates = true;
        }

        totalDailyQuantityBase += created.revision.quantityBase;

        summaryLines.push({
          subscriptionId: String(created.subscription._id),
          subscriptionCode: created.subscription.subscriptionCode,
          productId: String(created.product._id),
          productName: created.product.name,
          displayUnit: created.product.displayUnit,
          baseUnit: created.product.baseUnit,
          pricingQuantityBase: created.product.pricingQuantityBase,
          deliveryShift: created.revision.deliveryShift,
          fulfilmentMode: created.revision.fulfilmentMode,
          quantityBasePerShift: created.revision.quantityBase,
          effectiveRate: created.effectiveRate,
          perShiftChargePaise: created.perShiftChargePaise,
          rateWarning: created.rateWarning,
        });
      }

      const shiftsCreated = Array.from(
        new Set(summaryLines.map((line) => line.deliveryShift))
      );

      const responseBody: Omit<
        UnifiedCustomerOnboardingResult,
        'idempotentReplay'
      > = {
        customer: customer.toJSON() as unknown as Record<string, unknown>,
        subscriptions: createdSubscriptions,
        revisions: createdRevisions,
        rateWarnings,
        summary: {
          customerCode: customer.customerCode,
          subscriptionsCreatedCount: createdSubscriptions.length,
          shiftsCreated,
          totalDailyQuantityBase,
          estimatedDailyChargePaise:
            createdSubscriptions.length === 0
              ? 0
              : linesWithCharge > 0
              ? dailyChargeSumPaise
              : null,
          hasMissingRates,
          lines: summaryLines,
        },
      };

      await saveIdempotentResponse({
        shopId,
        actorUserId,
        operationType,
        idempotencyKey: input.idempotencyKey,
        payload: idempotencyPayload,
        payloadHash: txReplay.payloadHash,
        responseStatusCode: 201,
        responseBody: responseBody as unknown as Record<string, unknown>,
        session,
      });

      return {
        ...responseBody,
        idempotentReplay: false,
      };
    } catch (error) {
      // Explicit compensating rollback when running against standalone MongoDB (!session)
      if (!session) {
        if (createdSubIds.length > 0) {
          await CustomerSubscriptionRevisionModel.deleteMany({
            shopId,
            subscriptionId: { $in: createdSubIds },
          }).catch(() => {});
          await CustomerSubscriptionModel.deleteMany({
            shopId,
            _id: { $in: createdSubIds },
          }).catch(() => {});
          await AuditLogModel.deleteMany({
            shopId,
            entityId: { $in: createdSubIds.map((id) => String(id)) },
          }).catch(() => {});
        }
        if (createdCustomerId) {
          await OpeningBalanceHistoryModel.deleteMany({
            shopId,
            customerId: createdCustomerId,
          }).catch(() => {});
          await CustomerAssignmentHistoryModel.deleteMany({
            shopId,
            customerId: createdCustomerId,
          }).catch(() => {});
          await CustomerStatusHistoryModel.deleteMany({
            shopId,
            customerId: createdCustomerId,
          }).catch(() => {});
          await AuditLogModel.deleteMany({
            shopId,
            entityId: String(createdCustomerId),
          }).catch(() => {});
          await CustomerModel.deleteOne({
            _id: createdCustomerId,
            shopId,
          }).catch(() => {});
        }
        if (capacityReserved) {
          await releaseCustomerCapacity(shopId, 1).catch(() => {});
        }
      }
      throw error;
    }
  });
}
