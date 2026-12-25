import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Inbox,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useNotificationUnreadCount,
} from '../../hooks/useNotifications';
import { isSafeRoleDeepLink } from '../../services/notificationsApi';
import type { NotificationItem } from '../../types/api';

function resolveTemplateKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.startsWith('notifications.')) {
    return `notifications:${trimmed.slice('notifications.'.length)}`;
  }
  if (trimmed.startsWith('notifications:')) {
    return trimmed;
  }
  return `notifications:${trimmed}`;
}

function formatRelativeTime(
  isoDate: string
): { key: string; count?: number; fallback?: string } {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return { key: '', fallback: '' };
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return { key: 'notifications:timeJustNow' };
  if (diffMin < 60) return { key: 'notifications:timeMinutesAgo', count: diffMin };
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return { key: 'notifications:timeHoursAgo', count: diffHr };
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays <= 30) {
    return { key: 'notifications:timeDaysAgo', count: diffDays };
  }
  return {
    key: '',
    fallback: date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
  };
}

function priorityAccentClass(priority: NotificationItem['priority']): string {
  switch (priority) {
    case 'CRITICAL':
      return 'bg-red-500';
    case 'HIGH':
      return 'bg-amber-500';
    case 'LOW':
      return 'bg-slate-300';
    default:
      return 'bg-teal-600';
  }
}

export function NotificationBellButton() {
  const { user, inAppNotificationsEnabled } = useAuth();
  const { t } = useTranslation(['notifications', 'common']);
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [loadedPages, setLoadedPages] = useState<NotificationItem[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  const unreadQuery = useNotificationUnreadCount();
  const listQuery = useNotificationsList({
    unreadOnly: filterTab === 'unread',
    limit: 20,
    cursor,
    open,
  });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  useEffect(() => {
    setCursor(undefined);
    setLoadedPages([]);
    setActionError(null);
  }, [filterTab, user?._id, user?.role]);

  useEffect(() => {
    if (!open || !listQuery.data) return;
    if (!cursor) {
      setLoadedPages(listQuery.data.items);
      return;
    }
    setLoadedPages((prev) => {
      const seen = new Set(prev.map((item) => item._id));
      const next = [...prev];
      for (const item of listQuery.data.items) {
        if (!seen.has(item._id)) {
          next.push(item);
        }
      }
      return next;
    });
  }, [cursor, listQuery.data, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const unreadCount =
    listQuery.data?.unreadCount ?? unreadQuery.data?.unreadCount ?? 0;

  const displayedItems = useMemo(() => {
    if (cursor) return loadedPages;
    return listQuery.data?.items ?? loadedPages;
  }, [cursor, listQuery.data?.items, loadedPages]);

  if (!user || !inAppNotificationsEnabled) {
    return null;
  }

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  const handleOpenItem = async (item: NotificationItem) => {
    setActionError(null);
    if (!item.readAt) {
      try {
        await markReadMutation.mutateAsync(item._id);
        setLoadedPages((prev) =>
          filterTab === 'unread'
            ? prev.filter((row) => row._id !== item._id)
            : prev.map((row) =>
                row._id === item._id
                  ? { ...row, readAt: new Date().toISOString() }
                  : row
              )
        );
      } catch {
        setActionError(t('notifications:actionError'));
        return;
      }
    }

    if (item.deepLink && isSafeRoleDeepLink(item.deepLink, user.role)) {
      setOpen(false);
      navigate(item.deepLink);
    }
  };

  const handleMarkSingleRead = async (item: NotificationItem) => {
    if (item.readAt) return;
    setActionError(null);
    try {
      await markReadMutation.mutateAsync(item._id);
      setLoadedPages((prev) =>
        filterTab === 'unread'
          ? prev.filter((row) => row._id !== item._id)
          : prev.map((row) =>
              row._id === item._id
                ? { ...row, readAt: new Date().toISOString() }
                : row
            )
      );
    } catch {
      setActionError(t('notifications:actionError'));
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount <= 0 || markAllMutation.isPending) return;
    setActionError(null);
    try {
      await markAllMutation.mutateAsync(undefined);
      const nowIso = new Date().toISOString();
      setLoadedPages((prev) =>
        filterTab === 'unread'
          ? []
          : prev.map((row) => (row.readAt ? row : { ...row, readAt: nowIso }))
      );
    } catch {
      setActionError(t('notifications:actionError'));
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          unreadCount > 0
            ? t('notifications:openAriaWithCount', { count: unreadCount })
            : t('notifications:openAria')
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white tabular-nums ring-2 ring-white"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={t('notifications:title')}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl pt-safe pb-safe">
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {t('notifications:title')}
                </h2>
                {unreadCount > 0 && (
                  <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 tabular-nums">
                    {t('notifications:unreadCountBadge', { count: unreadCount })}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('notifications:closeAria')}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Filter Tabs & Mark All Read */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 sm:px-5">
              <div
                className="inline-flex rounded-xl bg-slate-100 p-1"
                role="tablist"
                aria-label={t('notifications:title')}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterTab === 'all'}
                  onClick={() => setFilterTab('all')}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    filterTab === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('notifications:allTab')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterTab === 'unread'}
                  onClick={() => setFilterTab('unread')}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    filterTab === 'unread'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('notifications:unreadTab')}
                </button>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  disabled={markAllMutation.isPending}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {markAllMutation.isPending
                      ? t('notifications:markingAllRead')
                      : t('notifications:markAllRead')}
                  </span>
                </button>
              )}
            </div>

            {actionError && (
              <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 sm:mx-5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}

            {/* List Body */}
            <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5 space-y-2.5">
              {listQuery.isLoading && displayedItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-700" aria-hidden="true" />
                  <p className="text-sm">{t('notifications:loading')}</p>
                </div>
              )}

              {listQuery.isError && displayedItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-14 text-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <AlertCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    {t('notifications:loadError')}
                  </p>
                  <button
                    type="button"
                    onClick={() => void listQuery.refetch()}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    {t('notifications:retry')}
                  </button>
                </div>
              )}

              {!listQuery.isLoading &&
                !listQuery.isError &&
                displayedItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-3">
                      <Inbox className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {filterTab === 'unread'
                        ? t('notifications:emptyUnreadTitle')
                        : t('notifications:emptyAllTitle')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 max-w-xs">
                      {filterTab === 'unread'
                        ? t('notifications:emptyUnreadBody')
                        : t('notifications:emptyAllBody')}
                    </p>
                  </div>
                )}

              {displayedItems.map((item) => {
                const isUnread = !item.readAt;
                const title = t(resolveTemplateKey(item.titleKey), {
                  ...item.params,
                  defaultValue: t('notifications:fallbackTitle'),
                });
                const body = t(resolveTemplateKey(item.bodyKey), {
                  ...item.params,
                  defaultValue: t('notifications:fallbackBody'),
                });
                const hasSafeLink =
                  Boolean(item.deepLink) &&
                  isSafeRoleDeepLink(item.deepLink, user.role);

                return (
                  <article
                    key={item._id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      isUnread
                        ? 'border-teal-200 bg-teal-50/45'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          isUnread
                            ? priorityAccentClass(item.priority)
                            : 'bg-slate-200'
                        }`}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t(`notifications:categories.${item.category}`, {
                              defaultValue: item.category,
                            })}
                          </span>
                          <time
                            dateTime={item.createdAt}
                            className="text-[11px] text-slate-500 shrink-0 tabular-nums"
                          >
                            {(() => {
                              const rel = formatRelativeTime(item.createdAt);
                              if (!rel.key) return rel.fallback ?? '';
                              return rel.count !== undefined
                                ? t(rel.key, { count: rel.count })
                                : t(rel.key);
                            })()}
                          </time>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                          {title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {body}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          {hasSafeLink && (
                            <button
                              type="button"
                              onClick={() => void handleOpenItem(item)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                            >
                              <span>{t('notifications:viewDetails')}</span>
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {isUnread && (
                            <button
                              type="button"
                              onClick={() => void handleMarkSingleRead(item)}
                              disabled={markReadMutation.isPending}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('notifications:markAsRead')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {listQuery.data?.hasMore && listQuery.data.nextCursor && (
                <div className="pt-1 pb-2">
                  <button
                    type="button"
                    disabled={listQuery.isFetching}
                    onClick={() => setCursor(listQuery.data?.nextCursor ?? undefined)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {listQuery.isFetching
                      ? t('notifications:loadingMore')
                      : t('notifications:loadMore')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
