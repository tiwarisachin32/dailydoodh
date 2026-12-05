import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const stores = {
  shops: [] as Array<Record<string, unknown>>,
  shopLogoAssets: [] as Array<Record<string, unknown>>,
  customers: [] as Array<Record<string, unknown>>,
  invoices: [] as Array<Record<string, unknown>>,
  invoiceLines: [] as Array<Record<string, unknown>>,
  invoiceDeliverySources: [] as Array<Record<string, unknown>>,
  paymentAllocations: [] as Array<Record<string, unknown>>,
  customerPayments: [] as Array<Record<string, unknown>>,
  customerRefunds: [] as Array<Record<string, unknown>>,
  financialAdjustments: [] as Array<Record<string, unknown>>,
  employees: [] as Array<Record<string, unknown>>,
};

function makeListQuery(rows: Array<Record<string, unknown>>) {
  const q = {
    select: () => q,
    sort: () => q,
    lean: async () => rows,
  };
  return q;
}

function makeOneQuery(row: Record<string, unknown> | null) {
  const q = {
    select: () => q,
    lean: async () => row,
  };
  return q;
}

vi.mock('../src/models/Shop.ts', () => ({
  ShopModel: {
    findById: (id: unknown) =>
      makeOneQuery(
        stores.shops.find((s) => String(s._id) === String(id)) ?? null
      ),
  },
}));

vi.mock('../src/models/ShopLogoAsset.ts', () => ({
  SHOP_LOGO_ASSET_STATUS: { ACTIVE: 'ACTIVE', ARCHIVED: 'ARCHIVED' },
  ShopLogoAssetModel: {
    findOne: (filter: Record<string, unknown>) =>
      makeOneQuery(
        stores.shopLogoAssets.find(
          (a) =>
            String(a._id) === String(filter._id) &&
            String(a.shopId) === String(filter.shopId)
        ) ?? null
      ),
  },
}));

vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: {
    findOne: (filter: Record<string, unknown>) =>
      makeOneQuery(
        stores.customers.find(
          (c) =>
            String(c._id) === String(filter._id) &&
            String(c.shopId) === String(filter.shopId)
        ) ?? null
      ),
  },
}));

vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: {
    findOne: (filter: Record<string, unknown>) =>
      makeOneQuery(
        stores.invoices.find(
          (i) =>
            String(i._id) === String(filter._id) &&
            String(i.shopId) === String(filter.shopId)
        ) ?? null
      ),
    find: (filter: Record<string, unknown>) => {
      const ids =
        (filter._id as { $in?: unknown[] } | undefined)?.$in?.map(String) ?? [];
      return makeListQuery(
        stores.invoices.filter(
          (i) =>
            String(i.shopId) === String(filter.shopId) &&
            (ids.length === 0 || ids.includes(String(i._id)))
        )
      );
    },
  },
}));

vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: {
    find: (filter: Record<string, unknown>) =>
      makeListQuery(
        stores.invoiceLines.filter(
          (l) =>
            String(l.shopId) === String(filter.shopId) &&
            String(l.invoiceId) === String(filter.invoiceId)
        )
      ),
  },
}));

vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: {
    countDocuments: async (filter: Record<string, unknown>) =>
      stores.invoiceDeliverySources.filter(
        (d) =>
          String(d.shopId) === String(filter.shopId) &&
          String(d.invoiceId) === String(filter.invoiceId)
      ).length,
  },
}));

vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: {
    find: (filter: Record<string, unknown>) =>
      makeListQuery(
        stores.paymentAllocations.filter((a) => {
          if (String(a.shopId) !== String(filter.shopId)) return false;
          if (filter.targetId && String(a.targetId) !== String(filter.targetId)) {
            return false;
          }
          if (
            filter.creditSourceId &&
            String(a.creditSourceId) !== String(filter.creditSourceId)
          ) {
            return false;
          }
          return true;
        })
      ),
  },
}));

vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: {
    findOne: (filter: Record<string, unknown>) =>
      makeOneQuery(
        stores.customerPayments.find(
          (p) =>
            String(p._id) === String(filter._id) &&
            String(p.shopId) === String(filter.shopId)
        ) ?? null
      ),
    find: (filter: Record<string, unknown>) => {
      const ids =
        (filter._id as { $in?: unknown[] } | undefined)?.$in?.map(String) ?? [];
      return makeListQuery(
        stores.customerPayments.filter(
          (p) =>
            String(p.shopId) === String(filter.shopId) &&
            (ids.length === 0 || ids.includes(String(p._id)))
        )
      );
    },
  },
}));

vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: {
    findOne: (filter: Record<string, unknown>) =>
      makeOneQuery(
        stores.customerRefunds.find(
          (r) =>
            String(r._id) === String(filter._id) &&
            String(r.shopId) === String(filter.shopId)
        ) ?? null
      ),
    find: (filter: Record<string, unknown>) =>
      makeListQuery(
        stores.customerRefunds.filter(
          (r) =>
            String(r.shopId) === String(filter.shopId) &&
            String(r.customerId) === String(filter.customerId)
        )
      ),
  },
}));

vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: {
    find: () => makeListQuery([]),
  },
}));

vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: {
    findOne: () => makeOneQuery(null),
  },
}));

vi.mock('../src/services/auditService.ts', () => ({
  recordAuditLog: async () => undefined,
}));

vi.mock('../src/services/customerAccountService.ts', () => ({
  computeAuthoritativeCustomerAccount: async () => ({
    openingBalancePaise: 0,
    totalInvoicedPaise: 240000,
    totalPaymentsPaise: 240000,
    totalRefundsPaise: 0,
    totalDebitsPaise: 240000,
    totalCreditsPaise: 240000,
    netBalancePaise: 0,
    outstandingDuePaise: 0,
    availableAdvancePaise: 0,
  }),
}));

import { buildShopBrandingSnapshot } from '../src/services/documentBrandingService.ts';
import { generateInvoicePdfBuffer } from '../src/services/invoicePdfService.ts';
import {
  generatePaymentReceiptPdfBuffer,
  generateRefundReceiptPdfBuffer,
} from '../src/services/receiptPdfService.ts';
import {
  loadDailyDoodhPlatformFullLogoBuffer,
  loadDailyDoodhPlatformIconBuffer,
} from '../src/utils/pdfShared.ts';

function parseToUnicodeCmap(cmapText: string): Map<string, string> {
  const map = new Map<string, string>();
  const hexToString = (uniHexRaw: string): string => {
    const uniHex = uniHexRaw.replace(/\s+/g, '');
    const codeUnits: number[] = [];
    for (let i = 0; i < uniHex.length; i += 4) {
      codeUnits.push(parseInt(uniHex.slice(i, i + 4), 16));
    }
    return String.fromCharCode(...codeUnits);
  };
  for (const section of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of section[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g)) {
      map.set(pair[1].toUpperCase(), hexToString(pair[2]));
    }
  }
  for (const section of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    let remaining = section[1];
    remaining = remaining.replace(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g,
      (_full, startHex: string, _endHex: string, listStr: string) => {
        const start = parseInt(startHex, 16);
        const padLen = startHex.length;
        const targets = Array.from(listStr.matchAll(/<([0-9A-Fa-f\s]+)>/g)).map(
          (m) => m[1]
        );
        for (let offset = 0; offset < targets.length; offset += 1) {
          const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
          map.set(gid, hexToString(targets[offset]));
        }
        return '';
      }
    );
    for (const range of remaining.matchAll(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g
    )) {
      const start = parseInt(range[1], 16);
      const end = parseInt(range[2], 16);
      const destStart = parseInt(range[3].replace(/\s+/g, ''), 16);
      const padLen = range[1].length;
      for (let offset = 0; offset <= end - start; offset += 1) {
        const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
        map.set(gid, String.fromCharCode(destStart + offset));
      }
    }
  }
  return map;
}

function extractPdfReadableText(pdfBuffer: Buffer): string {
  const latin1 = pdfBuffer.toString('latin1');
  const objRegex = /(\d+)\s+0\s+obj([\s\S]*?)endobj/g;
  const objects = new Map<number, { raw: string; inflatedStream: string | null }>();
  for (const m of latin1.matchAll(objRegex)) {
    const objId = Number(m[1]);
    const raw = m[2];
    let inflatedStream: string | null = null;
    const streamMatch = raw.match(/<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\n?endstream/);
    if (
      streamMatch &&
      !streamMatch[1].includes('/Subtype /Image') &&
      !streamMatch[1].includes('/Length1')
    ) {
      const buf = Buffer.from(streamMatch[2], 'latin1');
      if (streamMatch[1].includes('/FlateDecode')) {
        try {
          inflatedStream = zlib.inflateSync(buf).toString('latin1');
        } catch {
          inflatedStream = null;
        }
      } else {
        inflatedStream = streamMatch[2];
      }
    }
    objects.set(objId, { raw, inflatedStream });
  }
  const fontCmapByObjId = new Map<number, Map<string, string>>();
  for (const [objId, obj] of objects.entries()) {
    const toUniMatch = obj.raw.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    if (toUniMatch) {
      const cmapObj = objects.get(Number(toUniMatch[1]));
      if (cmapObj?.inflatedStream?.includes('begincmap')) {
        fontCmapByObjId.set(objId, parseToUnicodeCmap(cmapObj.inflatedStream));
      }
    }
  }
  const fontKeyToCmap = new Map<string, Map<string, string>>();
  for (const obj of objects.values()) {
    for (const fm of obj.raw.matchAll(/\/(F\d+)\s+(\d+)\s+0\s+R/g)) {
      const cmap = fontCmapByObjId.get(Number(fm[2]));
      if (cmap) {
        fontKeyToCmap.set(fm[1], cmap);
      }
    }
  }

  const decodeHex = (hexRaw: string, activeCmap: Map<string, string> | undefined) => {
    if (!activeCmap) return '';
    const hex = hexRaw.toUpperCase();
    let decoded = '';
    for (let i = 0; i < hex.length; i += 4) {
      decoded += activeCmap.get(hex.slice(i, i + 4)) ?? '';
    }
    return decoded;
  };

  const out: string[] = [];
  for (const obj of objects.values()) {
    const s = obj.inflatedStream;
    if (!s || s.includes('begincmap')) continue;
    let activeFont = 'F1';
    const opRegex =
      /\/(F\d+)\s+[0-9.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj|\[([^\]]+)\]\s*TJ|\(([^()]*)\)\s*Tj/g;
    for (const op of s.matchAll(opRegex)) {
      if (op[1]) {
        activeFont = op[1];
      } else if (op[2]) {
        const str = decodeHex(op[2], fontKeyToCmap.get(activeFont));
        if (str) out.push(str);
      } else if (op[3]) {
        let arrOut = '';
        const cmap = fontKeyToCmap.get(activeFont);
        for (const inner of op[3].matchAll(/<([0-9A-Fa-f]+)>|\(([^()]*)\)/g)) {
          if (inner[1]) arrOut += decodeHex(inner[1], cmap);
          else if (inner[2]) arrOut += inner[2];
        }
        if (arrOut) out.push(arrOut);
      } else if (op[4]) {
        out.push(op[4]);
      }
    }
  }
  return out.join(' ');
}

describe('Phase 7.3.1 — DailyDoodh Platform Logo Assets & PDF Integration', () => {
  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
  });

  it('verifies local cropped DailyDoodh logo, icon, PWA, and OG PNG assets are square/valid without distortion', async () => {
    const brandDir = path.resolve(process.cwd(), 'public', 'assets', 'brand');
    const requiredFiles = [
      'dailydoodh-logo-full.png',
      'dailydoodh-icon.png',
      'dailydoodh-logo-pdf.png',
      'dailydoodh-icon-pdf.png',
      'favicon-32x32.png',
      'favicon-64x64.png',
      'apple-touch-icon.png',
      'icon-192.png',
      'icon-512.png',
      'dailydoodh-og-image.png',
    ];

    for (const file of requiredFiles) {
      const fullPath = path.join(brandDir, file);
      expect(fs.existsSync(fullPath)).toBe(true);
      const meta = await sharp(fullPath).metadata();
      expect(meta.format).toBe('png');
      expect((meta.width ?? 0) > 0).toBe(true);
      expect((meta.height ?? 0) > 0).toBe(true);
      if (file !== 'dailydoodh-og-image.png') {
        expect(meta.width).toBe(meta.height);
      } else {
        expect(meta.width).toBe(1200);
        expect(meta.height).toBe(630);
      }
    }

    const manifestPath = path.resolve(process.cwd(), 'public', 'manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.name).toBe('DailyDoodh');
    expect(manifest.theme_color).toBe('#193E52');
    expect(manifest.background_color).toBe('#F8F1E3');

    const iconPdfBuf = loadDailyDoodhPlatformIconBuffer();
    const fullPdfBuf = loadDailyDoodhPlatformFullLogoBuffer();
    expect(iconPdfBuf).not.toBeNull();
    expect(fullPdfBuf).not.toBeNull();
    expect(iconPdfBuf!.length).toBeLessThan(64 * 1024);
    expect(fullPdfBuf!.length).toBeLessThan(128 * 1024);
  });

  it('embeds new DailyDoodh PNG branding on new invoice, payment, and refund PDFs while honoring toggles, tenant logo isolation, and historical snapshots', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const shopId = new mongoose.Types.ObjectId();
    const customerId = new mongoose.Types.ObjectId();
    const shopLogoId = new mongoose.Types.ObjectId();

    const tenantPng = await sharp({
      create: {
        width: 48,
        height: 48,
        channels: 4,
        background: { r: 0, g: 137, b: 123, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const shopDoc = {
      _id: shopId,
      shopCode: 'SHP731',
      shopName: 'Gokul Fresh Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '9876501111',
      whatsappNumber: '9876501111',
      email: 'gokul@example.com',
      address: '12 Dairy Bazaar',
      city: 'Anand',
      state: 'Gujarat',
      postalCode: '388001',
      documentBranding: {
        displayName: 'Gokul A2 Dairy',
        tagline: 'Pure Farm Milk',
        primaryColor: '#00897B',
        accentColor: '#0F172A',
        showLogo: true,
        showCustomerMobileAndAddress: true,
        showDeliverySummary: true,
        showPoweredByDailyDoodh: true,
      },
    };
    stores.shops.push(shopDoc);

    stores.shopLogoAssets.push({
      _id: shopLogoId,
      shopId,
      mimeType: 'image/png',
      data: tenantPng,
      status: 'ACTIVE',
    });

    const customerSnapshot = {
      customerCode: 'CUST-0731',
      fullName: 'Kiran Shah',
      mobile: '9822211100',
      addressLine1: '101 Lotus Park',
      city: 'Anand',
      state: 'Gujarat',
      postalCode: '388001',
      status: 'ACTIVE',
    };

    const newBrandSnapshot = buildShopBrandingSnapshot(shopDoc);
    expect(newBrandSnapshot.brandingSnapshotVersion).toBe(3);
    expect(newBrandSnapshot.platformBrandingVersion).toBe(2);
    expect(newBrandSnapshot.platformTagline).toBe('Fresh Milk to Your Doorstep');

    const newInvId = new mongoose.Types.ObjectId();
    const legacyInvId = new mongoose.Types.ObjectId();
    const hiddenBrandInvId = new mongoose.Types.ObjectId();

    // 1. New Invoice with showPoweredByDailyDoodh = true and NO tenant logo
    stores.invoices.push({
      _id: newInvId,
      shopId,
      customerId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: '2026-11',
      invoiceNumber: 'INV-2026-0731',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: '2026-12-01',
      dueDate: '2026-12-08',
      periodStartDate: '2026-11-01',
      periodEndDateExclusive: '2026-12-01',
      customerSnapshot,
      shopSnapshot: { ...newBrandSnapshot, logoAssetId: null, logoUrl: null },
      currency: 'INR',
      deliverySubtotalPaise: 240000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 240000,
      previousOutstandingSnapshotPaise: 0,
      availableAdvanceSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      sourceDeliveryItemCount: 30,
      version: 1,
    });

    // 2. Historical pre-7.3.1 Invoice (brandingSnapshotVersion: 2, no platformBrandingVersion)
    stores.invoices.push({
      _id: legacyInvId,
      shopId,
      customerId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: '2026-10',
      invoiceNumber: 'INV-2026-0600',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: '2026-11-01',
      dueDate: '2026-11-08',
      periodStartDate: '2026-10-01',
      periodEndDateExclusive: '2026-11-01',
      customerSnapshot,
      shopSnapshot: {
        ...newBrandSnapshot,
        brandingSnapshotVersion: 2,
        platformBrandingVersion: undefined,
        platformTagline: undefined,
        logoAssetId: null,
        logoUrl: null,
      },
      currency: 'INR',
      deliverySubtotalPaise: 240000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 240000,
      previousOutstandingSnapshotPaise: 0,
      availableAdvanceSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      sourceDeliveryItemCount: 30,
      version: 1,
    });

    // 3. New Invoice with showPoweredByDailyDoodh = false AND tenant shop logo enabled
    stores.invoices.push({
      _id: hiddenBrandInvId,
      shopId,
      customerId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: '2026-11',
      invoiceNumber: 'INV-2026-0732',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: '2026-12-01',
      dueDate: '2026-12-08',
      periodStartDate: '2026-11-01',
      periodEndDateExclusive: '2026-12-01',
      customerSnapshot,
      shopSnapshot: {
        ...newBrandSnapshot,
        showPoweredByDailyDoodh: false,
        showLogo: true,
        logoAssetId: String(shopLogoId),
      },
      currency: 'INR',
      deliverySubtotalPaise: 240000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 240000,
      previousOutstandingSnapshotPaise: 0,
      availableAdvanceSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      sourceDeliveryItemCount: 30,
      version: 1,
    });

    const newInvPdf = await generateInvoicePdfBuffer(shopId, String(newInvId));
    expect(newInvPdf.buffer.toString('latin1')).toContain('/Subtype /Image');
    const newInvText = extractPdfReadableText(newInvPdf.buffer);
    expect(newInvText).toContain('DailyDoodh');
    expect(newInvText).toContain('Fresh Milk to Your Doorstep');

    const legacyInvPdf = await generateInvoicePdfBuffer(shopId, String(legacyInvId));
    // Historical invoice without shop logo keeps pre-7.3.1 vector mark (no new PNG injection)
    expect(legacyInvPdf.buffer.toString('latin1')).not.toContain('/Subtype /Image');
    const legacyInvText = extractPdfReadableText(legacyInvPdf.buffer);
    expect(legacyInvText).toContain('Powered by DailyDoodh');
    expect(legacyInvText).not.toContain('Fresh Milk to Your Doorstep');

    const hiddenBrandPdf = await generateInvoicePdfBuffer(
      shopId,
      String(hiddenBrandInvId)
    );
    // Tenant shop logo still renders independently even when showPoweredByDailyDoodh is false
    expect(hiddenBrandPdf.buffer.toString('latin1')).toContain('/Subtype /Image');
    const hiddenBrandText = extractPdfReadableText(hiddenBrandPdf.buffer);
    expect(hiddenBrandText).not.toContain('Powered by DailyDoodh');
    expect(hiddenBrandText).not.toContain('Fresh Milk to Your Doorstep');

    // 4. New Payment Receipt & Refund Receipt PDFs embed DailyDoodh icon + tagline
    const payId = new mongoose.Types.ObjectId();
    stores.customerPayments.push({
      _id: payId,
      shopId,
      customerId,
      paymentNumber: 'PAY-2026-0731',
      amountPaise: 150000,
      currency: 'INR',
      paymentDate: '2026-12-01',
      paymentMethod: 'UPI',
      referenceNumber: 'UPI99887766',
      paymentStatus: 'POSTED',
      shopSnapshot: { ...newBrandSnapshot, logoAssetId: null, logoUrl: null },
      customerSnapshot,
      receiptSnapshot: {
        snapshotVersion: 1,
        amountPaise: 150000,
        paymentDate: '2026-12-01',
        paymentMethod: 'UPI',
        allocationStrategy: 'OLDEST_DUE_FIRST',
        maskedReferenceNumber: '****7766',
        allocatedAtPostingPaise: 150000,
        advancePortionAtPostingPaise: 0,
        originalAllocations: [],
      },
    });

    const payPdf = await generatePaymentReceiptPdfBuffer(shopId, String(payId));
    expect(payPdf.buffer.toString('latin1')).toContain('/Subtype /Image');
    const payText = extractPdfReadableText(payPdf.buffer);
    expect(payText).toContain('DailyDoodh');
    expect(payText).toContain('Fresh Milk to Your Doorstep');

    // Historical pre-7.3.1 Payment Receipt preserves historical platform branding
    const legacyPayId = new mongoose.Types.ObjectId();
    stores.customerPayments.push({
      _id: legacyPayId,
      shopId,
      customerId,
      paymentNumber: 'PAY-2026-0600',
      amountPaise: 150000,
      currency: 'INR',
      paymentDate: '2026-10-15',
      paymentMethod: 'CASH',
      paymentStatus: 'POSTED',
      shopSnapshot: {
        ...newBrandSnapshot,
        brandingSnapshotVersion: 2,
        platformBrandingVersion: undefined,
        platformTagline: undefined,
        logoAssetId: null,
        logoUrl: null,
      },
      customerSnapshot,
      receiptSnapshot: {
        snapshotVersion: 1,
        amountPaise: 150000,
        paymentDate: '2026-10-15',
        paymentMethod: 'CASH',
        allocationStrategy: 'MANUAL',
        allocatedAtPostingPaise: 0,
        advancePortionAtPostingPaise: 150000,
        originalAllocations: [],
      },
    });

    const legacyPayPdf = await generatePaymentReceiptPdfBuffer(
      shopId,
      String(legacyPayId)
    );
    expect(legacyPayPdf.buffer.toString('latin1')).not.toContain('/Subtype /Image');
    const legacyPayText = extractPdfReadableText(legacyPayPdf.buffer);
    expect(legacyPayText).toContain('Powered by DailyDoodh');
    expect(legacyPayText).not.toContain('Fresh Milk to Your Doorstep');

    const refundId = new mongoose.Types.ObjectId();
    stores.customerRefunds.push({
      _id: refundId,
      shopId,
      customerId,
      refundNumber: 'REF-2026-0731',
      amountPaise: 30000,
      currency: 'INR',
      refundDate: '2026-12-02',
      refundMethod: 'CASH',
      reason: 'Customer closed account',
      sourceCreditType: 'PAYMENT',
      sourceCreditId: payId,
      sourceAllocations: [
        { sourceCreditType: 'PAYMENT', sourceCreditId: payId, amountPaise: 30000 },
      ],
      refundStatus: 'POSTED',
      shopSnapshot: { ...newBrandSnapshot, logoAssetId: null, logoUrl: null },
      customerSnapshot,
      receiptSnapshot: {
        snapshotVersion: 1,
        refundNumber: 'REF-2026-0731',
        amountPaise: 30000,
        refundDate: '2026-12-02',
        refundMethod: 'CASH',
        reason: 'Customer closed account',
        sourceCredits: [
          {
            sourceCreditType: 'PAYMENT',
            sourceCreditId: String(payId),
            sourceLabel: 'PAY-2026-0731',
            sourceBusinessDate: '2026-12-01',
            refundedAmountPaise: 30000,
          },
        ],
      },
    });

    const refundPdf = await generateRefundReceiptPdfBuffer(shopId, String(refundId));
    expect(refundPdf.buffer.toString('latin1')).toContain('/Subtype /Image');
    const refundText = extractPdfReadableText(refundPdf.buffer);
    expect(refundText).toContain('DailyDoodh');
    expect(refundText).toContain('Fresh Milk to Your Doorstep');

    // Historical pre-7.3.1 Refund Receipt preserves historical platform branding
    const legacyRefundId = new mongoose.Types.ObjectId();
    stores.customerRefunds.push({
      _id: legacyRefundId,
      shopId,
      customerId,
      refundNumber: 'REF-2026-0600',
      amountPaise: 20000,
      currency: 'INR',
      refundDate: '2026-10-20',
      refundMethod: 'CASH',
      reason: 'Advance refund',
      sourceCreditType: 'PAYMENT',
      sourceCreditId: legacyPayId,
      sourceAllocations: [
        { sourceCreditType: 'PAYMENT', sourceCreditId: legacyPayId, amountPaise: 20000 },
      ],
      refundStatus: 'POSTED',
      shopSnapshot: {
        ...newBrandSnapshot,
        brandingSnapshotVersion: 2,
        platformBrandingVersion: undefined,
        platformTagline: undefined,
        logoAssetId: null,
        logoUrl: null,
      },
      customerSnapshot,
      receiptSnapshot: {
        snapshotVersion: 1,
        refundNumber: 'REF-2026-0600',
        amountPaise: 20000,
        refundDate: '2026-10-20',
        refundMethod: 'CASH',
        reason: 'Advance refund',
        sourceCredits: [
          {
            sourceCreditType: 'PAYMENT',
            sourceCreditId: String(legacyPayId),
            sourceLabel: 'PAY-2026-0600',
            sourceBusinessDate: '2026-10-15',
            refundedAmountPaise: 20000,
          },
        ],
      },
    });

    const legacyRefundPdf = await generateRefundReceiptPdfBuffer(
      shopId,
      String(legacyRefundId)
    );
    expect(legacyRefundPdf.buffer.toString('latin1')).not.toContain('/Subtype /Image');
    const legacyRefundText = extractPdfReadableText(legacyRefundPdf.buffer);
    expect(legacyRefundText).toContain('Powered by DailyDoodh');
    expect(legacyRefundText).not.toContain('Fresh Milk to Your Doorstep');

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
