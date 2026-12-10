import { useTranslation } from 'react-i18next';
import type { AdminAnalyticsOverviewResponse } from '../../../types/api';
import { formatPaiseToInr } from '../../../utils/formatters';

interface AdminAnalyticsChartsProps {
  analytics: AdminAnalyticsOverviewResponse;
}

export function AdminAnalyticsCharts({ analytics }: AdminAnalyticsChartsProps) {
  const { t } = useTranslation(['admin', 'common']);
  const trends = analytics.revenue.monthlyTrends;
  const maxRevenue = Math.max(
    1,
    ...trends.map((tItem) => tItem.verifiedRevenuePaise)
  );
  const maxRegistrations = Math.max(
    1,
    ...trends.map((tItem) => tItem.newShopRegistrations)
  );

  const planDistribution = analytics.business.planDistribution;
  const planRevenueMap = new Map(
    analytics.revenue.planWiseRevenue.map((p) => [p.planId, p])
  );
  const totalPlanShops = Math.max(
    1,
    planDistribution.reduce((sum, p) => sum + p.totalShops, 0)
  );

  // Build responsive SVG geometry
  const barSlotWidth = 48;
  const chartPaddingX = 24;
  const chartHeight = 148;
  const baselineY = 122;
  const maxBarHeight = 96;
  const svgWidth = Math.max(320, chartPaddingX * 2 + trends.length * barSlotWidth);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Monthly Verified Revenue & Registrations Trend */}
      <section
        aria-label={t('admin:charts.trendAria')}
        className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {t('admin:charts.trendTitle')}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('admin:charts.trendSubtitlePrefix')}{' '}
              <span className="font-mono font-medium">Asia/Kolkata</span>.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-teal-700"
                aria-hidden="true"
              />
              {t('admin:charts.legendVerifiedRevenue')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-600"
                aria-hidden="true"
              />
              {t('admin:charts.legendNewShops')}
            </span>
          </div>
        </div>

        {trends.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            {t('admin:charts.noTrendBuckets')}
          </p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgWidth} ${chartHeight}`}
                className="h-44 w-full min-w-[320px]"
                role="img"
                aria-label={t('admin:charts.chartSvgAria')}
              >
                <line
                  x1={chartPaddingX}
                  y1={baselineY}
                  x2={svgWidth - chartPaddingX}
                  y2={baselineY}
                  stroke="#cbd5e1"
                  strokeWidth="1"
                />
                <line
                  x1={chartPaddingX}
                  y1={baselineY - maxBarHeight}
                  x2={svgWidth - chartPaddingX}
                  y2={baselineY - maxBarHeight}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />

                {trends.map((item, idx) => {
                  const slotCenter =
                    chartPaddingX + idx * barSlotWidth + barSlotWidth / 2;
                  const revHeight =
                    item.verifiedRevenuePaise > 0
                      ? Math.max(
                          6,
                          Math.round(
                            (item.verifiedRevenuePaise / maxRevenue) *
                              maxBarHeight
                          )
                        )
                      : 2;
                  const regHeight =
                    item.newShopRegistrations > 0
                      ? Math.max(
                          6,
                          Math.round(
                            (item.newShopRegistrations / maxRegistrations) *
                              maxBarHeight
                          )
                        )
                      : 2;
                  const shortLabel = item.label.split(' ')[0] ?? item.month;

                  return (
                    <g key={item.month}>
                      <rect
                        x={slotCenter - 13}
                        y={baselineY - revHeight}
                        width={11}
                        height={revHeight}
                        rx={2}
                        fill={
                          item.verifiedRevenuePaise > 0 ? '#0f766e' : '#e2e8f0'
                        }
                      >
                        <title>
                          {item.label}:{' '}
                          {formatPaiseToInr(item.verifiedRevenuePaise)} (
                          {item.verifiedPaymentCount})
                        </title>
                      </rect>
                      <rect
                        x={slotCenter + 2}
                        y={baselineY - regHeight}
                        width={11}
                        height={regHeight}
                        rx={2}
                        fill={
                          item.newShopRegistrations > 0 ? '#0284c7' : '#e2e8f0'
                        }
                      >
                        <title>
                          {item.label}:{' '}
                          {t(
                            item.newShopRegistrations === 1
                              ? 'admin:charts.shopSingular'
                              : 'admin:charts.shopPlural',
                            { count: item.newShopRegistrations }
                          )}
                        </title>
                      </rect>
                      <text
                        x={slotCenter}
                        y={baselineY + 16}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#475569"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Crisp tabular readout for exact mobile & screen-reader inspection */}
            <div className="mt-3 overflow-x-auto border-t border-slate-100 pt-3">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-1.5 pr-3 font-medium">
                      {t('admin:charts.colMonth')}
                    </th>
                    <th className="py-1.5 px-3 text-right font-medium">
                      {t('admin:charts.colVerifiedPayments')}
                    </th>
                    <th className="py-1.5 px-3 text-right font-medium">
                      {t('admin:charts.colCollectedRevenue')}
                    </th>
                    <th className="py-1.5 pl-3 text-right font-medium">
                      {t('admin:charts.colNewShops')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trends.map((item) => (
                    <tr key={item.month}>
                      <td className="py-1.5 pr-3 font-medium text-slate-800">
                        {item.label}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {item.verifiedPaymentCount}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono font-semibold tabular-nums text-teal-800">
                        {formatPaiseToInr(item.verifiedRevenuePaise)}
                      </td>
                      <td className="py-1.5 pl-3 text-right font-mono font-semibold tabular-nums text-sky-800">
                        {item.newShopRegistrations}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Plan-Wise Distribution & Revenue */}
      <section
        aria-label={t('admin:charts.planDistAria')}
        className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-5"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {t('admin:charts.planDistTitle')}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {t('admin:charts.planDistSubtitle')}
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {planDistribution.map((plan) => {
            const sharePercent = Math.round(
              (plan.totalShops / totalPlanShops) * 100
            );
            const rev = planRevenueMap.get(plan.planId);
            return (
              <div
                key={plan.planId}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-900">
                      {plan.name}
                    </span>
                    <span className="ml-2 font-mono text-xs text-slate-500">
                      {formatPaiseToInr(plan.monthlyPricePaise)}
                      {t('admin:createShopModal.perMo')}
                    </span>
                    {!plan.isActive && (
                      <span className="ml-2 text-xs font-medium text-slate-500">
                        {t('admin:charts.archivedTag')}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {t(
                      plan.totalShops === 1
                        ? 'admin:charts.shopSingular'
                        : 'admin:charts.shopPlural',
                      { count: plan.totalShops }
                    )}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({sharePercent}%)
                    </span>
                  </div>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-teal-700 transition-all"
                    style={{ width: `${Math.min(100, sharePercent)}%` }}
                  />
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {t('admin:charts.paidLabel')}
                    </span>
                    <span className="font-mono font-semibold text-teal-800 tabular-nums">
                      {plan.paidActiveShops}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {t('admin:charts.trialLabel')}
                    </span>
                    <span className="font-mono font-semibold text-sky-800 tabular-nums">
                      {plan.trialShops}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {t('admin:charts.periodRevLabel')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatPaiseToInr(rev?.verifiedRevenueInPeriodPaise ?? 0)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {t('admin:charts.estMrrLabel')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatPaiseToInr(rev?.projectedMrrPaise ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
