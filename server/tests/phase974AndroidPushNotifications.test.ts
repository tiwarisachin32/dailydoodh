import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.ts';
import {
  ANDROID_NOTIFICATION_CHANNELS,
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  NOTIFICATION_DEVICE_TOKEN_STATUS,
  NOTIFICATION_MAX_DEVICES_PER_SUBJECT,
  NOTIFICATION_OUTBOX_CHANNELS,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_SUBJECT_TYPES,
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/domain.ts';
import {
  CustomerModel,
  NOTIFICATION_OUTBOX_STATUS,
  NotificationDeviceTokenModel,
  NotificationEventOutboxModel,
  NotificationModel,
  NotificationPreferenceModel,
  ShopModel,
  UserModel,
} from '../src/models/index.ts';
import {
  classifyFcmError,
  isFcmConfigured,
  isPushDeliveryActive,
  resetFcmClientForTesting,
  sendFcmToDevice,
  setFcmSenderForTesting,
  type FcmDeviceMessage,
} from '../src/services/fcmClientService.ts';
import {
  decryptFcmToken,
  encryptFcmToken,
  hashFcmToken,
  listActiveDevicesForSubject,
  registerOrRotateDeviceToken,
  revokeAllDeviceTokensForCustomer,
  revokeAllDeviceTokensForShop,
  revokeAllDeviceTokensForUser,
  revokeDeviceTokenForSubject,
  revokeDeviceTokensByNativeSessionId,
} from '../src/services/notificationDeviceService.ts';
import {
  computeNextIstQuietHoursEnd,
  dispatchPushOutboxEventNow,
  enqueuePushJobsForNotifications,
  isWithinIstQuietHours,
  renderLocalizedPushContent,
  resolveAndroidNotificationChannel,
  sanitizePushDeepLink,
} from '../src/services/notificationPushService.ts';
import {
  consumeSafePendingPushDeepLink,
  mountNativePushListeners,
  requestAndRegisterPushNotifications,
  revokeCurrentDeviceBeforeLogout,
  setPendingPushDeepLink,
  setPushPluginForTesting,
  type PushNotificationsPluginAdapter,
} from '../../src/services/nativePushService.ts';
import { notificationsApi } from '../../src/services/notificationsApi.ts';
import enNotifications from '../../src/i18n/locales/en-IN/notifications.ts';
import hiNotifications from '../../src/i18n/locales/hi-IN/notifications.ts';
import teNotifications from '../../src/i18n/locales/te-IN/notifications.ts';

function mockQueryChain<T>(resolvedValue: T) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    lean: () => Promise.resolve(resolvedValue),
    then: (
      onFulfilled?: ((value: T) => unknown) | null,
      onRejected?: ((reason: unknown) => unknown) | null
    ) => Promise.resolve(resolvedValue).then(onFulfilled, onRejected),
  };
  return chain;
}

function collectKeyPaths(obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result.set(nextPath, value);
    } else if (value && typeof value === 'object') {
      for (const [nestedKey, nestedVal] of collectKeyPaths(
        value as Record<string, unknown>,
        nextPath
      )) {
        result.set(nestedKey, nestedVal);
      }
    }
  }
  return result;
}

function extractPlaceholders(str: string): string[] {
  return Array.from(str.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g))
    .map((m) => m[1])
    .sort();
}

describe('Phase 9.7.4: Android FCM Push Notifications', () => {
  const originalInApp = env.enableInAppNotifications;
  const originalPush = env.enablePushNotifications;
  const originalJson = env.fcmServiceAccountJson;
  const originalProject = env.fcmProjectId;
  const originalEmail = env.fcmClientEmail;
  const originalKey = env.fcmPrivateKey;
  const originalEncKey = env.fcmTokenEncryptionKey;

  const shopId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const sessionId = new mongoose.Types.ObjectId();
  const notifId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    env.enableInAppNotifications = false;
    env.enablePushNotifications = false;
    env.fcmServiceAccountJson = '';
    env.fcmProjectId = '';
    env.fcmClientEmail = '';
    env.fcmPrivateKey = '';
    env.fcmTokenEncryptionKey = 'test-fcm-token-encryption-key-with-32-plus-chars';
    resetFcmClientForTesting();
    setPushPluginForTesting(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    env.enableInAppNotifications = originalInApp;
    env.enablePushNotifications = originalPush;
    env.fcmServiceAccountJson = originalJson;
    env.fcmProjectId = originalProject;
    env.fcmClientEmail = originalEmail;
    env.fcmPrivateKey = originalKey;
    env.fcmTokenEncryptionKey = originalEncKey;
    resetFcmClientForTesting();
    setPushPluginForTesting(null);
  });

  it('defaults all rollout flags to false and requires both in-app, push, and FCM config', async () => {
    expect(originalInApp).toBe(false);
    expect(originalPush).toBe(false);
    expect(env.enableScheduledReminders).toBe(false);
    expect(isFcmConfigured()).toBe(false);
    expect(isPushDeliveryActive()).toBe(false);

    // Only push enabled (in-app false) -> still inactive.
    env.enablePushNotifications = true;
    setFcmSenderForTesting(async () => ({ status: 'SENT', messageId: 'm1' }));
    expect(isPushDeliveryActive()).toBe(false);

    // Both flags true, no config/sender -> still inactive.
    setFcmSenderForTesting(null);
    env.enableInAppNotifications = true;
    expect(isFcmConfigured()).toBe(false);
    expect(isPushDeliveryActive()).toBe(false);

    const outcome = await sendFcmToDevice({
      token: 'fake-fcm-token-12345678901234567890',
      title: 'Test',
      body: 'Body',
      channelId: ANDROID_NOTIFICATION_CHANNELS.MILK_DELIVERY,
      collapseTag: 'dedupe-1',
      priority: 'normal',
      data: { notificationId: String(notifId) },
    });
    expect(outcome.status).toBe('UNCONFIGURED');

    // No push jobs accumulated when disabled/unconfigured.
    const insertSpy = vi.spyOn(NotificationEventOutboxModel, 'insertMany');
    const enq = await enqueuePushJobsForNotifications([
      {
        _id: notifId,
        shopId,
        recipientRole: USER_ROLES.CUSTOMER,
        eventType: 'delivery_completed',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
      },
    ]);
    expect(enq.enqueued).toBe(0);
    expect(insertSpy).not.toHaveBeenCalled();

    // All three active -> active.
    setFcmSenderForTesting(async () => ({ status: 'SENT', messageId: 'm-ok' }));
    expect(isPushDeliveryActive()).toBe(true);
  });

  it('keeps .env.example safe and excludes Firebase credentials from source control', () => {
    const envExample = fs.readFileSync(
      path.resolve(process.cwd(), '.env.example'),
      'utf8'
    );
    expect(envExample).toContain('ENABLE_IN_APP_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_PUSH_NOTIFICATIONS=false');
    expect(envExample).toContain('ENABLE_SCHEDULED_REMINDERS=false');
    expect(envExample).toContain('ENABLE_NATIVE_MOBILE_AUTH=false');
    expect(envExample).toContain('VITE_ANDROID_AUTH_MODE=cookie');
    expect(envExample).toContain('FCM_SERVICE_ACCOUNT_JSON=');
    expect(envExample).toContain('NOTIFICATION_CRON_SECRET=');

    const rootGitignore = fs.readFileSync(
      path.resolve(process.cwd(), '.gitignore'),
      'utf8'
    );
    expect(rootGitignore).toContain('google-services.json');
    expect(rootGitignore).toContain('*firebase-adminsdk*.json');
    expect(rootGitignore).toContain('*service-account*.json');

    const manifest = fs.readFileSync(
      path.resolve(process.cwd(), 'android/app/src/main/AndroidManifest.xml'),
      'utf8'
    );
    expect(manifest).toContain('android.permission.POST_NOTIFICATIONS');
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).toContain('android:usesCleartextTraffic="false"');
  });

  it('encrypts FCM tokens at rest with AES-256-GCM and hashes deterministically', () => {
    const raw = 'fcm-device-token-sample-0123456789abcdef';
    const hash1 = hashFcmToken(raw);
    const hash2 = hashFcmToken(`  ${raw}  `);
    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);

    const encrypted = encryptFcmToken(raw);
    expect(encrypted).not.toContain(raw);
    expect(encrypted.startsWith('v1:')).toBe(true);
    expect(decryptFcmToken(encrypted)).toBe(raw);
    expect(decryptFcmToken('v1:bad:bad:bad')).toBeNull();
  });

  it('rejects SUPER_ADMIN from push device registration and keeps platform admin web-only', async () => {
    env.enableInAppNotifications = true;
    env.enablePushNotifications = true;

    await expect(
      registerOrRotateDeviceToken(
        {
          recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
          recipientId: userId,
          recipientRole: USER_ROLES.SUPER_ADMIN,
          shopId: null,
        },
        {
          token: 'super-admin-token-0123456789abcdef',
          installationId: 'dd-install-admin-1',
        }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: 'PLATFORM_ADMIN_WEB_ONLY' });

    const listRes = await notificationsApi.listDevices('SUPER_ADMIN');
    expect(listRes.devices).toEqual([]);

    const adminRoutesSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/src/routes/adminRoutes.ts'),
      'utf8'
    );
    expect(adminRoutesSrc).not.toContain('/notifications/devices');
  });

  it('registers, rotates on same installation, reassigns shared devices, and enforces max 5 active devices', async () => {
    env.enableInAppNotifications = true;
    env.enablePushNotifications = true;

    const rawToken = 'fcm-shared-device-token-0123456789abcdef';
    const upsertedDoc = {
      _id: new mongoose.Types.ObjectId(),
      installationId: 'dd-shared-inst-1',
      tokenHash: hashFcmToken(rawToken),
      platform: 'ANDROID' as const,
      language: 'en-IN' as const,
      deviceLabel: 'Pixel',
      appVersion: '1.0.1',
      status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
      lastActiveAt: new Date(),
      createdAt: new Date(),
    };

    const upsertSpy = vi
      .spyOn(NotificationDeviceTokenModel, 'findOneAndUpdate')
      .mockReturnValue(mockQueryChain(upsertedDoc) as never);

    const updateManySpy = vi
      .spyOn(NotificationDeviceTokenModel, 'updateMany')
      .mockResolvedValue({ modifiedCount: 1 } as never);

    // 7 active devices returned -> oldest 2 must be evicted to keep max 5.
    const sevenDevices = Array.from({ length: 7 }, () => ({
      _id: new mongoose.Types.ObjectId(),
    }));
    vi.spyOn(NotificationDeviceTokenModel, 'find').mockReturnValue(
      mockQueryChain(sevenDevices) as never
    );

    const res = await registerOrRotateDeviceToken(
      {
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        recipientRole: USER_ROLES.CUSTOMER,
        shopId,
      },
      {
        token: rawToken,
        installationId: 'dd-shared-inst-1',
        language: 'hi-IN',
        deviceLabel: 'Pixel',
        appVersion: '1.0.1',
        nativeSessionId: sessionId,
      }
    );

    // Atomic upsert keyed strictly on tokenHash enables shared-device reassignment.
    expect(upsertSpy).toHaveBeenCalledWith(
      { tokenHash: hashFcmToken(rawToken) },
      expect.objectContaining({
        $set: expect.objectContaining({
          shopId,
          subjectType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
          subjectId: customerId,
          role: USER_ROLES.CUSTOMER,
          nativeSessionId: sessionId,
          status: NOTIFICATION_DEVICE_TOKEN_STATUS.ACTIVE,
        }),
      }),
      expect.objectContaining({ upsert: true })
    );

    // Never leaks raw token or encrypted blob in DTO.
    expect(res.device).not.toHaveProperty('token');
    expect(res.device).not.toHaveProperty('tokenEncrypted');
    expect(res.device.tokenFingerprint).toBe(hashFcmToken(rawToken).slice(0, 8));

    // Rotation + max-5 eviction happened.
    expect(res.rotatedCount).toBe(1);
    expect(res.evictedCount).toBe(1);
    const evictCall = updateManySpy.mock.calls.find(
      (call) =>
        (call[1] as { $set?: { revokedReason?: string } })?.$set?.revokedReason ===
        NOTIFICATION_DEVICE_REVOCATION_REASONS.DEVICE_LIMIT_EVICTED
    );
    expect(evictCall).toBeTruthy();
    const evictedIds = (evictCall![0] as { _id: { $in: unknown[] } })._id.$in;
    expect(evictedIds).toHaveLength(7 - NOTIFICATION_MAX_DEVICES_PER_SUBJECT);

    // listActiveDevicesForSubject returns safe metadata only and never selects tokenEncrypted.
    const selectMock = vi.fn().mockReturnValue(mockQueryChain([upsertedDoc]));
    const findListSpy = vi
      .spyOn(NotificationDeviceTokenModel, 'find')
      .mockReturnValue({
        sort: () => ({ limit: () => ({ select: selectMock }) }),
      } as never);
    const listed = await listActiveDevicesForSubject({
      recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
      recipientId: customerId,
      recipientRole: USER_ROLES.CUSTOMER,
      shopId,
    });
    expect(findListSpy).toHaveBeenCalled();
    expect(selectMock.mock.calls[0][0]).not.toHaveProperty('tokenEncrypted');
    expect(listed[0]).not.toHaveProperty('tokenEncrypted');
  });

  it('revokes device tokens on user logout, session revoke, password reset, deactivation, and shop suspension', async () => {
    env.enablePushNotifications = true;
    const updateSpy = vi
      .spyOn(NotificationDeviceTokenModel, 'updateMany')
      .mockResolvedValue({ modifiedCount: 2 } as never);

    expect(
      await revokeDeviceTokensByNativeSessionId(
        sessionId,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.USER_LOGOUT
      )
    ).toBe(2);
    expect(
      await revokeAllDeviceTokensForUser(
        userId,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.PASSWORD_RESET
      )
    ).toBe(2);
    expect(
      await revokeAllDeviceTokensForCustomer(
        customerId,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.ACCOUNT_SUSPENDED
      )
    ).toBe(2);
    expect(
      await revokeAllDeviceTokensForShop(
        shopId,
        NOTIFICATION_DEVICE_REVOCATION_REASONS.SHOP_SUSPENDED
      )
    ).toBe(2);
    expect(
      (
        await revokeDeviceTokenForSubject(
          {
            recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
            recipientId: userId,
            recipientRole: USER_ROLES.SHOP_OWNER,
            shopId,
          },
          'dd-inst-device-1'
        )
      ).revoked
    ).toBe(true);

    expect(updateSpy).toHaveBeenCalledTimes(5);
  });

  it('classifies FCM HTTP v1 errors accurately for cleanup vs retries', () => {
    expect(
      classifyFcmError({ code: 'messaging/registration-token-not-registered' })
    ).toMatchObject({
      status: 'INVALID_TOKEN',
      revocationReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_UNREGISTERED,
    });
    expect(
      classifyFcmError({ code: 'messaging/invalid-registration-token' })
    ).toMatchObject({
      status: 'INVALID_TOKEN',
      revocationReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_INVALID_ARGUMENT,
    });
    expect(
      classifyFcmError({ code: 'messaging/mismatched-credential' })
    ).toMatchObject({
      status: 'INVALID_TOKEN',
      revocationReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_SENDER_MISMATCH,
    });
    expect(classifyFcmError({ code: 'messaging/unavailable' }).status).toBe(
      'RETRYABLE_FAILURE'
    );
    expect(classifyFcmError({ code: 'messaging/internal-error' }).status).toBe(
      'RETRYABLE_FAILURE'
    );
    expect(classifyFcmError({ code: 'messaging/unknown-perm-error' }).status).toBe(
      'PERMANENT_FAILURE'
    );
  });

  it('maps categories to the 4 Android channels and blocks sensitive data in localized push payloads', () => {
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.DELIVERY)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.MILK_DELIVERY
    );
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.SCHEDULE)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.MILK_DELIVERY
    );
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.BILLING)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.BILLING_PAYMENTS
    );
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.PAYMENT)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.BILLING_PAYMENTS
    );
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.REQUEST)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.REQUESTS_UPDATES
    );
    expect(resolveAndroidNotificationChannel(NOTIFICATION_CATEGORIES.SECURITY)).toBe(
      ANDROID_NOTIFICATION_CHANNELS.SECURITY_ALERTS
    );
    expect(
      resolveAndroidNotificationChannel(
        NOTIFICATION_CATEGORIES.BILLING,
        NOTIFICATION_PRIORITIES.CRITICAL
      )
    ).toBe(ANDROID_NOTIFICATION_CHANNELS.SECURITY_ALERTS);

    const rendered = renderLocalizedPushContent(
      'hi-IN',
      'events.payment_received.title',
      'events.payment_received.body',
      {
        receiptNumber: 'RCPT-42',
        amount: '₹500',
        otp: '999999',
        exactAddress: 'Flat 12B Secret Lane',
        latitude: 17.385,
        longitude: 78.486,
        password: 'should-never-appear',
      }
    );
    expect(rendered.title).toBe(hiNotifications.events.payment_received.title);
    expect(rendered.body).toContain('RCPT-42');
    expect(rendered.body).not.toContain('999999');
    expect(rendered.body).not.toContain('Secret Lane');
    expect(rendered.body).not.toContain('17.385');
    expect(rendered.body).not.toContain('should-never-appear');

    expect(sanitizePushDeepLink('/customer/bills/123', USER_ROLES.CUSTOMER)).toBe(
      '/customer/bills/123'
    );
    expect(sanitizePushDeepLink('/shop/customers', USER_ROLES.CUSTOMER)).toBe(
      '/customer'
    );
    expect(sanitizePushDeepLink('https://evil.example/steal', USER_ROLES.CUSTOMER)).toBe(
      '/customer'
    );
    expect(sanitizePushDeepLink('//evil.example/x', USER_ROLES.SHOP_OWNER)).toBe(
      '/shop'
    );
  });

  it('evaluates IST overnight quiet hours accurately and defers push without burning retries', () => {
    const overnight = { enabled: true, startHhMm: '22:00', endHhMm: '06:00' };
    // 18:00 UTC = 23:30 IST (inside quiet window)
    const insideIst = new Date('2026-12-24T18:00:00.000Z');
    // 03:00 UTC = 08:30 IST (outside quiet window)
    const outsideIst = new Date('2026-12-24T03:00:00.000Z');

    expect(isWithinIstQuietHours(overnight, insideIst)).toBe(true);
    expect(isWithinIstQuietHours(overnight, outsideIst)).toBe(false);

    const resumeAt = computeNextIstQuietHoursEnd(overnight, insideIst);
    expect(resumeAt.getTime()).toBeGreaterThan(insideIst.getTime());
    expect(Math.round((resumeAt.getTime() - insideIst.getTime()) / 60_000)).toBe(390);
  });

  it('dispatches push jobs with per-device dedupe, invalid token cleanup, and retry scheduling', async () => {
    env.enableInAppNotifications = true;
    env.enablePushNotifications = true;

    const sentMessages: FcmDeviceMessage[] = [];
    const tokenOk = 'fcm-token-valid-device-0123456789abcdef';
    const tokenAlreadySent = 'fcm-token-already-sent-0123456789abcdef';
    const tokenDead = 'fcm-token-dead-device-0123456789abcdef';

    setFcmSenderForTesting(async (msg) => {
      sentMessages.push(msg);
      if (msg.token === tokenDead) {
        return {
          status: 'INVALID_TOKEN',
          errorCode: 'FCM_UNREGISTERED',
          revocationReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_UNREGISTERED,
        };
      }
      return { status: 'SENT', messageId: `msg-${sentMessages.length}` };
    });

    const outboxId = new mongoose.Types.ObjectId();
    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValue(
      mockQueryChain({
        _id: outboxId,
        eventId: `push:${String(notifId)}`,
        channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
        payload: { notificationId: String(notifId) },
        sentTokenHashes: [hashFcmToken(tokenAlreadySent)],
        status: NOTIFICATION_OUTBOX_STATUS.PROCESSING,
        attempts: 1,
        maxAttempts: 5,
      }) as never
    );

    vi.spyOn(NotificationModel, 'findOne').mockReturnValue(
      mockQueryChain({
        _id: notifId,
        shopId,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        recipientRole: USER_ROLES.CUSTOMER,
        eventType: 'delivery_completed',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        params: { shift: 'MORNING', date: '2026-12-24' },
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        deepLink: '/customer/calendar',
        dedupeKey: 'delivery:1:2026-12-24',
      }) as never
    );

    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain({ _id: shopId, status: SHOP_STATUS.ACTIVE }) as never
    );
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(
      mockQueryChain({
        _id: customerId,
        status: CUSTOMER_STATUS.ACTIVE,
        portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
      }) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValue(
      mockQueryChain({
        pushEnabled: true,
        categories: { DELIVERY: true },
        language: 'te-IN',
        quietHours: { enabled: false, startHhMm: '22:00', endHhMm: '06:00' },
      }) as never
    );

    vi.spyOn(NotificationDeviceTokenModel, 'find').mockReturnValue(
      mockQueryChain([
        {
          _id: new mongoose.Types.ObjectId(),
          tokenHash: hashFcmToken(tokenOk),
          tokenEncrypted: encryptFcmToken(tokenOk),
          language: 'te-IN',
          installationId: 'dd-ok',
        },
        {
          _id: new mongoose.Types.ObjectId(),
          tokenHash: hashFcmToken(tokenAlreadySent),
          tokenEncrypted: encryptFcmToken(tokenAlreadySent),
          language: 'en-IN',
          installationId: 'dd-dup',
        },
        {
          _id: new mongoose.Types.ObjectId(),
          tokenHash: hashFcmToken(tokenDead),
          tokenEncrypted: encryptFcmToken(tokenDead),
          language: 'en-IN',
          installationId: 'dd-dead',
        },
      ]) as never
    );

    const invalidUpdateSpy = vi
      .spyOn(NotificationDeviceTokenModel, 'updateOne')
      .mockResolvedValue({ modifiedCount: 1 } as never);
    const outboxUpdateSpy = vi
      .spyOn(NotificationEventOutboxModel, 'updateOne')
      .mockResolvedValue({ modifiedCount: 1 } as never);

    const result = await dispatchPushOutboxEventNow(`push:${String(notifId)}`);
    expect(result.completed).toBe(true);
    expect(result.sentCount).toBe(1);
    expect(result.skippedDuplicatesCount).toBe(1);
    expect(result.invalidTokensCleaned).toBe(1);

    // Valid device received Telugu localized payload on milk_delivery channel.
    const validMsg = sentMessages.find((m) => m.token === tokenOk);
    expect(validMsg?.title).toBe(teNotifications.events.delivery_completed.title);
    expect(validMsg?.channelId).toBe(ANDROID_NOTIFICATION_CHANNELS.MILK_DELIVERY);
    expect(validMsg?.data.deepLink).toBe('/customer/calendar');

    // Dead token marked INVALID.
    expect(invalidUpdateSpy).toHaveBeenCalledWith(
      { tokenHash: hashFcmToken(tokenDead) },
      expect.objectContaining({
        $set: expect.objectContaining({
          status: NOTIFICATION_DEVICE_TOKEN_STATUS.INVALID,
          revokedReason: NOTIFICATION_DEVICE_REVOCATION_REASONS.FCM_UNREGISTERED,
        }),
      })
    );
    // Sent token hash persisted for per-device dedupe.
    expect(outboxUpdateSpy).toHaveBeenCalledWith(
      { _id: outboxId },
      expect.objectContaining({
        $addToSet: { sentTokenHashes: { $each: [hashFcmToken(tokenOk)] } },
      })
    );
  });

  it('skips push for suspended/disabled accounts and always delivers SECURITY alerts', async () => {
    env.enableInAppNotifications = true;
    env.enablePushNotifications = true;

    let sendCalls = 0;
    setFcmSenderForTesting(async () => {
      sendCalls += 1;
      return { status: 'SENT', messageId: 'sec-1' };
    });

    const outboxId = new mongoose.Types.ObjectId();
    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValue(
      mockQueryChain({
        _id: outboxId,
        eventId: `push:${String(notifId)}`,
        channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
        payload: { notificationId: String(notifId) },
        sentTokenHashes: [],
        status: NOTIFICATION_OUTBOX_STATUS.PROCESSING,
        attempts: 1,
        maxAttempts: 5,
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain({ _id: shopId, status: SHOP_STATUS.ACTIVE }) as never
    );
    vi.spyOn(NotificationEventOutboxModel, 'updateOne').mockResolvedValue({
      modifiedCount: 1,
    } as never);

    // Suspended customer -> skipped without sending.
    vi.spyOn(NotificationModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({
        _id: notifId,
        shopId,
        recipientType: NOTIFICATION_SUBJECT_TYPES.CUSTOMER,
        recipientId: customerId,
        recipientRole: USER_ROLES.CUSTOMER,
        eventType: 'delivery_completed',
        category: NOTIFICATION_CATEGORIES.DELIVERY,
        titleKey: 'events.delivery_completed.title',
        bodyKey: 'events.delivery_completed.body',
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        dedupeKey: 'd-susp',
      }) as never
    );
    vi.spyOn(CustomerModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({
        _id: customerId,
        status: CUSTOMER_STATUS.ACTIVE,
        portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
      }) as never
    );
    const suspendedRes = await dispatchPushOutboxEventNow(`push:${String(notifId)}`);
    expect(suspendedRes.skippedReason).toBe('CUSTOMER_NOT_ELIGIBLE');
    expect(sendCalls).toBe(0);

    // SECURITY alert overrides pushEnabled: false and quietHours: enabled.
    const tokenSec = 'fcm-security-token-0123456789abcdef';
    vi.spyOn(NotificationModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({
        _id: notifId,
        shopId,
        recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
        recipientId: userId,
        recipientRole: USER_ROLES.SHOP_OWNER,
        eventType: 'password_changed',
        category: NOTIFICATION_CATEGORIES.SECURITY,
        titleKey: 'events.password_changed.title',
        bodyKey: 'events.password_changed.body',
        priority: NOTIFICATION_PRIORITIES.HIGH,
        deepLink: '/shop/settings',
        dedupeKey: 'sec-1',
      }) as never
    );
    vi.spyOn(UserModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({ _id: userId, status: USER_STATUS.ACTIVE }) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValueOnce(
      mockQueryChain({
        pushEnabled: false,
        categories: { SECURITY: false },
        language: 'en-IN',
        quietHours: { enabled: true, startHhMm: '00:00', endHhMm: '23:59' },
      }) as never
    );
    vi.spyOn(NotificationDeviceTokenModel, 'find').mockReturnValueOnce(
      mockQueryChain([
        {
          _id: new mongoose.Types.ObjectId(),
          tokenHash: hashFcmToken(tokenSec),
          tokenEncrypted: encryptFcmToken(tokenSec),
          language: 'en-IN',
          installationId: 'dd-owner-1',
        },
      ]) as never
    );
    vi.spyOn(NotificationEventOutboxModel, 'updateOne').mockResolvedValue({
      modifiedCount: 1,
    } as never);

    const secRes = await dispatchPushOutboxEventNow(`push:${String(notifId)}`);
    expect(secRes.completed).toBe(true);
    expect(secRes.sentCount).toBe(1);
    expect(sendCalls).toBe(1);
  });

  it('schedules bounded retries on retryable FCM failures and marks FAILED at maxAttempts', async () => {
    env.enableInAppNotifications = true;
    env.enablePushNotifications = true;
    const tokenRetry = 'fcm-retry-token-0123456789abcdef';

    setFcmSenderForTesting(async () => ({
      status: 'RETRYABLE_FAILURE',
      errorCode: 'UNAVAILABLE',
    }));

    const outboxId = new mongoose.Types.ObjectId();
    vi.spyOn(NotificationModel, 'findOne').mockReturnValue(
      mockQueryChain({
        _id: notifId,
        shopId,
        recipientType: NOTIFICATION_SUBJECT_TYPES.USER,
        recipientId: userId,
        recipientRole: USER_ROLES.DELIVERY_EMPLOYEE,
        eventType: 'emp_customer_assigned',
        category: NOTIFICATION_CATEGORIES.SCHEDULE,
        titleKey: 'events.emp_customer_assigned.title',
        bodyKey: 'events.emp_customer_assigned.body',
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        dedupeKey: 'emp-retry-1',
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      mockQueryChain({ _id: shopId, status: SHOP_STATUS.ACTIVE }) as never
    );
    vi.spyOn(UserModel, 'findOne').mockReturnValue(
      mockQueryChain({ _id: userId, status: USER_STATUS.ACTIVE }) as never
    );
    vi.spyOn(NotificationPreferenceModel, 'findOne').mockReturnValue(
      mockQueryChain(null) as never
    );
    vi.spyOn(NotificationDeviceTokenModel, 'find').mockReturnValue(
      mockQueryChain([
        {
          _id: new mongoose.Types.ObjectId(),
          tokenHash: hashFcmToken(tokenRetry),
          tokenEncrypted: encryptFcmToken(tokenRetry),
          language: 'en-IN',
          installationId: 'dd-emp-1',
        },
      ]) as never
    );
    const outboxUpdateSpy = vi
      .spyOn(NotificationEventOutboxModel, 'updateOne')
      .mockResolvedValue({ modifiedCount: 1 } as never);

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValueOnce(
      mockQueryChain({
        _id: outboxId,
        eventId: 'push:retry',
        channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
        payload: { notificationId: String(notifId) },
        sentTokenHashes: [],
        attempts: 1,
        maxAttempts: 5,
      }) as never
    );
    const r1 = await dispatchPushOutboxEventNow('push:retry');
    expect(r1.retryScheduled).toBe(true);
    expect(r1.failed).toBe(false);

    vi.spyOn(NotificationEventOutboxModel, 'findOneAndUpdate').mockReturnValueOnce(
      mockQueryChain({
        _id: outboxId,
        eventId: 'push:retry',
        channel: NOTIFICATION_OUTBOX_CHANNELS.FCM_PUSH,
        payload: { notificationId: String(notifId) },
        sentTokenHashes: [],
        attempts: 5,
        maxAttempts: 5,
      }) as never
    );
    const r2 = await dispatchPushOutboxEventNow('push:retry');
    expect(r2.failed).toBe(true);
    expect(r2.retryScheduled).toBe(false);
    expect(outboxUpdateSpy).toHaveBeenLastCalledWith(
      { _id: outboxId },
      expect.objectContaining({
        $set: expect.objectContaining({
          status: NOTIFICATION_OUTBOX_STATUS.FAILED,
          lastErrorCode: 'UNAVAILABLE',
        }),
      })
    );
  });

  it('handles Android Capacitor permission, channels, cold-start deep links, web no-op, and logout cleanup safely', async () => {
    const channelsCreated: string[] = [];
    const listeners = new Map<string, (arg: unknown) => void>();
    let registerCalls = 0;
    let unregisterCalls = 0;

    const mockPlugin: PushNotificationsPluginAdapter = {
      checkPermissions: async () => ({ receive: 'prompt' }),
      requestPermissions: async () => ({ receive: 'granted' }),
      register: async () => {
        registerCalls += 1;
      },
      unregister: async () => {
        unregisterCalls += 1;
      },
      createChannel: async (ch) => {
        channelsCreated.push(ch.id);
      },
      addListener: async (name: string, fn: (arg: unknown) => void) => {
        listeners.set(name, fn);
        return { remove: async () => void listeners.delete(name) };
      },
      removeAllListeners: async () => {
        listeners.clear();
      },
    };

    // Web/PWA no-op
    setPushPluginForTesting(mockPlugin, false);
    expect(await requestAndRegisterPushNotifications('CUSTOMER')).toBe('unsupported');
    expect(registerCalls).toBe(0);

    // Native Android path
    setPushPluginForTesting(mockPlugin, true);
    const perm = await requestAndRegisterPushNotifications('CUSTOMER');
    expect(perm).toBe('granted');
    expect(registerCalls).toBe(1);
    expect(channelsCreated).toEqual([
      'milk_delivery',
      'billing_payments',
      'requests_updates',
      'security_alerts',
    ]);

    // Safe cold-start deep link validation
    setPendingPushDeepLink('/customer/bills/abc', 'CUSTOMER');
    expect(consumeSafePendingPushDeepLink('CUSTOMER', true)).toBeNull(); // blocked while mustChangePassword

    setPendingPushDeepLink('/customer/bills/abc', 'CUSTOMER');
    expect(consumeSafePendingPushDeepLink('SHOP_OWNER', false)).toBeNull(); // cross-role rejected

    setPendingPushDeepLink('/customer/bills/abc', 'CUSTOMER');
    expect(consumeSafePendingPushDeepLink('SUPER_ADMIN', false)).toBeNull(); // web-only

    setPendingPushDeepLink('/customer/bills/abc', 'CUSTOMER');
    expect(consumeSafePendingPushDeepLink('CUSTOMER', false)).toBe(
      '/customer/bills/abc'
    );

    // Foreground listener & tap handler
    const fgEvents: string[] = [];
    const taps: Array<string | null> = [];
    const cleanup = mountNativePushListeners({
      role: 'CUSTOMER',
      language: 'en-IN',
      onForegroundNotification: (p) => fgEvents.push(p.title),
      onNotificationTap: (dl) => taps.push(dl),
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    listeners.get('pushNotificationReceived')?.({
      id: 'n1',
      title: 'Delivery completed',
      body: 'Morning milk delivered',
      data: { deepLink: '/customer/calendar' },
    });
    listeners.get('pushNotificationActionPerformed')?.({
      notification: {
        data: { deepLink: '/customer/bills', role: 'CUSTOMER' },
      },
    });
    expect(fgEvents).toEqual(['Delivery completed']);
    expect(taps).toEqual(['/customer/bills']);

    // Logout cleanup revokes device and unregisters
    const revokeSpy = vi
      .spyOn(notificationsApi, 'revokeDevice')
      .mockResolvedValue({ revoked: true });
    await revokeCurrentDeviceBeforeLogout('CUSTOMER', true);
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(unregisterCalls).toBe(1);
    cleanup();
  });

  it('maintains 100% EN/HI/TE notification key and placeholder parity including push keys', () => {
    const enKeys = collectKeyPaths(enNotifications as unknown as Record<string, unknown>);
    const hiKeys = collectKeyPaths(hiNotifications as unknown as Record<string, unknown>);
    const teKeys = collectKeyPaths(teNotifications as unknown as Record<string, unknown>);

    expect(Array.from(hiKeys.keys()).sort()).toEqual(Array.from(enKeys.keys()).sort());
    expect(Array.from(teKeys.keys()).sort()).toEqual(Array.from(enKeys.keys()).sort());

    for (const [key, enVal] of enKeys.entries()) {
      expect(extractPlaceholders(hiKeys.get(key) ?? '')).toEqual(
        extractPlaceholders(enVal)
      );
      expect(extractPlaceholders(teKeys.get(key) ?? '')).toEqual(
        extractPlaceholders(enVal)
      );
    }
  });
});
