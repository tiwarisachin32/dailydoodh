import { Globe } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LOCALE_DISPLAY_META,
  SUPPORTED_LOCALES,
  changeAppLanguage,
  type SupportedLocale,
} from '../i18n';
import { useAuth } from '../hooks/useAuth';

interface LanguageSelectorProps {
  variant?: 'card' | 'compact';
  idPrefix?: string;
}

export function LanguageSelector({
  variant = 'card',
  idPrefix = 'app-lang',
}: LanguageSelectorProps) {
  const { t, i18n } = useTranslation('common');
  const { isAuthenticated, updatePreferredLocale } = useAuth();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const currentLocale = (
    SUPPORTED_LOCALES.includes(i18n.language as SupportedLocale)
      ? i18n.language
      : 'en-IN'
  ) as SupportedLocale;

  async function handleSelectLocale(nextLocale: SupportedLocale) {
    if (nextLocale === currentLocale || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (isAuthenticated) {
        const result = await updatePreferredLocale(nextLocale);
        setFeedback({
          type: result.synced ? 'success' : 'error',
          message: result.synced
            ? t('language.saved')
            : t('language.saveError'),
        });
      } else {
        await changeAppLanguage(nextLocale, { explicitGuestChoice: true });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: t('language.saveError'),
      });
    } finally {
      setSaving(false);
    }
  }

  if (variant === 'compact') {
    return (
      <div className="space-y-2">
        <div
          className="flex flex-wrap items-center justify-between gap-2"
          role="group"
          aria-labelledby={`${idPrefix}-label`}
        >
          <span
            id={`${idPrefix}-label`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600"
          >
            <Globe className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
            <span>{t('language.label')}</span>
          </span>
          <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto">
            {SUPPORTED_LOCALES.map((code) => {
              const meta = LOCALE_DISPLAY_META[code];
              const active = currentLocale === code;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSelectLocale(code)}
                  aria-pressed={active}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {meta.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>
        {feedback && (
          <p
            className={`text-xs ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-amber-700'
            }`}
            role="status"
          >
            {feedback.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <label
          id={`${idPrefix}-label`}
          className="flex items-center gap-2 text-sm font-semibold text-slate-900"
        >
          <Globe className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>{t('language.label')}</span>
        </label>
        <p className="mt-1 text-xs text-slate-600">{t('language.helper')}</p>
      </div>

      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        role="group"
        aria-labelledby={`${idPrefix}-label`}
      >
        {SUPPORTED_LOCALES.map((code) => {
          const meta = LOCALE_DISPLAY_META[code];
          const active = currentLocale === code;
          return (
            <button
              key={code}
              type="button"
              disabled={saving}
              onClick={() => void handleSelectLocale(code)}
              aria-pressed={active}
              className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-60 ${
                active
                  ? 'border-teal-700 bg-teal-50/70 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span className="text-sm font-semibold">{meta.nativeLabel}</span>
              <span
                className={`text-xs font-medium ${
                  active ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                {meta.englishName}
              </span>
            </button>
          );
        })}
      </div>

      {saving && (
        <p className="text-xs text-slate-500" role="status">
          {t('language.saving')}
        </p>
      )}
      {feedback && (
        <p
          className={`text-xs font-medium ${
            feedback.type === 'success' ? 'text-emerald-700' : 'text-amber-700'
          }`}
          role="status"
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
