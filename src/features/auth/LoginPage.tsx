import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Phone,
  Store,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AppStatusBanners } from '../../components/AppStatusBanners';
import { DailyDoodhLogo } from '../../components/DailyDoodhLogo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../services/apiClient';
import { authApi } from '../../services/authApi';

function isEmbeddedIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { login, customerLogin, sessionStatus, refreshSession } = useAuth();
  const [loginMode, setLoginMode] = useState<'staff' | 'customer'>('staff');
  const [shopCode, setShopCode] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [cookieBlocked, setCookieBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const healthQuery = useQuery({
    queryKey: ['system-health'],
    queryFn: () => authApi.getHealth(),
    retry: false,
    staleTime: 30_000,
  });

  const dbState = healthQuery.data?.database.state;
  const customerPortalEnabled = healthQuery.data?.features?.customerPortalEnabled;

  function switchMode(nextMode: 'staff' | 'customer') {
    setLoginMode(nextMode);
    setFieldError(null);
    setServerError(null);
    setCookieBlocked(false);
    setPassword('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setServerError(null);
    setCookieBlocked(false);

    if (loginMode === 'customer') {
      const trimmedShopCode = shopCode.trim().toUpperCase();
      const trimmedMobile = identifier.trim();
      if (!trimmedShopCode) {
        setFieldError(t('login.errors.shopCodeRequired'));
        return;
      }
      if (!trimmedMobile) {
        setFieldError(t('login.errors.mobileRequired'));
        return;
      }
      if (!password) {
        setFieldError(t('login.errors.passwordRequired'));
        return;
      }

      setSubmitting(true);
      try {
        await customerLogin(trimmedShopCode, trimmedMobile, password);
      } catch (error) {
        if (error instanceof ApiClientError) {
          if (error.code === 'SESSION_COOKIE_BLOCKED') {
            setCookieBlocked(true);
          }
          setServerError(error.message);
        } else {
          setServerError(t('login.errors.signInFailed'));
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setFieldError(t('login.errors.identifierRequired'));
      return;
    }
    if (!password) {
      setFieldError(t('login.errors.passwordRequired'));
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedId, password);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === 'SESSION_COOKIE_BLOCKED') {
          setCookieBlocked(true);
        }
        setServerError(error.message);
      } else {
        setServerError(t('login.errors.signInFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const inIframe = isEmbeddedIframe();

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex flex-col justify-center px-4 py-8 pb-safe sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="mb-3 flex flex-col items-center text-center">
          <DailyDoodhLogo variant="full" size="lg" />
        </div>

        <AppStatusBanners />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="mb-5 pb-4 border-b border-slate-100">
            <LanguageSelector variant="compact" idPrefix="login-lang" />
          </div>

          <div
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
            role="tablist"
            aria-label={t('login.modeSelectorAria')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'staff'}
              onClick={() => switchMode('staff')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer ${
                loginMode === 'staff'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('login.staffTab')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === 'customer'}
              onClick={() => switchMode('customer')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer ${
                loginMode === 'customer'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('login.customerTab')}</span>
            </button>
          </div>

          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">
              {loginMode === 'customer'
                ? t('login.customerTitle')
                : t('login.title')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {loginMode === 'customer'
                ? t('login.customerSubtitle')
                : t('login.subtitle')}
            </p>
          </div>

          {loginMode === 'customer' && customerPortalEnabled === false && (
            <div
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
              role="status"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    {t('login.customerPortalDisabledTitle')}
                  </p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    {t('login.customerPortalDisabledBody')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {dbState && dbState !== 'connected' ? (
            <div
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
              role="alert"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">{t('login.dbPendingTitle')}</p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    {dbState === 'unconfigured'
                      ? t('login.dbUnconfigured')
                      : t('login.dbUnreachable')}
                  </p>
                </div>
              </div>
            </div>
          ) : sessionStatus === 'service_unavailable' ? (
            <div
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
              role="alert"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">{t('login.serverWakingTitle')}</p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      {t('login.serverWakingDescription')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void refreshSession();
                    void healthQuery.refetch();
                  }}
                  className="shrink-0 min-h-[44px] rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  {t('common:actions.retry')}
                </button>
              </div>
            </div>
          ) : null}

          {(fieldError || serverError) && (
            <div
              className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
              role="alert"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <p>{fieldError || serverError}</p>
                  {cookieBlocked && (
                    <div className="text-xs text-red-700 space-y-2">
                      <p>
                        {inIframe
                          ? t('login.errors.cookieIframeHint')
                          : t('login.errors.cookieBrowserHint')}
                      </p>
                      {inIframe && typeof window !== 'undefined' && (
                        <a
                          href={window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 font-semibold text-white hover:bg-red-800 transition-colors"
                        >
                          <span>{t('login.errors.openStandaloneTab')}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {loginMode === 'customer' && (
              <div>
                <label
                  htmlFor="login-shop-code"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {t('login.shopCodeLabel')}
                </label>
                <div className="relative">
                  <Store
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-shop-code"
                    type="text"
                    autoComplete="organization"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    enterKeyHint="next"
                    value={shopCode}
                    onChange={(e) => setShopCode(e.target.value.toUpperCase())}
                    placeholder={t('login.shopCodePlaceholder')}
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base sm:text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:normal-case focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    disabled={submitting}
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {loginMode === 'customer'
                  ? t('login.mobileLabel')
                  : t('login.identifierLabel')}
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-identifier"
                  type={loginMode === 'customer' ? 'tel' : 'text'}
                  inputMode={loginMode === 'customer' ? 'tel' : undefined}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  enterKeyHint="next"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    loginMode === 'customer'
                      ? t('login.mobilePlaceholder')
                      : t('login.identifierPlaceholder')
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  disabled={submitting}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t('login.passwordLabel')}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('login.passwordPlaceholder')}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-12 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  disabled={submitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? t('login.hidePassword')
                      : t('login.showPassword')
                  }
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? t('login.submitting') : t('login.submit')}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-1.5">
            <p className="flex items-center gap-1.5">
              <CheckCircle2
                className="h-3.5 w-3.5 text-teal-700 shrink-0"
                aria-hidden="true"
              />
              <span>
                {loginMode === 'customer'
                  ? t('login.customerProvisionedNote')
                  : t('login.provisionedNote')}
              </span>
            </p>
          </div>
        </div>

        <PWAInstallPrompt variant="banner" />
      </div>
    </div>
  );
}
