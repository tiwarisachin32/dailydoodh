import { AlertCircle, Eye, EyeOff, KeyRound, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { DailyDoodhLogo } from '../../components/DailyDoodhLogo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../services/apiClient';
import { authApi } from '../../services/authApi';
import {
  isNativeTokenAuthActive,
  nativeAuthSession,
} from '../../services/nativeAuthSession';

export function ForcePasswordChangePage() {
  const { t } = useTranslation('auth');
  const { user, refreshSession, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!currentPassword || !newPassword) {
      setError(t('forcePassword.errors.bothRequired'));
      return;
    }
    if (newPassword.length < 8) {
      setError(t('forcePassword.errors.minLength'));
      return;
    }
    if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError(t('forcePassword.errors.letterAndNumber'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('forcePassword.errors.mismatch'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      if (isNativeTokenAuthActive() && res.auth) {
        await nativeAuthSession.setTokens(res.auth);
      }
      await refreshSession();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError(t('forcePassword.errors.updateFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <DailyDoodhLogo variant="full" size="lg" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="mb-5 pb-4 border-b border-slate-100">
            <LanguageSelector variant="compact" idPrefix="force-pw-lang" />
          </div>

          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {t('forcePassword.title')}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {user?.name
                  ? t('forcePassword.subtitleWithName', { name: user.name })
                  : t('forcePassword.subtitleGeneric')}
              </p>
            </div>
          </div>

          {error && (
            <div
              className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2.5"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="force-current-pw"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t('forcePassword.currentLabel')}
              </label>
              <input
                id="force-current-pw"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                disabled={submitting}
              />
            </div>

            <div>
              <label
                htmlFor="force-new-pw"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t('forcePassword.newLabel')}
              </label>
              <input
                id="force-new-pw"
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('forcePassword.newPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                disabled={submitting}
              />
            </div>

            <div>
              <label
                htmlFor="force-confirm-pw"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {t('forcePassword.confirmLabel')}
              </label>
              <input
                id="force-confirm-pw"
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                disabled={submitting}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {showPasswords ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {showPasswords
                  ? t('forcePassword.hidePasswords')
                  : t('forcePassword.showPasswords')}
              </span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? t('forcePassword.submitting')
                : t('forcePassword.submit')}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('forcePassword.signOutInstead')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
