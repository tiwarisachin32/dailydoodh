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

const shopHi = {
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
      DELIVERY: 'होम डिलीवरी',
      PICKUP: 'स्टोर पिकअप',
      POS: 'वॉक-इन POS',
    },
    statuses: {
      ACTIVE: 'सक्रिय',
      UPCOMING: 'आगामी',
      EXPIRED: 'समाप्त',
      REVOKED: 'निरस्त',
      NOT_ENTITLED: 'अधिकृत नहीं',
    },
    sources: {
      PLAN_INCLUDED: 'प्लान में शामिल',
      PLATFORM_GRANTED: 'प्लेटफ़ॉर्म द्वारा प्रदत्त',
      COMPLIMENTARY: 'मानार्थ',
      LEGACY_DEFAULT: 'लीगेसी डिफ़ॉल्ट',
    },
  },
} as const;

export default shopHi;
