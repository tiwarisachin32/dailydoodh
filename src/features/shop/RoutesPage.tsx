import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ListOrdered,
  MapPin,
  Plus,
  Power,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  CustomerRecord,
  DeliveryRouteRecord,
  RouteStatus,
} from '../../types/api';

export function RoutesPage() {
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<'ALL' | RouteStatus>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<DeliveryRouteRecord | null>(
    null
  );
  const [form, setForm] = useState({
    routeName: '',
    locality: '',
    description: '',
    assignedEmployeeId: '',
  });
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [confirmDeactivate, setConfirmDeactivate] = useState<{
    route: DeliveryRouteRecord;
    affectedCount: number;
  } | null>(null);

  const [sequenceModal, setSequenceModal] = useState<{
    route: DeliveryRouteRecord;
    customers: CustomerRecord[];
  } | null>(null);

  const routesQuery = useQuery({
    queryKey: ['shop-routes', statusFilter],
    queryFn: () => routeApi.list(statusFilter),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'ACTIVE', 'for-routes'],
    queryFn: () => shopEmployeeApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const saveRouteMutation = useMutation({
    mutationFn: () => {
      const payload = {
        routeName: form.routeName.trim(),
        locality: form.locality.trim(),
        description: form.description.trim() || null,
        assignedEmployeeId: form.assignedEmployeeId || null,
      };
      if (editingRoute) {
        return routeApi.update(editingRoute._id, payload);
      }
      return routeApi.create(payload);
    },
    onSuccess: async () => {
      setFormOpen(false);
      setEditingRoute(null);
      setBanner({ type: 'success', text: 'Delivery route saved.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      ]);
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to save delivery route.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      route,
      nextStatus,
      unassignCustomers,
    }: {
      route: DeliveryRouteRecord;
      nextStatus: RouteStatus;
      unassignCustomers?: boolean;
    }) =>
      routeApi.updateStatus(route._id, {
        status: nextStatus,
        unassignCustomers,
      }),
    onSuccess: async (updated) => {
      setConfirmDeactivate(null);
      setBanner({
        type: 'success',
        text: `Route ${updated.routeName} is now ${updated.status}.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
    },
    onError: (err, vars) => {
      if (
        err instanceof ApiClientError &&
        err.code === 'ROUTE_HAS_CUSTOMERS'
      ) {
        const details = err.details as
          | { affectedCustomersCount?: number }
          | undefined;
        setConfirmDeactivate({
          route: vars.route,
          affectedCount: details?.affectedCustomersCount ?? 1,
        });
        return;
      }
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to update route status.',
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: () => {
      if (!sequenceModal) throw new Error('No route selected');
      return routeApi.reorderCustomers(
        sequenceModal.route._id,
        sequenceModal.customers.map((c) => c._id)
      );
    },
    onSuccess: async (res) => {
      setSequenceModal(null);
      setBanner({
        type: 'success',
        text: `Saved stop sequence for ${res.updatedCount} customer(s).`,
      });
      await queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to save delivery sequence.',
      });
    },
  });

  const openCreateModal = () => {
    setEditingRoute(null);
    setForm({
      routeName: '',
      locality: '',
      description: '',
      assignedEmployeeId: '',
    });
    setFormOpen(true);
  };

  const openEditModal = (route: DeliveryRouteRecord) => {
    setEditingRoute(route);
    setForm({
      routeName: route.routeName,
      locality: route.locality,
      description: route.description ?? '',
      assignedEmployeeId: route.assignedEmployeeId ?? '',
    });
    setFormOpen(true);
  };

  const openSequenceModal = async (route: DeliveryRouteRecord) => {
    try {
      const data = await routeApi.getCustomers(route._id);
      setSequenceModal({
        route: data.route,
        customers: data.customers,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Unable to load route customers.',
      });
    }
  };

  const moveCustomer = (idx: number, delta: -1 | 1) => {
    setSequenceModal((prev) => {
      if (!prev) return null;
      const target = idx + delta;
      if (target < 0 || target >= prev.customers.length) return prev;
      const copy = [...prev.customers];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, customers: copy };
    });
  };

  const routes = routesQuery.data ?? [];
  const activeEmployees = employeesQuery.data?.items ?? [];

  return (
    <AppShell title="Delivery Routes">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Logical Delivery Routes & Stop Ordering
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Group customers by colony or society and organize door-to-door
              delivery sequence.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter routes by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | RouteStatus)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Routes</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            {!isReadOnly && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add Route</span>
              </button>
            )}
          </div>
        </section>

        {banner && (
          <div
            className={`rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${
              banner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {routesQuery.isLoading && <LoadingState label="Loading routes" />}

        {routesQuery.data && routes.length === 0 && (
          <EmptyState
            title="No delivery routes yet"
            description="Create routes such as Royal Homes Route or Lake View Colony Route to organize customers and delivery order."
            action={
              !isReadOnly ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Route</span>
                </button>
              ) : undefined
            }
          />
        )}

        {routes.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {routes.map((route) => (
              <article
                key={route._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-slate-500">
                        {route.routeCode}
                      </p>
                      <h3 className="text-base font-bold text-slate-900">
                        {route.routeName}
                      </h3>
                    </div>
                    <StatusText status={route.status} />
                  </div>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                    <span>{route.locality}</span>
                  </p>
                  {route.description && (
                    <p className="text-xs text-slate-500">{route.description}</p>
                  )}
                  <div className="pt-1 text-xs text-slate-700 space-y-1">
                    <p>
                      Assigned Staff:{' '}
                      <span className="font-semibold">
                        {route.assignedEmployee
                          ? route.assignedEmployee.fullName
                          : 'Unassigned'}
                      </span>
                    </p>
                    <p>
                      Customers on Route:{' '}
                      <span className="font-mono font-semibold">
                        {route.assignedCustomersCount ?? 0}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void openSequenceModal(route)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <ListOrdered className="h-3.5 w-3.5 text-teal-700" />
                    <span>Customers & Order</span>
                  </button>
                  {!isReadOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(route)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({
                            route,
                            nextStatus:
                              route.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                          })
                        }
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          route.status === 'ACTIVE'
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>
                          {route.status === 'ACTIVE'
                            ? 'Deactivate'
                            : 'Activate'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Route Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingRoute ? 'Edit Delivery Route' : 'Create Delivery Route'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveRouteMutation.mutate();
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Route Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.routeName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, routeName: e.target.value }))
                  }
                  placeholder="e.g. Royal Homes Route"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Locality / Area *
                </label>
                <input
                  type="text"
                  required
                  value={form.locality}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, locality: e.target.value }))
                  }
                  placeholder="e.g. Royal Homes Colony"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Delivery Employee (Optional)
                </label>
                <select
                  value={form.assignedEmployeeId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      assignedEmployeeId: e.target.value,
                    }))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Unassigned</option>
                  {activeEmployees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.employeeCode} · {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveRouteMutation.isPending}
                  className="min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  {saveRouteMutation.isPending ? 'Saving...' : 'Save Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Deactivate Route With Customers */}
      {confirmDeactivate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Confirm Route Deactivation
            </h2>
            <p className="text-xs text-slate-600">
              <strong>{confirmDeactivate.route.routeName}</strong> currently has{' '}
              <strong>{confirmDeactivate.affectedCount}</strong> assigned
              customer(s). Deactivating this route will remove them from the
              route (customers remain active and their history is preserved).
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivate(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    route: confirmDeactivate.route,
                    nextStatus: 'INACTIVE',
                    unassignCustomers: true,
                  })
                }
                className="min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Unassign & Deactivate Route
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Route Stop Sequence Modal */}
      {sequenceModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {sequenceModal.route.routeName} · Delivery Order
                </h2>
                <p className="text-xs text-slate-500">
                  {sequenceModal.customers.length} customer(s) on this route
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSequenceModal(null)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {sequenceModal.customers.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No customers are assigned to this route yet.
                </p>
              ) : (
                sequenceModal.customers.map((c, idx) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono font-bold text-slate-800">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {c.fullName}{' '}
                          <span className="font-mono text-slate-500">
                            ({c.customerCode})
                          </span>
                        </p>
                        <p className="text-slate-600 truncate">
                          {c.addressLine1}
                        </p>
                      </div>
                    </div>
                    {!isReadOnly && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCustomer(idx, -1)}
                          aria-label={`Move ${c.fullName} up`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sequenceModal.customers.length - 1}
                          onClick={() => moveCustomer(idx, 1)}
                          aria-label={`Move ${c.fullName} down`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSequenceModal(null)}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
                {!isReadOnly && sequenceModal.customers.length > 0 && (
                  <button
                    type="button"
                    disabled={reorderMutation.isPending}
                    onClick={() => reorderMutation.mutate()}
                    className="min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                  >
                    {reorderMutation.isPending ? 'Saving...' : 'Save Sequence'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
