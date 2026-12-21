import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ApiConfigError,
  getConfiguredApiBaseUrl,
  isNativeCapacitorPlatform,
  normalizeApiBaseUrl,
  resolveApiUrl,
} from '../../src/services/apiConfig';

const ROOT_DIR = path.resolve(process.cwd());

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Phase 9.1 — Capacitor Android Foundation', () => {
  describe('API URL resolution & HTTPS enforcement', () => {
    it('preserves relative /api paths unchanged on web/PWA when VITE_API_BASE_URL is empty', () => {
      expect(getConfiguredApiBaseUrl()).toBe('');
      expect(isNativeCapacitorPlatform()).toBe(false);
      expect(
        resolveApiUrl('/api/customer/dashboard', { apiBaseUrl: '', isNative: false })
      ).toBe('/api/customer/dashboard');
      expect(
        resolveApiUrl('/api/auth/me', { apiBaseUrl: undefined, isNative: false })
      ).toBe('/api/auth/me');
      expect(
        resolveApiUrl('/api/shop/invoices?month=2026-12', {
          apiBaseUrl: '   ',
          isNative: false,
        })
      ).toBe('/api/shop/invoices?month=2026-12');
    });

    it('prefixes root-relative API paths with normalized HTTPS origin without double slashes', () => {
      expect(normalizeApiBaseUrl('https://api.dailydoodh.example/')).toBe(
        'https://api.dailydoodh.example'
      );
      expect(
        resolveApiUrl('/api/customer/bills/overview', {
          apiBaseUrl: 'https://api.dailydoodh.example/',
          isNative: true,
        })
      ).toBe('https://api.dailydoodh.example/api/customer/bills/overview');
      expect(
        resolveApiUrl('/api/auth/login', {
          apiBaseUrl: ' https://api.dailydoodh.example:8443 ',
          isNative: false,
        })
      ).toBe('https://api.dailydoodh.example:8443/api/auth/login');
    });

    it('rejects insecure HTTP origins, credentials, paths, query strings, hashes, and invalid URLs', () => {
      expect(() => normalizeApiBaseUrl('http://api.dailydoodh.example')).toThrow(
        ApiConfigError
      );
      expect(() => normalizeApiBaseUrl('http://localhost:3000')).toThrow(
        ApiConfigError
      );
      expect(() =>
        normalizeApiBaseUrl('https://user:pass@api.dailydoodh.example')
      ).toThrow(ApiConfigError);
      expect(() =>
        normalizeApiBaseUrl('https://api.dailydoodh.example/api')
      ).toThrow(ApiConfigError);
      expect(() =>
        normalizeApiBaseUrl('https://api.dailydoodh.example?debug=1')
      ).toThrow(ApiConfigError);
      expect(() =>
        normalizeApiBaseUrl('https://api.dailydoodh.example#section')
      ).toThrow(ApiConfigError);
      expect(() => normalizeApiBaseUrl('not-a-valid-url')).toThrow(ApiConfigError);
    });

    it('fails explicitly on native Capacitor runtime when VITE_API_BASE_URL is unset', () => {
      try {
        resolveApiUrl('/api/auth/me', { apiBaseUrl: '', isNative: true });
        expect.unreachable('Expected API_BASE_URL_REQUIRED error');
      } catch (err) {
        expect(err).toBeInstanceOf(ApiConfigError);
        expect((err as ApiConfigError).code).toBe('API_BASE_URL_REQUIRED');
      }
    });

    it('rejects non-root-relative paths including protocol-relative URLs and javascript schemes', () => {
      expect(() =>
        resolveApiUrl('', { apiBaseUrl: '', isNative: false })
      ).toThrow(ApiConfigError);
      expect(() =>
        resolveApiUrl('//evil.example/api/steal', { apiBaseUrl: '', isNative: false })
      ).toThrow(ApiConfigError);
      expect(() =>
        resolveApiUrl('https://evil.example/api/steal', {
          apiBaseUrl: 'https://api.dailydoodh.example',
          isNative: true,
        })
      ).toThrow(ApiConfigError);
      expect(() =>
        resolveApiUrl('javascript:alert(1)', { apiBaseUrl: '', isNative: false })
      ).toThrow(ApiConfigError);
    });

    it('routes all five frontend fetch modules through resolveApiUrl and preserves auth headers', () => {
      const fetchModules = [
        'src/services/apiClient.ts',
        'src/services/shopApi.ts',
        'src/services/financeApi.ts',
        'src/services/customerPortalApi.ts',
        'src/services/customerApi.ts',
      ];
      for (const file of fetchModules) {
        const content = readProjectFile(file);
        expect(content, `${file} must import resolveApiUrl`).toContain(
          'resolveApiUrl'
        );
        expect(
          content.includes("credentials: 'include'") ||
            content.includes('getAuthFetchCredentials()'),
          `${file} must preserve cookie credentials via credentials: include or getAuthFetchCredentials()`
        ).toBe(true);
      }

      const nativeAuth = readProjectFile('src/services/nativeAuthSession.ts');
      expect(nativeAuth).toContain("return isNativeTokenAuthActive() ? 'omit' : 'include';");

      const apiClient = readProjectFile('src/services/apiClient.ts');
      expect(apiClient).toContain("headers.set('X-Requested-With', 'DailyDoodh')");
      expect(apiClient).toContain('ApiConfigError');
      expect(apiClient).toContain('AbortController');
      expect(apiClient).toContain('DEFAULT_API_TIMEOUT_MS');
    });
  });

  describe('Capacitor configuration & Android native shell', () => {
    it('configures pinned compatible Capacitor 8.7.1 packages and Android npm scripts', () => {
      const pkg = JSON.parse(readProjectFile('package.json')) as {
        dependencies: Record<string, string>;
        scripts: Record<string, string>;
      };
      expect(pkg.dependencies['@capacitor/core']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/cli']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/android']).toBe('8.7.1');
      expect(pkg.scripts['android:build']).toBe('npm run build');
      expect(pkg.scripts['android:sync']).toBe('npm run build && npx cap sync android');
      expect(pkg.scripts['android:open']).toBe('npx cap open android');
    });

    it('uses bundled dist assets with https scheme, cleartext disabled, and no remote server.url', () => {
      const capTs = readProjectFile('capacitor.config.ts');
      expect(capTs).toContain("appId: 'in.kachnarsoft.dailydoodh'");
      expect(capTs).toContain("appName: 'DailyDoodh'");
      expect(capTs).toContain("webDir: 'dist'");
      expect(capTs).toContain("androidScheme: 'https'");
      expect(capTs).toContain('cleartext: false');
      expect(capTs).toContain('allowMixedContent: false');
      expect(capTs).not.toMatch(/\burl\s*:/);

      const capJson = JSON.parse(
        readProjectFile('android/app/src/main/assets/capacitor.config.json')
      ) as {
        appId: string;
        appName: string;
        webDir: string;
        server?: { androidScheme?: string; cleartext?: boolean; url?: string };
        android?: { allowMixedContent?: boolean; webContentsDebuggingEnabled?: boolean };
      };
      expect(capJson.appId).toBe('in.kachnarsoft.dailydoodh');
      expect(capJson.appName).toBe('DailyDoodh');
      expect(capJson.webDir).toBe('dist');
      expect(capJson.server?.androidScheme).toBe('https');
      expect(capJson.server?.cleartext).toBe(false);
      expect(capJson.server?.url).toBeUndefined();
      expect(capJson.android?.allowMixedContent).toBe(false);
      expect(capJson.android?.webContentsDebuggingEnabled).toBe(false);
    });

    it('hardens AndroidManifest.xml, applies DailyDoodh brand resources, and bundles dist/index.html', () => {
      const manifest = readProjectFile('android/app/src/main/AndroidManifest.xml');
      expect(manifest).toContain('android:usesCleartextTraffic="false"');
      expect(manifest).toContain('android:allowBackup="false"');
      expect(manifest).toContain('android.permission.INTERNET');

      const strings = readProjectFile('android/app/src/main/res/values/strings.xml');
      expect(strings).toContain('<string name="app_name">DailyDoodh</string>');
      expect(strings).toContain(
        '<string name="package_name">in.kachnarsoft.dailydoodh</string>'
      );

      const colors = readProjectFile('android/app/src/main/res/values/colors.xml');
      expect(colors).toContain('#193E52');
      expect(colors).toContain('#F8F1E3');

      const icBg = readProjectFile(
        'android/app/src/main/res/values/ic_launcher_background.xml'
      );
      expect(icBg).toContain('#F8F1E3');

      const bundledIndex = path.join(
        ROOT_DIR,
        'android/app/src/main/assets/public/index.html'
      );
      expect(fs.existsSync(bundledIndex)).toBe(true);
      const html = fs.readFileSync(bundledIndex, 'utf8');
      expect(html).toContain('viewport-fit=cover');
      expect(html).toContain('content="#193E52"');
      expect(html).toContain('DailyDoodh');
    });

    it('keeps all four rollout flags false and documents empty VITE_API_BASE_URL in .env.example', () => {
      const envExample = readProjectFile('.env.example');
      expect(envExample).toContain('MONGODB_DB_NAME=dailydoodh');
      expect(envExample).toContain('ENABLE_ADMIN_BOOTSTRAP=false');
      expect(envExample).toContain('ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false');
      expect(envExample).toContain('ENABLE_POS_SALES=false');
      expect(envExample).toContain('ENABLE_CUSTOMER_PORTAL=false');
      expect(envExample).toMatch(/^VITE_API_BASE_URL=$/m);
    });
  });
});
