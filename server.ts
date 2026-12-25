import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import {
  connectDatabase,
  disconnectDatabase,
} from './server/src/config/database.ts';
import { env } from './server/src/config/env.ts';
import { createApiApp } from './server/src/app.ts';
import {
  setRuntimeShuttingDown,
} from './server/src/controllers/healthController.ts';
import {
  logManagedEnvironmentStatus,
  runManagedBootstrap,
  setRuntimeStartupPhase,
  verifyLiveDatabaseFoundation,
} from './server/src/services/bootstrapService.ts';
import { recordDbConnectDuration } from './server/src/services/runtimeTelemetryService.ts';
import { recoverPendingNotificationEvents } from './server/src/services/notificationEventService.ts';
import { isPushDeliveryActive } from './server/src/services/fcmClientService.ts';
import { recoverPendingPushNotificationEvents } from './server/src/services/notificationPushService.ts';

async function initializeDatabaseAndBootstrap(): Promise<void> {
  if (!env.mongodbUri) {
    setRuntimeStartupPhase(
      'DEGRADED',
      'MONGODB_URI is not configured.'
    );
    console.warn(
      '[DailyDoodh] MONGODB_URI is not configured. API database routes will return 503 until configured.'
    );
    if (env.enableAdminBootstrap) {
      await runManagedBootstrap({
        envInput: process.env,
        skipConnectAttempt: true,
      });
    }
    return;
  }

  setRuntimeStartupPhase('CONNECTING');
  const connectStartedAt = Date.now();
  const connected = await connectDatabase();
  recordDbConnectDuration(Date.now() - connectStartedAt);
  if (!connected) {
    setRuntimeStartupPhase('DEGRADED', 'Unable to connect to MongoDB.');
    console.warn(
      '[DailyDoodh] MongoDB connection unavailable. API database routes will return 503 until connected.'
    );
    if (env.enableAdminBootstrap) {
      await runManagedBootstrap({
        envInput: process.env,
        skipConnectAttempt: true,
      });
    }
    return;
  }

  console.log(
    `[DailyDoodh] Connected to MongoDB database "${env.mongodbDbName}".`
  );
  setRuntimeStartupPhase('VERIFYING_FOUNDATION');

  if (env.enableAdminBootstrap) {
    const bootstrapResult = await runManagedBootstrap({
      envInput: process.env,
      expectedDbName: env.mongodbDbName,
      skipConnectAttempt: true,
    });
    if (bootstrapResult.status === 'FAILED') {
      setRuntimeStartupPhase(
        'DEGRADED',
        bootstrapResult.error ?? 'Managed bootstrap failed.'
      );
      console.error(
        `[DailyDoodh] Bootstrap blocked DB operations until fixed: ${bootstrapResult.error ?? 'Unknown error'}`
      );
    } else {
      setRuntimeStartupPhase('READY');
    }
  } else {
    await verifyLiveDatabaseFoundation({
      expectedDbName: env.mongodbDbName,
    });
    await runManagedBootstrap({
      envInput: process.env,
      expectedDbName: env.mongodbDbName,
      skipConnectAttempt: true,
    });
  }

  if (env.enableInAppNotifications) {
    void recoverPendingNotificationEvents({ limit: 25 }).catch(() => {});
  }
  if (isPushDeliveryActive()) {
    void recoverPendingPushNotificationEvents({ limit: 25 }).catch(() => {});
  }
}

function registerGracefulShutdown(server: http.Server): void {
  let shutdownPromise: Promise<void> | null = null;

  const shutdown = (signal: NodeJS.Signals) => {
    if (shutdownPromise) {
      return;
    }

    setRuntimeShuttingDown(true);
    console.log(
      `[DailyDoodh] Received ${signal}. Starting graceful shutdown...`
    );

    const forceExitTimer = setTimeout(() => {
      console.error(
        '[DailyDoodh] Graceful shutdown timed out after 10s; exiting forcefully.'
      );
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    shutdownPromise = (async () => {
      try {
        const closePromise = new Promise<void>((resolve) => {
          server.close((err) => {
            if (err) {
              console.warn(
                '[DailyDoodh] HTTP server close warning:',
                err.message
              );
            }
            resolve();
          });
        });
        if (typeof server.closeIdleConnections === 'function') {
          server.closeIdleConnections();
        }
        await closePromise;
        await Promise.race([
          disconnectDatabase(),
          new Promise<void>((resolve) => setTimeout(resolve, 3000)),
        ]);
        clearTimeout(forceExitTimer);
        console.log('[DailyDoodh] Graceful shutdown complete.');
        process.exit(0);
      } catch (error) {
        clearTimeout(forceExitTimer);
        console.error(
          '[DailyDoodh] Error during graceful shutdown:',
          error instanceof Error ? error.message : error
        );
        process.exit(1);
      }
    })();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

async function startServer(): Promise<void> {
  const app = createApiApp();

  // Safely log presence indicators only (never values, passwords, URIs, or lengths).
  logManagedEnvironmentStatus(process.env);

  if (env.isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) {
      throw new Error(
        `Missing production frontend build at "${indexHtmlPath}". Run "npm run build" before starting in production.`
      );
    }

    app.use((req, res, next) => {
      if (
        req.path === '/assets/aistudio' ||
        req.path.startsWith('/assets/aistudio/')
      ) {
        res.status(404).end();
        return;
      }
      next();
    });

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          if (
            normalized.endsWith('/index.html') ||
            normalized.endsWith('/manifest.webmanifest') ||
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js')
          ) {
            res.setHeader(
              'Cache-Control',
              'no-store, no-cache, must-revalidate'
            );
            return;
          }
          if (
            normalized.includes('/assets/') &&
            !normalized.includes('/assets/brand/')
          ) {
            res.setHeader(
              'Cache-Control',
              'public, max-age=31536000, immutable'
            );
            return;
          }
          res.setHeader('Cache-Control', 'public, max-age=3600');
        },
      })
    );

    app.get('*', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (
        req.path.startsWith('/assets/') &&
        !req.path.startsWith('/assets/brand/')
      ) {
        res.status(404).end();
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(indexHtmlPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Kick off database connection & verification immediately and allow a brief settle window
  // so port 3000 normally begins listening already ready without risking startup hangs if DB is down.
  const initPromise = initializeDatabaseAndBootstrap().catch((error) => {
    setRuntimeStartupPhase(
      'DEGRADED',
      error instanceof Error ? error.message : 'Database initialization failed.'
    );
    console.error(
      '[DailyDoodh] Database initialization error:',
      error instanceof Error ? error.message : error
    );
  });

  await Promise.race([
    initPromise,
    new Promise<void>((resolve) => setTimeout(resolve, 4000)),
  ]);

  const server = await new Promise<http.Server>((resolve) => {
    const httpServer = app.listen(env.port, '0.0.0.0', () => {
      console.log(
        `[DailyDoodh] Server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
      );
      resolve(httpServer);
    });
  });

  // Align Node HTTP keep-alive timeouts safely above standard 60s reverse-proxy idle timeouts.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  registerGracefulShutdown(server);

  await initPromise;
}

startServer().catch((error) => {
  console.error(
    '[DailyDoodh] Fatal startup error:',
    error instanceof Error ? error.message : error
  );
  process.exit(1);
});
