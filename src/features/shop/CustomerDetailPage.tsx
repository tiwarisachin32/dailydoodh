import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Edit3,
  FileText,
  MessageCircle,
  Palmtree,
  PauseCircle,
  Phone,
  PlayCircle,
  RotateCcw,
  UserX,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import { routeApi } from '../../services/routeApi';
import { shopApi } from '../../services/shopApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
} from '../../utils/formatters';
import { CustomerDeactivateModal } from './CustomerDeactivateModal';
import { CustomerDeliveryHistoryTab } from './CustomerDeliveryHistoryTab';
import { CustomerExceptionsTab } from './CustomerExceptionsTab';
import { CustomerFormModal } from './CustomerFormModal';
import { CustomerReactivateModal } from './CustomerReactivateModal';
import { CustomerSubscriptionsTab } from './CustomerSubscriptionsTab';
import { AccountStatementModal } from './finance/AccountStatementModal';
import { CustomerAccountsTab } from './finance/CustomerAccountsTab';

type DetailTab =
  | 'overview'
  | 'status-history'
  | 'assignment-history'
  | 'opening-balance-history'
  | 'subscriptions'
  | 'exceptions'
  | 'deliveries'
  | 'billing';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<DetailTab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [statementOpen, setStatementOpen] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['customer-detail', id],
    queryFn: () => customerApi.getDetail(id!),
    enabled: Boolean(id),
  });

  const statusHistoryQuery = useQuery({
    queryKey: ['customer-status-history', id],
    queryFn: () => customerApi.getStatusHistory(id!),
    enabled: Boolean(id) && tab === 'status-history',
  });

  const assignmentHistoryQuery = useQuery({
    queryKey: ['customer-assignment-history', id],
    queryFn: () => customerApi.getAssignmentHistory(id!),
    enabled: Boolean(id) && tab === 'assignment-history',
  });

  const balanceHistoryQuery = useQuery({
    queryKey: ['customer-opening-balance-history', id],
    queryFn: () => customerApi.getOpeningBalanceHistory(id!),
    enabled: Boolean(id) && tab === 'opening-balance-history',
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'for-select'],
    queryFn: () => shopEmployeeApi.list({ status: 'ALL', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ALL'],
    queryFn: () => routeApi.list('ALL'),
  });

  const subscriptionQuery = useQuery({
    queryKey: ['shop-subscription'],
    queryFn: () => shopApi.getSubscription(),
  });

  const pauseResumeMutation = useMutation({
    mutationFn: (nextStatus: 'PAUSED' | 'ACTIVE') =>
      customerApi.updateStatus(id!, {
        status: nextStatus,
        reason:
          nextStatus === 'PAUSED'
            ? 'Temporarily paused from customer profile'
            : 'Service resumed from customer profile',
      }),
    onSuccess: async () => {
      setBannerError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customer-detail', id] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-status-history', id],
        }),
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-monthly-calendar', id],
        }),
        queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
    },
    onError: (err) => {
      setBannerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update customer status.'
      );
    },
  });

  const customer = detailQuery.data?.customer;
  const assignedEmployee = detailQuery.data?.assignedEmployee;
  const route = detailQuery.data?.route;
  const vacationStatus = detailQuery.data?.vacationStatus;
  const telHref = buildTelHref(customer?.mobile);
  const waHref = buildWhatsAppHref(customer?.whatsappNumber || customer?.mobile);

  return (
    <AppShell title={customer?.fullName ?? 'Customer Profile'}>
      <div className="space-y-5">
        <Link
          to="/shop/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Customers</span>
        </Link>

        {detailQuery.isLoading && <LoadingState label="Loading customer profile" />}

        {detailQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'Unable to load customer.'}
          </div>
        )}

        {customer && (
          <>
            {/* Inactive Customer Banner */}
            {customer.status === 'INACTIVE' && (
              <div className="rounded-2xl border border-slate-300 bg-slate-100 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Inactive Customer · Historical Records Preserved
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Deactivated on {formatIstDate(customer.deactivatedAt, true)}
                    {customer.deactivationReason
                      ? ` · Reason: ${customer.deactivationReason}`
                      : ''}
                  </p>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setReactivateOpen(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reactivate Customer</span>
                  </button>
                )}
              </div>
            )}

            {/* Active / Upcoming Vacation Operational Banner */}
            {vacationStatus &&
              (vacationStatus.isOnVacationToday ||
                vacationStatus.upcomingVacations.length > 0) && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Palmtree
                      className="h-5 w-5 shrink-0 text-amber-700 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-amber-950">
                        {vacationStatus.isOnVacationToday &&
                        vacationStatus.activeVacation
                          ? `Customer On Vacation Today (${vacationStatus.activeVacation.startDate} to ${vacationStatus.activeVacation.endDateInclusive}) · Regular status stays ${customer.status}`
                          : `Upcoming Scheduled Vacation (${vacationStatus.upcomingVacations[0].startDate} to ${vacationStatus.upcomingVacations[0].endDateInclusive})`}
                      </p>
                      <p className="mt-0.5 text-xs text-amber-900">
                        {vacationStatus.isOnVacationToday &&
                        vacationStatus.activeVacation
                          ? vacationStatus.activeVacation.reason
                          : vacationStatus.upcomingVacations[0].reason}
                        {vacationStatus.nextEligibleDeliveryDate
                          ? ` · Expected resumption: ${vacationStatus.nextEligibleDeliveryDate}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('exceptions')}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                  >
                    Manage Vacations &amp; Changes
                  </button>
                </div>
              )}

            {/* Header Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-500">
                    {customer.customerCode} · Since {customer.customerSince}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {customer.fullName}
                  </h2>
                  <p className="mt-1 font-mono text-sm text-slate-700 tabular-nums">
                    {formatMobileDisplay(customer.mobile)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusText status={customer.status} />
                  {telHref && (
                    <a
                      href={telHref}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>Call</span>
                    </a>
                  )}
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setStatementOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5 text-teal-700" />
                    <span>Statement</span>
                  </button>
                  {!isReadOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      {customer.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => pauseResumeMutation.mutate('PAUSED')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </button>
                      )}
                      {customer.status === 'PAUSED' && (
                        <button
                          type="button"
                          onClick={() => pauseResumeMutation.mutate('ACTIVE')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          <span>Resume</span>
                        </button>
                      )}
                      {customer.status !== 'INACTIVE' && (
                        <button
                          type="button"
                          onClick={() => setDeactivateOpen(true)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>Deactivate</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {bannerError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {bannerError}
                </div>
              )}
            </section>

            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
              {(
                [
                  ['overview', 'Overview'],
                  ['status-history', 'Status History'],
                  ['assignment-history', 'Assignment History'],
                  ['opening-balance-history', 'Opening Balance History'],
                  ['subscriptions', 'Milk Subscriptions'],
                  ['exceptions', 'Vacations & Changes'],
                  ['deliveries', 'Delivery History'],
                  ['billing', 'Bills & Ledger'],
                ] as Array<[DetailTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    tab === key
                      ? 'bg-teal-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Tab Panels */}
            {tab === 'overview' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Contact & Delivery Address
                  </h3>
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Primary Mobile</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                        {formatMobileDisplay(customer.mobile)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">WhatsApp</dt>
                      <dd className="mt-0.5 font-mono text-slate-800">
                        {formatMobileDisplay(customer.whatsappNumber)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Alternate Mobile</dt>
                      <dd className="mt-0.5 font-mono text-slate-800">
                        {formatMobileDisplay(customer.alternateMobile)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Email</dt>
                      <dd className="mt-0.5 text-slate-800">
                        {customer.email || '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">Delivery Address</dt>
                      <dd className="mt-0.5 text-slate-900">
                        {[
                          customer.flatNumber,
                          customer.buildingName,
                          customer.addressLine1,
                          customer.addressLine2,
                          customer.landmark
                            ? `Near ${customer.landmark}`
                            : null,
                          customer.locality,
                          `${customer.city}, ${customer.state}`,
                          customer.postalCode,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Route, Staff & Opening Balance
                  </h3>
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">
                        Assigned Employee
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-900">
                        {assignedEmployee ? (
                          <Link
                            to={`/shop/employees/${assignedEmployee._id}`}
                            className="text-teal-700 hover:underline"
                          >
                            {assignedEmployee.employeeCode} ·{' '}
                            {assignedEmployee.fullName}
                          </Link>
                        ) : (
                          'Unassigned'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Delivery Route</dt>
                      <dd className="mt-0.5 text-slate-900">
                        {route
                          ? `${route.routeCode} · ${route.routeName}`
                          : 'No route'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">
                        Preferred Shift & Sequence
                      </dt>
                      <dd className="mt-0.5 text-slate-900">
                        {customer.preferredShift}
                        {customer.deliverySequence
                          ? ` · Stop #${customer.deliverySequence}`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Opening Balance</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {customer.openingBalanceType === 'NONE'
                          ? 'None (₹0)'
                          : `${formatPaiseToInr(customer.openingBalancePaise)} (${
                              customer.openingBalanceType
                            })`}
                      </dd>
                      {customer.openingBalanceAsOfDate && (
                        <dd className="text-[11px] text-slate-500">
                          As of {customer.openingBalanceAsOfDate}
                          {customer.openingBalanceConsumed ? ' · Locked' : ''}
                        </dd>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">
                        Delivery Instructions
                      </dt>
                      <dd className="mt-0.5 text-slate-800">
                        {customer.deliveryInstructions || '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">Shop Notes</dt>
                      <dd className="mt-0.5 text-slate-800">
                        {customer.notes || '—'}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>
            )}

            {tab === 'status-history' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Append-Only Status History
                </h3>
                {statusHistoryQuery.isLoading ? (
                  <LoadingState label="Loading status history" />
                ) : (statusHistoryQuery.data?.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">No status events.</p>
                ) : (
                  <div className="space-y-2.5">
                    {statusHistoryQuery.data!.map((ev) => (
                      <div
                        key={ev._id}
                        className="rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {ev.previousStatus
                              ? `${ev.previousStatus} → ${ev.newStatus}`
                              : `Created as ${ev.newStatus}`}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {ev.reason || 'Status updated'}
                          </p>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-500">
                          <p>Effective: {ev.effectiveDate}</p>
                          <p>{formatIstDate(ev.changedAt, true)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'assignment-history' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Employee & Route Assignment History
                </h3>
                {assignmentHistoryQuery.isLoading ? (
                  <LoadingState label="Loading assignment history" />
                ) : (assignmentHistoryQuery.data?.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">
                    No assignment changes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {assignmentHistoryQuery.data!.map((ev) => (
                      <div
                        key={ev._id}
                        className="rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            Employee:{' '}
                            {ev.previousEmployee?.fullName ?? 'Unassigned'} →{' '}
                            {ev.newEmployee?.fullName ?? 'Unassigned'}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            Route: {ev.previousRoute?.routeName ?? 'None'} →{' '}
                            {ev.newRoute?.routeName ?? 'None'}
                            {ev.reason ? ` · ${ev.reason}` : ''}
                          </p>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-500">
                          <p>Effective: {ev.effectiveDate}</p>
                          <p>{formatIstDate(ev.createdAt, true)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'opening-balance-history' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Opening Balance Audit History
                </h3>
                {balanceHistoryQuery.isLoading ? (
                  <LoadingState label="Loading balance history" />
                ) : (balanceHistoryQuery.data?.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">
                    No opening balance migration records.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {balanceHistoryQuery.data!.map((ev) => (
                      <div
                        key={ev._id}
                        className="rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {ev.previousType
                              ? `${formatPaiseToInr(ev.previousAmountPaise)} (${
                                  ev.previousType
                                }) → `
                              : ''}
                            {formatPaiseToInr(ev.newAmountPaise)} ({ev.newType})
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {ev.notes || 'Opening balance updated'}
                          </p>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-500">
                          <p>As of: {ev.effectiveDate}</p>
                          <p>{formatIstDate(ev.changedAt, true)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'subscriptions' && (
              <CustomerSubscriptionsTab
                customer={customer}
                isReadOnly={isReadOnly}
              />
            )}

            {tab === 'exceptions' && (
              <CustomerExceptionsTab
                customer={customer}
                isReadOnly={isReadOnly}
              />
            )}

            {tab === 'deliveries' && (
              <CustomerDeliveryHistoryTab customer={customer} />
            )}

            {tab === 'billing' && (
              <CustomerAccountsTab
                customer={customer}
                isReadOnly={isReadOnly}
              />
            )}
          </>
        )}
      </div>

      {editOpen && customer && (
        <CustomerFormModal
          customer={customer}
          employees={employeesQuery.data?.items ?? []}
          routes={routesQuery.data ?? []}
          onClose={() => setEditOpen(false)}
        />
      )}

      {deactivateOpen && customer && (
        <CustomerDeactivateModal
          customer={customer}
          onClose={() => setDeactivateOpen(false)}
        />
      )}

      {reactivateOpen && customer && (
        <CustomerReactivateModal
          customer={customer}
          usage={subscriptionQuery.data?.usage}
          employees={employeesQuery.data?.items ?? []}
          routes={routesQuery.data ?? []}
          onClose={() => setReactivateOpen(false)}
        />
      )}
      {statementOpen && customer && (
        <AccountStatementModal
          customer={customer}
          onClose={() => setStatementOpen(false)}
        />
      )}
    </AppShell>
  );
}
