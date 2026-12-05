import type { Types } from 'mongoose';
import {
  INVOICE_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerPaymentModel } from '../models/CustomerPayment.ts';
import { CustomerRefundModel } from '../models/CustomerRefund.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { ShopModel, type IShopDocumentBranding } from '../models/Shop.ts';
import { AppError } from '../utils/errors.ts';
import {
  formatBusinessDateDisplay,
  formatIndianInrFromPaise,
  formatPaymentMethodPdfLabel,
  maskTransactionReference,
  sanitizePdfFilename,
} from '../utils/pdfShared.ts';
import {
  getCustomerAccountStatement,
  type CustomerAccountStatementResult,
} from './customerAccountStatementService.ts';
import { computeAuthoritativeCustomerAccount } from './customerAccountService.ts';
import { resolveShopUpiSettings } from './upiQrService.ts';

export const WHATSAPP_SHARE_TYPES = {
  MONTHLY_INVOICE: 'MONTHLY_INVOICE',
  PAYMENT_RECEIPT: 'PAYMENT_RECEIPT',
  REFUND_RECEIPT: 'REFUND_RECEIPT',
  OUTSTANDING_REMINDER: 'OUTSTANDING_REMINDER',
  ADVANCE_BALANCE: 'ADVANCE_BALANCE',
  ACCOUNT_STATEMENT: 'ACCOUNT_STATEMENT',
} as const;

export type WhatsAppShareType =
  (typeof WHATSAPP_SHARE_TYPES)[keyof typeof WHATSAPP_SHARE_TYPES];

export const MAX_WHATSAPP_TEMPLATE_LENGTH = 1000;

export const SUPPORTED_WHATSAPP_PLACEHOLDERS = [
  '{{customerName}}',
  '{{shopName}}',
  '{{invoiceNumber}}',
  '{{billingMonth}}',
  '{{statementPeriod}}',
  '{{invoiceAmount}}',
  '{{currentOutstandingBalance}}',
  '{{paymentAmount}}',
  '{{refundAmount}}',
  '{{advanceBalance}}',
  '{{dueDate}}',
  '{{upiId}}',
] as const;

export type SupportedWhatsAppPlaceholder =
  (typeof SUPPORTED_WHATSAPP_PLACEHOLDERS)[number];

export interface WhatsAppTemplatesMap {
  monthlyInvoice: string;
  paymentReceipt: string;
  refundReceipt: string;
  outstandingReminder: string;
  advanceBalance: string;
  accountStatement: string;
}

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplatesMap = {
  monthlyInvoice: [
    'Hello {{customerName}}, your monthly dairy bill {{invoiceNumber}} for {{billingMonth}} from {{shopName}} is ready.',
    'Bill Amount: {{invoiceAmount}}',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Due Date: {{dueDate}}',
  ].join('\n'),
  paymentReceipt: [
    'Hello {{customerName}}, thank you! {{shopName}} received your payment of {{paymentAmount}}.',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Available Advance Balance: {{advanceBalance}}',
  ].join('\n'),
  refundReceipt: [
    'Hello {{customerName}}, {{shopName}} has processed a refund of {{refundAmount}} to your account.',
    'Remaining Advance Balance: {{advanceBalance}}',
    'Current Net Balance: {{currentOutstandingBalance}}',
  ].join('\n'),
  outstandingReminder: [
    'Hello {{customerName}}, friendly payment reminder from {{shopName}}.',
    'Current Outstanding Balance: {{currentOutstandingBalance}}',
    'Reference Bill: {{invoiceNumber}} ({{billingMonth}}) · Due Date: {{dueDate}}',
  ].join('\n'),
  advanceBalance: [
    'Hello {{customerName}}, account update from {{shopName}}.',
    'Your current available advance balance is {{advanceBalance}}.',
    'Thank you for your continued support!',
  ].join('\n'),
  accountStatement: [
    'Hello {{customerName}}, your customer account statement for {{statementPeriod}} from {{shopName}} is ready.',
    'Current Net Balance: {{currentOutstandingBalance}}',
    'Thank you for choosing {{shopName}}!',
  ].join('\n'),
};

export interface ResolvedShopWhatsAppSettings {
  includeUpiPaymentInstructions: boolean;
  templates: WhatsAppTemplatesMap;
  defaultTemplates: WhatsAppTemplatesMap;
  supportedPlaceholders: readonly string[];
}

export interface WhatsAppPhoneNormalizationResult {
  valid: boolean;
  raw: string;
  internationalNumber: string | null;
  countryKind: 'INDIA' | 'INTERNATIONAL' | null;
  error: string | null;
}

export interface WhatsAppTemplateValidationResult {
  valid: boolean;
  normalized: string;
  invalidPlaceholders: string[];
  error: string | null;
}

export interface PreparedWhatsAppSharePayload {
  shareType: WhatsAppShareType;
  customer: {
    customerId: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    whatsappNumber: string | null;
  };
  phone: WhatsAppPhoneNormalizationResult & {
    sourceField: 'whatsappNumber' | 'mobile' | 'none';
  };
  shop: {
    displayName: string;
    contactMobile: string | null;
    upiId: string | null;
    upiPayeeName: string | null;
    includeUpiPaymentInstructions: boolean;
  };
  document: {
    title: string;
    documentNumber: string | null;
    billingMonth: string | null;
    dueDate: string | null;
    dateLabel: string | null;
    statusLabel: string;
    pdfPath: string | null;
    pdfSuggestedFilename: string | null;
  };
  amountsSummary: {
    originalInvoiceAmountPaise: number | null;
    invoiceRemainingAmountPaise: number | null;
    paymentAmountPaise: number | null;
    refundAmountPaise: number | null;
    currentOutstandingBalancePaise: number;
    customerNetBalancePaise: number;
    unappliedAdvancePaise: number;
    hasDifferentInvoiceAndCurrentBalance: boolean;
    statementOpeningBalancePaise?: number | null;
    statementClosingBalancePaise?: number | null;
    statementBilledPaise?: number | null;
    statementPaymentsPaise?: number | null;
    statementRefundsPaise?: number | null;
  };
  renderedMessage: string;
  defaultMessage: string;
  whatsappUrl: string | null;
}

const TEMPLATE_UNSAFE_PATTERN =
  /<\s*\/?\s*[a-zA-Z!/?]|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=|<\s*script|<\s*svg|<\s*iframe|<\s*img/i;
const TEMPLATE_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function validateWhatsAppTemplate(
  rawTemplate: string
): WhatsAppTemplateValidationResult {
  const normalized = rawTemplate.replace(/\r\n/g, '\n').trim();
  if (normalized.length > MAX_WHATSAPP_TEMPLATE_LENGTH) {
    return {
      valid: false,
      normalized,
      invalidPlaceholders: [],
      error: `WhatsApp template must be ${MAX_WHATSAPP_TEMPLATE_LENGTH} characters or fewer.`,
    };
  }
  if (
    TEMPLATE_UNSAFE_PATTERN.test(normalized) ||
    normalized.includes('<') ||
    normalized.includes('>') ||
    TEMPLATE_CONTROL_CHARS.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      invalidPlaceholders: [],
      error:
        'WhatsApp template cannot include HTML tags, angle brackets (< or >), scripts, or control characters.',
    };
  }

  // Check for unclosed braces or unsupported {{placeholder}} tags
  const strippedValidPairs = normalized.replace(/\{\{[^{}]*\}\}/g, '');
  if (
    strippedValidPairs.includes('{{') ||
    strippedValidPairs.includes('}}')
  ) {
    return {
      valid: false,
      normalized,
      invalidPlaceholders: [],
      error: 'WhatsApp template contains unclosed {{placeholder}} braces.',
    };
  }

  const matches = normalized.match(/\{\{[^{}]*\}\}/g) ?? [];
  const allowedSet = new Set<string>(SUPPORTED_WHATSAPP_PLACEHOLDERS);
  const invalidPlaceholders = Array.from(
    new Set(matches.filter((token) => !allowedSet.has(token)))
  );

  if (invalidPlaceholders.length > 0) {
    return {
      valid: false,
      normalized,
      invalidPlaceholders,
      error: `Unsupported placeholder(s): ${invalidPlaceholders.join(', ')}.`,
    };
  }

  return {
    valid: true,
    normalized,
    invalidPlaceholders: [],
    error: null,
  };
}

export function normalizeWhatsAppPhoneNumber(
  rawInput: unknown
): WhatsAppPhoneNormalizationResult {
  const raw = typeof rawInput === 'string' ? rawInput.trim() : '';
  if (!raw) {
    return {
      valid: false,
      raw,
      internationalNumber: null,
      countryKind: null,
      error: 'Customer mobile or WhatsApp number is missing.',
    };
  }

  if (raw.length > 24 || /[<>{}\[\];A-Za-z]/.test(raw)) {
    return {
      valid: false,
      raw,
      internationalNumber: null,
      countryKind: null,
      error: 'Enter a valid mobile or international phone number.',
    };
  }

  // Strip spaces, dashes, parentheses, and dots
  const compact = raw.replace(/[\s().-]+/g, '');
  if (!/^\+?\d+$/.test(compact)) {
    return {
      valid: false,
      raw,
      internationalNumber: null,
      countryKind: null,
      error: 'Phone number may only contain digits, +, spaces, hyphens, or parentheses.',
    };
  }

  if (compact.startsWith('+')) {
    const digits = compact.slice(1);
    if (!digits || digits.startsWith('0')) {
      return {
        valid: false,
        raw,
        internationalNumber: null,
        countryKind: null,
        error: 'International numbers after + cannot begin with 0.',
      };
    }

    // Strict validation when country code is India (+91)
    if (digits.startsWith('91')) {
      if (!/^91[6-9]\d{9}$/.test(digits)) {
        return {
          valid: false,
          raw,
          internationalNumber: null,
          countryKind: null,
          error:
            'Enter a valid 10-digit Indian mobile number after +91 (starting with 6–9).',
        };
      }
      return {
        valid: true,
        raw,
        internationalNumber: digits,
        countryKind: 'INDIA',
        error: null,
      };
    }

    // General E.164 international phone number: 7 to 15 digits
    if (!/^[1-9]\d{6,14}$/.test(digits)) {
      return {
        valid: false,
        raw,
        internationalNumber: null,
        countryKind: null,
        error: 'International phone number must have between 7 and 15 digits after +.',
      };
    }

    return {
      valid: true,
      raw,
      internationalNumber: digits,
      countryKind: 'INTERNATIONAL',
      error: null,
    };
  }

  // Bare 10-digit Indian mobile (6-9XXXXXXXXX)
  if (/^[6-9]\d{9}$/.test(compact)) {
    return {
      valid: true,
      raw,
      internationalNumber: `91${compact}`,
      countryKind: 'INDIA',
      error: null,
    };
  }

  // Indian STD-prefixed 11-digit (0XXXXXXXXXX)
  if (/^0[6-9]\d{9}$/.test(compact)) {
    return {
      valid: true,
      raw,
      internationalNumber: `91${compact.slice(1)}`,
      countryKind: 'INDIA',
      error: null,
    };
  }

  // Indian country-prefixed 12-digit without '+' (91XXXXXXXXXX)
  if (/^91[6-9]\d{9}$/.test(compact)) {
    return {
      valid: true,
      raw,
      internationalNumber: compact,
      countryKind: 'INDIA',
      error: null,
    };
  }

  return {
    valid: false,
    raw,
    internationalNumber: null,
    countryKind: null,
    error:
      'Enter a valid 10-digit Indian mobile number or an international number with + country code.',
  };
}

export function buildWhatsAppDeepLink(
  internationalNumber: string | null | undefined,
  message: string
): string | null {
  if (!internationalNumber || !/^[1-9]\d{6,14}$/.test(internationalNumber)) {
    return null;
  }
  const trimmedMsg = message.trim();
  if (!trimmedMsg) return null;
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(trimmedMsg)}`;
}

export function resolveShopWhatsAppSettings(
  shop: Record<string, unknown>
): ResolvedShopWhatsAppSettings {
  const branding = (shop.documentBranding ?? {}) as IShopDocumentBranding;
  const savedTemplates = branding.whatsappTemplates ?? {};

  const pickTemplate = (
    raw: unknown,
    fallback: string
  ): string => {
    if (typeof raw !== 'string') return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    const validation = validateWhatsAppTemplate(trimmed);
    return validation.valid ? validation.normalized : fallback;
  };

  return {
    includeUpiPaymentInstructions:
      branding.whatsappIncludeUpiInstructions !== false,
    templates: {
      monthlyInvoice: pickTemplate(
        savedTemplates.monthlyInvoice,
        DEFAULT_WHATSAPP_TEMPLATES.monthlyInvoice
      ),
      paymentReceipt: pickTemplate(
        savedTemplates.paymentReceipt,
        DEFAULT_WHATSAPP_TEMPLATES.paymentReceipt
      ),
      refundReceipt: pickTemplate(
        savedTemplates.refundReceipt,
        DEFAULT_WHATSAPP_TEMPLATES.refundReceipt
      ),
      outstandingReminder: pickTemplate(
        savedTemplates.outstandingReminder,
        DEFAULT_WHATSAPP_TEMPLATES.outstandingReminder
      ),
      advanceBalance: pickTemplate(
        savedTemplates.advanceBalance,
        DEFAULT_WHATSAPP_TEMPLATES.advanceBalance
      ),
      accountStatement: pickTemplate(
        savedTemplates.accountStatement,
        DEFAULT_WHATSAPP_TEMPLATES.accountStatement
      ),
    },
    defaultTemplates: { ...DEFAULT_WHATSAPP_TEMPLATES },
    supportedPlaceholders: SUPPORTED_WHATSAPP_PLACEHOLDERS,
  };
}

function formatCurrentOutstandingText(netBalancePaise: number): string {
  if (netBalancePaise > 0) {
    return formatIndianInrFromPaise(netBalancePaise);
  }
  if (netBalancePaise < 0) {
    return `${formatIndianInrFromPaise(0)} (${formatIndianInrFromPaise(
      Math.abs(netBalancePaise)
    )} Advance)`;
  }
  return `${formatIndianInrFromPaise(0)} (Settled)`;
}

function formatBillingMonthDisplay(billingMonth: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(billingMonth.trim());
  if (!m) return billingMonth;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const idx = Number(m[2]) - 1;
  if (idx < 0 || idx > 11) return billingMonth;
  return `${monthNames[idx]} ${m[1]}`;
}

export function renderWhatsAppTemplate(
  template: string,
  values: Record<SupportedWhatsAppPlaceholder, string>
): string {
  let output = template;
  for (const key of SUPPORTED_WHATSAPP_PLACEHOLDERS) {
    output = output.split(key).join(values[key] ?? '');
  }
  // Normalize excessive blank lines without changing intended single line breaks
  return output.replace(/\n{3,}/g, '\n\n').trim();
}

function appendOptionalDetails(
  baseMessage: string,
  templateUsed: string,
  options: {
    extraLines: string[];
    includeUpiLine: boolean;
    upiId: string | null;
    upiPayeeName: string | null;
  }
): string {
  const lines = [baseMessage, ...options.extraLines.filter(Boolean)];
  if (
    options.includeUpiLine &&
    options.upiId &&
    !templateUsed.includes('{{upiId}}')
  ) {
    const payeeSuffix = options.upiPayeeName
      ? ` (${options.upiPayeeName})`
      : '';
    lines.push(`Pay via UPI: ${options.upiId}${payeeSuffix}`);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface PrepareWhatsAppShareQuery {
  type: WhatsAppShareType;
  invoiceId?: string;
  paymentId?: string;
  refundId?: string;
  customerId?: string;
  fromDate?: string;
  toDate?: string;
}

export async function prepareWhatsAppSharePayload(
  shopId: Types.ObjectId | string,
  query: PrepareWhatsAppShareQuery
): Promise<PreparedWhatsAppSharePayload> {
  // Strictly READ-ONLY: zero writes to Shop, Customer, Invoices, Payments, Refunds, or Ledger
  const shop = await ShopModel.findById(shopId).lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const branding = (shop.documentBranding ?? {}) as IShopDocumentBranding;
  const shopDisplayName =
    typeof branding.displayName === 'string' && branding.displayName.trim()
      ? branding.displayName.trim()
      : shop.shopName;
  const shopContactMobile =
    typeof branding.contactMobile === 'string' && branding.contactMobile.trim()
      ? branding.contactMobile.trim()
      : shop.mobile ?? null;

  const whatsappSettings = resolveShopWhatsAppSettings(
    shop as unknown as Record<string, unknown>
  );
  const resolvedUpi = resolveShopUpiSettings(
    shop as unknown as Record<string, unknown>,
    shopDisplayName
  );
  const canIncludeUpiInstructions =
    whatsappSettings.includeUpiPaymentInstructions &&
    shop.showPaymentInstructionsOnInvoice !== false &&
    resolvedUpi.isUpiConfigValid &&
    Boolean(resolvedUpi.upiId);
  const effectiveUpiId = canIncludeUpiInstructions
    ? resolvedUpi.upiId
    : null;

  // Resolve target entity and customerId strictly within tenant scope
  let targetCustomerId: string;
  let invoiceDoc: Record<string, unknown> | null = null;
  let paymentDoc: Record<string, unknown> | null = null;
  let refundDoc: Record<string, unknown> | null = null;

  switch (query.type) {
    case WHATSAPP_SHARE_TYPES.MONTHLY_INVOICE: {
      if (!query.invoiceId) {
        throw new AppError(
          400,
          'INVOICE_ID_REQUIRED',
          'invoiceId is required to prepare a monthly invoice WhatsApp share.'
        );
      }
      invoiceDoc = (await InvoiceModel.findOne({
        _id: query.invoiceId,
        shopId,
      }).lean()) as Record<string, unknown> | null;
      if (!invoiceDoc) {
        throw new AppError(404, 'INVOICE_NOT_FOUND', 'Invoice not found.');
      }
      if (invoiceDoc.invoiceStatus === INVOICE_STATUS.VOIDED) {
        throw new AppError(
          400,
          'INVOICE_VOIDED',
          'Voided invoices cannot be shared with customers.'
        );
      }
      targetCustomerId = String(invoiceDoc.customerId);
      break;
    }

    case WHATSAPP_SHARE_TYPES.PAYMENT_RECEIPT: {
      if (!query.paymentId) {
        throw new AppError(
          400,
          'PAYMENT_ID_REQUIRED',
          'paymentId is required to prepare a payment receipt WhatsApp share.'
        );
      }
      paymentDoc = (await CustomerPaymentModel.findOne({
        _id: query.paymentId,
        shopId,
      }).lean()) as Record<string, unknown> | null;
      if (!paymentDoc) {
        throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
      }
      if (paymentDoc.paymentStatus === PAYMENT_STATUS.REVERSED) {
        throw new AppError(
          400,
          'PAYMENT_REVERSED',
          'Reversed payments cannot be shared as valid payment receipts.'
        );
      }
      targetCustomerId = String(paymentDoc.customerId);
      break;
    }

    case WHATSAPP_SHARE_TYPES.REFUND_RECEIPT: {
      if (!query.refundId) {
        throw new AppError(
          400,
          'REFUND_ID_REQUIRED',
          'refundId is required to prepare a refund receipt WhatsApp share.'
        );
      }
      refundDoc = (await CustomerRefundModel.findOne({
        _id: query.refundId,
        shopId,
      }).lean()) as Record<string, unknown> | null;
      if (!refundDoc) {
        throw new AppError(404, 'REFUND_NOT_FOUND', 'Refund record not found.');
      }
      if (refundDoc.refundStatus !== REFUND_STATUS.POSTED) {
        throw new AppError(
          400,
          'REFUND_NOT_POSTED',
          'Only posted refund receipts can be shared.'
        );
      }
      targetCustomerId = String(refundDoc.customerId);
      break;
    }

    case WHATSAPP_SHARE_TYPES.OUTSTANDING_REMINDER:
    case WHATSAPP_SHARE_TYPES.ADVANCE_BALANCE:
    case WHATSAPP_SHARE_TYPES.ACCOUNT_STATEMENT: {
      if (!query.customerId) {
        throw new AppError(
          400,
          'CUSTOMER_ID_REQUIRED',
          'customerId is required to prepare this WhatsApp notification.'
        );
      }
      targetCustomerId = query.customerId;
      break;
    }

    default:
      throw new AppError(
        400,
        'UNSUPPORTED_SHARE_TYPE',
        'Unsupported WhatsApp share type.'
      );
  }

  let statementResult: CustomerAccountStatementResult | null = null;
  if (query.type === WHATSAPP_SHARE_TYPES.ACCOUNT_STATEMENT) {
    statementResult = await getCustomerAccountStatement({
      shopId,
      customerId: targetCustomerId,
      fromDate: query.fromDate,
      toDate: query.toDate,
    });
  }

  const [customer, account] = await Promise.all([
    CustomerModel.findOne({ _id: targetCustomerId, shopId }).lean(),
    computeAuthoritativeCustomerAccount(shopId, targetCustomerId),
  ]);

  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  // Enforce strict business safety rules on reminders & advance notifications
  if (query.type === WHATSAPP_SHARE_TYPES.OUTSTANDING_REMINDER) {
    if (account.netBalancePaise === 0) {
      throw new AppError(
        400,
        'NO_OUTSTANDING_BALANCE',
        'This customer account is settled with ₹0 balance. A payment reminder cannot be sent.'
      );
    }
    if (account.netBalancePaise < 0) {
      throw new AppError(
        400,
        'ADVANCE_ONLY_ACCOUNT',
        'This customer has an advance credit balance and no net outstanding due. Send an advance balance notification instead.'
      );
    }
  }

  if (query.type === WHATSAPP_SHARE_TYPES.ADVANCE_BALANCE) {
    if (account.unappliedAdvancePaise <= 0 || account.netBalancePaise >= 0) {
      throw new AppError(
        400,
        'NO_ADVANCE_BALANCE',
        'This customer does not currently have a net advance balance to share.'
      );
    }
  }

  // Normalize & validate customer WhatsApp / mobile phone
  const hasWhatsappNum =
    typeof customer.whatsappNumber === 'string' &&
    customer.whatsappNumber.trim().length > 0;
  const hasMobileNum =
    typeof customer.mobile === 'string' && customer.mobile.trim().length > 0;

  let sourceField: 'whatsappNumber' | 'mobile' | 'none' = 'none';
  let chosenRaw = '';
  if (hasWhatsappNum) {
    sourceField = 'whatsappNumber';
    chosenRaw = customer.whatsappNumber!.trim();
  } else if (hasMobileNum) {
    sourceField = 'mobile';
    chosenRaw = customer.mobile.trim();
  }

  let phoneNorm = normalizeWhatsAppPhoneNumber(chosenRaw);
  // If whatsappNumber was set but invalid and mobile is valid, report the issue cleanly or fallback?
  // Note: If whatsappNumber is present and invalid, keep the clear validation error so owner corrects it.
  if (!phoneNorm.valid && sourceField === 'none') {
    phoneNorm = {
      valid: false,
      raw: '',
      internationalNumber: null,
      countryKind: null,
      error: 'Customer does not have a mobile or WhatsApp number saved.',
    };
  }

  const currentOutstandingPaise = Math.max(0, account.netBalancePaise);
  const currentOutstandingText = formatCurrentOutstandingText(
    account.netBalancePaise
  );
  const advanceBalanceText = formatIndianInrFromPaise(
    account.unappliedAdvancePaise
  );

  let renderedMessage = '';
  let documentTitle = '';
  let documentNumber: string | null = null;
  let billingMonth: string | null = null;
  let dueDate: string | null = null;
  let dateLabel: string | null = null;
  let statusLabel = '';
  let pdfPath: string | null = null;
  let pdfSuggestedFilename: string | null = null;
  let originalInvoiceAmountPaise: number | null = null;
  let invoiceRemainingAmountPaise: number | null = null;
  let paymentAmountPaise: number | null = null;
  let refundAmountPaise: number | null = null;
  let statementOpeningBalancePaise: number | null = null;
  let statementClosingBalancePaise: number | null = null;
  let statementBilledPaise: number | null = null;
  let statementPaymentsPaise: number | null = null;
  let statementRefundsPaise: number | null = null;

  if (query.type === WHATSAPP_SHARE_TYPES.MONTHLY_INVOICE && invoiceDoc) {
    const invId = String(invoiceDoc._id);
    const invNum =
      typeof invoiceDoc.invoiceNumber === 'string' && invoiceDoc.invoiceNumber
        ? invoiceDoc.invoiceNumber
        : `BILL-${invId.slice(-6).toUpperCase()}`;
    const invBillingMonth = String(invoiceDoc.billingMonth ?? '');
    const invDueDate = String(invoiceDoc.dueDate ?? '');
    const invTotalPaise = Number(invoiceDoc.invoiceTotalPaise ?? 0);

    const liveInvBalance = account.invoiceBalances.find(
      (b) => b.invoiceId === invId
    );
    const invRemainingPaise = liveInvBalance
      ? liveInvBalance.remainingAmountPaise
      : invTotalPaise;
    const invPayStatus = liveInvBalance?.paymentStatus ?? 'UNPAID';

    originalInvoiceAmountPaise = invTotalPaise;
    invoiceRemainingAmountPaise = invRemainingPaise;
    documentTitle = `Monthly Bill ${invNum}`;
    documentNumber = invNum;
    billingMonth = invBillingMonth;
    dueDate = invDueDate;
    dateLabel = formatBillingMonthDisplay(invBillingMonth);
    statusLabel =
      invRemainingPaise === 0
        ? 'Paid in Full'
        : invPayStatus === 'PARTIALLY_PAID'
        ? `Partially Paid (${formatIndianInrFromPaise(invRemainingPaise)} remaining on bill)`
        : 'Unpaid';
    pdfPath = `/api/shop/invoices/${encodeURIComponent(invId)}/pdf`;
    pdfSuggestedFilename = `DailyDoodh-${invNum}.pdf`;

    const template = whatsappSettings.templates.monthlyInvoice;
    const base = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': invNum,
      '{{billingMonth}}': formatBillingMonthDisplay(invBillingMonth),
      '{{statementPeriod}}': formatBillingMonthDisplay(invBillingMonth),
      '{{invoiceAmount}}': formatIndianInrFromPaise(invTotalPaise),
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(
        liveInvBalance?.allocatedAmountPaise ?? 0
      ),
      '{{refundAmount}}': formatIndianInrFromPaise(0),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': formatBusinessDateDisplay(invDueDate),
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });

    const extraLines: string[] = [];
    if (
      invRemainingPaise > 0 &&
      invRemainingPaise !== invTotalPaise &&
      invRemainingPaise !== currentOutstandingPaise
    ) {
      extraLines.push(
        `Remaining on This Bill: ${formatIndianInrFromPaise(invRemainingPaise)}`
      );
    } else if (invRemainingPaise === 0) {
      extraLines.push('Bill Status: Paid in full. Thank you!');
    }

    renderedMessage = appendOptionalDetails(base, template, {
      extraLines,
      includeUpiLine: canIncludeUpiInstructions && account.netBalancePaise > 0,
      upiId: effectiveUpiId,
      upiPayeeName: resolvedUpi.effectivePayeeName,
    });
  } else if (query.type === WHATSAPP_SHARE_TYPES.PAYMENT_RECEIPT && paymentDoc) {
    const payId = String(paymentDoc._id);
    const payNum = String(paymentDoc.paymentNumber ?? `PAY-${payId.slice(-6)}`);
    const payAmtPaise = Number(paymentDoc.amountPaise ?? 0);
    const payDate = String(paymentDoc.paymentDate ?? '');
    const payMethodLabel = formatPaymentMethodPdfLabel(
      String(paymentDoc.paymentMethod ?? '')
    );
    const maskedRef = maskTransactionReference(
      (paymentDoc.referenceNumber as string | null) ?? null
    );

    paymentAmountPaise = payAmtPaise;
    documentTitle = `Payment Receipt ${payNum}`;
    documentNumber = payNum;
    dateLabel = formatBusinessDateDisplay(payDate);
    statusLabel = `${payMethodLabel} · Posted`;
    pdfPath = `/api/shop/payments/${encodeURIComponent(payId)}/pdf`;
    pdfSuggestedFilename = `DailyDoodh-${payNum}.pdf`;

    const template = whatsappSettings.templates.paymentReceipt;
    const base = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': payNum,
      '{{billingMonth}}': formatBusinessDateDisplay(payDate),
      '{{statementPeriod}}': formatBusinessDateDisplay(payDate),
      '{{invoiceAmount}}': formatIndianInrFromPaise(payAmtPaise),
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(payAmtPaise),
      '{{refundAmount}}': formatIndianInrFromPaise(0),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': formatBusinessDateDisplay(payDate),
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });

    const extraLines = [
      `Receipt #: ${payNum} · Date: ${formatBusinessDateDisplay(payDate)} · Method: ${payMethodLabel}${
        maskedRef ? ` (${maskedRef})` : ''
      }`,
    ];

    renderedMessage = appendOptionalDetails(base, template, {
      extraLines,
      includeUpiLine: false,
      upiId: null,
      upiPayeeName: null,
    });
  } else if (query.type === WHATSAPP_SHARE_TYPES.REFUND_RECEIPT && refundDoc) {
    const refId = String(refundDoc._id);
    const refNum = String(refundDoc.refundNumber ?? `REF-${refId.slice(-6)}`);
    const refAmtPaise = Number(refundDoc.amountPaise ?? 0);
    const refDate = String(refundDoc.refundDate ?? '');
    const refMethodLabel = formatPaymentMethodPdfLabel(
      String(refundDoc.refundMethod ?? '')
    );
    const maskedRef = maskTransactionReference(
      (refundDoc.referenceNumber as string | null) ?? null
    );

    refundAmountPaise = refAmtPaise;
    documentTitle = `Refund Receipt ${refNum}`;
    documentNumber = refNum;
    dateLabel = formatBusinessDateDisplay(refDate);
    statusLabel = `${refMethodLabel} · Posted Refund`;
    pdfPath = `/api/shop/customer-refunds/${encodeURIComponent(refId)}/pdf`;
    pdfSuggestedFilename = `DailyDoodh-${refNum}.pdf`;

    const template = whatsappSettings.templates.refundReceipt;
    const base = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': refNum,
      '{{billingMonth}}': formatBusinessDateDisplay(refDate),
      '{{statementPeriod}}': formatBusinessDateDisplay(refDate),
      '{{invoiceAmount}}': formatIndianInrFromPaise(refAmtPaise),
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(0),
      '{{refundAmount}}': formatIndianInrFromPaise(refAmtPaise),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': formatBusinessDateDisplay(refDate),
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });

    const extraLines = [
      `Refund #: ${refNum} · Date: ${formatBusinessDateDisplay(refDate)} · Method: ${refMethodLabel}${
        maskedRef ? ` (${maskedRef})` : ''
      }`,
    ];

    renderedMessage = appendOptionalDetails(base, template, {
      extraLines,
      includeUpiLine: false,
      upiId: null,
      upiPayeeName: null,
    });
  } else if (query.type === WHATSAPP_SHARE_TYPES.OUTSTANDING_REMINDER) {
    // Pick most recent unpaid posted invoice if one exists for helpful context
    const openInvoices = account.invoiceBalances.filter(
      (inv) =>
        inv.invoiceStatus === INVOICE_STATUS.POSTED &&
        inv.remainingAmountPaise > 0
    );
    const latestOpenInv =
      openInvoices.length > 0 ? openInvoices[openInvoices.length - 1] : null;
    const oldestOpenOb =
      account.obligations.length > 0 ? account.obligations[0] : null;

    const refInvNumber = latestOpenInv?.invoiceNumber ?? 'Open Account Dues';
    const refBillingMonth = latestOpenInv?.billingMonth
      ? formatBillingMonthDisplay(latestOpenInv.billingMonth)
      : 'Account Balance';
    const refDueDate =
      latestOpenInv?.dueDate ??
      oldestOpenOb?.dueDate ??
      oldestOpenOb?.businessDate ??
      '';
    const refDueDateText = refDueDate
      ? formatBusinessDateDisplay(refDueDate)
      : 'Immediate';

    const overdueInvoicesPaise = openInvoices
      .filter((inv) => inv.isOverdue)
      .reduce((sum, inv) => sum + inv.remainingAmountPaise, 0);

    originalInvoiceAmountPaise = latestOpenInv?.invoiceTotalPaise ?? null;
    invoiceRemainingAmountPaise = latestOpenInv?.remainingAmountPaise ?? null;
    documentTitle = 'Outstanding Payment Reminder';
    documentNumber = latestOpenInv?.invoiceNumber ?? null;
    billingMonth = latestOpenInv?.billingMonth ?? null;
    dueDate = refDueDate || null;
    dateLabel =
      overdueInvoicesPaise > 0
        ? `${formatIndianInrFromPaise(overdueInvoicesPaise)} Overdue`
        : `${account.obligations.length} open item(s)`;
    statusLabel = `${formatIndianInrFromPaise(currentOutstandingPaise)} Net Due`;

    const template = whatsappSettings.templates.outstandingReminder;
    const base = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': refInvNumber,
      '{{billingMonth}}': refBillingMonth,
      '{{statementPeriod}}': refBillingMonth,
      '{{invoiceAmount}}': latestOpenInv
        ? formatIndianInrFromPaise(latestOpenInv.invoiceTotalPaise)
        : currentOutstandingText,
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(0),
      '{{refundAmount}}': formatIndianInrFromPaise(0),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': refDueDateText,
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });

    renderedMessage = appendOptionalDetails(base, template, {
      extraLines: [],
      includeUpiLine: canIncludeUpiInstructions,
      upiId: effectiveUpiId,
      upiPayeeName: resolvedUpi.effectivePayeeName,
    });
  } else if (query.type === WHATSAPP_SHARE_TYPES.ADVANCE_BALANCE) {
    documentTitle = 'Advance Balance Notification';
    statusLabel = `${advanceBalanceText} Advance Credit`;
    dateLabel = customer.customerCode;

    const template = whatsappSettings.templates.advanceBalance;
    renderedMessage = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': 'Advance Account',
      '{{billingMonth}}': 'Current Account',
      '{{statementPeriod}}': 'Current Account',
      '{{invoiceAmount}}': formatIndianInrFromPaise(0),
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(0),
      '{{refundAmount}}': formatIndianInrFromPaise(0),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': 'N/A',
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });
  } else if (
    query.type === WHATSAPP_SHARE_TYPES.ACCOUNT_STATEMENT &&
    statementResult
  ) {
    const { period, summary } = statementResult;
    const periodDisplay = `${formatBusinessDateDisplay(
      period.fromDate
    )} – ${formatBusinessDateDisplay(period.toDate)}`;

    statementOpeningBalancePaise = summary.openingBalanceBeforeRangePaise;
    statementClosingBalancePaise = summary.closingBalanceAtEndDatePaise;
    statementBilledPaise = summary.totalBilledPaise;
    statementPaymentsPaise = summary.totalPaymentsPaise;
    statementRefundsPaise = summary.totalRefundsPaise;

    documentTitle = `Account Statement (${periodDisplay})`;
    documentNumber = customer.customerCode;
    dateLabel = periodDisplay;
    statusLabel =
      summary.closingBalanceAtEndDateLabel === 'DUE'
        ? `${formatIndianInrFromPaise(
            Math.abs(summary.closingBalanceAtEndDatePaise)
          )} Due (${formatBusinessDateDisplay(period.toDate)})`
        : summary.closingBalanceAtEndDateLabel === 'ADVANCE'
        ? `${formatIndianInrFromPaise(
            Math.abs(summary.closingBalanceAtEndDatePaise)
          )} Advance (${formatBusinessDateDisplay(period.toDate)})`
        : `Settled (${formatBusinessDateDisplay(period.toDate)})`;

    pdfPath = `/api/shop/customers/${encodeURIComponent(
      targetCustomerId
    )}/statement/pdf?fromDate=${encodeURIComponent(
      period.fromDate
    )}&toDate=${encodeURIComponent(period.toDate)}`;
    pdfSuggestedFilename = sanitizePdfFilename(
      `DailyDoodh-Statement-${customer.customerCode}-${period.fromDate}-to-${period.toDate}.pdf`,
      'account-statement'
    );

    const template = whatsappSettings.templates.accountStatement;
    const base = renderWhatsAppTemplate(template, {
      '{{customerName}}': customer.fullName,
      '{{shopName}}': shopDisplayName,
      '{{invoiceNumber}}': customer.customerCode,
      '{{billingMonth}}': periodDisplay,
      '{{statementPeriod}}': periodDisplay,
      '{{invoiceAmount}}': formatIndianInrFromPaise(summary.totalBilledPaise),
      '{{currentOutstandingBalance}}': currentOutstandingText,
      '{{paymentAmount}}': formatIndianInrFromPaise(summary.totalPaymentsPaise),
      '{{refundAmount}}': formatIndianInrFromPaise(summary.totalRefundsPaise),
      '{{advanceBalance}}': advanceBalanceText,
      '{{dueDate}}': formatBusinessDateDisplay(period.toDate),
      '{{upiId}}': effectiveUpiId ?? 'Not configured',
    });

    const formatPeriodSigned = (paise: number, label: string) => {
      if (label === 'DUE') return `${formatIndianInrFromPaise(Math.abs(paise))} Due`;
      if (label === 'ADVANCE') {
        return `${formatIndianInrFromPaise(Math.abs(paise))} Advance`;
      }
      return `${formatIndianInrFromPaise(0)} Settled`;
    };

    const extraLines = [
      `Opening (${formatBusinessDateDisplay(period.fromDate)}): ${formatPeriodSigned(
        summary.openingBalanceBeforeRangePaise,
        summary.openingBalanceBeforeRangeLabel
      )}`,
      `Billed: ${formatIndianInrFromPaise(
        summary.totalBilledPaise
      )} · Payments: ${formatIndianInrFromPaise(summary.totalPaymentsPaise)}`,
      `Closing (${formatBusinessDateDisplay(period.toDate)}): ${formatPeriodSigned(
        summary.closingBalanceAtEndDatePaise,
        summary.closingBalanceAtEndDateLabel
      )}`,
    ];

    if (summary.hasClosingVsCurrentDifference) {
      extraLines.push(`Current Balance Today: ${currentOutstandingText}`);
    }

    renderedMessage = appendOptionalDetails(base, template, {
      extraLines,
      includeUpiLine: canIncludeUpiInstructions && account.netBalancePaise > 0,
      upiId: effectiveUpiId,
      upiPayeeName: resolvedUpi.effectivePayeeName,
    });
  }

  const whatsappUrl = phoneNorm.valid
    ? buildWhatsAppDeepLink(phoneNorm.internationalNumber, renderedMessage)
    : null;

  return {
    shareType: query.type,
    customer: {
      customerId: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      mobile: customer.mobile,
      whatsappNumber: customer.whatsappNumber ?? null,
    },
    phone: {
      ...phoneNorm,
      sourceField,
    },
    shop: {
      displayName: shopDisplayName,
      contactMobile: shopContactMobile,
      upiId: effectiveUpiId,
      upiPayeeName: effectiveUpiId ? resolvedUpi.effectivePayeeName : null,
      includeUpiPaymentInstructions:
        whatsappSettings.includeUpiPaymentInstructions,
    },
    document: {
      title: documentTitle,
      documentNumber,
      billingMonth,
      dueDate,
      dateLabel,
      statusLabel,
      pdfPath,
      pdfSuggestedFilename,
    },
    amountsSummary: {
      originalInvoiceAmountPaise,
      invoiceRemainingAmountPaise,
      paymentAmountPaise,
      refundAmountPaise,
      currentOutstandingBalancePaise: currentOutstandingPaise,
      customerNetBalancePaise: account.netBalancePaise,
      unappliedAdvancePaise: account.unappliedAdvancePaise,
      hasDifferentInvoiceAndCurrentBalance:
        originalInvoiceAmountPaise !== null &&
        originalInvoiceAmountPaise !== currentOutstandingPaise,
      statementOpeningBalancePaise,
      statementClosingBalancePaise,
      statementBilledPaise,
      statementPaymentsPaise,
      statementRefundsPaise,
    },
    renderedMessage,
    defaultMessage: renderedMessage,
    whatsappUrl,
  };
}
