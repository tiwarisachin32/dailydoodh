import type { Request, Response } from 'express';
import {
  EMPLOYEE_PROFILE_STATUS,
  USER_ROLES,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ShopModel } from '../models/Shop.ts';
import { computeAuthoritativeCustomerAccount } from '../services/customerAccountService.ts';
import { recordCustomerPayment } from '../services/paymentService.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import { sendSuccess } from '../utils/response.ts';

async function resolveActiveEmployeeWithScope(req: Request) {
  const shopId = req.tenantShopId!;
  const profile = await EmployeeProfileModel.findOne({
    shopId,
    userId: req.auth!.user._id,
  }).lean();

  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'EMPLOYEE_INACTIVE',
      'Active employee profile is required.'
    );
  }

  return {
    shopId,
    profile,
    permissions: normalizeEmployeePermissions(profile.permissions),
  };
}

async function assertEmployeeCustomerAccess(
  shopId: string,
  employeeProfileId: string,
  customerId: string
) {
  const customer = await CustomerModel.findOne({
    _id: customerId,
    shopId,
  })
    .select('_id customerCode fullName assignedEmployeeId routeId status')
    .lean();

  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  if (String(customer.assignedEmployeeId ?? '') !== employeeProfileId) {
    throw new AppError(
      403,
      'CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE',
      'You can only access customers assigned to you.'
    );
  }
  return customer;
}

export async function handleEmployeeGetCustomerBalance(
  req: Request,
  res: Response
) {
  const { shopId, profile, permissions } = await resolveActiveEmployeeWithScope(req);
  if (!permissions.canViewAssignedCustomerBalance) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view customer financial balances.'
    );
  }

  const customer = await assertEmployeeCustomerAccess(
    String(shopId),
    String(profile._id),
    req.params.id
  );
  const account = await computeAuthoritativeCustomerAccount(
    shopId,
    String(customer._id)
  );

  // Scoped DTO: no product rates or full shop revenue exposure
  sendSuccess(res, {
    customer: {
      _id: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
    },
    balance: {
      netBalancePaise: account.netBalancePaise,
      outstandingObligationsPaise: account.outstandingObligationsPaise,
      unappliedAdvancePaise: account.unappliedAdvancePaise,
      openingDuesRemainingPaise: account.openingDuesRemainingPaise,
      outstandingInvoicesPaise: account.outstandingInvoicesPaise,
    },
  });
}

export async function handleEmployeeCollectPayment(
  req: Request,
  res: Response
) {
  const { shopId, profile, permissions } = await resolveActiveEmployeeWithScope(req);
  if (!permissions.canCollectPayment) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to collect customer payments.'
    );
  }

  const shop = await ShopModel.findById(shopId)
    .select('allowEmployeePaymentCollection')
    .lean();
  if (!shop || !shop.allowEmployeePaymentCollection) {
    throw new AppError(
      403,
      'SHOP_EMPLOYEE_COLLECTION_DISABLED',
      'Shop owner has disabled employee payment collection.'
    );
  }

  await assertEmployeeCustomerAccess(
    String(shopId),
    String(profile._id),
    req.body.customerId
  );

  const result = await recordCustomerPayment(
    shopId,
    req.auth!.user._id,
    USER_ROLES.DELIVERY_EMPLOYEE,
    {
      customerId: req.body.customerId,
      amountPaise: req.body.amountPaise,
      paymentDate: getIstBusinessDateString(),
      paymentMethod: req.body.paymentMethod,
      referenceNumber: req.body.referenceNumber ?? null,
      notes: req.body.notes ?? null,
      collectedByEmployeeId: String(profile._id),
      operationId: req.body.operationId,
    }
  );

  if (!permissions.canViewAssignedCustomerBalance) {
    const {
      customerNetBalancePaise: _omittedNet,
      allocations: _omittedAllocations,
      allocatedAmountPaise: _omittedAllocated,
      unappliedAmountPaise: _omittedUnapplied,
      ...scopedResult
    } = result;
    sendSuccess(res, scopedResult, 201);
    return;
  }

  sendSuccess(res, result, 201);
}

export async function handleEmployeeListOwnCollectedPayments(
  req: Request,
  res: Response
) {
  const { shopId, profile, permissions } = await resolveActiveEmployeeWithScope(req);
  if (!permissions.canCollectPayment) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view collected payments.'
    );
  }

  const payments = await CustomerPaymentModel.find({
    shopId,
    collectedByEmployeeId: profile._id,
  })
    .sort({ paymentDate: -1, createdAt: -1 })
    .limit(100)
    .lean();

  const custIds = Array.from(new Set(payments.map((p) => String(p.customerId))));
  const customers =
    custIds.length > 0
      ? await CustomerModel.find({ _id: { $in: custIds }, shopId })
          .select('_id customerCode fullName')
          .lean()
      : [];
  const custMap = new Map(customers.map((c) => [String(c._id), c]));

  sendSuccess(res, {
    items: payments.map((p) => ({
      ...p,
      _id: String(p._id),
      customer: custMap.get(String(p.customerId)) ?? null,
    })),
  });
}
