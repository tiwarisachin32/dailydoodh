import type { ClientSession, Types } from 'mongoose';
import {
  ADJUSTMENT_STATUS,
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  FINANCIAL_AUDIT_EVENT_TYPES,
  FULFILMENT_MODES,
  INVOICE_DELIVERY_SOURCE_STATUS,
  INVOICE_LINE_TYPES,
  INVOICE_STATUS,
  LEDGER_DIRECTIONS,
  LEDGER_ENTRY_TYPES,
  LEDGER_SOURCE_TYPES,
  OPENING_BALANCE_TYPES,
  PAYMENT_STATUS,
  PICKUP_ITEM_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAccountBalanceModel } from '../models/CustomerAccountBalance.ts';
import { CustomerLedgerEntryModel } from '../models/CustomerLedgerEntry.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { FinancialAdjustmentModel } from '../models/FinancialAdjustment.ts';
import { FinancialAuditEventModel } from '../models/FinancialAuditEvent.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { InvoiceDeliverySourceModel } from '../models/InvoiceDeliverySource.ts';
import { InvoiceLineModel } from '../models/InvoiceLine.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import {
  CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT,
  CUSTOMER_ACCOUNT_INVOICE_SELECT,
  CUSTOMER_ACCOUNT_LEDGER_SELECT,
  CUSTOMER_ACCOUNT_PAYMENT_SELECT,
  CUSTOMER_ACCOUNT_REFUND_SELECT,
  computeAuthoritativeCustomerAccountsForShop,
  getRefundSourceAllocations,
} from './customerAccountService.ts';

export interface ReconciliationAnomaly {
  invariantCode: string;
  severity: 'ERROR' | 'WARNING';
  entityType: string;
  entityId: string;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * 100% read-only diagnostic report verifying all Phase 6 financial invariants.
 * Never mutates any financial or operational record.
 */
export async function runFinancialReconciliationReport(
  shopId: Types.ObjectId | string,
  session?: ClientSession
) {
  const customerSelect =
    '_id customerCode fullName openingBalanceType openingBalancePaise openingBalanceConsumed openingBalanceAsOfDate';
  const ledgerSelect = `${CUSTOMER_ACCOUNT_LEDGER_SELECT} entryNumber sourceType`;
  const invoiceSelect = `${CUSTOMER_ACCOUNT_INVOICE_SELECT}`;
  const invoiceLineSelect = '_id invoiceId lineType lineAmountPaise';
  const invoiceSourceSelect = '_id invoiceId deliveryItemId sourceStatus actualAmountPaise';
  const paymentSelect = CUSTOMER_ACCOUNT_PAYMENT_SELECT;
  const allocationSelect =
    '_id customerId creditSourceType creditSourceId targetType targetId allocatedAmountPaise allocationStatus';
  const adjustmentSelect = CUSTOMER_ACCOUNT_ADJUSTMENT_SELECT;
  const refundSelect = `${CUSTOMER_ACCOUNT_REFUND_SELECT} refundNumber`;
  const deliveryItemFilter = {
    shopId,
    $or: [
      { billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED },
      { lockedInvoiceId: { $ne: null } },
    ],
  };
  const deliveryItemSelect =
    '_id customerId fulfilmentMode status pickupStatus actualAmountPaise billingLockStatus lockedInvoiceId';

  const loadWithSessionSequentially = async () => {
    const cust = await CustomerModel.find({ shopId })
      .select(customerSelect)
      .session(session!)
      .lean();
    const cachedBal = await CustomerAccountBalanceModel.find({ shopId })
      .select('customerId netBalancePaise')
      .session(session!)
      .lean();
    const led = await CustomerLedgerEntryModel.find({ shopId })
      .select(ledgerSelect)
      .session(session!)
      .lean();
    const inv = await InvoiceModel.find({ shopId })
      .select(invoiceSelect)
      .session(session!)
      .lean();
    const invLines = await InvoiceLineModel.find({ shopId })
      .select(invoiceLineSelect)
      .session(session!)
      .lean();
    const invSources = await InvoiceDeliverySourceModel.find({ shopId })
      .select(invoiceSourceSelect)
      .session(session!)
      .lean();
    const pay = await CustomerPaymentModel.find({ shopId })
      .select(paymentSelect)
      .session(session!)
      .lean();
    const alloc = await PaymentAllocationModel.find({ shopId })
      .select(allocationSelect)
      .session(session!)
      .lean();
    const adj = await FinancialAdjustmentModel.find({ shopId })
      .select(adjustmentSelect)
      .session(session!)
      .lean();
    const ref = await CustomerRefundModel.find({ shopId })
      .select(refundSelect)
      .session(session!)
      .lean();
    const deliv = await DeliveryItemModel.find(deliveryItemFilter)
      .select(deliveryItemSelect)
      .session(session!)
      .lean();
    const aud = await FinancialAuditEventModel.find({ shopId })
      .select('entityType entityId eventType')
      .session(session!)
      .lean();
    return [
      cust,
      cachedBal,
      led,
      inv,
      invLines,
      invSources,
      pay,
      alloc,
      adj,
      ref,
      deliv,
      aud,
    ] as const;
  };

  const [
    customers,
    cachedBalances,
    ledgerEntries,
    invoices,
    invoiceLines,
    invoiceSources,
    payments,
    allocations,
    adjustments,
    refunds,
    lockedDeliveryItems,
    auditEvents,
  ] = session
    ? await loadWithSessionSequentially()
    : await Promise.all([
        CustomerModel.find({ shopId }).select(customerSelect).lean(),
        CustomerAccountBalanceModel.find({ shopId })
          .select('customerId netBalancePaise')
          .lean(),
        CustomerLedgerEntryModel.find({ shopId }).select(ledgerSelect).lean(),
        InvoiceModel.find({ shopId }).select(invoiceSelect).lean(),
        InvoiceLineModel.find({ shopId }).select(invoiceLineSelect).lean(),
        InvoiceDeliverySourceModel.find({ shopId })
          .select(invoiceSourceSelect)
          .lean(),
        CustomerPaymentModel.find({ shopId }).select(paymentSelect).lean(),
        PaymentAllocationModel.find({ shopId }).select(allocationSelect).lean(),
        FinancialAdjustmentModel.find({ shopId }).select(adjustmentSelect).lean(),
        CustomerRefundModel.find({ shopId }).select(refundSelect).lean(),
        DeliveryItemModel.find(deliveryItemFilter)
          .select(deliveryItemSelect)
          .lean(),
        FinancialAuditEventModel.find({ shopId })
          .select('entityType entityId eventType')
          .lean(),
      ]);

  const anomalies: ReconciliationAnomaly[] = [];
  const cacheByCustomer = new Map(
    cachedBalances.map((b) => [String(b.customerId), b])
  );

  const activeAllocationsForBatch = allocations.filter(
    (al) => al.allocationStatus === ALLOCATION_STATUS.ACTIVE
  );
  const accountSnapshots = await computeAuthoritativeCustomerAccountsForShop(
    shopId,
    {
      session,
      preloaded: {
        customers: customers as unknown as Array<
          Record<string, unknown> & { _id: Types.ObjectId }
        >,
        ledgerEntries: ledgerEntries as unknown as Array<Record<string, unknown>>,
        invoices: invoices as unknown as Array<Record<string, unknown>>,
        adjustments: adjustments as unknown as Array<Record<string, unknown>>,
        payments: payments as unknown as Array<Record<string, unknown>>,
        allocations: activeAllocationsForBatch as unknown as Array<
          Record<string, unknown>
        >,
        refunds: refunds as unknown as Array<Record<string, unknown>>,
      },
    }
  );

  // 1 & 2 & 12: Customer authoritative ledger, balance cache & opening balance consistency
  for (const cust of customers) {
    const cid = String(cust._id);
    const snapshot = accountSnapshots.get(cid);
    if (!snapshot) continue;
    if (!snapshot.invariantsSatisfied) {
      anomalies.push({
        invariantCode: 'CUSTOMER_ACCOUNT_EQUATION_MISMATCH',
        severity: 'ERROR',
        entityType: 'Customer',
        entityId: cid,
        message: `${cust.customerCode} (${cust.fullName}): outstanding (${snapshot.outstandingObligationsPaise}) - advance (${snapshot.unappliedAdvancePaise}) != netBalance (${snapshot.netBalancePaise}).`,
      });
    }

    if (snapshot.openingBalanceLedgerAnomaly) {
      anomalies.push({
        invariantCode: 'OPENING_BALANCE_CONSUMED_WITHOUT_LEDGER',
        severity: 'ERROR',
        entityType: 'Customer',
        entityId: cid,
        message: `${cust.customerCode} (${cust.fullName}): openingBalanceConsumed is true without an OPENING_BALANCE ledger entry.`,
      });
    }

    const cached = cacheByCustomer.get(cid);
    if (cached && cached.netBalancePaise !== snapshot.netBalancePaise) {
      anomalies.push({
        invariantCode: 'BALANCE_CACHE_DRIFT',
        severity: 'ERROR',
        entityType: 'CustomerAccountBalance',
        entityId: cid,
        message: `${cust.customerCode}: cached netBalancePaise (${cached.netBalancePaise}) differs from authoritative ledger (${snapshot.netBalancePaise}).`,
      });
    }

    if (
      !cust.openingBalanceConsumed &&
      cust.openingBalanceType !== OPENING_BALANCE_TYPES.NONE &&
      cust.openingBalancePaise > 0
    ) {
      anomalies.push({
        invariantCode: 'OPENING_BALANCE_NOT_MIGRATED',
        severity: 'WARNING',
        entityType: 'Customer',
        entityId: cid,
        message: `${cust.customerCode} (${cust.fullName}) has an unmigrated opening ${cust.openingBalanceType} balance of ₹${(cust.openingBalancePaise / 100).toFixed(2)}.`,
      });
    }
  }

  // Index audit events by entityType:entityId:eventType
  const auditEventKeySet = new Set(
    auditEvents.map((ae) => `${ae.entityType}:${ae.entityId}:${ae.eventType}`)
  );

  // Index ledger entries and detect duplicate ledger entries per source+type
  const ledgerBySourceKey = new Map<string, (typeof ledgerEntries)[number]>();
  const ledgerCountBySourceKey = new Map<string, number>();
  for (const le of ledgerEntries) {
    const key = `${le.sourceType}:${String(le.sourceId)}:${le.entryType}`;
    const count = (ledgerCountBySourceKey.get(key) ?? 0) + 1;
    ledgerCountBySourceKey.set(key, count);
    if (count === 2) {
      anomalies.push({
        invariantCode: 'DUPLICATE_LEDGER_ENTRY_FOR_SOURCE',
        severity: 'ERROR',
        entityType: 'CustomerLedgerEntry',
        entityId: String(le._id),
        message: `Duplicate ledger entries found for ${key}.`,
      });
    }
    ledgerBySourceKey.set(key, le);
  }

  // Group lines & active allocations
  const linesByInvoice = new Map<string, typeof invoiceLines>();
  for (const line of invoiceLines) {
    const k = String(line.invoiceId);
    const list = linesByInvoice.get(k) ?? [];
    list.push(line);
    linesByInvoice.set(k, list);
  }

  const activeAllocByTarget = new Map<string, number>();
  const activeAllocBySource = new Map<string, number>();
  for (const al of allocations) {
    if (al.allocationStatus !== ALLOCATION_STATUS.ACTIVE) continue;
    const tk = `${al.targetType}:${String(al.targetId)}`;
    activeAllocByTarget.set(
      tk,
      (activeAllocByTarget.get(tk) ?? 0) + al.allocatedAmountPaise
    );
    const sk = `${al.creditSourceType}:${String(al.creditSourceId)}`;
    activeAllocBySource.set(
      sk,
      (activeAllocBySource.get(sk) ?? 0) + al.allocatedAmountPaise
    );
  }

  const refundsBySource = new Map<string, number>();
  for (const rf of refunds) {
    for (const part of getRefundSourceAllocations(rf)) {
      const sk = `${part.sourceCreditType}:${part.sourceCreditId}`;
      refundsBySource.set(sk, (refundsBySource.get(sk) ?? 0) + part.amountPaise);
    }
    const le = ledgerBySourceKey.get(
      `${LEDGER_SOURCE_TYPES.REFUND}:${String(rf._id)}:${LEDGER_ENTRY_TYPES.CUSTOMER_REFUND}`
    );
    if (!le || le.amountPaise !== rf.amountPaise) {
      anomalies.push({
        invariantCode: 'REFUND_LEDGER_MISSING',
        severity: 'ERROR',
        entityType: 'CustomerRefund',
        entityId: String(rf._id),
        message: `Refund ${rf.refundNumber} is missing a matching CUSTOMER_REFUND ledger entry.`,
      });
    }
    if (
      !auditEventKeySet.has(
        `CustomerRefund:${String(rf._id)}:${FINANCIAL_AUDIT_EVENT_TYPES.CUSTOMER_REFUND_RECORDED}`
      )
    ) {
      anomalies.push({
        invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
        severity: 'ERROR',
        entityType: 'CustomerRefund',
        entityId: String(rf._id),
        message: `Refund ${rf.refundNumber} is missing its CUSTOMER_REFUND_RECORDED audit event.`,
      });
    }
  }

  const invoiceMap = new Map(invoices.map((i) => [String(i._id), i]));

  // 3, 7, 8, 11: Invoices & lines & ledger & allocations
  for (const inv of invoices) {
    const invId = String(inv._id);
    const lines = linesByInvoice.get(invId) ?? [];
    let computedTotal = 0;
    for (const ln of lines) {
      if (ln.lineType === INVOICE_LINE_TYPES.DISCOUNT) {
        computedTotal -= ln.lineAmountPaise;
      } else {
        computedTotal += ln.lineAmountPaise;
      }
    }
    if (computedTotal !== inv.invoiceTotalPaise) {
      anomalies.push({
        invariantCode: 'INVOICE_LINES_TOTAL_MISMATCH',
        severity: 'ERROR',
        entityType: 'Invoice',
        entityId: invId,
        message: `Invoice ${inv.invoiceNumber || invId}: sum of lines (${computedTotal}) != invoiceTotalPaise (${inv.invoiceTotalPaise}).`,
      });
    }

    const allocated =
      activeAllocByTarget.get(`${ALLOCATION_TARGET_TYPES.INVOICE}:${invId}`) ?? 0;

    if (inv.invoiceStatus === INVOICE_STATUS.POSTED) {
      if (allocated > inv.invoiceTotalPaise) {
        anomalies.push({
          invariantCode: 'INVOICE_OVER_ALLOCATED',
          severity: 'ERROR',
          entityType: 'Invoice',
          entityId: invId,
          message: `Invoice ${inv.invoiceNumber}: allocated (${allocated}) > total (${inv.invoiceTotalPaise}).`,
        });
      }
      if (inv.invoiceTotalPaise > 0) {
        const le = ledgerBySourceKey.get(
          `${LEDGER_SOURCE_TYPES.INVOICE}:${invId}:${LEDGER_ENTRY_TYPES.INVOICE_POSTED}`
        );
        if (!le || le.amountPaise !== inv.invoiceTotalPaise) {
          anomalies.push({
            invariantCode: 'INVOICE_LEDGER_MISMATCH',
            severity: 'ERROR',
            entityType: 'Invoice',
            entityId: invId,
            message: `Posted invoice ${inv.invoiceNumber} is missing a matching INVOICE_POSTED ledger entry.`,
          });
        }
      }
      if (
        !auditEventKeySet.has(
          `Invoice:${invId}:${FINANCIAL_AUDIT_EVENT_TYPES.INVOICE_POSTED}`
        ) &&
        !auditEventKeySet.has(
          `Invoice:${invId}:${FINANCIAL_AUDIT_EVENT_TYPES.SUPPLEMENTAL_INVOICE_POSTED}`
        )
      ) {
        anomalies.push({
          invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
          severity: 'ERROR',
          entityType: 'Invoice',
          entityId: invId,
          message: `Invoice ${inv.invoiceNumber || invId} is missing its posting audit event.`,
        });
      }
    } else if (inv.invoiceStatus === INVOICE_STATUS.VOIDED) {
      if (allocated > 0) {
        anomalies.push({
          invariantCode: 'VOIDED_INVOICE_HAS_ALLOCATIONS',
          severity: 'ERROR',
          entityType: 'Invoice',
          entityId: invId,
          message: `Voided invoice ${inv.invoiceNumber} still has ${allocated} paise active allocations.`,
        });
      }
      if (inv.invoiceTotalPaise > 0) {
        const leRev = ledgerBySourceKey.get(
          `${LEDGER_SOURCE_TYPES.INVOICE}:${invId}:${LEDGER_ENTRY_TYPES.INVOICE_REVERSAL}`
        );
        if (!leRev || leRev.amountPaise !== inv.invoiceTotalPaise) {
          anomalies.push({
            invariantCode: 'VOIDED_INVOICE_REVERSAL_LEDGER_MISSING',
            severity: 'ERROR',
            entityType: 'Invoice',
            entityId: invId,
            message: `Voided invoice ${inv.invoiceNumber} is missing an INVOICE_REVERSAL ledger entry.`,
          });
        }
      }
      if (
        !auditEventKeySet.has(
          `Invoice:${invId}:${FINANCIAL_AUDIT_EVENT_TYPES.INVOICE_VOIDED}`
        )
      ) {
        anomalies.push({
          invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
          severity: 'ERROR',
          entityType: 'Invoice',
          entityId: invId,
          message: `Voided invoice ${inv.invoiceNumber || invId} is missing its INVOICE_VOIDED audit event.`,
        });
      }
    }
  }

  // 4, 9, 10: Payments & allocations
  for (const pay of payments) {
    const pid = String(pay._id);
    const allocated =
      activeAllocBySource.get(`${ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT}:${pid}`) ??
      0;
    const refunded =
      refundsBySource.get(`${ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT}:${pid}`) ?? 0;

    if (pay.paymentStatus === PAYMENT_STATUS.POSTED) {
      if (allocated + refunded > pay.amountPaise) {
        anomalies.push({
          invariantCode: 'PAYMENT_OVER_CONSUMED',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Payment ${pay.paymentNumber}: allocated (${allocated}) + refunded (${refunded}) > amount (${pay.amountPaise}).`,
        });
      }
      const le = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.PAYMENT}:${pid}:${LEDGER_ENTRY_TYPES.PAYMENT_RECEIVED}`
      );
      if (!le || le.amountPaise !== pay.amountPaise) {
        anomalies.push({
          invariantCode: 'PAYMENT_LEDGER_MISMATCH',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Payment ${pay.paymentNumber} is missing a matching PAYMENT_RECEIVED ledger entry.`,
        });
      }
      if (
        !auditEventKeySet.has(
          `CustomerPayment:${pid}:${FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_RECORDED}`
        )
      ) {
        anomalies.push({
          invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Payment ${pay.paymentNumber} is missing its PAYMENT_RECORDED audit event.`,
        });
      }
    } else if (pay.paymentStatus === PAYMENT_STATUS.REVERSED) {
      if (allocated > 0) {
        anomalies.push({
          invariantCode: 'REVERSED_PAYMENT_HAS_ALLOCATIONS',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Reversed payment ${pay.paymentNumber} still has active allocations.`,
        });
      }
      const leRev = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.PAYMENT}:${pid}:${LEDGER_ENTRY_TYPES.PAYMENT_REVERSAL}`
      );
      if (!leRev || leRev.amountPaise !== pay.amountPaise) {
        anomalies.push({
          invariantCode: 'REVERSED_PAYMENT_LEDGER_MISSING',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Reversed payment ${pay.paymentNumber} is missing a PAYMENT_REVERSAL ledger entry.`,
        });
      }
      if (
        !auditEventKeySet.has(
          `CustomerPayment:${pid}:${FINANCIAL_AUDIT_EVENT_TYPES.PAYMENT_REVERSED}`
        )
      ) {
        anomalies.push({
          invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
          severity: 'ERROR',
          entityType: 'CustomerPayment',
          entityId: pid,
          message: `Reversed payment ${pay.paymentNumber} is missing its PAYMENT_REVERSED audit event.`,
        });
      }
    }
  }

  // Check Opening Balance Advance & Opening Due credit/obligation consumption limits
  for (const le of ledgerEntries) {
    if (le.entryType === LEDGER_ENTRY_TYPES.OPENING_ADVANCE) {
      const sid = String(le.sourceId);
      const key = `${ALLOCATION_CREDIT_SOURCE_TYPES.OPENING_ADVANCE}:${sid}`;
      const consumed = (activeAllocBySource.get(key) ?? 0) + (refundsBySource.get(key) ?? 0);
      if (consumed > le.amountPaise) {
        anomalies.push({
          invariantCode: 'CREDIT_SOURCE_OVER_CONSUMED',
          severity: 'ERROR',
          entityType: 'CustomerLedgerEntry',
          entityId: String(le._id),
          message: `Opening advance ${le.entryNumber} is over-consumed (${consumed} > ${le.amountPaise}).`,
        });
      }
    } else if (le.entryType === LEDGER_ENTRY_TYPES.OPENING_DUE) {
      const tid = String(le.sourceId);
      const allocated =
        activeAllocByTarget.get(`${ALLOCATION_TARGET_TYPES.OPENING_DUE}:${tid}`) ?? 0;
      if (allocated > le.amountPaise) {
        anomalies.push({
          invariantCode: 'OBLIGATION_OVER_ALLOCATED',
          severity: 'ERROR',
          entityType: 'CustomerLedgerEntry',
          entityId: String(le._id),
          message: `Opening due ${le.entryNumber} is over-allocated (${allocated} > ${le.amountPaise}).`,
        });
      }
    }
  }

  // 13: Adjustments
  for (const adj of adjustments) {
    const aid = String(adj._id);
    const postType =
      adj.direction === LEDGER_DIRECTIONS.DEBIT
        ? LEDGER_ENTRY_TYPES.DEBIT_ADJUSTMENT
        : LEDGER_ENTRY_TYPES.CREDIT_ADJUSTMENT;
    const postLe = ledgerBySourceKey.get(
      `${LEDGER_SOURCE_TYPES.ADJUSTMENT}:${aid}:${postType}`
    );
    if (!postLe || postLe.amountPaise !== adj.amountPaise) {
      anomalies.push({
        invariantCode: 'ADJUSTMENT_LEDGER_MISSING',
        severity: 'ERROR',
        entityType: 'FinancialAdjustment',
        entityId: aid,
        message: `Adjustment ${adj.adjustmentNumber} is missing its ledger entry.`,
      });
    }
    if (
      !auditEventKeySet.has(
        `FinancialAdjustment:${aid}:${FINANCIAL_AUDIT_EVENT_TYPES.FINANCIAL_ADJUSTMENT_POSTED}`
      )
    ) {
      anomalies.push({
        invariantCode: 'MISSING_FINANCIAL_AUDIT_EVENT',
        severity: 'ERROR',
        entityType: 'FinancialAdjustment',
        entityId: aid,
        message: `Adjustment ${adj.adjustmentNumber} is missing its FINANCIAL_ADJUSTMENT_POSTED audit event.`,
      });
    }
    if (adj.status === ADJUSTMENT_STATUS.POSTED) {
      if (adj.direction === LEDGER_DIRECTIONS.CREDIT) {
        const key = `${ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT}:${aid}`;
        const consumed = (activeAllocBySource.get(key) ?? 0) + (refundsBySource.get(key) ?? 0);
        if (consumed > adj.amountPaise) {
          anomalies.push({
            invariantCode: 'CREDIT_SOURCE_OVER_CONSUMED',
            severity: 'ERROR',
            entityType: 'FinancialAdjustment',
            entityId: aid,
            message: `Credit adjustment ${adj.adjustmentNumber} is over-consumed (${consumed} > ${adj.amountPaise}).`,
          });
        }
      } else {
        const allocated =
          activeAllocByTarget.get(`${ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT}:${aid}`) ?? 0;
        if (allocated > adj.amountPaise) {
          anomalies.push({
            invariantCode: 'OBLIGATION_OVER_ALLOCATED',
            severity: 'ERROR',
            entityType: 'FinancialAdjustment',
            entityId: aid,
            message: `Debit adjustment ${adj.adjustmentNumber} is over-allocated (${allocated} > ${adj.amountPaise}).`,
          });
        }
      }
    }
    if (adj.status === ADJUSTMENT_STATUS.REVERSED) {
      const revLe = ledgerBySourceKey.get(
        `${LEDGER_SOURCE_TYPES.ADJUSTMENT}:${aid}:${LEDGER_ENTRY_TYPES.ADJUSTMENT_REVERSAL}`
      );
      if (!revLe || revLe.amountPaise !== adj.amountPaise) {
        anomalies.push({
          invariantCode: 'ADJUSTMENT_REVERSAL_LEDGER_MISSING',
          severity: 'ERROR',
          entityType: 'FinancialAdjustment',
          entityId: aid,
          message: `Reversed adjustment ${adj.adjustmentNumber} is missing an ADJUSTMENT_REVERSAL ledger entry.`,
        });
      }
    }
  }

  // 5 & 6: Delivery billing lock vs InvoiceDeliverySource integrity
  const lockedItemMap = new Map(
    lockedDeliveryItems.map((d) => [String(d._id), d])
  );
  const activeSourceCountByItem = new Map<string, number>();

  for (const src of invoiceSources) {
    if (src.sourceStatus !== INVOICE_DELIVERY_SOURCE_STATUS.ACTIVE) continue;
    const itemId = String(src.deliveryItemId);
    const nextCnt = (activeSourceCountByItem.get(itemId) ?? 0) + 1;
    activeSourceCountByItem.set(itemId, nextCnt);
    if (nextCnt === 2) {
      anomalies.push({
        invariantCode: 'DUPLICATE_ACTIVE_INVOICE_SOURCE',
        severity: 'ERROR',
        entityType: 'DeliveryItem',
        entityId: itemId,
        message: `DeliveryItem ${itemId} has multiple active InvoiceDeliverySource rows.`,
      });
    }
    const inv = invoiceMap.get(String(src.invoiceId));
    if (!inv || inv.invoiceStatus !== INVOICE_STATUS.POSTED) {
      anomalies.push({
        invariantCode: 'ACTIVE_SOURCE_ON_NON_POSTED_INVOICE',
        severity: 'ERROR',
        entityType: 'InvoiceDeliverySource',
        entityId: String(src._id),
        message: `Active delivery billing source points to non-posted invoice ${String(src.invoiceId)}.`,
      });
    }

    const dItem = lockedItemMap.get(itemId);
    const hasInvalidLockedPickupStatus =
      Boolean(dItem) &&
      dItem!.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP &&
      dItem!.pickupStatus != null &&
      dItem!.pickupStatus !== PICKUP_ITEM_STATUS.COLLECTED &&
      dItem!.pickupStatus !== PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED;
    if (
      !dItem ||
      dItem.billingLockStatus !== DELIVERY_BILLING_LOCK_STATUS.LOCKED ||
      String(dItem.lockedInvoiceId ?? '') !== String(src.invoiceId) ||
      dItem.status !== DELIVERY_ITEM_STATUS.DELIVERED ||
      hasInvalidLockedPickupStatus ||
      dItem.actualAmountPaise !== src.actualAmountPaise
    ) {
      anomalies.push({
        invariantCode: 'SOURCE_DELIVERY_ITEM_MISMATCH',
        severity: 'ERROR',
        entityType: 'DeliveryItem',
        entityId: itemId,
        message: `DeliveryItem ${itemId} lock state or billed amount does not match active InvoiceDeliverySource.`,
      });
    }
  }

  for (const dItem of lockedDeliveryItems) {
    const id = String(dItem._id);
    if (
      dItem.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.UNLOCKED &&
      dItem.lockedInvoiceId
    ) {
      anomalies.push({
        invariantCode: 'UNLOCKED_ITEM_HAS_LOCKED_INVOICE_ID',
        severity: 'ERROR',
        entityType: 'DeliveryItem',
        entityId: id,
        message: `DeliveryItem ${id} is UNLOCKED but still retains lockedInvoiceId.`,
      });
    }
    if (dItem.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      const cnt = activeSourceCountByItem.get(id) ?? 0;
      if (cnt !== 1) {
        anomalies.push({
          invariantCode: 'LOCKED_ITEM_SOURCE_COUNT_MISMATCH',
          severity: 'ERROR',
          entityType: 'DeliveryItem',
          entityId: id,
          message: `Locked DeliveryItem ${id} has ${cnt} active InvoiceDeliverySource rows (expected 1).`,
        });
      }
    }
  }

  const errors = anomalies.filter((a) => a.severity === 'ERROR');
  const warnings = anomalies.filter((a) => a.severity === 'WARNING');

  return {
    checkedAt: new Date().toISOString(),
    healthy: errors.length === 0,
    summary: {
      customersChecked: customers.length,
      invoicesChecked: invoices.length,
      paymentsChecked: payments.length,
      adjustmentsChecked: adjustments.length,
      refundsChecked: refunds.length,
      lockedDeliveryItemsChecked: lockedDeliveryItems.length,
      errorCount: errors.length,
      warningCount: warnings.length,
    },
    anomalies,
  };
}
