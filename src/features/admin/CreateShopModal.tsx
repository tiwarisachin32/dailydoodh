import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type CreateShopPayload } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import { formatPaiseToInr } from '../../utils/formatters';

export function CreateShopModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (shopId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateShopPayload>({
    shopName: '',
    ownerName: '',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    upiId: '',
    planId: '',
    initialPassword: '',
  });
  const [error, setError] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => adminApi.listPlans(),
  });

  const activePlans = (plansQuery.data ?? []).filter((p) => p.isActive);

  useEffect(() => {
    if (activePlans.length > 0 && !form.planId) {
      const basicPlan =
        activePlans.find((p) => p.planCode === 'BASIC') ?? activePlans[0];
      setForm((prev) => ({ ...prev, planId: basicPlan._id }));
    }
  }, [activePlans, form.planId]);

  const mutation = useMutation({
    mutationFn: (payload: CreateShopPayload) =>
      adminApi.createShop({
        ...payload,
        planId: payload.planId || undefined,
      }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
      onCreated(result.shop._id);
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to onboard shop. Please check the form details.'
      );
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mutation.isPending) return;
    setError(null);

    if (
      !form.shopName.trim() ||
      !form.ownerName.trim() ||
      !form.mobile.trim() ||
      !form.email.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim() ||
      !form.initialPassword
    ) {
      setError('Please complete all required shop and owner fields.');
      return;
    }

    mutation.mutate(form);
  }

  function updateField<K extends keyof CreateShopPayload>(
    key: K,
    value: CreateShopPayload[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const selectedPlan =
    activePlans.find((p) => p._id === form.planId) ?? activePlans[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-shop-title"
    >
      <div className="max-h-[92vh] w-full sm:max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2
              id="create-shop-title"
              className="text-lg font-bold text-slate-900"
            >
              Onboard New Milk Shop
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Creates the shop, provisions the Shop Owner account, and starts a
              2-calendar-month free trial on the selected plan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Shop Name *
              </label>
              <input
                type="text"
                value={form.shopName}
                onChange={(e) => updateField('shopName', e.target.value)}
                placeholder="Shree Ganesh Dairy"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Owner Full Name *
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => updateField('ownerName', e.target.value)}
                placeholder="Ramesh Patel"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Owner Mobile *
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => updateField('mobile', e.target.value)}
                placeholder="9876543210"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Owner Email *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="ramesh@ganeshdairy.in"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Shop Street Address *
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Shop 4, Station Road, Near Dairy Circle"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                City *
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Pune"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                State *
              </label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                placeholder="Maharashtra"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                PIN Code *
              </label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                placeholder="411001"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
          </div>

          {/* Plan Selection (2-month free trial) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-slate-700">
                Subscription Plan (2-Month Free Trial) *
              </label>
              {selectedPlan && (
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {selectedPlan.maxCustomers} customers · {selectedPlan.maxEmployees} riders
                </span>
              )}
            </div>

            {plansQuery.isLoading ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
                Loading active plans...
              </div>
            ) : activePlans.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
                Default Basic plan will be assigned automatically.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {activePlans.map((plan) => {
                  const isSelected = plan._id === form.planId;
                  return (
                    <button
                      key={plan._id}
                      type="button"
                      onClick={() => updateField('planId', plan._id)}
                      className={`min-h-[76px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {plan.name}
                        </span>
                        {isSelected && (
                          <Check
                            className="h-4 w-4 text-teal-700 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {formatPaiseToInr(plan.monthlyPricePaise)}/mo
                      </p>
                      <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                        {plan.maxCustomers} cust · {plan.maxEmployees} staff
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Shop UPI ID (Optional)
              </label>
              <input
                type="text"
                value={form.upiId ?? ''}
                onChange={(e) => updateField('upiId', e.target.value)}
                placeholder="ganeshdairy@upi"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Temporary Owner Password *
              </label>
              <input
                type="password"
                value={form.initialPassword}
                onChange={(e) => updateField('initialPassword', e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-xs text-slate-500">
                Owner will be required to change this on first sign-in.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? 'Creating Shop...'
                : `Create Shop & Start ${selectedPlan?.name ?? 'Free'} Trial`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
