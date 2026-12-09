import { useQuery } from '@tanstack/react-query';
import { LoadingState } from '../../components/LoadingState';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { employeeApi } from '../../services/employeeApi';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';

export function EmployeeProfilePage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['employee-profile'],
    queryFn: () => employeeApi.getProfile(),
  });

  const profile = data?.employeeProfile;

  return (
    <AppShell title="My Profile">
      {isLoading && <LoadingState label="Loading employee profile" />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : 'Unable to load employee profile.'}
        </div>
      )}

      {data && (
        <div className="max-w-2xl space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {data.employee.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Delivery Employee
                  {profile ? ` · ${profile.employeeCode}` : ''}
                </p>
              </div>
              <StatusText status={data.employee.status} />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Registered Mobile</dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                  {formatMobileDisplay(data.employee.mobile)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="mt-1 text-slate-900">
                  {data.employee.email || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Milk Shop</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {data.shop.shopName}
                </dd>
                <dd className="font-mono text-xs text-slate-500">
                  {data.shop.shopCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Last Sign-In</dt>
                <dd className="mt-1 font-mono text-xs text-slate-800 tabular-nums">
                  {formatIstDate(data.employee.lastLoginAt, true)}
                </dd>
              </div>

              {profile && (
                <>
                  <div>
                    <dt className="text-xs text-slate-500">Preferred Shift</dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {profile.preferredShift}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Joining Date</dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900">
                      {profile.joiningDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Locality</dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.locality || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Assigned Routes</dt>
                    <dd className="mt-1 text-slate-900">
                      {data.assignedRoutes.length > 0
                        ? data.assignedRoutes
                            .map((r) => `${r.routeCode} (${r.routeName})`)
                            .join(', ')
                        : '—'}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          {profile && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Assigned Account Permissions (Read-Only)
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700">
                <li>
                  View assigned customers:{' '}
                  <strong>
                    {profile.permissions.canViewAssignedCustomers
                      ? 'Allowed'
                      : 'Restricted'}
                  </strong>
                </li>
                <li>
                  Mark daily delivery:{' '}
                  <strong>
                    {profile.permissions.canMarkDelivery
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  Adjust delivered quantity:{' '}
                  <strong>
                    {profile.permissions.canUpdateDeliveredQuantity
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  Record customer skip/cancel:{' '}
                  <strong>
                    {profile.permissions.canRecordCustomerCancellation
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  Add extra items on route:{' '}
                  <strong>
                    {profile.permissions.canAddExtraDeliveryItems
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  Undo own mark (15 min):{' '}
                  <strong>
                    {profile.permissions.canUndoOwnDelivery
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  Bulk mark deliveries:{' '}
                  <strong>
                    {profile.permissions.canBulkMarkDelivery
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
                <li>
                  View customer balance:{' '}
                  <strong>
                    {profile.permissions.canViewAssignedCustomerBalance
                      ? 'Allowed'
                      : 'Restricted'}
                  </strong>
                </li>
                <li>
                  Collect payments (Phase 5):{' '}
                  <strong>
                    {profile.permissions.canCollectPayment
                      ? 'Enabled'
                      : 'Disabled'}
                  </strong>
                </li>
              </ul>
            </section>
          )}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <PWAInstallPrompt variant="menu-row" />
          </section>
        </div>
      )}
    </AppShell>
  );
}
