import type { Request, Response } from 'express';
import {
  createExpense,
  createExpenseCategory,
  getExpenseDetail,
  initializeDefaultExpenseCategories,
  listExpenseCategories,
  listExpenses,
  reverseExpense,
  updateExpenseCategory,
} from '../services/expenseService.ts';
import { buildExpensesCsv } from '../services/financeCsvService.ts';
import { sendSuccess } from '../utils/response.ts';

export async function handleListExpenseCategories(req: Request, res: Response) {
  const items = await listExpenseCategories(req.tenantShopId!);
  sendSuccess(res, { items });
}

export async function handleInitializeDefaultExpenseCategories(
  req: Request,
  res: Response
) {
  const items = await initializeDefaultExpenseCategories(
    req.tenantShopId!,
    req.auth!.user._id
  );
  sendSuccess(res, { items });
}

export async function handleCreateExpenseCategory(req: Request, res: Response) {
  const category = await createExpenseCategory(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, { category }, 201);
}

export async function handleUpdateExpenseCategory(req: Request, res: Response) {
  const category = await updateExpenseCategory(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, { category });
}

export async function handleListExpenses(req: Request, res: Response) {
  const q = req.query as {
    fromDate?: string;
    toDate?: string;
    expenseCategoryId?: string;
    paymentMethod?: string;
    expenseStatus?: string;
    search?: string;
    page?: number;
    limit?: number;
  };
  const result = await listExpenses({
    shopId: req.tenantShopId!,
    ...q,
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
  });
  sendSuccess(res, {
    items: result.items,
    totalPostedPaise: result.totalPostedPaise,
    pagination: result.pagination,
  });
}

export async function handleExportExpensesCsv(req: Request, res: Response) {
  const q = req.query as {
    fromDate?: string;
    toDate?: string;
    expenseCategoryId?: string;
    paymentMethod?: string;
    expenseStatus?: string;
    search?: string;
  };
  const result = await listExpenses({
    shopId: req.tenantShopId!,
    ...q,
    page: 1,
    limit: 5000,
  });
  const csv = buildExpensesCsv(
    result.allItems as unknown as Array<Record<string, unknown>>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-expenses.csv"'
  );
  res.status(200).send(csv);
}

export async function handleCreateExpense(req: Request, res: Response) {
  const result = await createExpense(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleGetExpenseDetail(req: Request, res: Response) {
  const expense = await getExpenseDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, { expense });
}

export async function handleReverseExpense(req: Request, res: Response) {
  const result = await reverseExpense(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}
