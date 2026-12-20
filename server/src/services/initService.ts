import {
  DEFAULT_CURRENCY,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_PLANS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { PlanModel } from '../models/Plan.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { UserModel } from '../models/User.ts';
import { hashPassword, validatePasswordStrength } from '../utils/password.ts';
import { normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';

export interface InitDefaultsResult {
  plansCreated: string[];
  settingsCreated: boolean;
}

export interface InitSuperAdminResult {
  created: boolean;
  reason?: 'ALREADY_EXISTS';
  userId?: string;
}

function isMongoDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; cause?: { code?: unknown } };
  return record.code === 11000 || record.cause?.code === 11000;
}

/**
 * Safely initializes default subscription plans and platform settings ONLY when missing.
 * Never overwrites existing plans or settings, and tolerates concurrent initialization calls.
 */
export async function ensureDefaultPlansAndSettings(): Promise<InitDefaultsResult> {
  const plansCreated: string[] = [];

  for (const plan of DEFAULT_PLANS) {
    const existing = await PlanModel.findOne({ planCode: plan.planCode }).lean();
    if (!existing) {
      try {
        await PlanModel.create({
          planCode: plan.planCode,
          name: plan.name,
          description: plan.description,
          monthlyPricePaise: plan.monthlyPricePaise,
          maxCustomers: plan.maxCustomers,
          maxEmployees: plan.maxEmployees,
          features: [...plan.features],
          includedModules: [...plan.includedModules],
          availableModules: [...plan.availableModules],
          isActive: plan.isActive,
          sortOrder: plan.sortOrder,
        });
        plansCreated.push(plan.planCode);
      } catch (error) {
        if (!isMongoDuplicateKeyError(error)) {
          throw error;
        }
      }
    }
  }

  let settingsCreated = false;
  const existingSettings = await PlatformSettingsModel.findOne({
    singletonKey: 'GLOBAL',
  }).lean();
  if (!existingSettings) {
    try {
      await PlatformSettingsModel.create({
        singletonKey: 'GLOBAL',
        applicationName: 'DailyDoodh',
        trialDurationMonths: DEFAULT_TRIAL_MONTHS,
        gracePeriodDays: DEFAULT_GRACE_PERIOD_DAYS,
        defaultCurrency: DEFAULT_CURRENCY,
        defaultTimezone: DEFAULT_TIMEZONE,
        supportEmail: '',
        supportMobile: '',
        maintenanceMode: false,
      });
      settingsCreated = true;
    } catch (error) {
      if (!isMongoDuplicateKeyError(error)) {
        throw error;
      }
    }
  }

  return { plansCreated, settingsCreated };
}

export interface SuperAdminEnvInput {
  SUPER_ADMIN_NAME?: string;
  SUPER_ADMIN_EMAIL?: string;
  SUPER_ADMIN_MOBILE?: string;
  SUPER_ADMIN_PASSWORD?: string;
}

export interface InitializeSuperAdminOptions {
  source?: 'CLI' | 'MANAGED_BOOTSTRAP';
}

/**
 * Explicit, idempotent, concurrency-safe Super Admin initialization.
 * - Validates required env vars and password strength.
 * - Initializes missing default plans and platform settings without overwriting customized values.
 * - Never creates duplicate Super Admin accounts or overwrites existing passwords.
 * - Rejects safely if configured email or mobile belongs to a non-Super-Admin account.
 */
export async function initializeSuperAdminFromEnv(
  envInput: SuperAdminEnvInput = process.env,
  options: InitializeSuperAdminOptions = {}
): Promise<{
  superAdmin: InitSuperAdminResult;
  defaults: InitDefaultsResult;
}> {
  const name = (envInput.SUPER_ADMIN_NAME ?? '').trim();
  const email = (envInput.SUPER_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const mobile = normalizeMobile(envInput.SUPER_ADMIN_MOBILE ?? '');
  const password = envInput.SUPER_ADMIN_PASSWORD ?? '';

  if (!name || name.length < 2) {
    throw new Error(
      'SUPER_ADMIN_NAME is required and must be at least 2 characters.'
    );
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('SUPER_ADMIN_EMAIL must be a valid email address.');
  }
  if (!mobile || !/^\d{10,15}$/.test(mobile)) {
    throw new Error(
      'SUPER_ADMIN_MOBILE must be a valid 10 to 15 digit mobile number.'
    );
  }

  const strength = validatePasswordStrength(password);
  if (!strength.valid) {
    throw new Error(`Invalid SUPER_ADMIN_PASSWORD: ${strength.reason}`);
  }

  const defaults = await ensureDefaultPlansAndSettings();

  // 1. Check whether any Super Admin account already exists — never duplicate or overwrite.
  const existingSuperAdmin = await UserModel.findOne({
    role: USER_ROLES.SUPER_ADMIN,
  }).lean();

  if (existingSuperAdmin) {
    return {
      superAdmin: {
        created: false,
        reason: 'ALREADY_EXISTS',
        userId: String(existingSuperAdmin._id),
      },
      defaults,
    };
  }

  // 2. Check whether an existing non-admin account conflicts with the configured email or mobile.
  const conflictingAccount = await UserModel.findOne({
    $or: [{ email }, { mobile }],
  }).lean();

  if (conflictingAccount) {
    throw new Error(
      'Super Admin initialization conflict: an existing non-admin account already uses the configured email or mobile.'
    );
  }

  const passwordHash = await hashPassword(password);
  try {
    const createdUser = await UserModel.create({
      name,
      email,
      mobile,
      passwordHash,
      role: USER_ROLES.SUPER_ADMIN,
      shopId: null,
      status: USER_STATUS.ACTIVE,
      mustChangePassword: false,
      tokenVersion: 0,
    });

    await recordAuditLog({
      shopId: null,
      actorUserId: createdUser._id,
      action: 'SUPER_ADMIN_INITIALIZED',
      entityType: 'User',
      entityId: String(createdUser._id),
      metadata: {
        source: options.source ?? 'CLI',
        plansCreated: defaults.plansCreated,
        settingsCreated: defaults.settingsCreated,
      },
    });

    return {
      superAdmin: {
        created: true,
        userId: String(createdUser._id),
      },
      defaults,
    };
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      const racedSuperAdmin = await UserModel.findOne({
        role: USER_ROLES.SUPER_ADMIN,
      }).lean();
      if (racedSuperAdmin) {
        return {
          superAdmin: {
            created: false,
            reason: 'ALREADY_EXISTS',
            userId: String(racedSuperAdmin._id),
          },
          defaults,
        };
      }
      throw new Error(
        'Super Admin initialization conflict: an existing account already uses the configured email or mobile.'
      );
    }
    throw error;
  }
}
