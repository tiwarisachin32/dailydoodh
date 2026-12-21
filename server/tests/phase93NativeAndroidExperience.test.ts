import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  EXIT_DOUBLE_PRESS_WINDOW_MS,
  createDoubleBackExitGuard,
  getRoleHomePath,
  resolveBackButtonAction,
} from '../../src/services/nativeLifecycleBridge.ts';
import {
  isSameAppOrigin,
  validateExternalNavigationUrl,
} from '../../src/services/nativeNavigationSafety.ts';
import {
  clearAllBackOverlays,
  dismissRegisteredBackOverlay,
  getOpenBackOverlayCount,
  registerBackOverlay,
} from '../../src/services/nativeOverlayStack.ts';

const ROOT_DIR = path.resolve(process.cwd());

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function parseEnvFile(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    result[line.slice(0, eqIdx).trim()] = line.slice(eqIdx + 1).trim();
  }
  return result;
}

describe('Phase 9.3 — Native Android Mobile Experience', () => {
  afterEach(() => {
    clearAllBackOverlays();
  });

  describe('Android hardware back navigation priority', () => {
    it('follows strict priority: overlay > history > role home > prompt exit > exit', () => {
      expect(
        resolveBackButtonAction({
          hasOpenOverlay: true,
          isAtHomeOrRoot: true,
          canGoBackInHistory: true,
          shouldExitOnSecondPress: true,
        })
      ).toBe('DISMISS_OVERLAY');

      expect(
        resolveBackButtonAction({
          hasOpenOverlay: false,
          isAtHomeOrRoot: false,
          canGoBackInHistory: true,
          shouldExitOnSecondPress: false,
        })
      ).toBe('GO_BACK');

      expect(
        resolveBackButtonAction({
          hasOpenOverlay: false,
          isAtHomeOrRoot: false,
          canGoBackInHistory: false,
          shouldExitOnSecondPress: false,
        })
      ).toBe('GO_HOME');

      expect(
        resolveBackButtonAction({
          hasOpenOverlay: false,
          isAtHomeOrRoot: true,
          canGoBackInHistory: false,
          shouldExitOnSecondPress: false,
        })
      ).toBe('PROMPT_EXIT');

      expect(
        resolveBackButtonAction({
          hasOpenOverlay: false,
          isAtHomeOrRoot: true,
          canGoBackInHistory: false,
          shouldExitOnSecondPress: true,
        })
      ).toBe('EXIT_APP');
    });

    it('requires a second back press within 2 seconds before exiting from home screen', () => {
      expect(EXIT_DOUBLE_PRESS_WINDOW_MS).toBe(2000);
      let currentTime = 10_000;
      const guard = createDoubleBackExitGuard(2000, () => currentTime);

      expect(guard.registerHomeBackPress()).toBe(false);

      // Second press within 2000ms exits
      currentTime = 11_500;
      expect(guard.registerHomeBackPress()).toBe(true);

      // After exit reset, requires two presses again
      expect(guard.registerHomeBackPress()).toBe(false);

      // Second press after window expires only re-arms
      currentTime = 14_000;
      expect(guard.registerHomeBackPress()).toBe(false);
      currentTime = 15_000;
      expect(guard.registerHomeBackPress()).toBe(true);

      // Explicit reset clears armed state
      expect(guard.registerHomeBackPress()).toBe(false);
      guard.reset();
      currentTime = 15_500;
      expect(guard.registerHomeBackPress()).toBe(false);
    });

    it('maps every role to its authorized home route and defaults unknown roles to /login', () => {
      expect(getRoleHomePath('SUPER_ADMIN')).toBe('/admin');
      expect(getRoleHomePath('SHOP_OWNER')).toBe('/shop');
      expect(getRoleHomePath('DELIVERY_EMPLOYEE')).toBe('/employee');
      expect(getRoleHomePath('CUSTOMER')).toBe('/customer');
      expect(getRoleHomePath(null)).toBe('/login');
      expect(getRoleHomePath(undefined)).toBe('/login');
    });
  });

  describe('Registered overlay stack (LIFO)', () => {
    it('dismisses registered overlays in LIFO order and cleans up on unregister or clear', () => {
      const closed: string[] = [];
      const unregisterA = registerBackOverlay(() => closed.push('A'));
      registerBackOverlay(() => closed.push('B'));
      registerBackOverlay(() => closed.push('C'));

      expect(getOpenBackOverlayCount()).toBe(3);
      expect(dismissRegisteredBackOverlay()).toBe(true);
      expect(closed).toEqual(['C']);
      expect(getOpenBackOverlayCount()).toBe(2);

      unregisterA();
      expect(getOpenBackOverlayCount()).toBe(1);

      clearAllBackOverlays();
      expect(getOpenBackOverlayCount()).toBe(0);
      expect(dismissRegisteredBackOverlay()).toBe(false);
    });
  });

  describe('External navigation safety & WebView confinement', () => {
    it('permits only https:, tel:, and mailto: URLs', () => {
      const httpsRes = validateExternalNavigationUrl('https://dailydoodh.in/help');
      expect(httpsRes.allowed).toBe(true);
      expect(httpsRes.protocol).toBe('https:');

      const telRes = validateExternalNavigationUrl('tel:+919876543210');
      expect(telRes.allowed).toBe(true);
      expect(telRes.protocol).toBe('tel:');

      const mailRes = validateExternalNavigationUrl('mailto:support@dailydoodh.in');
      expect(mailRes.allowed).toBe(true);
      expect(mailRes.protocol).toBe('mailto:');
    });

    it('blocks unsafe schemes, cleartext HTTP, protocol-relative URLs, embedded credentials, and invalid tel numbers', () => {
      const blockedCases = [
        'http://example.com',
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'file:///etc/passwd',
        'intent://scan/#Intent;scheme=zxing;end',
        '//evil.example/phish',
        'https://user:pass@example.com/secret',
        'tel:not-a-phone',
        '',
        '   ',
        null,
        undefined,
      ];

      for (const candidate of blockedCases) {
        const res = validateExternalNavigationUrl(candidate);
        expect(res.allowed).toBe(false);
      }
    });

    it('confines same-origin checks strictly to the app origin', () => {
      expect(isSameAppOrigin('/customer/bills', 'https://localhost')).toBe(true);
      expect(
        isSameAppOrigin('https://localhost/shop/customers', 'https://localhost')
      ).toBe(true);
      expect(
        isSameAppOrigin('https://evil.example/login', 'https://localhost')
      ).toBe(false);
      expect(
        isSameAppOrigin('http://localhost/shop', 'https://localhost')
      ).toBe(false);
    });
  });

  describe('Capacitor plugins, configuration, lifecycle & rollout safety', () => {
    it('pins the exact five official Capacitor 8 plugins alongside Capacitor 8.7.1', () => {
      const pkg = JSON.parse(readProjectFile('package.json')) as {
        dependencies: Record<string, string>;
      };

      expect(pkg.dependencies['@capacitor/core']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/android']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/app']).toBe('8.1.2');
      expect(pkg.dependencies['@capacitor/network']).toBe('8.0.1');
      expect(pkg.dependencies['@capacitor/keyboard']).toBe('8.0.6');
      expect(pkg.dependencies['@capacitor/status-bar']).toBe('8.0.4');
      expect(pkg.dependencies['@capacitor/splash-screen']).toBe('8.0.2');
    });

    it('configures SplashScreen cleanly while keeping https, no cleartext, no mixed content, and no remote server.url', () => {
      const configSrc = readProjectFile('capacitor.config.ts');
      expect(configSrc).toContain("androidScheme: 'https'");
      expect(configSrc).toContain('cleartext: false');
      expect(configSrc).toContain('allowMixedContent: false');
      expect(configSrc).toContain('webContentsDebuggingEnabled: false');
      expect(configSrc).toContain('SplashScreen:');
      expect(configSrc).toContain("backgroundColor: '#F8F1E3'");
      expect(configSrc).toContain('launchAutoHide: false');
      expect(configSrc).not.toMatch(/url\s*:/);
    });

    it('keeps all five rollout flags disabled by default and cookie auth mode as default', () => {
      const envVars = parseEnvFile(readProjectFile('.env.example'));
      expect(envVars.ENABLE_ADMIN_BOOTSTRAP).toBe('false');
      expect(envVars.ENABLE_STORE_PICKUP_SUBSCRIPTIONS).toBe('false');
      expect(envVars.ENABLE_POS_SALES).toBe('false');
      expect(envVars.ENABLE_CUSTOMER_PORTAL).toBe('false');
      expect(envVars.ENABLE_NATIVE_MOBILE_AUTH).toBe('false');
      expect(envVars.VITE_ANDROID_AUTH_MODE).toBe('cookie');
      expect(envVars.VITE_API_BASE_URL).toBe('');
      expect(envVars.MONGODB_DB_NAME).toBe('dailydoodh');
    });

    it('guards native listeners from Web/PWA, never retries mutations on reconnect, clears overlays on logout, and enforces splash timeout', () => {
      const runtimeSrc = readProjectFile('src/components/NativeAndroidRuntime.tsx');
      expect(runtimeSrc).toContain('isNativeCapacitorPlatform()');
      expect(runtimeSrc).toContain('clearAllBackOverlays()');
      expect(runtimeSrc).toContain("window.history.replaceState({ idx: 0 }, '', '/login')");
      expect(runtimeSrc).toContain('MAX_SPLASH_HOLD_MS');
      expect(runtimeSrc).toContain('FOREGROUND_REVALIDATE_COOLDOWN_MS');
      expect(runtimeSrc).toContain('queryClient.refetchQueries');
      expect(runtimeSrc).not.toMatch(/retryMutations|resumePausedMutations|offlineQueue/i);

      const bridgeSrc = readProjectFile('src/services/nativeLifecycleBridge.ts');
      expect(bridgeSrc).toContain('if (!isNativeCapacitorPlatform())');
      expect(bridgeSrc).toContain('activeLifecycleCleanup');
      expect(bridgeSrc).toContain("StatusBar.setOverlaysWebView({ overlay: false })");
      expect(bridgeSrc).toContain("StatusBar.setBackgroundColor({ color: STATUS_BAR_COLOR })");
    });

    it('enforces 44px mobile touch targets, truncation, and preserves AppRouter lazyNamed count (41)', () => {
      const customerShell = readProjectFile('src/layouts/CustomerShell.tsx');
      expect(customerShell).not.toContain('min-h-[40px]');
      expect(customerShell).toContain('min-h-[44px]');
      expect(customerShell).toContain('mobile-main-pb');

      const appShell = readProjectFile('src/layouts/AppShell.tsx');
      expect(appShell).toContain('min-h-[44px] min-w-0');
      expect(appShell).toContain('mobile-main-pb');

      const providers = readProjectFile('src/app/AppProviders.tsx');
      expect(providers).toContain('<NativeAndroidRuntime />');

      const onlineHook = readProjectFile('src/hooks/useOnlineStatus.ts');
      expect(onlineHook).toContain('subscribeNativeNetworkStatus');

      const routerSrc = readProjectFile('src/app/AppRouter.tsx');
      expect(routerSrc).toContain('SLOW_ROUTE_LOAD_MS');
      const lazyMatches = routerSrc.match(/= lazyNamed\(/g) ?? [];
      expect(lazyMatches.length).toBe(41);
    });
  });
});
