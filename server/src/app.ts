import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { csrfProtection } from './middleware/csrf.ts';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts';
import { apiRateLimiter } from './middleware/rateLimit.ts';
import { apiRouter } from './routes/index.ts';
import { recordApiRequestMetric } from './services/runtimeTelemetryService.ts';
import { AppError } from './utils/errors.ts';
import { resolveRequestOrigin } from './utils/requestOrigin.ts';

export function createApiApp(): express.Express {
  const app = createApiAppBase();
  return app;
}

function createApiAppBase(): express.Express {
  const app = express();

  // Trust configured internal reverse proxies or explicit hop count without trusting arbitrary client headers.
  app.set('trust proxy', env.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow Vite dev inline scripts and Google Fonts cleanly
      frameguard: false, // AI Studio preview runs inside an iframe
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin) {
        callback(null, { origin: false, credentials: true });
        return;
      }

      if (origin === '*' || origin.trim().toLowerCase() === 'null') {
        callback(
          new AppError(
            403,
            'CSRF_ORIGIN_MISMATCH',
            'Cross-site request origin is not permitted.'
          )
        );
        return;
      }

      const sameOrigin = resolveRequestOrigin(req);

      const isAllowed =
        env.corsOrigins.includes(origin) ||
        (sameOrigin !== null && origin === sameOrigin);

      if (isAllowed) {
        callback(null, { origin: true, credentials: true });
        return;
      }

      callback(
        new AppError(
          403,
          'CSRF_ORIGIN_MISMATCH',
          'Cross-site request origin is not permitted.'
        )
      );
    })
  );

  const importJsonParser = express.json({ limit: '2560kb' });
  const defaultJsonParser = express.json({ limit: '256kb' });

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/shop/customers/import/')) {
      importJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));
  app.use(cookieParser());

  app.use('/api', (_req, res, next) => {
    const startNs = process.hrtime.bigint();
    res.on('finish', () => {
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      recordApiRequestMetric(res.statusCode, elapsedMs);
    });
    next();
  });

  app.use('/api', apiRateLimiter, csrfProtection, apiRouter);
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
