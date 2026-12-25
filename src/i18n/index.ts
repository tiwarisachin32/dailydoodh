import i18next, { type BackendModule, type i18n as I18nInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_LOCALE,
  I18N_NAMESPACES,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  type I18nNamespace,
  type SupportedLocale,
} from './types';
import adminEn from './locales/en-IN/admin';
import authEn from './locales/en-IN/auth';
import commonEn from './locales/en-IN/common';
import employeeEn from './locales/en-IN/employee';
import financeEn from './locales/en-IN/finance';
import navEn from './locales/en-IN/nav';
import notificationsEn from './locales/en-IN/notifications';
import pwaEn from './locales/en-IN/pwa';
import shopEn from './locales/en-IN/shop';

export * from './types';

const EN_RESOURCES: Record<I18nNamespace, Record<string, unknown>> = {
  common: commonEn as unknown as Record<string, unknown>,
  auth: authEn as unknown as Record<string, unknown>,
  nav: navEn as unknown as Record<string, unknown>,
  pwa: pwaEn as unknown as Record<string, unknown>,
  admin: adminEn as unknown as Record<string, unknown>,
  employee: employeeEn as unknown as Record<string, unknown>,
  shop: shopEn as unknown as Record<string, unknown>,
  finance: financeEn as unknown as Record<string, unknown>,
  notifications: notificationsEn as unknown as Record<string, unknown>,
};

let explicitGuestChoiceLocale: SupportedLocale | null = null;

export function normalizeLocale(raw?: string | null): SupportedLocale {
  if (!raw) return DEFAULT_LOCALE;
  const trimmed = raw.trim();
  if ((SUPPORTED_LOCALES as readonly string[]).includes(trimmed)) {
    return trimmed as SupportedLocale;
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'hi' || lower.startsWith('hi-')) return 'hi-IN';
  if (lower === 'te' || lower.startsWith('te-')) return 'te-IN';
  return DEFAULT_LOCALE;
}

export function getSavedLocalLocale(): SupportedLocale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return normalizeLocale(stored);
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function saveLocalLocale(locale: SupportedLocale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage quota or private browsing write failures
  }
}

function applyHtmlLang(locale: SupportedLocale): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = locale;
  }
}

async function loadDynamicLocaleNamespace(
  language: string,
  namespace: string
): Promise<Record<string, unknown>> {
  const normalizedLang = normalizeLocale(language);
  const ns = namespace as I18nNamespace;

  if (normalizedLang === 'en-IN') {
    return EN_RESOURCES[ns] ?? {};
  }

  switch (`${normalizedLang}:${ns}`) {
    case 'hi-IN:common':
      return (await import('./locales/hi-IN/common')).default;
    case 'hi-IN:auth':
      return (await import('./locales/hi-IN/auth')).default;
    case 'hi-IN:nav':
      return (await import('./locales/hi-IN/nav')).default;
    case 'hi-IN:pwa':
      return (await import('./locales/hi-IN/pwa')).default;
    case 'hi-IN:admin':
      return (await import('./locales/hi-IN/admin')).default;
    case 'hi-IN:employee':
      return (await import('./locales/hi-IN/employee')).default;
    case 'hi-IN:shop':
      return (await import('./locales/hi-IN/shop')).default;
    case 'hi-IN:finance':
      return (await import('./locales/hi-IN/finance')).default;
    case 'hi-IN:notifications':
      return (await import('./locales/hi-IN/notifications')).default;

    case 'te-IN:common':
      return (await import('./locales/te-IN/common')).default;
    case 'te-IN:auth':
      return (await import('./locales/te-IN/auth')).default;
    case 'te-IN:nav':
      return (await import('./locales/te-IN/nav')).default;
    case 'te-IN:pwa':
      return (await import('./locales/te-IN/pwa')).default;
    case 'te-IN:admin':
      return (await import('./locales/te-IN/admin')).default;
    case 'te-IN:employee':
      return (await import('./locales/te-IN/employee')).default;
    case 'te-IN:shop':
      return (await import('./locales/te-IN/shop')).default;
    case 'te-IN:finance':
      return (await import('./locales/te-IN/finance')).default;
    case 'te-IN:notifications':
      return (await import('./locales/te-IN/notifications')).default;

    default:
      return EN_RESOURCES[ns] ?? {};
  }
}

const lazyLocaleBackend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read: (language, namespace, callback) => {
    void loadDynamicLocaleNamespace(language, namespace)
      .then((bundle) => callback(null, bundle))
      .catch((error) => callback(error as Error, false));
  },
};

export const i18n: I18nInstance = i18next.createInstance();

const initialLocale = getSavedLocalLocale();
applyHtmlLang(initialLocale);

void i18n
  .use(lazyLocaleBackend)
  .use(initReactI18next)
  .init({
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    partialBundledLanguages: true,
    ns: [...I18N_NAMESPACES],
    defaultNS: 'common',
    fallbackNS: 'common',
    resources: {
      'en-IN': EN_RESOURCES,
    },
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

export function getCurrentLocale(): SupportedLocale {
  return normalizeLocale(i18n.resolvedLanguage || i18n.language || getSavedLocalLocale());
}

export async function ensureLocaleLoaded(
  locale: SupportedLocale,
  namespaces: readonly I18nNamespace[] = I18N_NAMESPACES
): Promise<void> {
  if (locale === 'en-IN') {
    return;
  }
  await Promise.all(
    namespaces.map(async (ns) => {
      if (!i18n.hasResourceBundle(locale, ns)) {
        const bundle = await loadDynamicLocaleNamespace(locale, ns);
        i18n.addResourceBundle(locale, ns, bundle, true, true);
      }
    })
  );
}

export async function changeAppLanguage(
  locale: SupportedLocale,
  options?: { explicitGuestChoice?: boolean }
): Promise<SupportedLocale> {
  const normalized = normalizeLocale(locale);
  saveLocalLocale(normalized);
  applyHtmlLang(normalized);
  if (options?.explicitGuestChoice) {
    explicitGuestChoiceLocale = normalized;
  }
  await ensureLocaleLoaded(normalized, I18N_NAMESPACES);
  await i18n.changeLanguage(normalized);
  return normalized;
}

export function consumeExplicitGuestLocaleChoice(): SupportedLocale | null {
  const chosen = explicitGuestChoiceLocale;
  explicitGuestChoiceLocale = null;
  return chosen;
}

export function clearExplicitGuestLocaleChoice(): void {
  explicitGuestChoiceLocale = null;
}

export default i18n;
