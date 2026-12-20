import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
} from '../../src/layouts/navConfig.ts';
import {
  isIdempotentReadMethod,
  subscribeColdStartStatus,
} from '../../src/services/apiClient.ts';
import {
  PWA_INSTALL_COOLDOWN_MS,
  computeDismissedUntilTimestamp,
  isApiOrSensitivePath,
  isInstallPromptDismissed,
  isIosSafariUserAgent,
  isStandaloneDisplayMode,
  shouldDeferAppUpdate,
  shouldShowInstallPrompt,
} from '../../src/utils/pwaPolicy.ts';

const ROOT = process.cwd();

describe('Phase 8.6 — PWA, Service Worker Security & Mobile UX', () => {
  it('1. validates web app manifest fields, official icons, separate any/maskable entries, and maskable safe-zone padding', async () => {
    const manifestPath = path.resolve(ROOT, 'public/manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      id: string;
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    };

    expect(manifest.id).toBe('/');
    expect(manifest.name).toBe('DailyDoodh');
    expect(manifest.short_name).toBe('DailyDoodh');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');

    const purposes = manifest.icons.map((i) => i.purpose);
    expect(purposes).not.toContain('any maskable');
    expect(purposes).toContain('any');
    expect(purposes).toContain('maskable');

    for (const icon of manifest.icons) {
      const iconPath = path.resolve(
        ROOT,
        'public',
        icon.src.replace(/^\//, '')
      );
      expect(fs.existsSync(iconPath)).toBe(true);
    }

    // Verify 512px maskable icon keeps >= 10% safe-zone background around foreground artwork
    const maskablePath = path.resolve(
      ROOT,
      'public/assets/brand/icon-maskable-512.png'
    );
    const { data, info } = await sharp(maskablePath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    let minX = info.width;
    let minY = info.height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        const idx = (y * info.width + x) * 4;
        if (
          Math.abs(data[idx] - 248) > 8 ||
          Math.abs(data[idx + 1] - 241) > 8 ||
          Math.abs(data[idx + 2] - 227) > 8
        ) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    expect(minX / info.width).toBeGreaterThanOrEqual(0.1);
    expect(minY / info.height).toBeGreaterThanOrEqual(0.1);
    expect((info.width - 1 - maxX) / info.width).toBeGreaterThanOrEqual(0.1);
    expect((info.height - 1 - maxY) / info.height).toBeGreaterThanOrEqual(0.1);
  });

  it('2. verifies index.html mobile viewport, iOS Safari PWA tags, vite.config.ts Workbox exclusion of /api, and server.ts no-store SW headers', () => {
    const html = fs.readFileSync(path.resolve(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('name="mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="DailyDoodh"');
    expect(html).toContain('apple-touch-icon');
    expect(html).toContain('/manifest.webmanifest');

    const viteConfig = fs.readFileSync(
      path.resolve(ROOT, 'vite.config.ts'),
      'utf8'
    );
    expect(viteConfig).toContain("registerType: 'prompt'");
    expect(viteConfig).toContain('cleanupOutdatedCaches: true');
    expect(viteConfig).toContain('skipWaiting: false');
    expect(viteConfig).toContain('/^\\/api\\//');
    expect(viteConfig).toContain("handler: 'NetworkOnly'");
    expect(viteConfig).toContain('**/assets/aistudio/**');

    const serverTs = fs.readFileSync(path.resolve(ROOT, 'server.ts'), 'utf8');
    expect(serverTs).toContain("normalized.endsWith('/sw.js')");
    expect(serverTs).toContain("normalized.endsWith('/registerSW.js')");
    expect(serverTs).toContain('no-store, no-cache, must-revalidate');
  });

  it('3. verifies PWA install prompt suppression when installed, dismissal cooldown, and iOS Safari vs third-party iOS detection', () => {
    expect(
      isStandaloneDisplayMode({
        matchMedia: (q) => ({ matches: q === '(display-mode: standalone)' }),
      })
    ).toBe(true);
    expect(
      isStandaloneDisplayMode({
        navigator: { standalone: true },
      })
    ).toBe(true);
    expect(
      isStandaloneDisplayMode({
        referrer: 'android-app://com.dailydoodh.app',
      })
    ).toBe(true);
    expect(
      isStandaloneDisplayMode({
        matchMedia: () => ({ matches: false }),
        navigator: { standalone: false },
        referrer: 'https://dailydoodh-staging.onrender.com/',
      })
    ).toBe(false);

    // iOS Safari detected cleanly; Chrome/Firefox/Edge on iOS excluded from Safari share-sheet instructions
    const iosSafariUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const iosChromeUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1';
    expect(isIosSafariUserAgent(iosSafariUa)).toBe(true);
    expect(isIosSafariUserAgent(iosChromeUa)).toBe(false);
    expect(
      isIosSafariUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
        5
      )
    ).toBe(true);

    const now = 1_700_000_000_000;
    const until = computeDismissedUntilTimestamp(now);
    expect(until).toBe(now + PWA_INSTALL_COOLDOWN_MS);
    expect(isInstallPromptDismissed(now + 1000, String(until))).toBe(true);
    expect(isInstallPromptDismissed(until + 1, String(until))).toBe(false);

    expect(
      shouldShowInstallPrompt({
        isStandalone: true,
        isDismissed: false,
        hasNativePrompt: true,
        isIosSafari: false,
      })
    ).toBe(false);
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: true,
        hasNativePrompt: true,
        isIosSafari: true,
      })
    ).toBe(false);
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: false,
        hasNativePrompt: true,
        isIosSafari: false,
      })
    ).toBe(true);
  });

  it('4. verifies sensitive path cache exclusions, mutation-safe update deferral, cold-start status subscription, and no-retry mutations', () => {
    expect(isApiOrSensitivePath('/api')).toBe(true);
    expect(isApiOrSensitivePath('/api/shop/billing/summary')).toBe(true);
    expect(isApiOrSensitivePath('/api/shop/finance/invoices/123/pdf')).toBe(true);
    expect(isApiOrSensitivePath('/documents/INV-001.pdf')).toBe(true);
    expect(isApiOrSensitivePath('/assets/aistudio/prompt.png')).toBe(true);
    expect(isApiOrSensitivePath('/assets/index-abc123.js')).toBe(false);

    expect(shouldDeferAppUpdate(1)).toBe(true);
    expect(shouldDeferAppUpdate(0, true)).toBe(true);
    expect(shouldDeferAppUpdate(0, false)).toBe(false);

    expect(isIdempotentReadMethod('GET')).toBe(true);
    expect(isIdempotentReadMethod('HEAD')).toBe(true);
    expect(isIdempotentReadMethod('POST')).toBe(false);
    expect(isIdempotentReadMethod('PATCH')).toBe(false);
    expect(isIdempotentReadMethod('DELETE')).toBe(false);

    const events: boolean[] = [];
    const unsubscribe = subscribeColdStartStatus((val) => events.push(val));
    expect(events).toEqual([false]);
    unsubscribe();
  });

  it('5. verifies role-based mobile bottom navigation preserves tenant/permission boundaries and <= 5 ergonomic items', () => {
    const ownerMobile = getMobileBottomNavItemsForRole('SHOP_OWNER');
    const ownerDesktop = getNavItemsForRole('SHOP_OWNER');
    expect(ownerMobile.length).toBe(5);
    expect(ownerMobile.map((i) => i.to)).toEqual([
      '/shop',
      '/shop/customers',
      '/shop/deliveries',
      '/shop/billing',
      '/shop/more',
    ]);
    expect(ownerDesktop.map((i) => i.to)).toEqual(
      ownerMobile.map((i) => i.to)
    );

    const employeeMobile = getMobileBottomNavItemsForRole('DELIVERY_EMPLOYEE');
    expect(employeeMobile.length).toBe(3);
    expect(employeeMobile.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/profile',
    ]);
    expect(
      getNavItemsForRole('DELIVERY_EMPLOYEE').some((i) =>
        i.to.startsWith('/shop') || i.to.startsWith('/admin')
      )
    ).toBe(false);

    const adminMobile = getMobileBottomNavItemsForRole('SUPER_ADMIN');
    expect(adminMobile.length).toBe(5);
    expect(adminMobile.every((i) => i.to.startsWith('/admin'))).toBe(true);
  });
});
