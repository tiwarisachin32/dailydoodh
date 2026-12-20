import type {
  PosCustomerOption,
  PosDiscountMode,
  ProductBaseUnit,
  ProductCategory,
  ProductDisplayUnit,
} from '../types/api';

export interface PosDraftCartLine {
  productId: string;
  productCode: string;
  name: string;
  category: ProductCategory;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  pricingQuantityBase: number;
  minimumQuantityBase: number;
  quantityStepBase: number;
  quantityBase: number;
  expectedUnitPricePaise: number;
  expectedPriceRecordId: string | null;
}

export interface PosDraftCartState {
  scopeShopId: string;
  scopeUserId: string;
  items: PosDraftCartLine[];
  customerMode: 'WALK_IN' | 'REGISTERED';
  customer: PosCustomerOption | null;
  walkInLabel: string;
  discountMode: PosDiscountMode;
  discountInputValue: string;
  updatedAt: string;
}

const POS_DRAFT_CART_PREFIX = 'dd_pos_draft_cart_v1:';
const memoryFallbackStore = new Map<string, string>();

function buildScopeKey(shopId: string, userId: string): string {
  return `${POS_DRAFT_CART_PREFIX}${shopId}:${userId}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts
  }
  return null;
}

export function createEmptyPosDraftCart(
  shopId: string,
  userId: string
): PosDraftCartState {
  return {
    scopeShopId: shopId,
    scopeUserId: userId,
    items: [],
    customerMode: 'WALK_IN',
    customer: null,
    walkInLabel: '',
    discountMode: 'NONE',
    discountInputValue: '',
    updatedAt: new Date().toISOString(),
  };
}

function isValidDraftLine(line: unknown): line is PosDraftCartLine {
  if (!line || typeof line !== 'object') return false;
  const candidate = line as Partial<PosDraftCartLine>;
  return (
    typeof candidate.productId === 'string' &&
    candidate.productId.length > 0 &&
    typeof candidate.name === 'string' &&
    typeof candidate.quantityBase === 'number' &&
    Number.isInteger(candidate.quantityBase) &&
    candidate.quantityBase > 0 &&
    typeof candidate.expectedUnitPricePaise === 'number' &&
    Number.isInteger(candidate.expectedUnitPricePaise) &&
    candidate.expectedUnitPricePaise >= 0
  );
}

export function loadPosDraftCart(
  shopId: string,
  userId: string
): PosDraftCartState {
  if (!shopId || !userId) {
    return createEmptyPosDraftCart('', '');
  }

  const key = buildScopeKey(shopId, userId);
  const storage = getStorage();
  const raw = storage ? storage.getItem(key) : memoryFallbackStore.get(key) ?? null;

  if (!raw) {
    return createEmptyPosDraftCart(shopId, userId);
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PosDraftCartState>;
    if (parsed.scopeShopId !== shopId || parsed.scopeUserId !== userId) {
      clearPosDraftCart(shopId, userId);
      return createEmptyPosDraftCart(shopId, userId);
    }

    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(isValidDraftLine)
      : [];

    const customerMode =
      parsed.customerMode === 'REGISTERED' ? 'REGISTERED' : 'WALK_IN';
    const discountMode: PosDiscountMode =
      parsed.discountMode === 'FIXED_PAISE' || parsed.discountMode === 'PERCENT'
        ? parsed.discountMode
        : 'NONE';

    return {
      scopeShopId: shopId,
      scopeUserId: userId,
      items,
      customerMode,
      customer:
        customerMode === 'REGISTERED' &&
        parsed.customer &&
        typeof parsed.customer._id === 'string' &&
        typeof parsed.customer.fullName === 'string'
          ? parsed.customer
          : null,
      walkInLabel:
        typeof parsed.walkInLabel === 'string'
          ? parsed.walkInLabel.slice(0, 80)
          : '',
      discountMode,
      discountInputValue:
        typeof parsed.discountInputValue === 'string'
          ? parsed.discountInputValue
          : '',
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    clearPosDraftCart(shopId, userId);
    return createEmptyPosDraftCart(shopId, userId);
  }
}

export function savePosDraftCart(
  shopId: string,
  userId: string,
  state: PosDraftCartState
): void {
  if (!shopId || !userId) return;
  const key = buildScopeKey(shopId, userId);
  const scopedPayload: PosDraftCartState = {
    ...state,
    scopeShopId: shopId,
    scopeUserId: userId,
    updatedAt: new Date().toISOString(),
  };

  const serialized = JSON.stringify(scopedPayload);
  memoryFallbackStore.set(key, serialized);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(key, serialized);
    } catch {
      // Fallback already captured in memoryFallbackStore
    }
  }
}

export function clearPosDraftCart(shopId: string, userId: string): void {
  if (!shopId || !userId) return;
  const key = buildScopeKey(shopId, userId);
  memoryFallbackStore.delete(key);
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

export function clearAllPosDraftCarts(): void {
  memoryFallbackStore.clear();
  const storage = getStorage();
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && key.startsWith(POS_DRAFT_CART_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}
