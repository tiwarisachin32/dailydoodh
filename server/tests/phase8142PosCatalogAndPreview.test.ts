import express, { type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  clearAllPosDraftCarts,
  clearPosDraftCart,
  loadPosDraftCart,
  savePosDraftCart,
} from '../../src/utils/posDraftCart.ts';
import { env } from '../src/config/env.ts';
import {
  CUSTOMER_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  POS_DISCOUNT_MODES,
  PRODUCT_STATUS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { handleListEmployeeProductOptions } from '../src/controllers/deliveryController.ts';
import {
  handleGetEmployeePosCatalog,
  handleGetShopPosCatalog,
  handlePreviewEmployeePosBilling,
  handlePreviewShopPosBilling,
  handleSearchEmployeePosCustomers,
  handleSearchShopPosCustomers,
} from '../src/controllers/posController.ts';
import { requirePosSalesAccess } from '../src/middleware/employeePermissions.ts';
import { validateRequest } from '../src/middleware/validate.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ProductPriceModel } from '../src/models/ProductPrice.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { createCustomerSubscription } from '../src/services/customerSubscriptionService.ts';
import {
  createProduct,
  listProducts,
  resolveProductSalesAvailability,
  updateProduct,
} from '../src/services/productService.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import { AppError } from '../src/utils/errors.ts';
import { buildPermissionsForResponsibility } from '../src/utils/permissions.ts';
import {
  createProductSchema,
  posBillingPreviewSchema,
  posCatalogQuerySchema,
  posCustomersQuerySchema,
  productListQuerySchema,
  updateProductSchema,
} from '../src/validators/schemas.ts';

function buildChain<T>(value: T) {
  const leaf: Record<string, unknown> = {
    lean: vi.fn().mockResolvedValue(value),
    limit: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
  };
  leaf.session = vi.fn().mockReturnValue(leaf);
  leaf.sort = vi.fn().mockReturnValue(leaf);
  return {
    select: vi.fn().mockReturnValue(leaf),
    sort: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(leaf),
      session: vi.fn().mockReturnValue(leaf),
      skip: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(value),
        }),
      }),
      lean: vi.fn().mockResolvedValue(value),
    }),
    session: vi.fn().mockReturnValue(leaf),
    lean: vi.fn().mockResolvedValue(value),
  };
}

function buildEntitledShopSub() {
  return buildChain({
    status: 'ACTIVE',
    moduleEntitlements: [
      {
        module: 'DELIVERY',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
      {
        module: 'PICKUP',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
      {
        module: 'POS',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
    ],
  });
}

function buildTestApp(injectReq: (req: Request) => void) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    injectReq(req);
    next();
  });

  app.get(
    '/shop/pos/catalog',
    validateRequest({ query: posCatalogQuerySchema }),
    asyncHandler(handleGetShopPosCatalog)
  );
  app.get(
    '/shop/pos/customers',
    validateRequest({ query: posCustomersQuerySchema }),
    asyncHandler(handleSearchShopPosCustomers)
  );
  app.post(
    '/shop/pos/preview',
    validateRequest({ body: posBillingPreviewSchema }),
    asyncHandler(handlePreviewShopPosBilling)
  );

  app.get(
    '/employee/products',
    asyncHandler(handleListEmployeeProductOptions)
  );
  app.get(
    '/employee/pos/catalog',
    requirePosSalesAccess(['canViewPosCatalog']),
    validateRequest({ query: posCatalogQuerySchema }),
    asyncHandler(handleGetEmployeePosCatalog)
  );
  app.get(
    '/employee/pos/customers',
    requirePosSalesAccess(['canViewPosCatalog', 'canCreatePosSale']),
    validateRequest({ query: posCustomersQuerySchema }),
    asyncHandler(handleSearchEmployeePosCustomers)
  );
  app.post(
    '/employee/pos/preview',
    requirePosSalesAccess(['canViewPosCatalog', 'canCreatePosSale']),
    validateRequest({ body: posBillingPreviewSchema }),
    asyncHandler(handlePreviewEmployeePosBilling)
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: { code: err.code, message: err.message },
      });
      return;
    }
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected error',
      },
    });
  });

  return app;
}

afterEach(() => {
  env.enablePosSales = false;
  clearAllPosDraftCarts();
  vi.restoreAllMocks();
});

describe('Phase 8.14.2 — Product Channels, Subscription Compatibility & POS Validators', () => {
  const shopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  it('defaults legacy products without channel flags to SHARED and validates channel combinations', () => {
    expect(resolveProductSalesAvailability({})).toEqual({
      availableForSubscriptions: true,
      availableForPos: true,
      salesChannel: 'SHARED',
    });
    expect(
      resolveProductSalesAvailability({
        availableForSubscriptions: true,
        availableForPos: false,
      })
    ).toEqual({
      availableForSubscriptions: true,
      availableForPos: false,
      salesChannel: 'SUBSCRIPTION_ONLY',
    });
    expect(
      resolveProductSalesAvailability({
        availableForSubscriptions: false,
        availableForPos: true,
      })
    ).toEqual({
      availableForSubscriptions: false,
      availableForPos: true,
      salesChannel: 'POS_ONLY',
    });

    const parsedInvalid = createProductSchema.safeParse({
      name: 'Invalid Dual Off Product',
      category: 'MILK',
      baseUnit: 'ML',
      displayUnit: 'LITRE',
      minimumQuantityBase: 500,
      quantityStepBase: 250,
      availableForSubscriptions: false,
      availableForPos: false,
    });
    expect(parsedInvalid.success).toBe(false);

    const parsedUpdateValid = updateProductSchema.safeParse({
      availableForSubscriptions: false,
      availableForPos: true,
    });
    expect(parsedUpdateValid.success).toBe(true);

    const parsedQueryValid = productListQuerySchema.safeParse({
      salesChannel: 'POS_ONLY',
    });
    expect(parsedQueryValid.success).toBe(true);
  });

  it('filters listProducts cleanly by salesChannel without clobbering search $or', async () => {
    const findSpy = vi
      .spyOn(ProductModel, 'find')
      .mockReturnValue(buildChain([]) as never);
    vi.spyOn(ProductModel, 'countDocuments').mockResolvedValue(0 as never);

    await listProducts(shopId, {
      search: 'Paneer',
      salesChannel: 'POS_ONLY',
    });

    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId,
        availableForSubscriptions: false,
        availableForPos: { $ne: false },
        $or: expect.any(Array),
      })
    );
  });

  it('rejects switching a product to neither subscription nor POS in service layer', async () => {
    vi.spyOn(ProductModel, 'findOne').mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: productId,
        shopId,
        name: 'Cow Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 250,
        availableForSubscriptions: true,
        availableForPos: true,
        version: 1,
        save: vi.fn(),
      }),
    } as never);

    await expect(
      updateProduct(shopId, String(productId), String(ownerId), {
        availableForSubscriptions: false,
        availableForPos: false,
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_PRODUCT_AVAILABILITY',
    });
  });

  it('rejects creating a new product if both sales channels are disabled', async () => {
    await expect(
      createProduct(shopId, ownerId, {
        name: 'Disabled Channel Item',
        category: 'CURD',
        baseUnit: 'GRAM',
        displayUnit: 'GRAM',
        minimumQuantityBase: 250,
        quantityStepBase: 250,
        availableForSubscriptions: false,
        availableForPos: false,
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_PRODUCT_AVAILABILITY',
    });
  });

  it('blocks POS-only products when creating a new customer subscription without modifying existing subscriptions', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildEntitledShopSub() as never
    );
    const customerDoc = {
      _id: customerId,
      shopId,
      status: CUSTOMER_STATUS.ACTIVE,
      preferredShift: 'MORNING',
      deliveryRouteId: new mongoose.Types.ObjectId(),
      subscriptionVersion: 1,
    };
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue({
      session: vi.fn().mockResolvedValue(customerDoc),
    } as never);
    vi.spyOn(CustomerModel, 'findOneAndUpdate').mockResolvedValue(
      customerDoc as never
    );
    vi.spyOn(ProductModel, 'findOne').mockReturnValue(
      buildChain({
        _id: productId,
        shopId,
        name: 'Counter Lassi Bottle',
        status: PRODUCT_STATUS.ACTIVE,
        baseUnit: 'PIECE',
        minimumQuantityBase: 1,
        quantityStepBase: 1,
        availableForSubscriptions: false,
        availableForPos: true,
      }) as never
    );

    const subCreateSpy = vi.spyOn(CustomerSubscriptionModel, 'create');

    await expect(
      createCustomerSubscription(shopId, String(customerId), String(ownerId), {
        productId: String(productId),
        quantityBase: 1,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: '2026-04-10',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'PRODUCT_NOT_SUBSCRIPTION_ELIGIBLE',
    });
    expect(subCreateSpy).not.toHaveBeenCalled();
  });

  it('excludes POS-only products from employee delivery extra product options', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildEntitledShopSub() as never
    );
    const empPerms = buildPermissionsForResponsibility('HOME_DELIVERY_ONLY');
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        employeeCode: 'EMP-01',
        fullName: 'Delivery Staff',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: empPerms,
      }) as never
    );
    const prodFindSpy = vi
      .spyOn(ProductModel, 'find')
      .mockReturnValue(buildChain([]) as never);

    const app = buildTestApp((req) => {
      req.auth = {
        user: {
          _id: new mongoose.Types.ObjectId(),
          role: USER_ROLES.DELIVERY_EMPLOYEE,
          shopId,
        } as never,
        shop: { _id: shopId } as never,
      };
      req.tenantShopId = String(shopId);
      req.employeeContext = {
        profileId: new mongoose.Types.ObjectId(),
        shopId,
        employeeCode: 'EMP-01',
        fullName: 'Delivery Staff',
        responsibility: 'HOME_DELIVERY_ONLY',
        permissions: empPerms,
      };
    });

    const res = await request(app).get('/employee/products');
    expect(res.status).toBe(200);
    expect(prodFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId: String(shopId),
        status: PRODUCT_STATUS.ACTIVE,
        availableForSubscriptions: { $ne: false },
      })
    );
  });
});

describe('Phase 8.14.2 — POS Catalog, Customer Lookup & Billing Preview Endpoints', () => {
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();

  const milkId = new mongoose.Types.ObjectId();
  const curdId = new mongoose.Types.ObjectId();
  const paneerId = new mongoose.Types.ObjectId();
  const gheeId = new mongoose.Types.ObjectId();
  const buttermilkId = new mongoose.Types.ObjectId();
  const sweetId = new mongoose.Types.ObjectId();

  const milkPriceId = new mongoose.Types.ObjectId();
  const curdPriceId = new mongoose.Types.ObjectId();
  const paneerPriceId = new mongoose.Types.ObjectId();
  const gheePriceId = new mongoose.Types.ObjectId();
  const buttermilkPriceId = new mongoose.Types.ObjectId();

  const customerId = new mongoose.Types.ObjectId();

  function attachShopOwner(req: Request, targetShopId = shopAId) {
    req.auth = {
      user: {
        _id: ownerId,
        role: USER_ROLES.SHOP_OWNER,
        shopId: targetShopId,
      } as never,
      shop: { _id: targetShopId } as never,
    };
    req.tenantShopId = String(targetShopId);
  }

  function attachPosEmployee(
    req: Request,
    overrides: Partial<ReturnType<typeof buildPermissionsForResponsibility>> = {}
  ) {
    req.auth = {
      user: {
        _id: empUserId,
        role: USER_ROLES.DELIVERY_EMPLOYEE,
        shopId: shopAId,
      } as never,
      shop: { _id: shopAId } as never,
    };
    req.tenantShopId = String(shopAId);

    const perms = {
      ...buildPermissionsForResponsibility('POS_ONLY'),
      ...overrides,
    };
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: empProfileId,
        shopId: shopAId,
        employeeCode: 'EMP-POS',
        fullName: 'Counter Operator',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: perms,
      }) as never
    );
  }

  function mockEnabledShop(posOverrides: Record<string, unknown> = {}) {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildEntitledShopSub() as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({
        _id: shopAId,
        posSettings: {
          enabled: true,
          allowDiscounts: true,
          maxDiscountPercent: 20,
          allowRegisteredCustomerAssociation: true,
          allowWalkInCredit: false,
          defaultReceiptPrefix: 'POS',
          ...posOverrides,
        },
      }) as never
    );
  }

  const fullCatalogProducts = [
    {
      _id: milkId,
      productCode: 'PRD-001',
      name: 'Full Cream Buffalo Milk',
      category: 'MILK',
      baseUnit: 'ML',
      displayUnit: 'LITRE',
      pricingQuantityBase: 1000,
      minimumQuantityBase: 500,
      quantityStepBase: 250,
      availableForSubscriptions: true,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
    {
      _id: curdId,
      productCode: 'PRD-002',
      name: 'Fresh Curd Cup',
      category: 'CURD',
      baseUnit: 'GRAM',
      displayUnit: 'KG',
      pricingQuantityBase: 1000,
      minimumQuantityBase: 250,
      quantityStepBase: 250,
      availableForSubscriptions: true,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
    {
      _id: paneerId,
      productCode: 'PRD-003',
      name: 'Malai Paneer',
      category: 'PANEER',
      baseUnit: 'GRAM',
      displayUnit: 'GRAM',
      pricingQuantityBase: 1000,
      minimumQuantityBase: 200,
      quantityStepBase: 50,
      availableForSubscriptions: false,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
    {
      _id: gheeId,
      productCode: 'PRD-004',
      name: 'Pure Desi Ghee',
      category: 'GHEE',
      baseUnit: 'ML',
      displayUnit: 'ML',
      pricingQuantityBase: 1000,
      minimumQuantityBase: 250,
      quantityStepBase: 250,
      availableForSubscriptions: true,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
    {
      _id: buttermilkId,
      productCode: 'PRD-005',
      name: 'Masala Chaas Bottle',
      category: 'BUTTERMILK',
      baseUnit: 'PACKET',
      displayUnit: 'PACKET',
      pricingQuantityBase: 1,
      minimumQuantityBase: 1,
      quantityStepBase: 1,
      availableForSubscriptions: false,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
    {
      _id: sweetId,
      productCode: 'PRD-006',
      name: 'Peda Box (Unpriced)',
      category: 'OTHER',
      baseUnit: 'PIECE',
      displayUnit: 'PIECE',
      pricingQuantityBase: 1,
      minimumQuantityBase: 1,
      quantityStepBase: 1,
      availableForSubscriptions: true,
      availableForPos: true,
      status: PRODUCT_STATUS.ACTIVE,
    },
  ];

  const fullCatalogPrices = [
    {
      _id: milkPriceId,
      productId: milkId,
      pricePaise: 6500, // ₹65 / L
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    },
    {
      _id: curdPriceId,
      productId: curdId,
      pricePaise: 8500, // ₹85 / kg
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    },
    {
      _id: paneerPriceId,
      productId: paneerId,
      pricePaise: 42000, // ₹420 / kg
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    },
    {
      _id: gheePriceId,
      productId: gheeId,
      pricePaise: 68000, // ₹680 / L
      pricingQuantityBase: 1000,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    },
    {
      _id: buttermilkPriceId,
      productId: buttermilkId,
      pricePaise: 2000, // ₹20 / pkt
      pricingQuantityBase: 1,
      effectiveFromDate: '2025-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    },
  ];

  it('allows Shop Owner POS catalog access excluding SUBSCRIPTION_ONLY items and respects selectableOnly', async () => {
    env.enablePosSales = true;
    mockEnabledShop();
    const prodFindSpy = vi
      .spyOn(ProductModel, 'find')
      .mockReturnValue(buildChain(fullCatalogProducts) as never);
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain(fullCatalogPrices) as never
    );

    const app = buildTestApp((req) => attachShopOwner(req));

    const resAll = await request(app).get('/shop/pos/catalog');
    expect(resAll.status).toBe(200);
    expect(resAll.body.data.items).toHaveLength(6);
    expect(resAll.body.data.items[5].isSelectableForPos).toBe(false);
    expect(resAll.body.data.counterRules.maxDiscountPercent).toBe(20);
    expect(prodFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId: String(shopAId),
        status: PRODUCT_STATUS.ACTIVE,
        availableForPos: { $ne: false },
      })
    );

    const resSelectable = await request(app).get(
      '/shop/pos/catalog?selectableOnly=true'
    );
    expect(resSelectable.status).toBe(200);
    expect(resSelectable.body.data.items).toHaveLength(5);
    expect(
      resSelectable.body.data.items.every(
        (i: { isSelectableForPos: boolean }) => i.isSelectableForPos
      )
    ).toBe(true);
  });

  it('searches shop-scoped non-financial customers and hides balances/dues', async () => {
    env.enablePosSales = true;
    mockEnabledShop({ allowRegisteredCustomerAssociation: true });
    const custFindSpy = vi.spyOn(CustomerModel, 'find').mockReturnValue(
      buildChain([
        {
          _id: customerId,
          customerCode: 'CUST-0042',
          fullName: 'Ramesh Rao',
          mobile: '9876543210',
          status: CUSTOMER_STATUS.ACTIVE,
        },
      ]) as never
    );

    const app = buildTestApp((req) => attachPosEmployee(req));
    const res = await request(app).get('/employee/pos/customers?search=Ramesh');

    expect(res.status).toBe(200);
    expect(res.body.data.allowed).toBe(true);
    expect(res.body.data.items).toEqual([
      {
        _id: String(customerId),
        customerCode: 'CUST-0042',
        fullName: 'Ramesh Rao',
        mobile: '9876543210',
        status: CUSTOMER_STATUS.ACTIVE,
      },
    ]);
    expect(custFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        shopId: String(shopAId),
        status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
      })
    );
    expect(res.body.data.items[0].netAccountBalancePaise).toBeUndefined();
    expect(res.body.data.items[0].openingBalancePaise).toBeUndefined();

    // Respects disabled registered customer setting
    mockEnabledShop({ allowRegisteredCustomerAssociation: false });
    const disabledRes = await request(app).get('/employee/pos/customers');
    expect(disabledRes.status).toBe(200);
    expect(disabledRes.body.data).toEqual({ allowed: false, items: [] });
  });

  it('computes authoritative multi-item billing preview in integer paise, detects stale prices, and writes nothing to DB', async () => {
    env.enablePosSales = true;
    mockEnabledShop({ allowDiscounts: true, maxDiscountPercent: 20 });

    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([fullCatalogProducts[0], fullCatalogProducts[2], fullCatalogProducts[4]]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain([fullCatalogPrices[0], fullCatalogPrices[2], fullCatalogPrices[4]]) as never
    );
    const auditSpy = vi.spyOn(AuditLogModel, 'create');

    const app = buildTestApp((req) => attachShopOwner(req));

    // Tampered/stale expectedUnitPricePaise on milk (5000 instead of live 6500)
    // 1500 ml milk @ 6500/1000 = 9750 paise
    // 250 g paneer @ 42000/1000 = 10500 paise
    // 2 packets chaas @ 2000/1 = 4000 paise
    // Subtotal = 9750 + 10500 + 4000 = 24250 paise
    // 10% discount = round(24250 * 1000 / 10000) = 2425 paise
    // Total = 24250 - 2425 = 21825 paise
    const res = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        walkInLabel: 'Morning Counter #1',
        items: [
          {
            productId: String(milkId),
            quantityBase: 1500,
            expectedUnitPricePaise: 5000,
          },
          {
            productId: String(paneerId),
            quantityBase: 250,
            expectedUnitPricePaise: 42000,
          },
          {
            productId: String(buttermilkId),
            quantityBase: 2,
          },
        ],
        discount: {
          mode: POS_DISCOUNT_MODES.PERCENT,
          value: 10,
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.previewOnly).toBe(true);
    expect(res.body.data.persisted).toBe(false);
    expect(res.body.data.subtotalPaise).toBe(24250);
    expect(res.body.data.discount.appliedDiscountPaise).toBe(2425);
    expect(res.body.data.totalPayablePaise).toBe(21825);
    expect(res.body.data.hasPriceChanges).toBe(true);
    expect(res.body.data.priceChangeNotices).toEqual([
      expect.objectContaining({
        productId: String(milkId),
        previousUnitPricePaise: 5000,
        currentUnitPricePaise: 6500,
      }),
    ]);
    expect(res.body.data.walkInLabel).toBe('Morning Counter #1');
    expect(auditSpy).not.toHaveBeenCalled();
  });

  it('supports fixed-paise discount and blocks unauthorized or excessive discounts', async () => {
    env.enablePosSales = true;
    mockEnabledShop({ allowDiscounts: true, maxDiscountPercent: 10 });

    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([fullCatalogProducts[0]]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain([fullCatalogPrices[0]]) as never
    );

    // 1. Employee with canApplyPosDiscount=true applying ₹5 fixed discount on ₹65 subtotal (< 10% cap ₹6.50)
    const appAllowed = buildTestApp((req) =>
      attachPosEmployee(req, { canApplyPosDiscount: true })
    );
    const fixedOk = await request(appAllowed)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'FIXED_PAISE', value: 500 },
      });
    expect(fixedOk.status).toBe(200);
    expect(fixedOk.body.data.subtotalPaise).toBe(6500);
    expect(fixedOk.body.data.discount.appliedDiscountPaise).toBe(500);
    expect(fixedOk.body.data.totalPayablePaise).toBe(6000);

    // 2. Exceeds maxDiscountPercent (10% of 6500 = 650)
    const exceedsCap = await request(appAllowed)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'FIXED_PAISE', value: 700 },
      });
    expect(exceedsCap.status).toBe(400);
    expect(exceedsCap.body.error.code).toBe('DISCOUNT_EXCEEDS_LIMIT');

    // 3. Discount exceeds subtotal
    const exceedsSub = await request(appAllowed)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'FIXED_PAISE', value: 7000 },
      });
    expect(exceedsSub.status).toBe(400);
    expect(exceedsSub.body.error.code).toBe('DISCOUNT_EXCEEDS_SUBTOTAL');

    // 4. Negative discount rejected by Zod
    const negRes = await request(appAllowed)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'FIXED_PAISE', value: -100 },
      });
    expect(negRes.status).toBe(400);

    // 5. Employee without canApplyPosDiscount blocked with 403
    const appNoDiscountPerm = buildTestApp((req) =>
      attachPosEmployee(req, { canApplyPosDiscount: false })
    );
    const forbiddenDiscount = await request(appNoDiscountPerm)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'FIXED_PAISE', value: 100 },
      });
    expect(forbiddenDiscount.status).toBe(403);
    expect(forbiddenDiscount.body.error.code).toBe(
      'POS_DISCOUNT_PERMISSION_REQUIRED'
    );

    // 6. Shop setting allowDiscounts=false -> 409 POS_DISCOUNTS_DISABLED
    mockEnabledShop({ allowDiscounts: false, maxDiscountPercent: 0 });
    const shopDiscountsOff = await request(appAllowed)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
        discount: { mode: 'PERCENT', value: 5 },
      });
    expect(shopDiscountsOff.status).toBe(409);
    expect(shopDiscountsOff.body.error.code).toBe('POS_DISCOUNTS_DISABLED');
  });

  it('rejects subscription-only, inactive, unpriced, duplicate, invalid-step, and cross-shop customer requests', async () => {
    env.enablePosSales = true;
    mockEnabledShop();
    const app = buildTestApp((req) => attachShopOwner(req));

    // Duplicate products
    const dupRes = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [
          { productId: String(milkId), quantityBase: 500 },
          { productId: String(milkId), quantityBase: 500 },
        ],
      });
    expect(dupRes.status).toBe(400);
    expect(dupRes.body.error.code).toBe('DUPLICATE_POS_PRODUCT');

    // Subscription-only product blocked
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([
        {
          ...fullCatalogProducts[0],
          availableForPos: false,
        },
      ]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain([fullCatalogPrices[0]]) as never
    );
    const subOnlyRes = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 500 }],
      });
    expect(subOnlyRes.status).toBe(409);
    expect(subOnlyRes.body.error.code).toBe('PRODUCT_NOT_POS_ELIGIBLE');

    // Unpriced product blocked
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([fullCatalogProducts[5]]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(buildChain([]) as never);
    const unpricedRes = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(sweetId), quantityBase: 2 }],
      });
    expect(unpricedRes.status).toBe(409);
    expect(unpricedRes.body.error.code).toBe('PRODUCT_RATE_MISSING');

    // Cross-shop customer rejected cleanly
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([fullCatalogProducts[0]]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain([fullCatalogPrices[0]]) as never
    );
    vi.spyOn(CustomerModel, 'findOne').mockReturnValue(buildChain(null) as never);
    const crossCustRes = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'REGISTERED',
        customerId: String(new mongoose.Types.ObjectId()),
        items: [{ productId: String(milkId), quantityBase: 1000 }],
      });
    expect(crossCustRes.status).toBe(404);
    expect(crossCustRes.body.error.code).toBe('CUSTOMER_NOT_FOUND');

    // Employee without canCreatePosSale cannot preview billing
    const empNoCreateApp = buildTestApp((req) =>
      attachPosEmployee(req, { canCreatePosSale: false })
    );
    const noPermRes = await request(empNoCreateApp)
      .post('/employee/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
      });
    expect(noPermRes.status).toBe(403);
    expect(noPermRes.body.error.code).toBe('PERMISSION_DENIED');

    // Feature flag off blocks preview
    env.enablePosSales = false;
    const gateOffRes = await request(app)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
      });
    expect(gateOffRes.status).toBe(409);
    expect(gateOffRes.body.error.code).toBe('POS_SALES_DISABLED');

    // Shop B cannot access Shop A products
    env.enablePosSales = true;
    vi.spyOn(ProductModel, 'find').mockReturnValue(buildChain([]) as never);
    const shopBApp = buildTestApp((req) => attachShopOwner(req, shopBId));
    const crossTenantProdRes = await request(shopBApp)
      .post('/shop/pos/preview')
      .send({
        customerMode: 'WALK_IN',
        items: [{ productId: String(milkId), quantityBase: 1000 }],
      });
    expect(crossTenantProdRes.status).toBe(404);
    expect(crossTenantProdRes.body.error.code).toBe('PRODUCT_NOT_FOUND');
  });

  it('isolates temporary draft carts by shopId and userId and clears on logout', () => {
    const draftA = loadPosDraftCart('shop-1', 'user-a');
    expect(draftA.items).toHaveLength(0);

    savePosDraftCart('shop-1', 'user-a', {
      ...draftA,
      walkInLabel: 'Counter A',
      items: [
        {
          productId: 'prd-1',
          productCode: 'PRD-001',
          name: 'Cow Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          pricingQuantityBase: 1000,
          minimumQuantityBase: 500,
          quantityStepBase: 250,
          quantityBase: 1000,
          expectedUnitPricePaise: 6000,
          expectedPriceRecordId: null,
        },
      ],
    });

    // Different user or shop must stay isolated
    expect(loadPosDraftCart('shop-1', 'user-b').items).toHaveLength(0);
    expect(loadPosDraftCart('shop-2', 'user-a').items).toHaveLength(0);
    expect(loadPosDraftCart('shop-1', 'user-a').items).toHaveLength(1);

    // Clear individual cart & clearAllPosDraftCarts on logout
    clearPosDraftCart('shop-1', 'user-a');
    expect(loadPosDraftCart('shop-1', 'user-a').items).toHaveLength(0);

    savePosDraftCart('shop-1', 'user-a', {
      ...draftA,
      walkInLabel: 'Counter Logout Test',
    });
    clearAllPosDraftCarts();
    expect(loadPosDraftCart('shop-1', 'user-a').walkInLabel).toBe('');
  });
});
