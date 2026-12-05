import { Navigate, Route, Routes } from 'react-router-dom';
import { DailyDoodhLogo } from '../components/DailyDoodhLogo';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage';
import { PlansPage } from '../features/admin/PlansPage';
import { PlatformSettingsPage } from '../features/admin/PlatformSettingsPage';
import { ShopDetailPage } from '../features/admin/ShopDetailPage';
import { ShopsListPage } from '../features/admin/ShopsListPage';
import { SubscriptionsPage } from '../features/admin/SubscriptionsPage';
import { ForcePasswordChangePage } from '../features/auth/ForcePasswordChangePage';
import { LoginPage } from '../features/auth/LoginPage';
import { EmployeeDashboardPage } from '../features/employee/EmployeeDashboardPage';
import { EmployeeDeliveriesPage } from '../features/employee/EmployeeDeliveriesPage';
import { EmployeeProfilePage } from '../features/employee/EmployeeProfilePage';
import { CustomerDetailPage } from '../features/shop/CustomerDetailPage';
import { CustomerSubscriptionsOverviewPage } from '../features/shop/CustomerSubscriptionsOverviewPage';
import { CustomersListPage } from '../features/shop/CustomersListPage';
import { DailyRequirementsPage } from '../features/shop/DailyRequirementsPage';
import { DeliveriesPage } from '../features/shop/DeliveriesPage';
import { EmployeeDetailPage } from '../features/shop/EmployeeDetailPage';
import { EmployeesListPage } from '../features/shop/EmployeesListPage';
import { ExpensesPage } from '../features/shop/finance/ExpensesPage';
import { FinanceReportsPage } from '../features/shop/finance/FinanceReportsPage';
import { InvoiceDetailPage } from '../features/shop/finance/InvoiceDetailPage';
import { MonthlyInvoicesPage } from '../features/shop/finance/MonthlyInvoicesPage';
import { PaymentDetailPage } from '../features/shop/finance/PaymentDetailPage';
import { PaymentsPage } from '../features/shop/finance/PaymentsPage';
import { OperationsCalendarPage } from '../features/shop/OperationsCalendarPage';
import { ProductsPage } from '../features/shop/ProductsPage';
import { RoutesPage } from '../features/shop/RoutesPage';
import { ShopDashboardPage } from '../features/shop/ShopDashboardPage';
import { ShopHolidaysPage } from '../features/shop/ShopHolidaysPage';
import { ShopMorePage } from '../features/shop/ShopMorePage';
import { ShopSettingsPage } from '../features/shop/ShopSettingsPage';
import { ShopSubscriptionPage } from '../features/shop/ShopSubscriptionPage';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/api';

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

export function AppRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F1E3]/45 flex flex-col items-center justify-center gap-4 px-4">
        <DailyDoodhLogo variant="full" size="lg" />
        <p className="text-sm font-medium text-[#193E52]">
          Loading your workspace...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (user.mustChangePassword) {
    return (
      <Routes>
        <Route path="/change-password" element={<ForcePasswordChangePage />} />
        <Route path="*" element={<Navigate to="/change-password" replace />} />
      </Routes>
    );
  }

  const defaultHome = getHomePathForRole(user.role);

  return (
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
          <Route path="/employee" element={<EmployeeDashboardPage />} />
          <Route path="/employee/profile" element={<EmployeeProfilePage />} />
          <Route
            path="/employee/deliveries"
            element={<EmployeeDeliveriesPage />}
          />
        </>
      )}

      <Route path="*" element={<Navigate to={defaultHome} replace />} />
    </Routes>
  );
}
