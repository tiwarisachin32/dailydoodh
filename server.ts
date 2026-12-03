import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/src/config/database.ts';
import { env } from './server/src/config/env.ts';
import { createApiApp } from './server/src/app.ts';
import {
  logManagedEnvironmentStatus,
  runManagedBootstrap,
  setRuntimeStartupPhase,
  verifyLiveDatabaseFoundation,
} from './server/src/services/bootstrapService.ts';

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
  const connected = await connectDatabase();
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
}

async function startServer(): Promise<void> {
  const app = createApiApp();

  // Safely log presence indicators only (never values, passwords, URIs, or lengths).
  logManagedEnvironmentStatus(process.env);

  if (env.isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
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

  await new Promise<void>((resolve) => {
    app.listen(env.port, '0.0.0.0', () => {
      console.log(
        `[DailyDoodh] Server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
      );
      resolve();
    });
  });

  await initPromise;
}

startServer().catch((error) => {
  console.error(
    '[DailyDoodh] Fatal startup error:',
    error instanceof Error ? error.message : error
  );
  process.exit(1);
});
