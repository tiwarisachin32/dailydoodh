import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  MapPin,
  Receipt,
  ReceiptText,
  Repeat,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  Upload,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { AppShell } from '../../layouts/AppShell';

const ACTIVE_LINKS = [
  {
    to: '/shop/deliveries',
    title: 'Daily Deliveries',
    description: 'Generate daily sheets, mark delivered, handle skips & extras',
    Icon: Truck,
  },
  {
    to: '/shop/billing',
    title: 'Monthly Bills & Invoices',
    description: 'Generate calendar-month bills, previews, void/reissue & period close',
    Icon: ReceiptText,
  },
  {
    to: '/shop/payments',
    title: 'Payments & Customer Ledger',
    description: 'Record Cash/UPI receipts, allocate bills & manage advances',
    Icon: Wallet,
  },
  {
    to: '/shop/expenses',
    title: 'Shop Expenses',
    description: 'Track procurement, fuel, packaging & dairy operating expenses',
    Icon: Receipt,
  },
  {
    to: '/shop/reports',
    title: 'Financial Reports & Reconciliation',
    description: 'Outstanding dues aging, cash flow, unbilled deliveries & audit checks',
    Icon: BarChart3,
  },
  {
    to: '/shop/products',
    title: 'Products & Milk Rate Cards',
    description: 'Configure milk & dairy units and effective-dated rates',
    Icon: ShoppingBag,
  },
  {
    to: '/shop/subscriptions',
    title: 'Customer Milk Subscriptions',
    description: 'View and filter recurring morning & evening schedules',
    Icon: Repeat,
  },
  {
    to: '/shop/requirements',
    title: 'Daily Requirement Forecast',
    description: 'Expected quantity totals by product, employee & route',
    Icon: ClipboardList,
  },
  {
    to: '/shop/operations/calendar',
    title: 'Operations Calendar',
    description: 'Vacations, skips, overrides, staff leaves & shop holidays',
    Icon: CalendarDays,
  },
  {
    to: '/shop/holidays',
    title: 'Shop Holidays & Closures',
    description: 'Announce full-day or shift closures with impact preview',
    Icon: CalendarOff,
  },
  {
    to: '/shop/routes',
    title: 'Delivery Routes & Sequencing',
    description: 'Create colony routes and order customer stops',
    Icon: MapPin,
  },
  {
    to: '/shop/customers?import=1',
    title: 'Import Customers (CSV)',
    description: 'Upload existing customer register from spreadsheet',
    Icon: Upload,
  },
  {
    to: '/shop/subscription',
    title: 'Subscription & Plan Limits',
    description: 'View plan usage, trial or renewal status',
    Icon: CreditCard,
  },
  {
    to: '/shop/setup',
    title: 'Guided Shop Setup Wizard',
    description: 'Step-by-step setup checklist for profile, products, team & customers',
    Icon: Sparkles,
  },
  {
    to: '/shop/settings',
    title: 'Shop Settings & Billing Rules',
    description: 'WhatsApp number, UPI details, invoice prefixes & due days',
    Icon: Settings,
  },
];

export function ShopMorePage() {
  return (
    <AppShell title="More Options">
      <div className="max-w-2xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {ACTIVE_LINKS.map((item) => {
            const Icon = item.Icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
          <PWAInstallPrompt variant="menu-row" />
        </section>
      </div>
    </AppShell>
  );
}
