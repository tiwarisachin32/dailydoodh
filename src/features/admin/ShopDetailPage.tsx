import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type { ShopStatus } from '../../types/api';
import {
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
} from '../../utils/formatters';

export function ShopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-shop', id],
    queryFn: () => adminApi.getShopDetail(id!),
    enabled: Boolean(id),
  });

  const [editForm, setEditForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    upiId: '',
  });
  const [tempPassword, setTempPassword] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [subscriptionReason, setSubscriptionReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (data?.shop) {
      setEditForm({
        shopName: data.shop.shopName,
        ownerName: data.shop.ownerName,
        mobile: data.shop.mobile,
        email: data.shop.email,
        address: data.shop.address,
        city: data.shop.city,
        state: data.shop.state,
        postalCode: data.shop.postalCode,
        upiId: data.shop.upiId ?? '',
      });
    }
    if (data?.subscription?.planId) {
      const pid =
        typeof data.subscription.planId === 'object'
          ? data.subscription.planId._id
          : data.subscription.planId;
      setSelectedPlanId(pid);
    }
  }, [data?.shop, data?.subscription?.planId]);

  function invalidateShopQueries() {
    void queryClient.invalidateQueries({ queryKey: ['admin-shop', id] });
    void queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
  }

  const updateDetailsMutation = useMutation({
    mutationFn: () =>
      adminApi.updateShop(id!, {
        ...editForm,
        upiId: editForm.upiId.trim() || null,
      }),
    onSuccess: () => {
      invalidateShopQueries();
      setFeedback({ type: 'success', message: 'Shop details updated.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update shop details.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: ShopStatus) => adminApi.updateShopStatus(id!, status),
    onSuccess: (_shop, status) => {
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: `Shop status updated to ${status}.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update shop status.',
      });
    },
  });

  const resetAccessMutation = useMutation({
    mutationFn: () => adminApi.resetOwnerAccess(id!, tempPassword),
    onSuccess: () => {
      invalidateShopQueries();
      setTempPassword('');
      setFeedback({
        type: 'success',
        message:
          'Owner password reset. Owner will be forced to set a new password on next sign-in.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to reset owner password.',
      });
    },
  });

  const subscriptionMutation = useMutation({
    mutationFn: (payload: {
      planId?: string;
      extendTrialMonths?: number;
      activateMonths?: number;
      reason?: string;
    }) => adminApi.updateShopSubscription(id!, payload),
    onSuccess: () => {
      setSubscriptionReason('');
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: 'Shop subscription updated.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update subscription.',
      });
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: (vars: {
      paymentId: string;
      action: 'APPROVE' | 'REJECT';
      rejectionReason?: string;
    }) =>
      adminApi.verifySubscriptionPayment(vars.paymentId, {
        action: vars.action,
        rejectionReason: vars.rejectionReason,
      }),
    onSuccess: (_res, vars) => {
      invalidateShopQueries();
      void queryClient.invalidateQueries({
        queryKey: ['admin-subscription-payments'],
      });
      setFeedback({
        type: 'success',
        message:
          vars.action === 'APPROVE'
            ? 'Payment verified and subscription activated.'
            : 'Payment submission rejected.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to verify payment.',
      });
    },
  });

  function handleEditSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    updateDetailsMutation.mutate();
  }

  function handleResetSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    resetAccessMutation.mutate();
  }

  return (
    <AppShell title={data?.shop.shopName ?? 'Shop Details'}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/admin/shops"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Milk Shops</span>
          </Link>
        </div>

        {isLoading && <LoadingState label="Loading shop details" />}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error instanceof Error
              ? error.message
              : 'Unable to load shop details.'}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-2xl border p-4 text-sm flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
            role="status"
          >
            {feedback.type === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left column: Summary + Edit Form */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {data.shop.shopCode}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900">
                      {data.shop.shopName}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Activated on {formatIstDate(data.shop.activatedAt, true)}
                    </p>
                  </div>
                  <StatusText status={data.shop.status} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {data.shop.status !== 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('ACTIVE')}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      Activate Shop
                    </button>
                  )}
                  {data.shop.status === 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('INACTIVE')}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                    >
                      Deactivate Shop
                    </button>
                  )}
                  {data.shop.status !== 'SUSPENDED' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('SUSPENDED')}
                      className="min-h-[44px] rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                    >
                      Suspend Shop
                    </button>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">
                  Edit Shop Information
                </h3>
                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Shop Name
                      </label>
                      <input
                        type="text"
                        value={editForm.shopName}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            shopName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Owner Name
                      </label>
                      <input
                        type="text"
                        value={editForm.ownerName}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            ownerName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Shop Mobile
                      </label>
                      <input
                        type="tel"
                        value={editForm.mobile}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, mobile: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Shop Email
                      </label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, email: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, address: e.target.value }))
                      }
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={editForm.city}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, city: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={editForm.state}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, state: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        value={editForm.postalCode}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            postalCode: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      UPI ID
                    </label>
                    <input
                      type="text"
                      value={editForm.upiId}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, upiId: e.target.value }))
                      }
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateDetailsMutation.isPending}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      {updateDetailsMutation.isPending
                        ? 'Saving...'
                        : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Right column: Subscription + Owner Access Reset + Audit */}
            <div className="space-y-6 lg:col-span-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    Subscription & Trial
                  </h3>
                  <StatusText
                    status={data.subscriptionState.effectiveStatus}
                  />
                </div>

                {data.subscription && (
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Assigned Plan</dt>
                      <dd className="font-semibold text-slate-900">
                        {data.subscription.planId?.name ?? 'Basic'} (
                        {formatPaiseToInr(
                          data.subscription.monthlyPriceSnapshotPaise
                        )}
                        /mo)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Customer Usage / Limit</dt>
                      <dd className="font-mono tabular-nums text-slate-900">
                        {data.usage?.activeOrPausedCustomers ?? 0} /{' '}
                        {data.subscription.customerLimitSnapshot}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Employee Usage / Limit</dt>
                      <dd className="font-mono tabular-nums text-slate-900">
                        {data.usage?.activeEmployees ?? data.employeeCount} /{' '}
                        {data.subscription.employeeLimitSnapshot}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Trial Started</dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(data.subscription.trialStartedAt)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {data.subscription.currentPeriodEnd
                          ? 'Paid Period Ends'
                          : 'Trial Expiry'}
                      </dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(
                          data.subscription.currentPeriodEnd ??
                            data.subscription.trialEndsAt
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Grace Period Ends</dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(data.subscription.gracePeriodEndsAt)}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  {data.plans && data.plans.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        aria-label="Select subscription plan"
                        value={selectedPlanId}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900"
                      >
                        {data.plans.map((plan) => (
                          <option key={plan._id} value={plan._id}>
                            {plan.name} ({formatPaiseToInr(plan.monthlyPricePaise)}/mo ·{' '}
                            {plan.maxCustomers} cust)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={
                          subscriptionMutation.isPending || !selectedPlanId
                        }
                        onClick={() =>
                          subscriptionMutation.mutate({
                            planId: selectedPlanId,
                            reason: subscriptionReason.trim() || undefined,
                          })
                        }
                        className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                      >
                        Apply Selected Plan
                      </button>
                    </div>
                  )}

                  <input
                    type="text"
                    value={subscriptionReason}
                    onChange={(e) => setSubscriptionReason(e.target.value)}
                    placeholder="Optional audit note for manual change..."
                    maxLength={300}
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />

                  <div className="flex flex-wrap gap-2">
                    {!data.subscription?.currentPeriodStart &&
                      data.subscription?.status !== 'ACTIVE' && (
                        <button
                          type="button"
                          disabled={subscriptionMutation.isPending}
                          onClick={() =>
                            subscriptionMutation.mutate({
                              extendTrialMonths: 1,
                              reason: subscriptionReason.trim() || undefined,
                            })
                          }
                          className="min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          +1 Month Trial
                        </button>
                      )}
                    <button
                      type="button"
                      disabled={subscriptionMutation.isPending}
                      onClick={() =>
                        subscriptionMutation.mutate({
                          activateMonths: 1,
                          reason: subscriptionReason.trim() || undefined,
                        })
                      }
                      className="min-h-[40px] rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      Activate / Extend 1 Month Paid
                    </button>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-3">
                  <KeyRound
                    className="h-4 w-4 text-teal-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-slate-900">
                    Shop Owner Access
                  </h3>
                </div>
                {data.owner && (
                  <p className="text-xs text-slate-600 mb-3">
                    {data.owner.name} · {formatMobileDisplay(data.owner.mobile)}{' '}
                    · {data.owner.email}
                  </p>
                )}
                <form onSubmit={handleResetSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="reset-owner-pw"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Set Temporary Password
                    </label>
                    <input
                      id="reset-owner-pw"
                      type="password"
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      placeholder="Min 8 chars, letters & numbers"
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={
                      resetAccessMutation.isPending || !tempPassword.trim()
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {resetAccessMutation.isPending
                      ? 'Resetting...'
                      : 'Reset Owner Password'}
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  Subscription Payments
                </h3>
                {!data.subscriptionPayments ||
                data.subscriptionPayments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No subscription payments submitted yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.subscriptionPayments.map((payment) => (
                      <li key={payment._id} className="py-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900">
                            {payment.utrReference}
                          </span>
                          <StatusText status={payment.status} />
                        </div>
                        <div className="flex items-center justify-between text-slate-600">
                          <span>
                            {payment.planNameSnapshot} ({payment.billingMonths} mo)
                          </span>
                          <span className="font-mono font-semibold text-slate-900">
                            {formatPaiseToInr(payment.amountPaise)}
                          </span>
                        </div>
                        {payment.status === 'PENDING_VERIFICATION' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={verifyPaymentMutation.isPending}
                              onClick={() =>
                                verifyPaymentMutation.mutate({
                                  paymentId: payment._id,
                                  action: 'APPROVE',
                                })
                              }
                              className="min-h-[32px] rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                            >
                              Approve UTR
                            </button>
                            <button
                              type="button"
                              disabled={verifyPaymentMutation.isPending}
                              onClick={() =>
                                verifyPaymentMutation.mutate({
                                  paymentId: payment._id,
                                  action: 'REJECT',
                                  rejectionReason:
                                    'UTR payment not matched in platform bank statement.',
                                })
                              }
                              className="min-h-[32px] rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  Subscription History
                </h3>
                {!data.subscriptionHistory ||
                data.subscriptionHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No subscription history yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.subscriptionHistory.map((item) => (
                      <li key={item._id} className="py-2.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {item.eventType.replaceAll('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {formatIstDate(item.createdAt, true)}
                          </span>
                        </div>
                        {item.reason && (
                          <p className="text-slate-600">{item.reason}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  Recent Audit Activity
                </h3>
                {data.auditLogs.length === 0 ? (
                  <p className="text-sm text-slate-500">No audit logs yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.auditLogs.map((log) => (
                      <li key={log._id} className="py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {log.action.replaceAll('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {formatIstDate(log.createdAt, true)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
