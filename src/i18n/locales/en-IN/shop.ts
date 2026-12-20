import catalog from './shopSections/catalog';
import customerRequests from './shopSections/customerRequests';
import customers from './shopSections/customers';
import dashboard from './shopSections/dashboard';
import onboarding from './shopSections/onboarding';
import operations from './shopSections/operations';
import pos from './shopSections/pos';
import settings from './shopSections/settings';
import staff from './shopSections/staff';
import subscription from './shopSections/subscription';
import subscriptions from './shopSections/subscriptions';

const shopEn = {
  catalog,
  customerRequests,
  customers,
  dashboard,
  onboarding,
  operations,
  pos,
  settings,
  staff,
  subscription,
  subscriptions,
  modules: {
    names: {
      DELIVERY: 'Home Delivery',
      PICKUP: 'Store Pickup',
      POS: 'Walk-in POS',
    },
    statuses: {
      ACTIVE: 'Active',
      UPCOMING: 'Upcoming',
      EXPIRED: 'Expired',
      REVOKED: 'Revoked',
      NOT_ENTITLED: 'Not Entitled',
    },
    sources: {
      PLAN_INCLUDED: 'Plan Included',
      PLATFORM_GRANTED: 'Platform Granted',
      COMPLIMENTARY: 'Complimentary',
      LEGACY_DEFAULT: 'Legacy Default',
    },
  },
} as const;

export default shopEn;
