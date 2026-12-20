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

const shopTe = {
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
      DELIVERY: 'హోమ్ డెలివరీ',
      PICKUP: 'స్టోర్ పికప్',
      POS: 'వాక్-ఇన్ POS',
    },
    statuses: {
      ACTIVE: 'యాక్టివ్',
      UPCOMING: 'రాబోయేది',
      EXPIRED: 'గడువు ముగిసింది',
      REVOKED: 'రద్దు చేయబడింది',
      NOT_ENTITLED: 'అర్హత లేదు',
    },
    sources: {
      PLAN_INCLUDED: 'ప్లాన్‌లో చేర్చబడింది',
      PLATFORM_GRANTED: 'ప్లాట్‌ఫారమ్ మంజూరు',
      COMPLIMENTARY: 'కాంప్లిమెంటరీ',
      LEGACY_DEFAULT: 'లీగసీ డిఫాల్ట్',
    },
  },
} as const;

export default shopTe;
