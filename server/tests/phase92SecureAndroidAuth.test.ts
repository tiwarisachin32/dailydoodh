import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../src/constants/domain.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { NativeAuthSessionModel } from '../src/models/NativeAuthSession.ts';
import { NotificationDeviceTokenModel } from '../src/models/NotificationDeviceToken.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { UserModel } from '../src/models/User.ts';
import {
  hashRefreshToken,
  issueNativeSessionForSubject,
  revokeNativeSessionByRefreshToken,
  rotateNativeRefreshToken,
} from '../src/services/nativeAuthService.ts';
import {
  NATIVE_ACCESS_TOKEN_TYP,
  getNativeAccessTokenTtlMs,
  signAuthToken,
  signNativeAccessToken,
  verifyAuthToken,
  verifyNativeAccessToken,
} from '../src/utils/jwt.ts';
import {
  createNativeAuthSessionController,
  type NativeAuthTokenBundle,
} from '../../src/services/nativeAuthSession.ts';

const ROOT_DIR = path.resolve(process.cwd());

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function makeFakeStorage(initial: string | null = null) {
  let value: string | null = initial;
  const setCalls: string[] = [];
  let clearCount = 0;
  return {
    get value() {
      return value;
    },
    get setCalls() {
      return setCalls;
    },
    get clearCount() {
      return clearCount;
    },
    storage: {
      async setRefreshToken(opts: { value: string }) {
        setCalls.push(opts.value);
        value = opts.value;
      },
      async getRefreshToken() {
        return { value };
      },
      async clearRefreshToken() {
        clearCount += 1;
        value = null;
      },
    },
  };
}

function makeBundle(
  accessToken: string,
  refreshToken: string,
  expiresInSeconds = 900
): NativeAuthTokenBundle {
  return {
    accessToken,
    accessTokenExpiresAt: new Date(
      Date.now() + expiresInSeconds * 1000
    ).toISOString(),
    accessTokenExpiresInSeconds: expiresInSeconds,
    refreshToken,
    refreshTokenExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    sessionId: new mongoose.Types.ObjectId().toString(),
  };
}

describe('Phase 9.2 — Secure Android Authentication & API Connectivity', () => {
  const originalEnableNative = env.enableNativeMobileAuth;
  const originalEnableCustomerPortal = env.enableCustomerPortal;
  const originalNativeAccessTtl = env.nativeAccessTokenExpiresIn;
  const originalCorsOrigins = [...env.corsOrigins];

  beforeEach(() => {
    vi.restoreAllMocks();
    (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth = false;
    (env as { enableCustomerPortal: boolean }).enableCustomerPortal = false;
    (env as { nativeAccessTokenExpiresIn: string }).nativeAccessTokenExpiresIn =
      '15m';
    // Vitest's readyState getter spy remains non-configurable/stuck at 1 after the first spy call in this file.
    vi.spyOn(NativeAuthSessionModel, 'find').mockReturnValue({
      select: () => ({ lean: async () => [] }),
    } as never);
    vi.spyOn(NotificationDeviceTokenModel, 'updateMany').mockResolvedValue({
      modifiedCount: 0,
    } as never);
  });

  afterEach(() => {
    (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth =
      originalEnableNative;
    (env as { enableCustomerPortal: boolean }).enableCustomerPortal =
      originalEnableCustomerPortal;
    (env as { nativeAccessTokenExpiresIn: string }).nativeAccessTokenExpiresIn =
      originalNativeAccessTtl;
    (env as { corsOrigins: string[] }).corsOrigins = [...originalCorsOrigins];
  });

  describe('Token separation, TTL cap, CORS/CSRF hardening & rollout gates', () => {
    it('prevents cross-use between web cookie JWTs and native Bearer access tokens', () => {
      const sub = new mongoose.Types.ObjectId().toString();
      const shopId = new mongoose.Types.ObjectId().toString();
      const sid = new mongoose.Types.ObjectId().toString();

      const webCookieJwt = signAuthToken({
        sub,
        role: USER_ROLES.SHOP_OWNER,
        shopId,
        tokenVersion: 1,
      });
      const nativeAccess = signNativeAccessToken({
        sub,
        role: USER_ROLES.SHOP_OWNER,
        shopId,
        tokenVersion: 1,
        sid,
      });

      expect(verifyAuthToken(webCookieJwt).sub).toBe(sub);
      expect(() => verifyNativeAccessToken(webCookieJwt)).toThrow();

      const verifiedNative = verifyNativeAccessToken(nativeAccess.token);
      expect(verifiedNative.typ).toBe(NATIVE_ACCESS_TOKEN_TYP);
      expect(verifiedNative.sid).toBe(sid);
      expect(() => verifyAuthToken(nativeAccess.token)).toThrow();
    });

    it('caps native access token TTL strictly at 1 hour even if misconfigured higher', () => {
      (env as { nativeAccessTokenExpiresIn: string }).nativeAccessTokenExpiresIn =
        '15m';
      expect(getNativeAccessTokenTtlMs()).toBe(15 * 60 * 1000);

      (env as { nativeAccessTokenExpiresIn: string }).nativeAccessTokenExpiresIn =
        '7d';
      expect(getNativeAccessTokenTtlMs()).toBe(60 * 60 * 1000);
    });

    it('blocks native Bearer tokens when ENABLE_NATIVE_MOBILE_AUTH is false', async () => {
      const app = createApiApp();
      const nativeAccess = signNativeAccessToken({
        sub: new mongoose.Types.ObjectId().toString(),
        role: USER_ROLES.SHOP_OWNER,
        shopId: new mongoose.Types.ObjectId().toString(),
        tokenVersion: 0,
        sid: new mongoose.Types.ObjectId().toString(),
      });

      vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${nativeAccess.token}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('NATIVE_AUTH_DISABLED');
    });

    it('rejects wildcard and literal null origins in CORS and CSRF guards', async () => {
      const app = createApiApp();

      const nullOriginRes = await request(app)
        .get('/api/health')
        .set('Origin', 'null');
      expect(nullOriginRes.status).toBe(403);
      expect(nullOriginRes.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');

      const wildcardOriginRes = await request(app)
        .get('/api/health')
        .set('Origin', '*');
      expect(wildcardOriginRes.status).toBe(403);
      expect(wildcardOriginRes.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');
    });

    it('keeps all rollout flags false and defaults Android auth mode to cookie in .env.example', () => {
      const envExample = readProjectFile('.env.example');
      expect(envExample).toContain('ENABLE_ADMIN_BOOTSTRAP=false');
      expect(envExample).toContain('ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false');
      expect(envExample).toContain('ENABLE_POS_SALES=false');
      expect(envExample).toContain('ENABLE_CUSTOMER_PORTAL=false');
      expect(envExample).toContain('ENABLE_NATIVE_MOBILE_AUTH=false');
      expect(envExample).toContain('VITE_ANDROID_AUTH_MODE=cookie');
      expect(envExample).toContain('MONGODB_DB_NAME=dailydoodh');
    });
  });

  describe('Role restrictions, refresh rotation, replay detection & revocation', () => {
    it('blocks SUPER_ADMIN from native session issuance (Platform Admin stays web-only)', async () => {
      (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth = true;

      await expect(
        issueNativeSessionForSubject({
          subjectType: 'USER',
          subjectId: new mongoose.Types.ObjectId(),
          role: USER_ROLES.SUPER_ADMIN,
          shopId: null,
          tokenVersion: 0,
        })
      ).rejects.toMatchObject({
        statusCode: 403,
        code: 'PLATFORM_ADMIN_WEB_ONLY',
      });
    });

    it('atomically rotates refresh credentials, stores only hashes, and revokes family on replay', async () => {
      (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth = true;
      const userId = new mongoose.Types.ObjectId();
      const shopId = new mongoose.Types.ObjectId();
      const sessionId = new mongoose.Types.ObjectId();
      const familyId = 'fam-rotation-test-1';

      let storedDoc: Record<string, unknown> | null = null;
      vi.spyOn(NativeAuthSessionModel, 'create').mockImplementation(
        async (doc: unknown) => {
          const d = doc as Record<string, unknown>;
          storedDoc = { _id: sessionId, ...d };
          return storedDoc as never;
        }
      );

      const issued = await issueNativeSessionForSubject({
        subjectType: 'USER',
        subjectId: userId,
        role: USER_ROLES.SHOP_OWNER,
        shopId,
        tokenVersion: 2,
        deviceLabel: 'Pixel Test',
      });

      // Only SHA-256 hash is persisted, never the plaintext refresh token.
      expect(storedDoc!['refreshTokenHash']).toBe(
        hashRefreshToken(issued.refreshToken)
      );
      expect(storedDoc!['refreshTokenHash']).not.toBe(issued.refreshToken);
      storedDoc!['familyId'] = familyId;

      vi.spyOn(UserModel, 'findById').mockResolvedValue({
        _id: userId,
        role: USER_ROLES.SHOP_OWNER,
        shopId,
        status: USER_STATUS.ACTIVE,
        tokenVersion: 2,
        toJSON: () => ({
          _id: String(userId),
          role: USER_ROLES.SHOP_OWNER,
          shopId: String(shopId),
        }),
      } as never);
      vi.spyOn(ShopModel, 'findById').mockResolvedValue({
        _id: shopId,
        shopCode: 'DD0001',
        shopName: 'Test Dairy',
        status: SHOP_STATUS.ACTIVE,
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        billingCycle: 'MONTHLY',
      } as never);

      // Atomic compare-and-swap mock enforcing single-use rotation.
      vi.spyOn(NativeAuthSessionModel, 'findOneAndUpdate').mockImplementation(
        async (filter: unknown, update: unknown) => {
          const f = filter as Record<string, unknown>;
          const u = update as {
            $set: Record<string, unknown>;
            $inc: Record<string, number>;
          };
          if (
            storedDoc &&
            storedDoc['refreshTokenHash'] === f['refreshTokenHash'] &&
            storedDoc['revokedAt'] === null
          ) {
            storedDoc = {
              ...storedDoc,
              ...u.$set,
              rotationCount:
                Number(storedDoc['rotationCount'] ?? 0) +
                (u.$inc?.rotationCount ?? 0),
            };
            return storedDoc as never;
          }
          return null as never;
        }
      );

      vi.spyOn(NativeAuthSessionModel, 'findOne').mockImplementation(
        () =>
          ({
            select: async () => storedDoc,
          }) as never
      );

      const updateManySpy = vi
        .spyOn(NativeAuthSessionModel, 'updateMany')
        .mockImplementation(async (_f: unknown, update: unknown) => {
          const u = update as { $set: Record<string, unknown> };
          if (storedDoc) {
            storedDoc = { ...storedDoc, ...u.$set };
          }
          return { modifiedCount: 1 } as never;
        });

      const auditSpy = vi
        .spyOn(AuditLogModel, 'create')
        .mockResolvedValue({} as never);

      // Concurrent refresh attempt with the SAME token: exactly one succeeds, the second triggers replay revocation.
      const [first, second] = await Promise.allSettled([
        rotateNativeRefreshToken(issued.refreshToken),
        rotateNativeRefreshToken(issued.refreshToken),
      ]);

      const fulfilled = [first, second].filter((r) => r.status === 'fulfilled');
      const rejected = [first, second].filter((r) => r.status === 'rejected');
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
        statusCode: 401,
        code: 'REFRESH_TOKEN_REUSED',
      });
      expect(updateManySpy).toHaveBeenCalledWith(
        { familyId, revokedAt: null },
        expect.objectContaining({
          $set: expect.objectContaining({
            revokedReason: 'REFRESH_REUSE_DETECTED',
          }),
        })
      );
      expect(auditSpy).toHaveBeenCalled();
    });

    it('revokes native session when customer tokenVersion changes or portal access is suspended', async () => {
      (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth = true;
      (env as { enableCustomerPortal: boolean }).enableCustomerPortal = true;

      const customerId = new mongoose.Types.ObjectId();
      const shopId = new mongoose.Types.ObjectId();
      const session = {
        _id: new mongoose.Types.ObjectId(),
        familyId: 'fam-cust-revoked',
        subjectType: 'CUSTOMER',
        subjectId: customerId,
        role: USER_ROLES.CUSTOMER,
        shopId,
        tokenVersionSnapshot: 1,
        revokedAt: null,
        expiresAt: new Date(Date.now() + 86_400_000),
      };

      vi.spyOn(NativeAuthSessionModel, 'findOneAndUpdate').mockResolvedValue(
        session as never
      );
      const revokeSpy = vi
        .spyOn(NativeAuthSessionModel, 'updateMany')
        .mockResolvedValue({ modifiedCount: 1 } as never);
      vi.spyOn(CustomerModel, 'findOne').mockResolvedValue({
        _id: customerId,
        shopId,
        status: CUSTOMER_STATUS.ACTIVE,
        portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
        portalTokenVersion: 2, // Incremented after password change / reset
      } as never);
      vi.spyOn(ShopModel, 'findById').mockResolvedValue({
        _id: shopId,
        status: SHOP_STATUS.ACTIVE,
      } as never);
      vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue({
        lean: async () => null,
      } as never);
      vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue({
        lean: async () => null,
      } as never);

      await expect(
        rotateNativeRefreshToken('valid-length-opaque-refresh-token-123456')
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'SESSION_INVALIDATED',
      });
      expect(revokeSpy).toHaveBeenCalledWith(
        { familyId: 'fam-cust-revoked', revokedAt: null },
        expect.objectContaining({
          $set: expect.objectContaining({
            revokedReason: 'TOKEN_VERSION_CHANGED',
          }),
        })
      );
    });

    it('detects cross-tenant claim mismatch on native Bearer authenticate and revokes session family', async () => {
      (env as { enableNativeMobileAuth: boolean }).enableNativeMobileAuth = true;
      const app = createApiApp();
      const userId = new mongoose.Types.ObjectId();
      const realShopId = new mongoose.Types.ObjectId();
      const forgedShopId = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      const forgedBearer = signNativeAccessToken({
        sub: String(userId),
        role: USER_ROLES.SHOP_OWNER,
        shopId: String(forgedShopId),
        tokenVersion: 0,
        sid: String(sid),
      });

      vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);
      vi.spyOn(NativeAuthSessionModel, 'findOne').mockResolvedValue({
        _id: sid,
        familyId: 'fam-cross-tenant',
        subjectId: userId,
        role: USER_ROLES.SHOP_OWNER,
        shopId: realShopId, // Does NOT match forgedShopId in token
        tokenVersionSnapshot: 0,
        revokedAt: null,
        expiresAt: new Date(Date.now() + 86_400_000),
      } as never);
      const revokeSpy = vi
        .spyOn(NativeAuthSessionModel, 'updateMany')
        .mockResolvedValue({ modifiedCount: 1 } as never);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${forgedBearer.token}`);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('SESSION_INVALIDATED');
      expect(revokeSpy).toHaveBeenCalledWith(
        { familyId: 'fam-cross-tenant', revokedAt: null },
        expect.objectContaining({
          $set: expect.objectContaining({
            revokedReason: 'SESSION_CLAIM_MISMATCH',
          }),
        })
      );
    });

    it('revokes session family on logout by refresh token', async () => {
      const findSpy = vi
        .spyOn(NativeAuthSessionModel, 'findOne')
        .mockReturnValue({
          select: async () => ({
            _id: new mongoose.Types.ObjectId(),
            familyId: 'fam-logout-1',
          }),
        } as never);
      const revokeSpy = vi
        .spyOn(NativeAuthSessionModel, 'updateMany')
        .mockResolvedValue({ modifiedCount: 1 } as never);

      await revokeNativeSessionByRefreshToken('some-raw-token', 'LOGOUT');
      expect(findSpy).toHaveBeenCalled();
      expect(revokeSpy).toHaveBeenCalledWith(
        { familyId: 'fam-logout-1', revokedAt: null },
        expect.objectContaining({
          $set: expect.objectContaining({ revokedReason: 'LOGOUT' }),
        })
      );
    });
  });

  describe('Client native session lifecycle, single-flight refresh & storage security', () => {
    it('coalesces concurrent refreshes into one request and rotates Keystore refresh token before memory access token', async () => {
      const store = makeFakeStorage('refresh-v1');
      let refreshCalls = 0;

      const controller = createNativeAuthSessionController({
        storage: store.storage,
        async refreshRequest(rt) {
          refreshCalls += 1;
          expect(rt).toBe('refresh-v1');
          await new Promise((r) => setTimeout(r, 20));
          return new Response(
            JSON.stringify({
              success: true,
              data: { auth: makeBundle('access-v2', 'refresh-v2') },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          );
        },
        async logoutRequest() {},
      });

      const results = await Promise.all([
        controller.refreshSession(),
        controller.refreshSession(),
        controller.refreshSession(),
      ]);

      expect(refreshCalls).toBe(1);
      expect(results.every((r) => r.ok)).toBe(true);
      expect(store.value).toBe('refresh-v2');
      expect(controller.getMemoryAccessToken()).toBe('access-v2');
    });

    it('preserves Keystore credentials on network failure and wipes them on 401/403 or logout', async () => {
      const store = makeFakeStorage('refresh-stable');
      let unauthorizedEvents = 0;
      let mode: 'offline' | 'revoked' = 'offline';
      let logoutCalls = 0;

      const controller = createNativeAuthSessionController({
        storage: store.storage,
        async refreshRequest() {
          if (mode === 'offline') {
            throw new TypeError('Network request failed');
          }
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: 'REFRESH_TOKEN_REUSED', message: 'Revoked' },
            }),
            { status: 401, headers: { 'content-type': 'application/json' } }
          );
        },
        async logoutRequest() {
          logoutCalls += 1;
          throw new Error('Offline during logout');
        },
        onUnauthorized() {
          unauthorizedEvents += 1;
        },
      });

      const offlineRes = await controller.refreshSession();
      expect(offlineRes.ok).toBe(false);
      expect(offlineRes.reason).toBe('NETWORK_ERROR');
      expect(store.value).toBe('refresh-stable');
      expect(unauthorizedEvents).toBe(0);

      mode = 'revoked';
      const revokedRes = await controller.refreshSession();
      expect(revokedRes.ok).toBe(false);
      expect(revokedRes.code).toBe('REFRESH_TOKEN_REUSED');
      expect(store.value).toBeNull();
      expect(controller.getMemoryAccessToken()).toBeNull();
      expect(unauthorizedEvents).toBe(1);

      await controller.setTokens(makeBundle('access-temp', 'refresh-temp'));
      await controller.logout();
      expect(logoutCalls).toBe(1);
      expect(store.value).toBeNull();
      expect(controller.getMemoryAccessToken()).toBeNull();
    });

    it('never stores tokens in localStorage/sessionStorage/IndexedDB/Preferences and uses Android Keystore plugin', () => {
      const sessionSource = readProjectFile('src/services/nativeAuthSession.ts');
      const codeOnly = sessionSource
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(codeOnly).not.toMatch(/\blocalStorage\b/);
      expect(codeOnly).not.toMatch(/\bsessionStorage\b/);
      expect(codeOnly).not.toMatch(/\bindexedDB\b/);
      expect(codeOnly).not.toContain('@capacitor/preferences');
      expect(sessionSource).toContain("registerPlugin<SecureAuthStoragePluginInterface>('SecureAuthStorage')");

      const apiClientSource = readProjectFile('src/services/apiClient.ts');
      expect(apiClientSource).toContain('isSafeRead');
      expect(apiClientSource).toContain('!refreshedAfter401');

      const pluginJava = readProjectFile(
        'android/app/src/main/java/in/kachnarsoft/dailydoodh/SecureAuthStoragePlugin.java'
      );
      expect(pluginJava).toContain('AndroidKeyStore');
      expect(pluginJava).toContain('AES/GCM/NoPadding');
      expect(pluginJava).toContain('Context.MODE_PRIVATE');

      const mainActivity = readProjectFile(
        'android/app/src/main/java/in/kachnarsoft/dailydoodh/MainActivity.java'
      );
      expect(mainActivity).toContain('registerPlugin(SecureAuthStoragePlugin.class)');
    });
  });
});
