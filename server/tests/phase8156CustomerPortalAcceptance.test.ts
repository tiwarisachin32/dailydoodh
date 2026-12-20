import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
} from '../../src/layouts/navConfig.ts';
import { buildFixedUpiPaymentUri } from '../src/services/upiQrService.ts';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe('Phase 8.15.6 — Customer Portal Final Acceptance', () => {
  it('enforces role-wise navigation ceilings and employee entitlement scoping', () => {
    expect(getNavItemsForRole('SUPER_ADMIN')).toHaveLength(5);

    expect(getNavItemsForRole('SHOP_OWNER')).toHaveLength(5);
    expect(getMobileBottomNavItemsForRole('SHOP_OWNER').length).toBeLessThanOrEqual(5);

    const deliveryOnlyEmp = getNavItemsForRole('DELIVERY_EMPLOYEE', undefined, {
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: false,
        canHandlePosSales: false,
      },
    });
    expect(deliveryOnlyEmp.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/profile',
    ]);

    const readOnlyEmp = getNavItemsForRole('DELIVERY_EMPLOYEE', undefined, {
      subscriptionState: { isReadOnly: true, effectiveStatus: 'EXPIRED' },
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: true,
        canHandlePosSales: true,
      },
    });
    expect(readOnlyEmp.map((i) => i.to)).toEqual(['/employee/profile']);

    const customerShellSrc = fs.readFileSync(
      path.resolve('src/layouts/CustomerShell.tsx'),
      'utf8'
    );
    expect((customerShellSrc.match(/implemented:\s*true/g) ?? []).length).toBe(5);
    expect(customerShellSrc).toContain('grid-cols-5');
    expect(customerShellSrc).toContain('min-w-0');
    expect(customerShellSrc).toContain('truncate');
    expect(customerShellSrc).toContain('pb-safe');
  });

  it('keeps all four rollout flags false in .env.example and MONGODB_DB_NAME=dailydoodh', () => {
    const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf8');
    expect(envExample).toMatch(/^MONGODB_DB_NAME=dailydoodh$/m);
    expect(envExample).toMatch(/^ENABLE_ADMIN_BOOTSTRAP=false$/m);
    expect(envExample).toMatch(/^ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false$/m);
    expect(envExample).toMatch(/^ENABLE_POS_SALES=false$/m);
    expect(envExample).toMatch(/^ENABLE_CUSTOMER_PORTAL=false$/m);
  });

  it('verifies customer route guards, read-only bills routes, and complete AppRouter coverage', () => {
    const routesSrc = fs.readFileSync(
      path.resolve('server/src/routes/customerRoutes.ts'),
      'utf8'
    );
    expect(routesSrc).toContain('assertCustomerPortalFeatureEnabled()');
    expect(routesSrc).toContain('authenticate');
    expect(routesSrc).toContain('requirePasswordChanged');
    expect(routesSrc).toContain('requireRoles(USER_ROLES.CUSTOMER)');
    expect(routesSrc).toContain('requireTenantScope');
    expect(routesSrc).toContain('attachSubscriptionState');
    expect(
      routesSrc.match(/customerRouter\.(post|put|patch|delete)\(\s*['"]\/bills/g)
    ).toBeNull();

    const routerSrc = fs.readFileSync(
      path.resolve('src/app/AppRouter.tsx'),
      'utf8'
    );
    for (const route of [
      '/customer',
      '/customer/my-milk',
      '/customer/calendar',
      '/customer/bills',
      '/customer/profile',
    ]) {
      expect(routerSrc).toContain(`path="${route}"`);
    }
    const lazyNamedMatches = [
      ...routerSrc.matchAll(
        /lazyNamed\(\s*\(\)\s*=>\s*import\(['"]([^'"]+)['"]\),\s*'([^']+)'/g
      ),
    ];
    expect(lazyNamedMatches.length).toBe(41);

    const homeSrc = fs.readFileSync(
      path.resolve('src/features/customer/CustomerHomePage.tsx'),
      'utf8'
    );
    expect(homeSrc).toContain('to="/customer/bills"');
  });

  it('verifies UPI deep links strictly omit am= and reject malformed handles', () => {
    const valid = buildFixedUpiPaymentUri({
      upiId: 'KaveriDairy@okicici',
      payeeName: 'Kaveri Milk Depot',
    });
    expect(valid).toBe('upi://pay?pa=kaveridairy%40okicici&pn=Kaveri%20Milk%20Depot&cu=INR');
    expect(valid).not.toMatch(/[?&]am=/i);

    expect(
      buildFixedUpiPaymentUri({
        upiId: 'bad-upi&am=1',
        payeeName: 'Shop',
      })
    ).toBeNull();
    expect(
      buildFixedUpiPaymentUri({
        upiId: 'valid@okicici',
        payeeName: '<script>alert(1)</script>',
      })
    ).toBeNull();
  });

  it('verifies zero unsafe DOM sinks or browser token storage in customer portal modules', () => {
    const targets = [
      'src/layouts/CustomerShell.tsx',
      'src/services/customerPortalApi.ts',
      ...fs
        .readdirSync(path.resolve('src/features/customer'))
        .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
        .map((f) => path.join('src/features/customer', f)),
    ];
    for (const relPath of targets) {
      const content = fs.readFileSync(path.resolve(relPath), 'utf8');
      expect(content, relPath).not.toMatch(
        /dangerouslySetInnerHTML|innerHTML|outerHTML|document\.write|window\.alert|window\.open|localStorage|sessionStorage/
      );
    }
  });

  it('verifies full EN/HI/TE translation parity across all locale modules', async () => {
    const enDir = path.resolve('src/i18n/locales/en-IN');
    const files = fs.readdirSync(enDir).filter((f) => f.endsWith('.ts')).sort();
    expect(files.length).toBeGreaterThanOrEqual(8);

    for (const file of files) {
      const enMod = (await import(path.resolve(enDir, file))).default as Record<
        string,
        unknown
      >;
      const enKeys = flattenKeys(enMod);
      for (const loc of ['hi-IN', 'te-IN']) {
        const locMod = (
          await import(path.resolve('src/i18n/locales', loc, file))
        ).default as Record<string, unknown>;
        const locKeys = flattenKeys(locMod);
        expect(locKeys, `${loc}/${file}`).toEqual(enKeys);
      }
    }
  });

  it('verifies PWA manifest, network-only API/PDF caching, and Android viewport readiness', () => {
    const viteSrc = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
    expect(viteSrc).toContain("handler: 'NetworkOnly'");
    expect(viteSrc).toContain('/^\\/api\\//');
    expect(viteSrc).toContain('\\.pdf');
    expect(viteSrc).toContain('skipWaiting: false');

    const manifest = JSON.parse(
      fs.readFileSync(path.resolve('public/manifest.webmanifest'), 'utf8')
    ) as {
      display: string;
      start_url: string;
      scope: string;
      icons: Array<{ purpose?: string; sizes?: string }>;
    };
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.icons.some((i) => i.purpose === 'any')).toBe(true);
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);

    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('rel="manifest"');
    expect(indexHtml).toContain('name="mobile-web-app-capable"');
  });
});
