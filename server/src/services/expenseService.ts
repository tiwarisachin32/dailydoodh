import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_STATUS,
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
  FINANCIAL_AUDIT_EVENT_TYPES,
  MAX_FINANCIAL_TRANSACTION_PAISE,
  type ExpenseCategoryStatus,
  type PaymentMethod,
  type UserRole,
} from '../constants/domain.ts';
import { ExpenseModel } from '../models/Expense.ts';
import { ExpenseCategoryModel } from '../models/ExpenseCategory.ts';
import { ShopModel } from '../models/Shop.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  allocateFinancialNumber,
  assertSafePositivePaise,
  checkFinancialIdempotentReplay,
  recordFinancialAuditEvent,
  runFinancialTransaction,
  saveFinancialIdempotentResponse,
} from './financialCoreService.ts';

const EXPENSE_CATEGORY_SEMANTIC_ALIASES = new Map<string, string>([
  ['milk procurement', 'milk purchase'],
  ['milk buying', 'milk purchase'],
  ['fuel & transport', 'fuel / delivery'],
  ['fuel and transport', 'fuel / delivery'],
  ['delivery / fuel', 'fuel / delivery'],
  ['delivery & fuel', 'fuel / delivery'],
  ['ice & cold storage', 'ice & cooling'],
  ['ice and cooling', 'ice & cooling'],
  ['packaging / bottles', 'packaging'],
  ['bottles / packaging', 'packaging'],
  ['staff salary', 'salary / wages'],
  ['wages / salary', 'salary / wages'],
  ['shop rent', 'rent / utilities'],
  ['utilities / rent', 'rent / utilities'],
  ['other expenses', 'miscellaneous'],
  ['misc', 'miscellaneous'],
]);

export function normalizeExpenseCategoryAlias(name: string): string {
  const collapsed = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return EXPENSE_CATEGORY_SEMANTIC_ALIASES.get(collapsed) ?? collapsed;
}

export async function ensureDefaultExpenseCategories(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  session?: ClientSession
) {
  const existing = await ExpenseCategoryModel.find({ shopId })
    .select('name normalizedName')
    .session(session ?? null)
    .lean();
  const existingSet = new Set(
    existing.map((c) => normalizeExpenseCategoryAlias(c.normalizedName || c.name))
  );

  for (const name of DEFAULT_EXPENSE_CATEGORIES) {
    const normalized = name.trim().toLowerCase();
    const aliasNormalized = normalizeExpenseCategoryAlias(name);
    if (existingSet.has(normalized) || existingSet.has(aliasNormalized)) continue;

    const categoryCode = await allocateFinancialNumber({
      shopId,
      kind: 'EXPENSE_CATEGORY',
      session,
    });

    try {
      await ExpenseCategoryModel.create(
        [
          {
            shopId,
            name,
            normalizedName: normalized,
            categoryCode,
            status: EXPENSE_CATEGORY_STATUS.ACTIVE,
            isDefault: true,
            createdBy: actorUserId,
          },
        ],
        session ? { session } : undefined
      );
      existingSet.add(normalized);
      existingSet.add(aliasNormalized);
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? (error as { code?: number }).code
          : undefined;
      if (code !== 11000) throw error;
    }
  }
}

export async function initializeDefaultExpenseCategories(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string
) {
  await runFinancialTransaction(async (session) => {
    await ensureDefaultExpenseCategories(shopId, actorUserId, session);
  });
  return ExpenseCategoryModel.find({ shopId })
    .sort({ status: 1, name: 1 })
    .lean();
}

export async function listExpenseCategories(shopId: Types.ObjectId | string) {
  return ExpenseCategoryModel.find({ shopId })
    .sort({ status: 1, name: 1 })
    .lean();
}

export async function createExpenseCategory(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: { name: string }
) {
  const name = input.name.trim();
  const normalizedName = name.toLowerCase();
  const aliasKey = normalizeExpenseCategoryAlias(name);
  const existingAll = await ExpenseCategoryModel.find({ shopId })
    .select('name normalizedName')
    .lean();
  const dup = existingAll.find(
    (c) =>
      c.normalizedName === normalizedName ||
      normalizeExpenseCategoryAlias(c.normalizedName || c.name) === aliasKey
  );
  if (dup) {
    throw new AppError(
      409,
      'EXPENSE_CATEGORY_EXISTS',
      `An expense category matching "${dup.name}" already exists.`
    );
  }

  const categoryCode = await allocateFinancialNumber({
    shopId,
    kind: 'EXPENSE_CATEGORY',
  });

  const created = await ExpenseCategoryModel.create({
    shopId,
    name,
    normalizedName,
    categoryCode,
    status: EXPENSE_CATEGORY_STATUS.ACTIVE,
    isDefault: false,
    createdBy: actorUserId,
  });

  await recordFinancialAuditEvent({
    shopId,
    actorUserId,
    actorRole,
    entityType: 'ExpenseCategory',
    entityId: String(created._id),
    eventType: FINANCIAL_AUDIT_EVENT_TYPES.EXPENSE_CATEGORY_CREATED,
    newValues: { name: created.name, categoryCode },
  });

  return created.toJSON();
}

export async function updateExpenseCategory(
  shopId: Types.ObjectId | string,
  categoryId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    name?: string;
    status?: ExpenseCategoryStatus;
  }
) {
  const cat = await ExpenseCategoryModel.findOne({ _id: categoryId, shopId });
  if (!cat) {
    throw new AppError(404, 'EXPENSE_CATEGORY_NOT_FOUND', 'Expense category not found.');
  }

  const previous = { name: cat.name, status: cat.status };
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    const normalized = trimmed.toLowerCase();
    const aliasKey = normalizeExpenseCategoryAlias(trimmed);
    if (normalized !== cat.normalizedName) {
      const others = await ExpenseCategoryModel.find({
        shopId,
        _id: { $ne: cat._id },
      })
        .select('name normalizedName')
        .lean();
      const dup = others.find(
        (c) =>
          c.normalizedName === normalized ||
          normalizeExpenseCategoryAlias(c.normalizedName || c.name) === aliasKey
      );
      if (dup) {
        throw new AppError(
          409,
          'EXPENSE_CATEGORY_EXISTS',
          `An expense category matching "${dup.name}" already exists.`
        );
      }
      cat.name = trimmed;
      cat.normalizedName = normalized;
    }
  }
  if (input.status !== undefined) {
    cat.status = input.status;
  }
  cat.updatedBy = new mongoose.Types.ObjectId(String(actorUserId));
  await cat.save();

  await recordFinancialAuditEvent({
    shopId,
    actorUserId,
    actorRole,
    entityType: 'ExpenseCategory',
    entityId: String(cat._id),
    eventType: FINANCIAL_AUDIT_EVENT_TYPES.EXPENSE_CATEGORY_UPDATED,
    previousValues: previous,
    newValues: { name: cat.name, status: cat.status },
  });

  return cat.toJSON();
}

export async function createExpense(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    expenseCategoryId: string;
    expenseDate?: string;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    vendorName?: string | null;
    referenceNumber?: string | null;
    description?: string | null;
    operationId: string;
  }
) {
  assertSafePositivePaise(
    input.amountPaise,
    MAX_FINANCIAL_TRANSACTION_PAISE,
    'Expense amount'
  );
  const todayIst = getIstBusinessDateString();
  const expenseDate = input.expenseDate?.trim() || todayIst;
  if (!isValidBusinessDateString(expenseDate) || expenseDate > todayIst) {
    throw new AppError(
      400,
      'INVALID_EXPENSE_DATE',
      'Expense date must be a valid non-future YYYY-MM-DD business date.'
    );
  }

  return runFinancialTransaction(async (session) => {
    const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'CREATE_EXPENSE',
      idempotencyKey: input.operationId,
      payload: {
        expenseCategoryId: input.expenseCategoryId,
        expenseDate,
        amountPaise: input.amountPaise,
        paymentMethod: input.paymentMethod,
        vendorName: input.vendorName?.trim() || null,
        referenceNumber: input.referenceNumber?.trim() || null,
      },
      session,
    });
    if (replay.replayed) return replay.response;

    const shop = await ShopModel.findById(shopId).session(session ?? null).lean();
    if (!shop) {
      throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
    }

    const category = await ExpenseCategoryModel.findOne({
      _id: input.expenseCategoryId,
      shopId,
    })
      .session(session ?? null)
      .lean();
    if (!category) {
      throw new AppError(404, 'EXPENSE_CATEGORY_NOT_FOUND', 'Expense category not found.');
    }
    if (category.status !== EXPENSE_CATEGORY_STATUS.ACTIVE) {
      throw new AppError(
        409,
        'EXPENSE_CATEGORY_INACTIVE',
        'Inactive expense categories cannot be used for new expenses.'
      );
    }

    const expenseNumber = await allocateFinancialNumber({
      shopId,
      kind: 'EXPENSE',
      monthTag: expenseDate.slice(0, 7),
      prefixOverride: shop.expensePrefix,
      session,
    });

    const createdDocs = await ExpenseModel.create(
      [
        {
          shopId,
          expenseNumber,
          expenseCategoryId: category._id,
          categoryNameSnapshot: category.name,
          expenseDate,
          amountPaise: input.amountPaise,
          currency: shop.currency || 'INR',
          paymentMethod: input.paymentMethod,
          vendorName: input.vendorName?.trim() || null,
          referenceNumber: input.referenceNumber?.trim() || null,
          description: input.description?.trim() || null,
          paymentStatus: EXPENSE_PAYMENT_STATUS.PAID,
          expenseStatus: EXPENSE_STATUS.POSTED,
          operationId: input.operationId,
          createdBy: actorUserId,
          version: 1,
        },
      ],
      session ? { session } : undefined
    );
    const createdExpense = Array.isArray(createdDocs)
      ? createdDocs[0]
      : createdDocs;

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      entityType: 'Expense',
      entityId: String(createdExpense._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.EXPENSE_POSTED,
      operationId: input.operationId,
      businessDate: expenseDate,
      newValues: {
        expenseNumber,
        categoryName: category.name,
        amountPaise: input.amountPaise,
        paymentMethod: input.paymentMethod,
      },
      session,
    });

    const result = { expense: createdExpense.toJSON() };
    await saveFinancialIdempotentResponse({
      shopId,
      actorUserId,
      operationType: 'CREATE_EXPENSE',
      idempotencyKey: input.operationId,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function listExpenses(params: {
  shopId: Types.ObjectId | string;
  fromDate?: string;
  toDate?: string;
  expenseCategoryId?: string;
  paymentMethod?: string;
  expenseStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const filter: Record<string, unknown> = { shopId: params.shopId };
  if (params.expenseCategoryId) filter.expenseCategoryId = params.expenseCategoryId;
  if (params.paymentMethod) filter.paymentMethod = params.paymentMethod;
  if (params.expenseStatus) filter.expenseStatus = params.expenseStatus;
  if (params.fromDate || params.toDate) {
    const r: Record<string, string> = {};
    if (params.fromDate) r.$gte = params.fromDate;
    if (params.toDate) r.$lte = params.toDate;
    filter.expenseDate = r;
  }
  if (params.search?.trim()) {
    const q = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { expenseNumber: { $regex: q, $options: 'i' } },
      { categoryNameSnapshot: { $regex: q, $options: 'i' } },
      { vendorName: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ];
  }

  const allItems = await ExpenseModel.find(filter)
    .sort({ expenseDate: -1, createdAt: -1 })
    .lean();

  const totalPostedPaise = allItems
    .filter((e) => e.expenseStatus === EXPENSE_STATUS.POSTED)
    .reduce((sum, e) => sum + Number(e.amountPaise ?? 0), 0);

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(200, Math.max(1, params.limit ?? 50));
  const total = allItems.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const items = allItems.slice((page - 1) * limit, page * limit);

  return {
    items,
    allItems,
    totalPostedPaise,
    pagination: { page, limit, total, totalPages },
  };
}

export async function getExpenseDetail(
  shopId: Types.ObjectId | string,
  expenseId: string
) {
  const expense = await ExpenseModel.findOne({ _id: expenseId, shopId }).lean();
  if (!expense) {
    throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense record not found.');
  }
  return expense;
}

export async function reverseExpense(
  shopId: Types.ObjectId | string,
  expenseId: string,
  actorUserId: Types.ObjectId | string,
  actorRole: UserRole,
  input: {
    expectedVersion: number;
    reason: string;
    confirm: boolean;
    operationId?: string;
  }
) {
  if (!input.confirm) {
    throw new AppError(
      400,
      'CONFIRMATION_REQUIRED',
      'Explicit confirmation is required to reverse a posted expense.'
    );
  }

  return runFinancialTransaction(async (session) => {
    let payloadHash: string | null = null;
    if (input.operationId) {
      const replay = await checkFinancialIdempotentReplay<Record<string, unknown>>({
        shopId,
        actorUserId,
        operationType: 'REVERSE_EXPENSE',
        idempotencyKey: input.operationId,
        payload: {
          expenseId,
          expectedVersion: input.expectedVersion,
          reason: input.reason.trim(),
        },
        session,
      });
      if (replay.replayed) return replay.response;
      payloadHash = replay.payloadHash;
    }

    const expense = await ExpenseModel.findOne({
      _id: expenseId,
      shopId,
    }).session(session ?? null);
    if (!expense) {
      throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense record not found.');
    }
    if (expense.expenseStatus === EXPENSE_STATUS.REVERSED) {
      throw new AppError(409, 'EXPENSE_ALREADY_REVERSED', 'Expense is already reversed.');
    }
    if (expense.version !== input.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Expense was modified concurrently. Refresh and retry.'
      );
    }

    expense.expenseStatus = EXPENSE_STATUS.REVERSED;
    expense.reversedBy = new mongoose.Types.ObjectId(String(actorUserId));
    expense.reversedAt = new Date();
    expense.reversalReason = input.reason.trim();
    expense.version += 1;
    await expense.save(session ? { session } : undefined);

    await recordFinancialAuditEvent({
      shopId,
      actorUserId,
      actorRole,
      entityType: 'Expense',
      entityId: String(expense._id),
      eventType: FINANCIAL_AUDIT_EVENT_TYPES.EXPENSE_REVERSED,
      operationId: input.operationId?.trim() || null,
      businessDate: getIstBusinessDateString(),
      previousValues: { expenseStatus: EXPENSE_STATUS.POSTED },
      newValues: {
        expenseStatus: EXPENSE_STATUS.REVERSED,
        expenseNumber: expense.expenseNumber,
      },
      reason: expense.reversalReason,
      session,
    });

    const result = { expense: expense.toJSON() };
    if (input.operationId && payloadHash) {
      await saveFinancialIdempotentResponse({
        shopId,
        actorUserId,
        operationType: 'REVERSE_EXPENSE',
        idempotencyKey: input.operationId,
        payloadHash,
        responseBody: result,
        session,
      });
    }

    return result;
  });
}
