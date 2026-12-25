export const SUPPORTED_LOCALES = ['en-IN', 'hi-IN', 'te-IN'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'en-IN';

export const LOCALE_STORAGE_KEY = 'dd_preferred_locale';

export const I18N_NAMESPACES = [
  'common',
  'auth',
  'nav',
  'pwa',
  'admin',
  'employee',
  'shop',
  'finance',
  'notifications',
] as const;

export type I18nNamespace = (typeof I18N_NAMESPACES)[number];

export const LOCALE_DISPLAY_META: Record<
  SupportedLocale,
  {
    code: SupportedLocale;
    nativeLabel: string;
    englishName: string;
    shortBadge: string;
  }
> = {
  'en-IN': {
    code: 'en-IN',
    nativeLabel: 'English',
    englishName: 'English',
    shortBadge: 'EN',
  },
  'hi-IN': {
    code: 'hi-IN',
    nativeLabel: 'हिन्दी',
    englishName: 'Hindi',
    shortBadge: 'हि',
  },
  'te-IN': {
    code: 'te-IN',
    nativeLabel: 'తెలుగు',
    englishName: 'Telugu',
    shortBadge: 'తె',
  },
};
