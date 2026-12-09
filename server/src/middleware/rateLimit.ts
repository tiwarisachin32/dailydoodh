import rateLimit from 'express-rate-limit';
import { env } from '../config/env.ts';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Too many authentication attempts. Please wait 15 minutes and try again.',
    },
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.isTest ? 5000 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please slow down and try again shortly.',
    },
  },
});

export const importRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    error: {
      code: 'IMPORT_RATE_LIMIT_EXCEEDED',
      message:
        'Too many CSV import requests. Please wait a few minutes before retrying.',
    },
  },
});

export const bulkDownloadRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: env.isTest ? 500 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    error: {
      code: 'BULK_DOWNLOAD_RATE_LIMIT_EXCEEDED',
      message:
        'Too many bulk invoice downloads in a short window. Please wait a few minutes before starting another batch.',
    },
  },
});

