import type { CustomerListFilters } from '../../../services/customerApi';
import type {
  CustomerAccountOverviewResponse,
  CustomerRecord,
  CustomerStatus,
} from '../../../types/api';

export const PAYMENT_CUSTOMER_PAGE_SIZE = 25;

export function buildPaymentCustomerListFilters(params: {
  search?: string;
  page?: number;
  limit?: number;
}): CustomerListFilters {
  const safeLimit = Math.min(
    100,
    Math.max(1, Math.trunc(params.limit ?? PAYMENT_CUSTOMER_PAGE_SIZE))
  );
  const safePage = Math.max(1, Math.trunc(params.page ?? 1));
  const trimmedSearch = params.search?.trim();

  return {
    search: trimmedSearch ? trimmedSearch : undefined,
    status: 'ALL',
    sortBy: 'fullName',
    sortDir: 'asc',
    page: safePage,
    limit: safeLimit,
  };
}

export function isCustomerOpeningBalancePending(
  customer:
    | Pick<
        CustomerRecord,
        'openingBalanceConsumed' | 'openingBalanceType' | 'openingBalancePaise'
      >
    | null
    | undefined
): boolean {
  if (!customer) return false;
  return (
    !customer.openingBalanceConsumed &&
    customer.openingBalanceType !== 'NONE' &&
    Number(customer.openingBalancePaise ?? 0) > 0
  );
}

export function getCustomerStatusBadgeStyle(status: CustomerStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'ACTIVE':
      return {
        label: 'Active',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'PAUSED':
      return {
        label: 'Paused',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'INACTIVE':
    default:
      return {
        label: 'Inactive',
        className: 'bg-slate-100 text-slate-700 border-slate-300',
      };
  }
}

export interface PaymentCustomerEligibilityState {
  canSubmit: boolean;
  openingBalancePending: boolean;
  inactiveWithNoDues: boolean;
  unpaidInvoices: Array<{ targetId: string; label: string; remainingAmountPaise: number }>;
  infoBanner: string | null;
  blockReason: string | null;
}

export function evaluatePaymentCustomerEligibility(params: {
  customerId: string;
  accountData?: CustomerAccountOverviewResponse;
  isAccountLoading: boolean;
  isAccountError: boolean;
}): PaymentCustomerEligibilityState {
  if (!params.customerId) {
    return {
      canSubmit: false,
      openingBalancePending: false,
      inactiveWithNoDues: false,
      unpaidInvoices: [],
      infoBanner: null,
      blockReason: 'Select a customer to load account details and record a payment.',
    };
  }

  if (params.isAccountLoading || !params.accountData) {
    return {
      canSubmit: false,
      openingBalancePending: false,
      inactiveWithNoDues: false,
      unpaidInvoices: [],
      infoBanner: null,
      blockReason: params.isAccountError
        ? 'Unable to load customer account summary. Retry before recording payment.'
        : 'Loading customer financial account summary...',
    };
  }

  const { customer, account } = params.accountData;
  const openingBalancePending = isCustomerOpeningBalancePending(customer);
  const unpaidInvoices = account.obligations
    .filter((ob) => ob.targetType === 'INVOICE' && ob.remainingAmountPaise > 0)
    .map((ob) => ({
      targetId: ob.targetId,
      label: ob.label,
      remainingAmountPaise: ob.remainingAmountPaise,
    }));

  if (openingBalancePending) {
    return {
      canSubmit: false,
      openingBalancePending: true,
      inactiveWithNoDues: false,
      unpaidInvoices,
      infoBanner: null,
      blockReason:
        'Opening balance initialization is pending for this customer. Import opening balances before recording payments.',
    };
  }

  const inactiveWithNoDues =
    customer.status === 'INACTIVE' && account.outstandingObligationsPaise <= 0;

  let infoBanner: string | null = null;
  if (customer.status === 'INACTIVE' && account.outstandingObligationsPaise > 0) {
    infoBanner =
      'Inactive customer with outstanding dues — payment allowed to settle open balance.';
  } else if (inactiveWithNoDues) {
    infoBanner =
      'Inactive customer currently has no open dues.';
  } else if (account.obligations.length === 0) {
    infoBanner =
      'No unpaid invoices or open dues. Any payment recorded will be retained as unapplied advance credit.';
  }

  return {
    canSubmit: true,
    openingBalancePending: false,
    inactiveWithNoDues,
    unpaidInvoices,
    infoBanner,
    blockReason: null,
  };
}
