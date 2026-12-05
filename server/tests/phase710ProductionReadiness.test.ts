import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../src/app.ts';
import * as databaseConfig from '../src/config/database.ts';
import { parseTrustProxy } from '../src/config/env.ts';
import { setRuntimeShuttingDown } from '../src/controllers/healthController.ts';
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import {
  loadDailyDoodhPlatformFullLogoBuffer,
  loadDailyDoodhPlatformIconBuffer,
  resolveFontPaths,
} from '../src/utils/pdfShared.ts';

describe('Phase 7.10 — Production Readiness, Readiness Probes & Security Guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setRuntimeShuttingDown(false);
    resetManagedBootstrapStatusForTesting();
  });

  it('1. validates TRUST_PROXY hop counts and CIDR lists while rejecting permissive wildcards', () => {
    expect(parseTrustProxy(undefined)).toEqual([
      'loopback',
      'linklocal',
      'uniquelocal',
    ]);
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('2')).toBe(2);
    expect(parseTrustProxy('loopback, 10.0.0.0/8')).toEqual([
      'loopback',
      '10.0.0.0/8',
    ]);

    expect(() => parseTrustProxy('true')).toThrow(/TRUST_PROXY/);
    expect(() => parseTrustProxy('*')).toThrow(/TRUST_PROXY/);
  });

  it('2. fails fast in production when JWT_SECRET or MONGODB_URI is missing/weak', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    const prevMongo = process.env.MONGODB_URI;

    try {
      vi.resetModules();
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'short-secret';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/dailydoodh';

      await expect(import('../src/config/env.ts')).rejects.toThrow(/JWT_SECRET/);

      vi.resetModules();
      process.env.JWT_SECRET =
        'a-strong-random-production-secret-string-with-sufficient-entropy-64ch';
      process.env.MONGODB_URI = '';

      await expect(import('../src/config/env.ts')).rejects.toThrow(/MONGODB_URI/);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.JWT_SECRET = prevJwt;
      process.env.MONGODB_URI = prevMongo;
      vi.resetModules();
    }
  });

  it('3. exposes /api/ready with 200 when ready and 503 when degraded or shutting down while keeping /api/health 200', async () => {
    const app = createApiApp();

    // Unready / disconnected state -> /api/health returns 200 (ready:false), /api/ready returns 503
    setRuntimeStartupPhase('DEGRADED', 'Simulated DB unavailability');
    const healthDegraded = await request(app).get('/api/health').expect(200);
    expect(healthDegraded.body.data.ready).toBe(false);

    const readyDegraded = await request(app).get('/api/ready').expect(503);
    expect(readyDegraded.body.success).toBe(false);
    expect(readyDegraded.body.data.ready).toBe(false);

    // Connected & ready state -> /api/ready returns 200
    resetManagedBootstrapStatusForTesting();
    setRuntimeStartupPhase('READY');
    vi.spyOn(databaseConfig, 'getDatabaseStatus').mockReturnValue({
      state: 'connected',
      configured: true,
      dbName: 'dailydoodh_test',
      lastError: null,
    });
    vi.spyOn(databaseConfig, 'pingDatabase').mockResolvedValue(true);
    vi.spyOn(databaseConfig, 'supportsMongoTransactions').mockResolvedValue(true);

    const readyOk = await request(app).get('/api/ready').expect(200);
    expect(readyOk.body.success).toBe(true);
    expect(readyOk.body.data.ready).toBe(true);
    expect(readyOk.body.data.shuttingDown).toBe(false);
    expect(readyOk.body.data.database.transactionsSupported).toBe(true);

    // Draining / shutting down -> /api/ready immediately returns 503
    setRuntimeShuttingDown(true);
    const drainingRes = await request(app).get('/api/ready').expect(503);
    expect(drainingRes.body.success).toBe(false);
    expect(drainingRes.body.data.status).toBe('shutting_down');
    expect(drainingRes.body.data.shuttingDown).toBe(true);
  });

  it('4. blocks unauthenticated access to protected PDF, logo, QR, and WhatsApp routes even when DB is ready', async () => {
    const app = createApiApp();
    resetManagedBootstrapStatusForTesting();
    setRuntimeStartupPhase('READY');
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);

    const endpoints = [
      '/api/shop/invoices/507f1f77bcf86cd799439011/pdf',
      '/api/shop/payments/507f1f77bcf86cd799439011/pdf',
      '/api/shop/customer-refunds/507f1f77bcf86cd799439011/pdf',
      '/api/shop/customers/507f1f77bcf86cd799439011/statement/pdf',
      '/api/shop/document-settings/logo',
      '/api/shop/document-settings/upi-qr/download',
      '/api/shop/whatsapp-share/prepare?type=INVOICE&invoiceId=507f1f77bcf86cd799439011',
    ];

    for (const url of endpoints) {
      const res = await request(app).get(url);
      expect(res.status).toBe(401);
      expect(res.body.error?.code).toBe('UNAUTHENTICATED');
    }
  });

  it('5. verifies production server invariants: lazy vite import, bundled PDF fonts, brand PNGs, and zero runtime syncIndexes', () => {
    const serverTs = fs.readFileSync(
      path.resolve(process.cwd(), 'server.ts'),
      'utf8'
    );
    expect(serverTs).not.toMatch(/^import\s+\{[^}]*\}\s+from\s+['"]vite['"]/m);
    expect(serverTs).toContain("await import('vite')");
    expect(serverTs).toContain('SIGTERM');
    expect(serverTs).toContain('SIGINT');
    expect(serverTs).toContain('disconnectDatabase');

    const fonts = resolveFontPaths();
    expect(fonts.regular).toBeTruthy();
    expect(fonts.bold).toBeTruthy();
    expect(fs.existsSync(fonts.regular!)).toBe(true);
    expect(fs.existsSync(fonts.bold!)).toBe(true);

    expect(loadDailyDoodhPlatformIconBuffer()).toBeInstanceOf(Buffer);
    expect(loadDailyDoodhPlatformFullLogoBuffer()).toBeInstanceOf(Buffer);

    const serverSrcDir = path.resolve(process.cwd(), 'server/src');
    const collectFiles = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...collectFiles(full));
        } else if (entry.name.endsWith('.ts')) {
          files.push(full);
        }
      }
      return files;
    };

    for (const file of collectFiles(serverSrcDir)) {
      const content = fs.readFileSync(file, 'utf8');
      const codeOnly = content
        .split('\n')
        .filter((line) => !line.trim().startsWith('*') && !line.trim().startsWith('//'))
        .join('\n');
      expect(codeOnly).not.toMatch(/\.syncIndexes\s*\(/);
    }
  });
});
