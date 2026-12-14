import {
  Component,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DailyDoodhLogo } from '../components/DailyDoodhLogo';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/api';
import i18n from '../i18n';
import {
  isChunkLoadError,
  lazyNamedWithRecovery,
} from '../utils/lazyChunkRecovery';

const lazyNamed = lazyNamedWithRecovery;

const AdminDashboardPage = lazyNamed(
  () => import('../features/admin/AdminDashboardPage'),
  'AdminDashboardPage'
);
const PlansPage = lazyNamed(
  () => import('../features/admin/PlansPage'),
  'PlansPage'
);
const PlatformSettingsPage = lazyNamed(
  () => import('../features/admin/PlatformSettingsPage'),
  'PlatformSettingsPage'
);
const ShopDetailPage = lazyNamed(
  () => import('../features/admin/ShopDetailPage'),
  'ShopDetailPage'
);
const ShopsListPage = lazyNamed(
  () => import('../features/admin/ShopsListPage'),
  'ShopsListPage'
);
const SubscriptionsPage = lazyNamed(
  () => import('../features/admin/SubscriptionsPage'),
  'SubscriptionsPage'
);
const ForcePasswordChangePage = lazyNamed(
  () => import('../features/auth/ForcePasswordChangePage'),
  'ForcePasswordChangePage'
);
const LoginPage = lazyNamed(
  () => import('../features/auth/LoginPage'),
  'LoginPage'
);
const EmployeeDashboardPage = lazyNamed(
  () => import('../features/employee/EmployeeDashboardPage'),
  'EmployeeDashboardPage'
);
const EmployeeDeliveriesPage = lazyNamed(
  () => import('../features/employee/EmployeeDeliveriesPage'),
  'EmployeeDeliveriesPage'
);
const EmployeePickupsPage = lazyNamed(
  () => import('../features/employee/EmployeePickupsPage'),
  'EmployeePickupsPage'
);
const EmployeeProfilePage = lazyNamed(
  () => import('../features/employee/EmployeeProfilePage'),
  'EmployeeProfilePage'
);
const CustomerDetailPage = lazyNamed(
  () => import('../features/shop/CustomerDetailPage'),
  'CustomerDetailPage'
);
const CustomerSubscriptionsOverviewPage = lazyNamed(
  () => import('../features/shop/CustomerSubscriptionsOverviewPage'),
  'CustomerSubscriptionsOverviewPage'
);
const CustomersListPage = lazyNamed(
  () => import('../features/shop/CustomersListPage'),
  'CustomersListPage'
);
const DailyRequirementsPage = lazyNamed(
  () => import('../features/shop/DailyRequirementsPage'),
  'DailyRequirementsPage'
);
const DeliveriesPage = lazyNamed(
  () => import('../features/shop/DeliveriesPage'),
  'DeliveriesPage'
);
const EmployeeDetailPage = lazyNamed(
  () => import('../features/shop/EmployeeDetailPage'),
  'EmployeeDetailPage'
);
const EmployeesListPage = lazyNamed(
  () => import('../features/shop/EmployeesListPage'),
  'EmployeesListPage'
);
const ExpensesPage = lazyNamed(
  () => import('../features/shop/finance/ExpensesPage'),
  'ExpensesPage'
);
const FinanceReportsPage = lazyNamed(
  () => import('../features/shop/finance/FinanceReportsPage'),
  'FinanceReportsPage'
);
const InvoiceDetailPage = lazyNamed(
  () => import('../features/shop/finance/InvoiceDetailPage'),
  'InvoiceDetailPage'
);
const MonthlyInvoicesPage = lazyNamed(
  () => import('../features/shop/finance/MonthlyInvoicesPage'),
  'MonthlyInvoicesPage'
);
const PaymentDetailPage = lazyNamed(
  () => import('../features/shop/finance/PaymentDetailPage'),
  'PaymentDetailPage'
);
const PaymentsPage = lazyNamed(
  () => import('../features/shop/finance/PaymentsPage'),
  'PaymentsPage'
);
const OperationsCalendarPage = lazyNamed(
  () => import('../features/shop/OperationsCalendarPage'),
  'OperationsCalendarPage'
);
const ProductsPage = lazyNamed(
  () => import('../features/shop/ProductsPage'),
  'ProductsPage'
);
const RoutesPage = lazyNamed(
  () => import('../features/shop/RoutesPage'),
  'RoutesPage'
);
const ShopDashboardPage = lazyNamed(
  () => import('../features/shop/ShopDashboardPage'),
  'ShopDashboardPage'
);
const ShopHolidaysPage = lazyNamed(
  () => import('../features/shop/ShopHolidaysPage'),
  'ShopHolidaysPage'
);
const ShopMorePage = lazyNamed(
  () => import('../features/shop/ShopMorePage'),
  'ShopMorePage'
);
const ShopOnboardingWizardPage = lazyNamed(
  () => import('../features/shop/ShopOnboardingWizardPage'),
  'ShopOnboardingWizardPage'
);
const ShopPickupsPage = lazyNamed(
  () => import('../features/shop/ShopPickupsPage'),
  'ShopPickupsPage'
);
const ShopSettingsPage = lazyNamed(
  () => import('../features/shop/ShopSettingsPage'),
  'ShopSettingsPage'
);
const ShopSubscriptionPage = lazyNamed(
  () => import('../features/shop/ShopSubscriptionPage'),
  'ShopSubscriptionPage'
);

function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/admin';
    case 'SHOP_OWNER':
      return '/shop';
    case 'DELIVERY_EMPLOYEE':
      return '/employee';
  }
}

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#F8F1E3]/45 flex flex-col items-center justify-center gap-4 px-4">
      <DailyDoodhLogo variant="full" size="lg" />
      <p className="text-sm font-medium text-[#193E52]">
        {i18n.t('pwa:router.loadingWorkspace', {
          defaultValue: 'Loading your workspace...',
        })}
      </p>
    </div>
  );
}

interface ChunkErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface ChunkErrorBoundaryState {
  error: Error | null;
}

class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ChunkErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ChunkErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error UI handled declaratively in render()
  }

  render(): ReactNode {
    if (!this.state.error) {
      return this.props.children;
    }

    const isChunk = isChunkLoadError(this.state.error);
    return (
      <div className="min-h-screen bg-[#F8F1E3]/45 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mb-4 flex justify-center">
            <DailyDoodhLogo variant="full" size="md" />
          </div>
          <h1 className="text-lg font-bold text-[#193E52]">
            {isChunk
              ? i18n.t('pwa:router.chunkUpdateTitle', {
                  defaultValue: 'App update available',
                })
              : i18n.t('pwa:router.pageErrorTitle', {
                  defaultValue: 'Unable to open this page',
                })}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isChunk
              ? i18n.t('pwa:router.chunkUpdateBody', {
                  defaultValue:
                    'A newer version of DailyDoodh was deployed. Please reload to continue.',
                })
              : i18n.t('pwa:router.pageErrorBody', {
                  defaultValue:
                    'Something went wrong while loading this screen. Please retry or reload.',
                })}
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              {i18n.t('pwa:router.reloadApp', { defaultValue: 'Reload App' })}
            </button>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {i18n.t('pwa:router.tryAgain', { defaultValue: 'Try Again' })}
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export function AppRouter() {
  const { user, employeePermissions, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <RouteLoadingFallback />;
  }

  if (!user) {
    return (
      <ChunkErrorBoundary resetKey={`guest:${location.pathname}`}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  if (user.mustChangePassword) {
    return (
      <ChunkErrorBoundary resetKey={`pwd:${user._id}:${location.pathname}`}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/change-password" element={<ForcePasswordChangePage />} />
            <Route path="*" element={<Navigate to="/change-password" replace />} />
          </Routes>
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  const canEmployeeHomeDelivery =
    employeePermissions == null
      ? true
      : employeePermissions.canHandleHomeDelivery !== false;
  const canEmployeeStorePickup =
    employeePermissions?.canHandleStorePickup === true;
  const defaultHome =
    user.role === 'DELIVERY_EMPLOYEE' &&
    !canEmployeeHomeDelivery &&
    canEmployeeStorePickup
      ? '/employee/pickups'
      : getHomePathForRole(user.role);

  return (
    <ChunkErrorBoundary resetKey={`${user._id}:${user.role}:${location.pathname}`}>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          {user.role === 'SUPER_ADMIN' && (
            <>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/shops" element={<ShopsListPage />} />
              <Route path="/admin/shops/:id" element={<ShopDetailPage />} />
              <Route path="/admin/plans" element={<PlansPage />} />
              <Route path="/admin/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/admin/settings" element={<PlatformSettingsPage />} />
            </>
          )}

          {user.role === 'SHOP_OWNER' && (
            <>
              <Route path="/shop" element={<ShopDashboardPage />} />
              <Route path="/shop/setup" element={<ShopOnboardingWizardPage />} />
              <Route path="/shop/customers" element={<CustomersListPage />} />
              <Route path="/shop/customers/:id" element={<CustomerDetailPage />} />
              <Route path="/shop/employees" element={<EmployeesListPage />} />
              <Route path="/shop/employees/:id" element={<EmployeeDetailPage />} />
              <Route path="/shop/routes" element={<RoutesPage />} />
              <Route path="/shop/more" element={<ShopMorePage />} />
              <Route path="/shop/settings" element={<ShopSettingsPage />} />
              <Route path="/shop/subscription" element={<ShopSubscriptionPage />} />
              <Route path="/shop/products" element={<ProductsPage />} />
              <Route
                path="/shop/subscriptions"
                element={<CustomerSubscriptionsOverviewPage />}
              />
              <Route
                path="/shop/requirements"
                element={<DailyRequirementsPage />}
              />
              <Route path="/shop/deliveries" element={<DeliveriesPage />} />
              <Route path="/shop/pickups" element={<ShopPickupsPage />} />
              <Route
                path="/shop/operations/calendar"
                element={<OperationsCalendarPage />}
              />
              <Route path="/shop/holidays" element={<ShopHolidaysPage />} />
              <Route path="/shop/billing" element={<MonthlyInvoicesPage />} />
              <Route path="/shop/invoices/:id" element={<InvoiceDetailPage />} />
              <Route path="/shop/payments" element={<PaymentsPage />} />
              <Route path="/shop/payments/:id" element={<PaymentDetailPage />} />
              <Route path="/shop/expenses" element={<ExpensesPage />} />
              <Route path="/shop/reports" element={<FinanceReportsPage />} />
            </>
          )}

          {user.role === 'DELIVERY_EMPLOYEE' && (
            <>
              {canEmployeeHomeDelivery && (
                <>
                  <Route path="/employee" element={<EmployeeDashboardPage />} />
                  <Route
                    path="/employee/deliveries"
                    element={<EmployeeDeliveriesPage />}
                  />
                </>
              )}
              {canEmployeeStorePickup && (
                <Route
                  path="/employee/pickups"
                  element={<EmployeePickupsPage />}
                />
              )}
              <Route path="/employee/profile" element={<EmployeeProfilePage />} />
            </>
          )}

          <Route path="*" element={<Navigate to={defaultHome} replace />} />
        </Routes>
      </Suspense>
    </ChunkErrorBoundary>
  );
}
