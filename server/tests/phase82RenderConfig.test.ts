import fs from 'node:fs';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { parseTrustProxy } from '../src/config/env.ts';
import { buildSessionCookieOptions } from '../src/controllers/authController.ts';
import { csrfProtection } from '../src/middleware/csrf.ts';
import { isTrustedHttpsRequest, resolveRequestOrigin } from '../src/utils/requestOrigin.ts';

const ROOT = process.cwd();

describe('Phase 8.2 — Render Blueprint & Reverse Proxy Configuration', () => {
  it('1. validates render.yaml blueprint fields, free plan default, autoDeployTrigger off, Singapore region, and zero exposed secrets', () => {
    const renderYamlPath = path.resolve(ROOT, 'render.yaml');
    expect(fs.existsSync(renderYamlPath)).toBe(true);

    const yaml = fs.readFileSync(renderYamlPath, 'utf8');
    expect(yaml).toContain('name: dailydoodh-staging');
    expect(yaml).toContain('type: web');
    expect(yaml).toContain('runtime: node');
    expect(yaml).toContain('plan: free');
    expect(yaml).toContain('region: singapore');
    expect(yaml).toContain('autoDeployTrigger: off');
    expect(yaml).toContain('buildCommand: bun install --frozen-lockfile && npm run build');
    expect(yaml).toContain('startCommand: npm start');
    expect(yaml).toContain('healthCheckPath: /api/ready');

    // Pin Node 22 LTS & Bun matching bun.lock
    expect(yaml).toContain('key: NODE_ENV');
    expect(yaml).toContain('value: production');
    expect(yaml).toContain('key: NODE_VERSION');
    expect(yaml).toContain('value: "22.21.1"');
    expect(yaml).toContain('key: BUN_VERSION');
    expect(yaml).toContain('value: "1.4.5"');

    // Separate staging database & safety flags
    expect(yaml).toContain('key: MONGODB_DB_NAME');
    expect(yaml).toContain('value: dailydoodh_staging');
    expect(yaml).toContain('key: ENABLE_ADMIN_BOOTSTRAP');
    expect(yaml).toContain('value: "false"');
    expect(yaml).toContain('key: TRUST_PROXY');
    expect(yaml).toContain('value: "1"');

    // Preserve existing auth/bcrypt defaults
    expect(yaml).toContain('key: JWT_EXPIRES_IN');
    expect(yaml).toContain('value: 1d');
    expect(yaml).toContain('key: COOKIE_NAME');
    expect(yaml).toContain('value: dd_session');
    expect(yaml).toContain('key: BCRYPT_SALT_ROUNDS');
    expect(yaml).toContain('value: "12"');

    // Secrets & environment-specific origins must use sync: false without hardcoded values
    for (const key of ['MONGODB_URI', 'JWT_SECRET', 'APP_URL', 'CORS_ORIGINS']) {
      expect(yaml).toMatch(
        new RegExp(`- key: ${key}\\s+sync: false`, 'm')
      );
    }
    expect(yaml).not.toMatch(/mongodb(\+srv)?:\/\//i);
    expect(yaml).not.toMatch(/SUPER_ADMIN_PASSWORD/);
  });

  it('2. verifies TRUST_PROXY=1 resolves client IP, HTTPS origin, CSRF, secure cookies, and express-rate-limit compliance behind Render edge proxies', async () => {
    const app = express();
    app.set('trust proxy', parseTrustProxy('1'));

    const limiter = rateLimit({
      windowMs: 60_000,
      max: 50,
      standardHeaders: true,
      legacyHeaders: false,
    });

    app.use('/probe', limiter, csrfProtection);
    app.post('/probe', (req, res) => {
      res.json({
        ip: req.ip,
        origin: resolveRequestOrigin(req),
        trustedHttps: isTrustedHttpsRequest(req),
        cookieOptions: buildSessionCookieOptions(req),
      });
    });

    const res = await request(app)
      .post('/probe')
      .set('Host', 'dailydoodh-staging.onrender.com')
      .set('Origin', 'https://dailydoodh-staging.onrender.com')
      .set('X-Forwarded-Proto', 'https')
      .set('X-Forwarded-Host', 'dailydoodh-staging.onrender.com')
      .set('X-Forwarded-For', '203.0.113.77')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);

    expect(res.body.ip).toBe('203.0.113.77');
    expect(res.body.origin).toBe('https://dailydoodh-staging.onrender.com');
    expect(res.body.trustedHttps).toBe(true);
    expect(res.body.cookieOptions).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      path: '/',
    });

    // Cross-origin request from unknown domain is still blocked
    await request(app)
      .post('/probe')
      .set('Host', 'dailydoodh-staging.onrender.com')
      .set('Origin', 'https://evil.example')
      .set('X-Forwarded-Proto', 'https')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(403);
  });
});
