import crypto from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  DELIVERY_SHIFTS,
  EMPLOYEE_PROFILE_STATUS,
  OPENING_BALANCE_TYPES,
  ROUTE_STATUS,
  type CustomerStatus,
  type DeliveryShift,
  type OpeningBalanceType,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerAssignmentHistoryModel } from '../models/CustomerAssignmentHistory.ts';
import { CustomerImportBatchModel } from '../models/CustomerImportBatch.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { OpeningBalanceHistoryModel } from '../models/OpeningBalanceHistory.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { isValidIndianMobile, normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';
import { parseCsvRecords } from './csvService.ts';
import {
  countsTowardCustomerLimit,
  getShopUsageSummary,
} from './entitlementService.ts';
import {
  releaseCustomerCapacity,
  reserveCustomerCapacityAndCodes,
  runCapacityTransaction,
} from './shopCounterService.ts';

export type CsvRowPreviewCategory =
  | 'VALID'
  | 'INVALID'
  | 'DUPLICATE_IN_FILE'
  | 'EXISTING_ACTIVE'
  | 'EXISTING_INACTIVE';

export interface ParsedCsvCustomerRow {
  rowNumber: number;
  category: CsvRowPreviewCategory;
  errors: string[];
  warnings: string[];
  customerName: string;
  mobile: string;
  existingMatches: Array<{
    _id: string;
    customerCode: string;
    fullName: string;
    status: string;
  }>;
  normalized?: {
    fullName: string;
    mobile: string;
    whatsappNumber: string;
    addressLine1: string;
    flatNumber: string | null;
    buildingName: string | null;
    locality: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string | null;
    assignedEmployeeId: string | null;
    routeId: string | null;
    preferredShift: DeliveryShift;
    customerSince: string;
    openingBalanceType: OpeningBalanceType;
    openingBalancePaise: number;
    openingBalanceAsOfDate: string | null;
    status: CustomerStatus;
    deliveryInstructions: string | null;
  };
}

export interface CsvPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRowsInFile: number;
  existingActiveMatches: number;
  inactiveCustomerMatches: number;
  requiredCapacity: number;
  availableCapacity: number;
  customerLimit: number;
  canCommitAllValidWithinCapacity: boolean;
  rows: ParsedCsvCustomerRow[];
}

export async function previewCustomerCsvImport(
  shopId: Types.ObjectId | string,
  csvContent: string
): Promise<CsvPreviewResult> {
  const { rows: rawRows } = parseCsvRecords(csvContent);

  const [shop, employees, routes, existingCustomers, usage] = await Promise.all([
    ShopModel.findById(shopId).select('city state').lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode status')
      .lean(),
    DeliveryRouteModel.find({ shopId }).select('_id routeCode status').lean(),
    CustomerModel.find({ shopId })
      .select('_id customerCode fullName mobile whatsappNumber status')
      .lean(),
    getShopUsageSummary(shopId),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  const empByCode = new Map(
    employees.map((e) => [e.employeeCode.toUpperCase(), e])
  );
  const routeByCode = new Map(
    routes.map((r) => [r.routeCode.toUpperCase(), r])
  );

  const existingByMobile = new Map<
    string,
    Array<{
      _id: string;
      customerCode: string;
      fullName: string;
      status: string;
    }>
  >();

  for (const c of existingCustomers) {
    const info = {
      _id: String(c._id),
      customerCode: c.customerCode,
      fullName: c.fullName,
      status: c.status,
    };
    const arr1 = existingByMobile.get(c.mobile) ?? [];
    arr1.push(info);
    existingByMobile.set(c.mobile, arr1);
    if (c.whatsappNumber && c.whatsappNumber !== c.mobile) {
      const arr2 = existingByMobile.get(c.whatsappNumber) ?? [];
      arr2.push(info);
      existingByMobile.set(c.whatsappNumber, arr2);
    }
  }

  const seenMobilesInFile = new Map<string, number>();
  const todayIst = getIstBusinessDateString();

  const evaluatedRows: ParsedCsvCustomerRow[] = [];
  let validRows = 0;
  let invalidRows = 0;
  let duplicateRowsInFile = 0;
  let existingActiveMatches = 0;
  let inactiveCustomerMatches = 0;
  let requiredCapacity = 0;

  for (const row of rawRows) {
    const v = row.values;
    const errors: string[] = [];
    const warnings: string[] = [];

    const fullName = (v.customer_name ?? '').trim();
    if (fullName.length < 2 || fullName.length > 120) {
      errors.push('customer_name must be between 2 and 120 characters.');
    }

    const rawMobile = (v.mobile ?? '').trim();
    const normMobile = normalizeMobile(rawMobile);
    if (!isValidIndianMobile(normMobile)) {
      errors.push('mobile must be a valid 10-digit Indian mobile number.');
    }

    let normWhatsapp = normMobile;
    if ((v.whatsapp_number ?? '').trim()) {
      normWhatsapp = normalizeMobile(v.whatsapp_number);
      if (!isValidIndianMobile(normWhatsapp)) {
        errors.push(
          'whatsapp_number must be a valid 10-digit Indian mobile number.'
        );
      }
    }

    const addressLine1 = (v.address ?? '').trim();
    if (addressLine1.length < 2 || addressLine1.length > 250) {
      errors.push('address must be between 2 and 250 characters.');
    }

    let assignedEmployeeId: string | null = null;
    if ((v.employee_code ?? '').trim()) {
      const emp = empByCode.get(v.employee_code.trim().toUpperCase());
      if (!emp) {
        errors.push(`Unknown employee_code "${v.employee_code}".`);
      } else if (emp.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
        errors.push(`Employee "${v.employee_code}" is INACTIVE.`);
      } else {
        assignedEmployeeId = String(emp._id);
      }
    }

    let routeId: string | null = null;
    if ((v.route_code ?? '').trim()) {
      const route = routeByCode.get(v.route_code.trim().toUpperCase());
      if (!route) {
        errors.push(`Unknown route_code "${v.route_code}".`);
      } else if (route.status !== ROUTE_STATUS.ACTIVE) {
        errors.push(`Route "${v.route_code}" is INACTIVE.`);
      } else {
        routeId = String(route._id);
      }
    }

    const rawShift = (v.preferred_shift ?? 'MORNING').trim().toUpperCase();
    let preferredShift: DeliveryShift = DELIVERY_SHIFTS.MORNING;
    if (rawShift) {
      if (
        rawShift !== DELIVERY_SHIFTS.MORNING &&
        rawShift !== DELIVERY_SHIFTS.EVENING &&
        rawShift !== DELIVERY_SHIFTS.BOTH
      ) {
        errors.push('preferred_shift must be MORNING, EVENING, or BOTH.');
      } else {
        preferredShift = rawShift as DeliveryShift;
      }
    }

    const rawSince = (v.customer_since ?? '').trim() || todayIst;
    if (!isValidBusinessDateString(rawSince)) {
      errors.push('customer_since must be YYYY-MM-DD.');
    }

    const rawStatus = (v.status ?? 'ACTIVE').trim().toUpperCase();
    let status: CustomerStatus = CUSTOMER_STATUS.ACTIVE;
    if (rawStatus) {
      if (
        rawStatus !== CUSTOMER_STATUS.ACTIVE &&
        rawStatus !== CUSTOMER_STATUS.PAUSED &&
        rawStatus !== CUSTOMER_STATUS.INACTIVE
      ) {
        errors.push('status must be ACTIVE, PAUSED, or INACTIVE.');
      } else {
        status = rawStatus as CustomerStatus;
      }
    }

    const rawBalType = (v.opening_balance_type ?? 'NONE')
      .trim()
      .toUpperCase();
    let openingBalanceType: OpeningBalanceType = OPENING_BALANCE_TYPES.NONE;
    if (
      rawBalType !== OPENING_BALANCE_TYPES.NONE &&
      rawBalType !== OPENING_BALANCE_TYPES.DUE &&
      rawBalType !== OPENING_BALANCE_TYPES.ADVANCE
    ) {
      errors.push('opening_balance_type must be NONE, DUE, or ADVANCE.');
    } else {
      openingBalanceType = rawBalType as OpeningBalanceType;
    }

    const rawBalAmt = (v.opening_balance_amount ?? '').trim();
    let openingBalancePaise = 0;
    if (rawBalAmt) {
      const parsedRupees = Number(rawBalAmt);
      if (!Number.isFinite(parsedRupees) || parsedRupees < 0) {
        errors.push(
          'opening_balance_amount must be a valid non-negative number.'
        );
      } else {
        openingBalancePaise = Math.round(parsedRupees * 100);
      }
    }

    if (
      openingBalanceType === OPENING_BALANCE_TYPES.NONE &&
      openingBalancePaise !== 0
    ) {
      errors.push(
        'opening_balance_amount must be 0 when opening_balance_type is NONE.'
      );
    }
    if (
      (openingBalanceType === OPENING_BALANCE_TYPES.DUE ||
        openingBalanceType === OPENING_BALANCE_TYPES.ADVANCE) &&
      openingBalancePaise <= 0
    ) {
      errors.push(
        'opening_balance_amount must be greater than 0 for DUE or ADVANCE.'
      );
    }

    let openingBalanceAsOfDate: string | null = null;
    if ((v.opening_balance_date ?? '').trim()) {
      const d = v.opening_balance_date.trim();
      if (!isValidBusinessDateString(d)) {
        errors.push('opening_balance_date must be YYYY-MM-DD.');
      } else {
        openingBalanceAsOfDate = d;
      }
    } else if (openingBalanceType !== OPENING_BALANCE_TYPES.NONE) {
      openingBalanceAsOfDate = todayIst;
    }

    // Duplicate & existing customer checks
    let category: CsvRowPreviewCategory = 'VALID';
    const existingMatches = normMobile
      ? existingByMobile.get(normMobile) ?? []
      : [];

    if (errors.length > 0) {
      category = 'INVALID';
      invalidRows += 1;
    } else if (seenMobilesInFile.has(normMobile)) {
      category = 'DUPLICATE_IN_FILE';
      warnings.push(
        `Duplicate mobile number in CSV (first appeared on row ${seenMobilesInFile.get(normMobile)}).`
      );
      duplicateRowsInFile += 1;
    } else if (existingMatches.length > 0) {
      const hasInactive = existingMatches.some(
        (m) => m.status === CUSTOMER_STATUS.INACTIVE
      );
      const hasActiveOrPaused = existingMatches.some(
        (m) => m.status !== CUSTOMER_STATUS.INACTIVE
      );

      if (hasInactive && !hasActiveOrPaused) {
        category = 'EXISTING_INACTIVE';
        warnings.push(
          `Matches inactive customer (${existingMatches[0].customerCode}). Import will skip auto-reactivation; reactivate separately from Customers.`
        );
        inactiveCustomerMatches += 1;
      } else {
        category = 'EXISTING_ACTIVE';
        warnings.push(
          `Matches existing shop customer (${existingMatches[0].customerCode}). Skipped by default unless explicitly confirmed as a shared family mobile.`
        );
        existingActiveMatches += 1;
      }
    } else {
      validRows += 1;
      if (countsTowardCustomerLimit(status)) {
        requiredCapacity += 1;
      }
    }

    if (normMobile && !seenMobilesInFile.has(normMobile)) {
      seenMobilesInFile.set(normMobile, row.rowNumber);
    }

    evaluatedRows.push({
      rowNumber: row.rowNumber,
      category,
      errors,
      warnings,
      customerName: fullName,
      mobile: normMobile || rawMobile,
      existingMatches,
      normalized:
        errors.length === 0
          ? {
              fullName,
              mobile: normMobile,
              whatsappNumber: normWhatsapp,
              addressLine1,
              flatNumber: v.flat_number?.trim() || null,
              buildingName: v.building_name?.trim() || null,
              locality: v.locality?.trim() || null,
              landmark: v.landmark?.trim() || null,
              city: v.city?.trim() || shop.city,
              state: v.state?.trim() || shop.state,
              postalCode: v.postal_code?.trim() || null,
              assignedEmployeeId,
              routeId,
              preferredShift,
              customerSince: rawSince,
              openingBalanceType,
              openingBalancePaise,
              openingBalanceAsOfDate,
              status,
              deliveryInstructions: v.delivery_instructions?.trim() || null,
            }
          : undefined,
    });
  }

  return {
    totalRows: evaluatedRows.length,
    validRows,
    invalidRows,
    duplicateRowsInFile,
    existingActiveMatches,
    inactiveCustomerMatches,
    requiredCapacity,
    availableCapacity: usage.remainingCustomerSlots,
    customerLimit: usage.customerLimit,
    canCommitAllValidWithinCapacity:
      requiredCapacity <= usage.remainingCustomerSlots,
    rows: evaluatedRows,
  };
}

function computeImportPayloadHash(
  csvContent: string,
  allowSharedMobileRows?: number[]
): string {
  const normalizedAllow = Array.from(
    new Set(allowSharedMobileRows ?? [])
  ).sort((a, b) => a - b);
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        csvContent,
        allowSharedMobileRows: normalizedAllow,
      }),
      'utf8'
    )
    .digest('hex');
}

function assertIdempotentPayloadMatch(
  existingBatch: {
    _id: unknown;
    payloadHash?: string | null;
    summary: Record<string, unknown>;
  },
  payloadHash: string
) {
  if (existingBatch.payloadHash && existingBatch.payloadHash !== payloadHash) {
    throw new AppError(
      409,
      'IDEMPOTENCY_KEY_CONFLICT',
      'This idempotency key was already used with a different CSV import payload.'
    );
  }
  return {
    idempotentReplay: true,
    batchId: String(existingBatch._id),
    ...(existingBatch.summary as Record<string, unknown>),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

export async function commitCustomerCsvImport(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: {
    csvContent: string;
    idempotencyKey: string;
    allowSharedMobileRows?: number[];
  }
) {
  const key = input.idempotencyKey.trim();
  if (!key || key.length < 4) {
    throw new AppError(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'An idempotency key is required for CSV import commits.'
    );
  }

  const payloadHash = computeImportPayloadHash(
    input.csvContent,
    input.allowSharedMobileRows
  );

  // Idempotent replay check: return existing batch summary only when payload matches
  const existingBatch = await CustomerImportBatchModel.findOne({
    shopId,
    idempotencyKey: key,
  }).lean();
  if (existingBatch) {
    return assertIdempotentPayloadMatch(
      existingBatch as unknown as {
        _id: unknown;
        payloadHash?: string | null;
        summary: Record<string, unknown>;
      },
      payloadHash
    );
  }

  const preview = await previewCustomerCsvImport(shopId, input.csvContent);
  const sharedAllowSet = new Set(input.allowSharedMobileRows ?? []);

  // Never auto-reactivate inactive matches or auto-overwrite existing customers
  const rowsToImport: ParsedCsvCustomerRow[] = [];
  const skippedRows: Array<{ rowNumber: number; reason: string }> = [];
  const failedRows: Array<{ rowNumber: number; reason: string }> = [];

  for (const row of preview.rows) {
    if (row.category === 'INVALID') {
      failedRows.push({
        rowNumber: row.rowNumber,
        reason: row.errors.join(' '),
      });
    } else if (row.category === 'DUPLICATE_IN_FILE') {
      skippedRows.push({
        rowNumber: row.rowNumber,
        reason: row.warnings.join(' '),
      });
    } else if (row.category === 'EXISTING_INACTIVE') {
      skippedRows.push({
        rowNumber: row.rowNumber,
        reason:
          'Skipped inactive match (auto-reactivation via CSV is disabled; reactivate manually).',
      });
    } else if (row.category === 'EXISTING_ACTIVE') {
      if (sharedAllowSet.has(row.rowNumber) && row.normalized) {
        rowsToImport.push(row);
      } else {
        skippedRows.push({
          rowNumber: row.rowNumber,
          reason: row.warnings.join(' '),
        });
      }
    } else if (row.category === 'VALID' && row.normalized) {
      rowsToImport.push(row);
    }
  }

  if (rowsToImport.length === 0) {
    const emptySummary = {
      totalRows: preview.totalRows,
      importedCount: 0,
      skippedCount: skippedRows.length,
      failedCount: failedRows.length,
      skippedRows,
      failedRows,
      importedCustomerCodes: [],
    };
    try {
      const [batch] = await CustomerImportBatchModel.create([
        {
          shopId,
          idempotencyKey: key,
          payloadHash,
          createdBy: actorUserId,
          totalRows: preview.totalRows,
          importedCount: 0,
          skippedCount: skippedRows.length,
          failedCount: failedRows.length,
          summary: emptySummary,
          createdCustomerIds: [],
        },
      ]);
      return {
        idempotentReplay: false,
        batchId: String(batch._id),
        ...emptySummary,
      };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        const winner = await CustomerImportBatchModel.findOne({
          shopId,
          idempotencyKey: key,
        }).lean();
        if (winner) {
          return assertIdempotentPayloadMatch(
            winner as unknown as {
              _id: unknown;
              payloadHash?: string | null;
              summary: Record<string, unknown>;
            },
            payloadHash
          );
        }
      }
      throw error;
    }
  }

  const capacityDelta = rowsToImport.filter((r) =>
    countsTowardCustomerLimit(r.normalized!.status)
  ).length;
  const effectiveDate = getIstBusinessDateString();

  try {
    return await runCapacityTransaction(async (session) => {
      // Re-check idempotency inside transaction against concurrent duplicate commits
      const dupBatch = await CustomerImportBatchModel.findOne({
        shopId,
        idempotencyKey: key,
      })
        .session(session ?? null)
        .lean();
      if (dupBatch) {
        return assertIdempotentPayloadMatch(
          dupBatch as unknown as {
            _id: unknown;
            payloadHash?: string | null;
            summary: Record<string, unknown>;
          },
          payloadHash
        );
      }

    const { customerCodes } = await reserveCustomerCapacityAndCodes(
      shopId,
      capacityDelta,
      rowsToImport.length,
      session
    );

    try {
      const now = new Date();
      const customerDocs = rowsToImport.map((row, index) => {
        const n = row.normalized!;
        return {
          shopId,
          customerCode: customerCodes[index],
          fullName: n.fullName,
          mobile: n.mobile,
          whatsappNumber: n.whatsappNumber,
          addressLine1: n.addressLine1,
          flatNumber: n.flatNumber,
          buildingName: n.buildingName,
          locality: n.locality,
          landmark: n.landmark,
          city: n.city,
          state: n.state,
          postalCode: n.postalCode,
          assignedEmployeeId: n.assignedEmployeeId
            ? new mongoose.Types.ObjectId(n.assignedEmployeeId)
            : null,
          routeId: n.routeId ? new mongoose.Types.ObjectId(n.routeId) : null,
          preferredShift: n.preferredShift,
          deliveryInstructions: n.deliveryInstructions,
          customerSince: n.customerSince,
          openingBalancePaise: n.openingBalancePaise,
          openingBalanceType: n.openingBalanceType,
          openingBalanceAsOfDate: n.openingBalanceAsOfDate,
          openingBalanceConsumed: false,
          status: n.status,
          pausedAt: n.status === CUSTOMER_STATUS.PAUSED ? now : null,
          deactivatedAt: n.status === CUSTOMER_STATUS.INACTIVE ? now : null,
          deactivatedBy:
            n.status === CUSTOMER_STATUS.INACTIVE
              ? new mongoose.Types.ObjectId(String(actorUserId))
              : null,
          createdBy: actorUserId,
          updatedBy: actorUserId,
        };
      });

      const createdCustomers = session
        ? await CustomerModel.insertMany(customerDocs, { session })
        : await CustomerModel.insertMany(customerDocs);

      const statusHistoryDocs = createdCustomers.map((c) => ({
        shopId,
        customerId: c._id,
        previousStatus: null,
        newStatus: c.status,
        reason: 'Imported via CSV',
        effectiveDate,
        changedBy: actorUserId,
        changedAt: now,
        safeMetadata: { customerCode: c.customerCode, source: 'CSV_IMPORT' },
      }));
      if (session) {
        await CustomerStatusHistoryModel.insertMany(statusHistoryDocs, { session });
      } else {
        await CustomerStatusHistoryModel.insertMany(statusHistoryDocs);
      }

      const assignmentDocs = createdCustomers
        .filter((c) => c.assignedEmployeeId || c.routeId)
        .map((c) => ({
          shopId,
          customerId: c._id,
          previousEmployeeId: null,
          newEmployeeId: c.assignedEmployeeId ?? null,
          previousRouteId: null,
          newRouteId: c.routeId ?? null,
          reason: 'Initial assignment via CSV import',
          effectiveDate,
          changedBy: actorUserId,
        }));
      if (assignmentDocs.length > 0) {
        if (session) {
          await CustomerAssignmentHistoryModel.insertMany(assignmentDocs, { session });
        } else {
          await CustomerAssignmentHistoryModel.insertMany(assignmentDocs);
        }
      }

      const balanceDocs = createdCustomers
        .filter((c) => c.openingBalanceType !== OPENING_BALANCE_TYPES.NONE)
        .map((c) => ({
          shopId,
          customerId: c._id,
          previousType: null,
          newType: c.openingBalanceType,
          previousAmountPaise: 0,
          newAmountPaise: c.openingBalancePaise,
          effectiveDate: c.openingBalanceAsOfDate ?? effectiveDate,
          notes: 'Imported via CSV',
          changedBy: actorUserId,
          changedAt: now,
        }));
      if (balanceDocs.length > 0) {
        if (session) {
          await OpeningBalanceHistoryModel.insertMany(balanceDocs, { session });
        } else {
          await OpeningBalanceHistoryModel.insertMany(balanceDocs);
        }
      }

      const summary = {
        totalRows: preview.totalRows,
        importedCount: createdCustomers.length,
        skippedCount: skippedRows.length,
        failedCount: failedRows.length,
        skippedRows,
        failedRows,
        importedCustomerCodes: createdCustomers.map((c) => c.customerCode),
      };

      const createdBatch = await CustomerImportBatchModel.create(
        [
          {
            shopId,
            idempotencyKey: key,
            payloadHash,
            createdBy: actorUserId,
            totalRows: preview.totalRows,
            importedCount: createdCustomers.length,
            skippedCount: skippedRows.length,
            failedCount: failedRows.length,
            summary,
            createdCustomerIds: createdCustomers.map((c) => c._id),
          },
        ],
        session ? { session } : undefined
      );
      const batch = Array.isArray(createdBatch) ? createdBatch[0] : createdBatch;

      await recordAuditLog({
        shopId,
        actorUserId,
        action: 'CUSTOMERS_CSV_IMPORTED',
        entityType: 'CustomerImportBatch',
        entityId: String(batch._id),
        metadata: {
          totalRows: preview.totalRows,
          importedCount: createdCustomers.length,
          skippedCount: skippedRows.length,
          failedCount: failedRows.length,
          capacityReserved: capacityDelta,
        },
        session,
      });

      return {
        idempotentReplay: false,
        batchId: String(batch._id),
        ...summary,
      };
    } catch (error) {
      if (!session && capacityDelta > 0) {
        await releaseCustomerCapacity(shopId, capacityDelta).catch(() => {});
      }
      throw error;
    }
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const winner = await CustomerImportBatchModel.findOne({
        shopId,
        idempotencyKey: key,
      }).lean();
      if (winner) {
        return assertIdempotentPayloadMatch(
          winner as unknown as {
            _id: unknown;
            payloadHash?: string | null;
            summary: Record<string, unknown>;
          },
          payloadHash
        );
      }
    }
    throw error;
  }
}
