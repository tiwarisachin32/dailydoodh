import accounts from './financeSections/accounts';
import expensesReports from './financeSections/expensesReports';
import invoices from './financeSections/invoices';
import payments from './financeSections/payments';
import shared from './financeSections/shared';

const financeHi = {
  invoices,
  shared,
  payments,
  accounts,
  expensesReports,
} as const;

export default financeHi;
