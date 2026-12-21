import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  TEMP_FILE_TTL_MS,
  acquireTempDocLease,
  extractFilenameFromContentDisposition,
  getActiveTempDocLeaseCount,
  getDocumentRule,
  isTempDocLeased,
  isTempFileExpired,
  parseTempFileTimestamp,
  sanitizeDocumentFilename,
  validateDocumentResponse,
} from '../../src/services/nativeDocumentService.ts';
import {
  buildValidatedWhatsAppUrl,
  isValidWhatsAppHttpsUrl,
  validateUpiPayUri,
} from '../../src/services/nativeExternalHandoff.ts';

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

describe('Phase 9.4 — Native PDF, WhatsApp and UPI Integration', () => {
  describe('Filename sanitization & path traversal protection', () => {
    it('strips directory traversal, Windows paths, null bytes, and enforces expected extensions', () => {
      expect(
        sanitizeDocumentFilename('../../etc/passwd', 'fallback.pdf', 'pdf')
      ).toBe('passwd.pdf');

      expect(
        sanitizeDocumentFilename('..\\..\\secret\\bill.exe', 'fallback.pdf', 'pdf')
      ).toBe('bill.exe.pdf');

      expect(
        sanitizeDocumentFilename('inv\x00oice 2026/05.pdf', 'fallback.pdf', 'pdf')
      ).toBe('05.pdf');

      expect(
        sanitizeDocumentFilename('...hidden..file', 'fallback.csv', 'csv')
      ).toBe('hidden.file.csv');

      expect(
        sanitizeDocumentFilename('', 'DailyDoodh-Invoices.zip', 'zip')
      ).toBe('DailyDoodh-Invoices.zip');

      expect(
        sanitizeDocumentFilename('shop-qr.jpg', 'DailyDoodh-Shop-UPI-QR.png', 'png')
      ).toBe('shop-qr.jpg.png');

      const veryLong = 'a'.repeat(200) + '.pdf';
      const sanitized = sanitizeDocumentFilename(veryLong, 'fallback.pdf', 'pdf');
      expect(sanitized.length).toBeLessThanOrEqual(120);
      expect(sanitized.endsWith('.pdf')).toBe(true);
    });

    it('extracts filenames safely from standard and RFC 5987 Content-Disposition headers', () => {
      expect(
        extractFilenameFromContentDisposition(
          'attachment; filename="DailyDoodh-INV-101.pdf"'
        )
      ).toBe('DailyDoodh-INV-101.pdf');

      expect(
        extractFilenameFromContentDisposition(
          "attachment; filename*=UTF-8''DailyDoodh%20Bill%20May.pdf"
        )
      ).toBe('DailyDoodh Bill May.pdf');

      expect(extractFilenameFromContentDisposition(null)).toBe('');
    });
  });

  describe('Document response content-type & bounded size validation', () => {
    it('accepts valid MIME types and non-empty bounded payloads for pdf, zip, csv, and png', () => {
      expect(
        validateDocumentResponse({
          contentType: 'application/pdf',
          sizeBytes: 1024,
          kind: 'pdf',
        }).valid
      ).toBe(true);

      expect(
        validateDocumentResponse({
          contentType: 'application/zip',
          sizeBytes: 4096,
          kind: 'zip',
        }).valid
      ).toBe(true);

      expect(
        validateDocumentResponse({
          contentType: 'text/csv; charset=utf-8',
          sizeBytes: 512,
          kind: 'csv',
        }).valid
      ).toBe(true);

      expect(
        validateDocumentResponse({
          contentType: 'image/png',
          sizeBytes: 2048,
          kind: 'png',
        }).valid
      ).toBe(true);
    });

    it('rejects wrong content types, empty blobs, and oversized payloads', () => {
      expect(
        validateDocumentResponse({
          contentType: 'text/html; charset=utf-8',
          sizeBytes: 500,
          kind: 'pdf',
        })
      ).toMatchObject({ valid: false, reason: 'INVALID_CONTENT_TYPE' });

      expect(
        validateDocumentResponse({
          contentType: 'application/json',
          sizeBytes: 100,
          kind: 'zip',
        })
      ).toMatchObject({ valid: false, reason: 'INVALID_CONTENT_TYPE' });

      expect(
        validateDocumentResponse({
          contentType: 'application/pdf',
          sizeBytes: 0,
          kind: 'pdf',
        })
      ).toMatchObject({ valid: false, reason: 'EMPTY_FILE' });

      const pdfMax = getDocumentRule('pdf').maxBytes;
      expect(
        validateDocumentResponse({
          contentType: 'application/pdf',
          sizeBytes: pdfMax + 1,
          kind: 'pdf',
        })
      ).toMatchObject({ valid: false, reason: 'FILE_TOO_LARGE' });

      expect(
        validateDocumentResponse({
          contentType: 'application/pdf',
          contentLengthHeader: String(pdfMax + 100),
          sizeBytes: 100,
          kind: 'pdf',
        })
      ).toMatchObject({ valid: false, reason: 'FILE_TOO_LARGE' });
    });
  });

  describe('Temporary file expiration & active share lease protection', () => {
    it('detects expired temp files accurately and ignores unstamped filenames', () => {
      const now = 1_750_000_000_000;
      const freshName = `${now - 10_000}-invoice.pdf`;
      const expiredName = `${now - TEMP_FILE_TTL_MS - 1_000}-invoice.pdf`;

      expect(parseTempFileTimestamp(freshName)).toBe(now - 10_000);
      expect(parseTempFileTimestamp('unprefixed.pdf')).toBeNull();
      expect(isTempFileExpired(freshName, now)).toBe(false);
      expect(isTempFileExpired(expiredName, now)).toBe(true);
      expect(isTempFileExpired('unprefixed.pdf', now)).toBe(false);
    });

    it('tracks active leases with reference counting and idempotent release', () => {
      const relPath = 'dailydoodh-docs/1750000000000-test.pdf';
      const releaseA = acquireTempDocLease(relPath);
      const releaseB = acquireTempDocLease(relPath);

      expect(isTempDocLeased(relPath)).toBe(true);
      expect(getActiveTempDocLeaseCount()).toBeGreaterThanOrEqual(1);

      releaseA();
      releaseA(); // idempotent double-release must not drop B's lease
      expect(isTempDocLeased(relPath)).toBe(true);

      releaseB();
      expect(isTempDocLeased(relPath)).toBe(false);
    });
  });

  describe('Strict UPI URI validation & financial read-only guarantee', () => {
    it('preserves valid fixed pa, pn, and cu=INR fields without adding am', () => {
      const res = validateUpiPayUri(
        'upi://pay?pa=shreedairy@upi&pn=Shree%20Dairy%20Farm&cu=INR'
      );
      expect(res.valid).toBe(true);
      expect(res.pa).toBe('shreedairy@upi');
      expect(res.pn).toBe('Shree Dairy Farm');
      expect(res.cu).toBe('INR');
      expect(res.normalizedUri).toContain('pa=shreedairy%40upi');
      expect(res.normalizedUri).toContain('cu=INR');
      expect(res.normalizedUri).not.toMatch(/[?&]am=/i);
    });

    it('strictly rejects amount (am), invalid handles, non-INR currencies, unsafe params, and non-UPI schemes', () => {
      const rejected: Array<[string | null | undefined, string]> = [
        ['upi://pay?pa=shop@upi&pn=Shop&cu=INR&am=500', 'AMOUNT_PARAM_FORBIDDEN'],
        ['upi://pay?pa=shop@upi&cu=INR&url=https://evil.example', 'UNSUPPORTED_UPI_PARAM'],
        ['upi://pay?pa=shop@upi&cu=USD', 'INVALID_CURRENCY'],
        ['upi://pay?pa=not-a-upi&cu=INR', 'INVALID_PAYEE_ADDRESS'],
        ['upi://pay?pa=bad..dot@upi&cu=INR', 'INVALID_PAYEE_ADDRESS'],
        ['https://evil.example/pay?pa=shop@upi&cu=INR', 'INVALID_SCHEME'],
        ['javascript:alert(1)', 'UNSAFE_URI'],
        ['upi://pay?pa=shop@upi&pn=<script>x</script>&cu=INR', 'UNSAFE_URI'],
        ['', 'EMPTY_URI'],
        [null, 'EMPTY_URI'],
      ];

      for (const [candidate, expectedReason] of rejected) {
        const res = validateUpiPayUri(candidate);
        expect(res.valid).toBe(false);
        expect(res.reason).toBe(expectedReason);
      }
    });

    it('never creates payments, invoices, allocations, or ledger entries in native handoff helpers', () => {
      const handoffSrc = readProjectFile('src/services/nativeExternalHandoff.ts');
      expect(handoffSrc).not.toMatch(
        /\/api\/shop\/(payments|invoices|refunds|ledger)|recordPayment|createInvoice|allocatePayment|fetch\(/i
      );
      expect(handoffSrc).not.toMatch(/paymentVerified|markPaid|autoSend/i);
    });
  });

  describe('WhatsApp URL validation & honest fallback', () => {
    it('builds validated https://wa.me URLs from normalized international digits only', () => {
      const url = buildValidatedWhatsAppUrl('919876543210', 'Hello from DailyDoodh');
      expect(url).toBe('https://wa.me/919876543210?text=Hello%20from%20DailyDoodh');
      expect(isValidWhatsAppHttpsUrl(url)).toBe(true);

      expect(buildValidatedWhatsAppUrl('+91 9876543210', 'Hello')).toBeNull();
      expect(buildValidatedWhatsAppUrl('919876543210', '   ')).toBeNull();
      expect(isValidWhatsAppHttpsUrl('http://wa.me/919876543210?text=hi')).toBe(false);
      expect(isValidWhatsAppHttpsUrl('https://evil.example/919876543210?text=hi')).toBe(false);
      expect(isValidWhatsAppHttpsUrl('javascript:alert(1)')).toBe(false);
    });
  });

  describe('Capacitor plugins, Android manifest, file paths, auth hygiene & rollout defaults', () => {
    it('pins official Capacitor 8 document/share/launcher/browser plugins alongside Capacitor 8.7.1', () => {
      const pkg = JSON.parse(readProjectFile('package.json')) as {
        dependencies: Record<string, string>;
      };
      expect(pkg.dependencies['@capacitor/core']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/android']).toBe('8.7.1');
      expect(pkg.dependencies['@capacitor/filesystem']).toBe('8.1.6');
      expect(pkg.dependencies['@capacitor/share']).toBe('8.0.3');
      expect(pkg.dependencies['@capacitor/app-launcher']).toBe('8.0.1');
      expect(pkg.dependencies['@capacitor/browser']).toBe('8.0.5');
    });

    it('keeps AndroidManifest minimal with only INTERNET permission, scoped queries, and FileProvider path', () => {
      const manifest = readProjectFile('android/app/src/main/AndroidManifest.xml');
      expect(manifest).toContain('android:allowBackup="false"');
      expect(manifest).toContain('android:usesCleartextTraffic="false"');
      expect(manifest).toContain('android.permission.INTERNET');
      expect(manifest).not.toMatch(
        /READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE|READ_MEDIA_/
      );
      expect(manifest).toContain('android:scheme="upi"');
      expect(manifest).toContain('com.whatsapp');
      expect(manifest).toContain('application/pdf');

      const filePaths = readProjectFile('android/app/src/main/res/xml/file_paths.xml');
      expect(filePaths).toContain('path="dailydoodh-docs/"');
    });

    it('keeps authenticated downloads token-free in URLs, replaces WebView iframe on Android, and preserves Web/PWA behavior', () => {
      const docModal = readProjectFile(
        'src/features/shop/finance/DocumentPdfPreviewModal.tsx'
      );
      expect(docModal).toContain('isNativeCapacitorPlatform()');
      expect(docModal).toContain('shareAuthenticatedDocument');
      expect(docModal).toContain('saveAuthenticatedDocument');
      expect(docModal).toContain('<iframe');

      const billsPage = readProjectFile('src/features/customer/CustomerBillsPage.tsx');
      expect(billsPage).toContain('validateUpiPayUri');
      expect(billsPage).toContain('openUpiAppSafely');
      expect(billsPage).toContain('isNative ? (');
      expect(billsPage).toContain('<iframe');

      const waModal = readProjectFile('src/features/shop/finance/WhatsAppShareModal.tsx');
      expect(waModal).toContain('openWhatsAppConversationSafely');
      expect(waModal).toContain('shareAuthenticatedDocument');

      const docService = readProjectFile('src/services/nativeDocumentService.ts');
      expect(docService).toContain('Directory.Cache');
      expect(docService).toContain('Directory.Documents');
      expect(docService).not.toMatch(/token=|accessToken=|authorization=/i);

      const routerSrc = readProjectFile('src/app/AppRouter.tsx');
      const lazyMatches = routerSrc.match(/= lazyNamed\(/g) ?? [];
      expect(lazyMatches.length).toBe(41);
    });

    it('preserves all five rollout flags disabled by default and cookie auth mode', () => {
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
  });
});
