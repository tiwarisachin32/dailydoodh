import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Loader2,
  Lock,
  Moon,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from '../../hooks/useNotifications';
import { getCurrentLocale, LOCALE_DISPLAY_META } from '../../i18n';
import { isNativeCapacitorPlatform } from '../../services/apiConfig';
import {
  checkPushNotificationPermission,
  getOrCreatePushInstallationId,
  requestAndRegisterPushNotifications,
  type PushPermissionState,
} from '../../services/nativePushService';
import { notificationsApi } from '../../services/notificationsApi';
import type {
  NotificationCategory,
  NotificationDeviceRecord,
} from '../../types/api';

const NOTIFICATION_CATEGORY_ORDER: readonly NotificationCategory[] = [
  'DELIVERY',
  'BILLING',
  'PAYMENT',
  'REQUEST',
  'SCHEDULE',
  'ACCOUNT',
  'SUBSCRIPTION',
  'SYSTEM',
  'SECURITY',
];

export function NotificationPreferencesCard() {
  const {
    user,
    inAppNotificationsEnabled,
    pushNotificationsEnabled,
    pushConfigured,
  } = useAuth();
  const { t } = useTranslation(['notifications', 'common']);
  const prefsQuery = useNotificationPreferences();
  const updateMutation = useUpdateNotificationPreferences();
  const isNative = isNativeCapacitorPlatform();
  const canShowPush =
    Boolean(user) &&
    user?.role !== 'SUPER_ADMIN' &&
    pushNotificationsEnabled;

  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [categories, setCategories] = useState<
    Record<NotificationCategory, boolean>
  >({
    DELIVERY: true,
    BILLING: true,
    PAYMENT: true,
    REQUEST: true,
    SCHEDULE: true,
    ACCOUNT: true,
    SECURITY: true,
    SUBSCRIPTION: true,
    SYSTEM: true,
  });
  const [quietEnabled, setQuietEnabled] = useState(false);
  const [quietStart, setQuietStart] = useState('22:00');
  const [quietEnd, setQuietEnd] = useState('06:00');
  const [permissionState, setPermissionState] =
    useState<PushPermissionState>('unsupported');
  const [devices, setDevices] = useState<NotificationDeviceRecord[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);
  const [removingDeviceId, setRemovingDeviceId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadDevices = async () => {
    if (!user || !canShowPush) return;
    setDevicesLoading(true);
    try {
      const res = await notificationsApi.listDevices(user.role);
      setDevices(res.devices);
    } catch {
      // Keep non-blocking; preference panel remains usable.
    } finally {
      setDevicesLoading(false);
    }
  };

  useEffect(() => {
    if (!prefsQuery.data) return;
    setInAppEnabled(prefsQuery.data.inAppEnabled);
    setPushEnabled(prefsQuery.data.pushEnabled !== false);
    setCategories(prefsQuery.data.categories);
    setQuietEnabled(prefsQuery.data.quietHours.enabled);
    setQuietStart(prefsQuery.data.quietHours.startHhMm);
    setQuietEnd(prefsQuery.data.quietHours.endHhMm);
  }, [prefsQuery.data]);

  useEffect(() => {
    if (!canShowPush || !user) return;
    void loadDevices();
    if (isNative) {
      void checkPushNotificationPermission().then(setPermissionState);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canShowPush, user?.role, isNative]);

  if (!user || !inAppNotificationsEnabled) {
    return null;
  }

  const currentLocale = getCurrentLocale();
  const languageLabel = LOCALE_DISPLAY_META[currentLocale].nativeLabel;

  const handleToggleCategory = (category: NotificationCategory) => {
    if (category === 'SECURITY') return;
    setFeedback(null);
    setCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleSave = async () => {
    setFeedback(null);
    try {
      await updateMutation.mutateAsync({
        inAppEnabled,
        ...(canShowPush ? { pushEnabled } : {}),
        categories: {
          ...categories,
          SECURITY: true,
        },
        language: currentLocale,
        quietHours: {
          enabled: quietEnabled,
          startHhMm: quietStart,
          endHhMm: quietEnd,
        },
      });
      setFeedback({
        type: 'success',
        message: t('notifications:preferences.savedSuccess'),
      });
    } catch {
      setFeedback({
        type: 'error',
        message: t('notifications:preferences.saveError'),
      });
    }
  };

  const handleEnablePushOnDevice = async () => {
    if (!user || !isNative || !canShowPush) return;
    setFeedback(null);
    setEnablingPush(true);
    try {
      const result = await requestAndRegisterPushNotifications(user.role);
      setPermissionState(result);
      if (result === 'granted') {
        setFeedback({
          type: 'success',
          message: t('notifications:push.deviceEnabledSuccess'),
        });
        setTimeout(() => void loadDevices(), 800);
      } else {
        setFeedback({
          type: 'error',
          message: t('notifications:push.permissionDeniedError'),
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: t('notifications:push.registerError'),
      });
    } finally {
      setEnablingPush(false);
    }
  };

  const handleRemoveDevice = async (deviceId: string) => {
    if (!user || !canShowPush) return;
    setFeedback(null);
    setRemovingDeviceId(deviceId);
    try {
      await notificationsApi.revokeDevice(user.role, deviceId);
      setDevices((prev) => prev.filter((d) => d._id !== deviceId));
      setFeedback({
        type: 'success',
        message: t('notifications:push.deviceRemoved'),
      });
    } catch {
      setFeedback({
        type: 'error',
        message: t('notifications:preferences.saveError'),
      });
    } finally {
      setRemovingDeviceId(null);
    }
  };

  const currentInstallationId = isNative ? getOrCreatePushInstallationId() : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">
            {t('notifications:preferences.title')}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {t('notifications:preferences.subtitle')}
          </p>
        </div>
      </div>

      {prefsQuery.isLoading && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
          <span>{t('notifications:loading')}</span>
        </div>
      )}

      {prefsQuery.isError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('notifications:preferences.loadError')}</span>
        </div>
      )}

      {!prefsQuery.isLoading && !prefsQuery.isError && (
        <div className="space-y-5">
          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Master toggle */}
          <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer">
            <div className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">
                {t('notifications:preferences.inAppLabel')}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                {t('notifications:preferences.inAppHelp')}
              </span>
            </div>
            <input
              type="checkbox"
              checked={inAppEnabled}
              onChange={(event) => {
                setFeedback(null);
                setInAppEnabled(event.target.checked);
              }}
              className="mt-1 h-5 w-5 shrink-0 accent-teal-700 cursor-pointer"
            />
          </label>

          {/* Android Push toggle & device management (shown only when push rollout flag is enabled) */}
          {canShowPush && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3.5">
              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Smartphone className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('notifications:preferences.pushLabel')}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {t('notifications:preferences.pushHelp')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={pushEnabled}
                  onChange={(event) => {
                    setFeedback(null);
                    setPushEnabled(event.target.checked);
                  }}
                  className="mt-1 h-5 w-5 shrink-0 accent-teal-700 cursor-pointer"
                />
              </label>

              {!pushConfigured && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {t('notifications:push.statusNotConfigured')}
                </p>
              )}

              {isNative && pushConfigured && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-600 min-w-0 flex-1">
                    {permissionState === 'granted'
                      ? t('notifications:push.statusGranted')
                      : permissionState === 'denied'
                        ? t('notifications:push.statusDenied')
                        : t('notifications:push.statusPrompt')}
                  </p>
                  {permissionState !== 'denied' && (
                    <button
                      type="button"
                      disabled={enablingPush}
                      onClick={() => void handleEnablePushOnDevice()}
                      className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                    >
                      {enablingPush && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>
                        {enablingPush
                          ? t('notifications:push.enablingButton')
                          : permissionState === 'granted'
                            ? t('notifications:push.retrySyncButton')
                            : t('notifications:push.enableButton')}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {t('notifications:push.registeredDevicesHeading', {
                    count: devices.length,
                  })}
                </p>
                {devicesLoading ? (
                  <p className="text-xs text-slate-500">{t('notifications:loading')}</p>
                ) : devices.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('notifications:push.noRegisteredDevices')}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {devices.map((device) => {
                      const isThisDevice =
                        Boolean(currentInstallationId) &&
                        device.installationId === currentInstallationId;
                      return (
                        <li
                          key={device._id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {device.deviceLabel || 'Android'}{' '}
                              {isThisDevice && (
                                <span className="text-[11px] font-medium text-teal-700">
                                  ({t('notifications:push.thisDeviceTag')})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {t('notifications:push.lastActive', {
                                date: new Date(device.lastActiveAt).toLocaleDateString('en-IN'),
                              })}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={removingDeviceId === device._id}
                            onClick={() => void handleRemoveDevice(device._id)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {removingDeviceId === device._id
                                ? t('notifications:push.removingDevice')
                                : t('notifications:push.removeDevice')}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Category overrides */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t('notifications:preferences.categoriesHeading')}
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {NOTIFICATION_CATEGORY_ORDER.map((category) => {
                const isSecurity = category === 'SECURITY';
                const checked = isSecurity ? true : categories[category] !== false;
                const disabled = isSecurity || !inAppEnabled;
                return (
                  <label
                    key={category}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors ${
                      disabled
                        ? 'border-slate-100 bg-slate-50/60 opacity-80'
                        : 'border-slate-200 bg-white hover:bg-slate-50/50 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <span>{t(`notifications:categories.${category}`)}</span>
                        {isSecurity && (
                          <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        )}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        {isSecurity
                          ? t('notifications:preferences.securityAlwaysOn')
                          : t(`notifications:categoryDescriptions.${category}`)}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => handleToggleCategory(category)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-teal-700 disabled:cursor-not-allowed"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Quiet Hours (stored for future scheduled/push alerts) */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <h4 className="text-xs font-semibold text-slate-900">
                  {t('notifications:preferences.quietHoursHeading')}
                </h4>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {canShowPush && pushConfigured
                  ? t('notifications:preferences.quietHoursActiveBadge')
                  : t('notifications:preferences.quietHoursBadge')}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t('notifications:preferences.quietHoursHelp')}
            </p>
            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={quietEnabled}
                onChange={(event) => {
                  setFeedback(null);
                  setQuietEnabled(event.target.checked);
                }}
                className="h-4 w-4 accent-teal-700 cursor-pointer"
              />
              <span>{t('notifications:preferences.quietHoursEnabled')}</span>
            </label>
            {quietEnabled && (
              <div className="grid grid-cols-2 gap-3 pt-1 max-w-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {t('notifications:preferences.quietHoursStart')}
                  </label>
                  <input
                    type="time"
                    value={quietStart}
                    onChange={(event) => {
                      setFeedback(null);
                      setQuietStart(event.target.value);
                    }}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {t('notifications:preferences.quietHoursEnd')}
                  </label>
                  <input
                    type="time"
                    value={quietEnd}
                    onChange={(event) => {
                      setFeedback(null);
                      setQuietEnd(event.target.value);
                    }}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500">
            {t('notifications:preferences.languageNote', {
              language: languageLabel,
            })}
          </p>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={updateMutation.isPending}
              onClick={() => void handleSave()}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {updateMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {updateMutation.isPending
                  ? t('notifications:preferences.saving')
                  : t('notifications:preferences.save')}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
