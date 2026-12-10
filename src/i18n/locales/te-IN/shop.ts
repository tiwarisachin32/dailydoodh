import catalog from './shopSections/catalog';
import customers from './shopSections/customers';
import dashboard from './shopSections/dashboard';
import onboarding from './shopSections/onboarding';
import operations from './shopSections/operations';
import settings from './shopSections/settings';
import staff from './shopSections/staff';
import subscription from './shopSections/subscription';
import subscriptions from './shopSections/subscriptions';

const shopTe = {
  catalog,
  customers,
  dashboard,
  onboarding,
  operations,
  settings,
  staff,
  subscription,
  subscriptions,
} as const;

export default shopTe;
