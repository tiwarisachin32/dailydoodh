import PDFDocument from 'pdfkit';
import type { Types } from 'mongoose';
import {
  ALLOCATION_CREDIT_SOURCE_TYPES,
  ALLOCATION_STATUS,
  ALLOCATION_TARGET_TYPES,
  PAYMENT_STATUS,
  REFUND_STATUS,
} from '../constants/domain.ts';
import {
  CustomerPaymentModel,
  type IPaymentReceiptSnapshot,
} from '../models/CustomerPayment.ts';
import {
  CustomerRefundModel,
  type IRefundReceiptSnapshot,
} from '../models/CustomerRefund.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { FinancialAdjustmentModel } from '../models/FinancialAdjustment.ts';
import { InvoiceModel } from '../models/Invoice.ts';
import { PaymentAllocationModel } from '../models/PaymentAllocation.ts';
import { AppError } from '../utils/errors.ts';
import {
  CONTENT_WIDTH,
  MARGIN_TOP,
  MARGIN_X,
  PAGE_CONTENT_BOTTOM,
  PAGE_WIDTH,
  PDF_COLORS,
  drawShopHeaderBlock,
  finalizePdfPagesFooter,
  formatBusinessDateDisplay,
  formatIndianInrFromPaise,
  formatIstTimestampDisplay,
  formatMobileDisplay,
  formatPaiseInWordsIndian,
  formatPaymentMethodPdfLabel,
  loadTenantLogoBuffer,
  maskTransactionReference,
  resolveCustomerInfoForPdf,
  resolveFontPaths,
  resolveShopBrandingForPdf,
  sanitizePdfFilename,
} from '../utils/pdfShared.ts';
import {
  computeAuthoritativeCustomerAccount,
  getRefundSourceAllocations,
} from './customerAccountService.ts';

export interface GeneratedReceiptPdfResult {
  buffer: Buffer;
  filename: string;
  pageCount: number;
  isLegacyReconstructed: boolean;
}

function formatNetBalanceLabel(netBalancePaise: number, currencyGlyph: string): string {
  if (netBalancePaise > 0) {
    return `${formatIndianInrFromPaise(netBalancePaise, currencyGlyph)} Due`;
  }
  if (netBalancePaise < 0) {
    return `${formatIndianInrFromPaise(Math.abs(netBalancePaise), currencyGlyph)} Advance`;
  }
  return `${formatIndianInrFromPaise(0, currencyGlyph)} (Settled)`;
}

function formatAllocationTargetTypeLabel(targetType: string): string {
  switch (targetType) {
    case ALLOCATION_TARGET_TYPES.INVOICE:
      return 'Monthly Invoice';
    case ALLOCATION_TARGET_TYPES.OPENING_DUE:
      return 'Opening Due Balance';
    case ALLOCATION_TARGET_TYPES.DEBIT_ADJUSTMENT:
      return 'Debit Adjustment';
    default:
      return targetType.replace(/_/g, ' ');
  }
}

function formatCreditSourceTypeLabel(sourceType: string): string {
  switch (sourceType) {
    case ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT:
      return 'Payment Receipt';
    case ALLOCATION_CREDIT_SOURCE_TYPES.OPENING_ADVANCE:
      return 'Opening Advance';
    case ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT:
      return 'Credit Adjustment';
    default:
      return sourceType.replace(/_/g, ' ');
  }
}

export async function generatePaymentReceiptPdfBuffer(
  shopId: Types.ObjectId | string,
  paymentId: string
): Promise<GeneratedReceiptPdfResult> {
  // Strictly READ-ONLY: zero mutations to MongoDB collections and never generates new numbers
  const payment = await CustomerPaymentModel.findOne({
    _id: paymentId,
    shopId,
  }).lean();
  if (!payment) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
  }

  const [allocations, customerRefunds, customerAccount, collectorEmployee] =
    await Promise.all([
      PaymentAllocationModel.find({
        shopId,
        creditSourceType: ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT,
        creditSourceId: payment._id,
      })
        .sort({ createdAt: 1 })
        .lean(),
      CustomerRefundModel.find({
        shopId,
        customerId: payment.customerId,
      })
        .sort({ refundDate: 1, createdAt: 1 })
        .lean(),
      computeAuthoritativeCustomerAccount(shopId, payment.customerId),
      payment.collectedByEmployeeId
        ? EmployeeProfileModel.findOne({
            _id: payment.collectedByEmployeeId,
            shopId,
          })
            .select('employeeCode fullName')
            .lean()
        : Promise.resolve(null),
    ]);

  const linkedRefunds = customerRefunds.filter((rf) =>
    getRefundSourceAllocations(rf).some(
      (sa) =>
        sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
        sa.sourceCreditId === String(payment._id)
    )
  );

  const [branding, customerRes] = await Promise.all([
    resolveShopBrandingForPdf(
      shopId,
      (payment.shopSnapshot ?? null) as Record<string, unknown> | null
    ),
    resolveCustomerInfoForPdf(
      shopId,
      payment.customerId,
      (payment.customerSnapshot ?? null) as Record<string, unknown> | null
    ),
  ]);

  const logoBuffer = await loadTenantLogoBuffer(shopId, branding.shopInfo);

  const receiptSnapshot = (payment.receiptSnapshot ?? null) as
    | IPaymentReceiptSnapshot
    | null;
  const hasReceiptSnapshot = Boolean(
    receiptSnapshot && typeof receiptSnapshot.snapshotVersion === 'number'
  );

  const isLegacyReconstructed = Boolean(
    branding.isShopLegacyReconstructed ||
      customerRes.isCustomerLegacyReconstructed ||
      !hasReceiptSnapshot
  );

  // Collect invoice IDs from live allocations & snapshot allocations for target reference enrichment
  const invoiceTargetIds = Array.from(
    new Set([
      ...allocations
        .filter((a) => a.targetType === ALLOCATION_TARGET_TYPES.INVOICE)
        .map((a) => String(a.targetId)),
      ...(receiptSnapshot?.originalAllocations ?? [])
        .filter((a) => a.targetType === ALLOCATION_TARGET_TYPES.INVOICE)
        .map((a) => String(a.targetId)),
    ])
  );
  const invoices =
    invoiceTargetIds.length > 0
      ? await InvoiceModel.find({ _id: { $in: invoiceTargetIds }, shopId })
          .select('_id invoiceNumber billingMonth')
          .lean()
      : [];
  const invoiceMap = new Map(invoices.map((i) => [String(i._id), i]));

  const isReversed = payment.paymentStatus === PAYMENT_STATUS.REVERSED;
  const liveAllocatedPaise = !isReversed
    ? allocations
        .filter((a) => a.allocationStatus === ALLOCATION_STATUS.ACTIVE)
        .reduce((sum, a) => sum + Number(a.allocatedAmountPaise ?? 0), 0)
    : 0;
  const liveRefundedPaise = linkedRefunds.reduce((sum, rf) => {
    const matched = getRefundSourceAllocations(rf)
      .filter(
        (sa) =>
          sa.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT &&
          sa.sourceCreditId === String(payment._id)
      )
      .reduce((s, sa) => s + Number(sa.amountPaise ?? 0), 0);
    return sum + matched;
  }, 0);
  const liveUnappliedPaise = !isReversed
    ? Math.max(0, payment.amountPaise - liveAllocatedPaise - liveRefundedPaise)
    : 0;

  const fontPaths = resolveFontPaths();
  const hasNotoFont = Boolean(fontPaths.regular && fontPaths.bold);
  const currencyGlyph = hasNotoFont ? '₹' : 'Rs. ';

  const { shopInfo, primaryColor, accentColor, primaryText, primaryTint, primaryBorder } =
    branding;
  const { customerInfo } = customerRes;

  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: MARGIN_TOP,
      bottom: 20,
      left: MARGIN_X,
      right: MARGIN_X,
    },
    bufferPages: true,
    info: {
      Title: `${shopInfo.displayName} Payment Receipt ${payment.paymentNumber}`,
      Author: shopInfo.displayName,
      Subject: `Customer Payment Receipt - ${payment.paymentNumber}`,
      Creator: shopInfo.showPoweredByDailyDoodh ? 'DailyDoodh' : shopInfo.displayName,
    },
  });

  if (fontPaths.regular && fontPaths.bold) {
    doc.registerFont('Body', fontPaths.regular);
    doc.registerFont('BodyBold', fontPaths.bold);
  } else {
    doc.registerFont('Body', 'Helvetica');
    doc.registerFont('BodyBold', 'Helvetica-Bold');
  }

  const chunks: Buffer[] = [];
  const pdfBufferPromise = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const formatMoney = (paise: number) => formatIndianInrFromPaise(paise, currencyGlyph);

  const drawContinuationHeader = () => {
    doc.rect(0, 0, PAGE_WIDTH, 5).fill(primaryColor);
    doc
      .font('BodyBold')
      .fontSize(9.5)
      .fillColor(accentColor)
      .text(shopInfo.displayName, MARGIN_X, 20, { width: 250 });
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(PDF_COLORS.slateMuted)
      .text(
        `Receipt: ${payment.paymentNumber}  ·  ${customerInfo.fullName} (${customerInfo.customerCode})`,
        MARGIN_X,
        21,
        { width: CONTENT_WIDTH, align: 'right' }
      );
    doc
      .moveTo(MARGIN_X, 38)
      .lineTo(MARGIN_X + CONTENT_WIDTH, 38)
      .lineWidth(0.75)
      .strokeColor(PDF_COLORS.borderLight)
      .stroke();
    return 48;
  };

  let y = drawShopHeaderBlock(doc, {
    branding,
    logoBuffer,
    documentHeading: isReversed ? 'PAYMENT RECEIPT (REVERSED)' : 'PAYMENT RECEIPT',
    documentNumber: payment.paymentNumber,
    dateLabel: `Payment Date: ${formatBusinessDateDisplay(payment.paymentDate)}`,
    statusLabel: isReversed ? 'REVERSED' : 'POSTED',
    statusColor: isReversed ? PDF_COLORS.red : PDF_COLORS.emerald,
  });

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > PAGE_CONTENT_BOTTOM) {
      doc.addPage();
      y = drawContinuationHeader();
    }
  };

  if (isReversed) {
    const revParts = [
      'REVERSED PAYMENT RECEIPT',
      payment.reversedAt ? `Reversed on ${formatIstTimestampDisplay(payment.reversedAt)}` : null,
      payment.reversalReason ? `Reason: ${payment.reversalReason}` : null,
    ].filter(Boolean);
    const revText = revParts.join(' · ');
    const revH =
      doc.font('BodyBold').fontSize(8.5).heightOfString(revText, {
        width: CONTENT_WIDTH - 20,
      }) + 12;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, revH, 5)
      .fillAndStroke(PDF_COLORS.redTint, PDF_COLORS.redBorder);
    doc
      .font('BodyBold')
      .fontSize(8.5)
      .fillColor(PDF_COLORS.red)
      .text(revText, MARGIN_X + 10, y + 6, { width: CONTENT_WIDTH - 20 });
    y += revH + 8;
  }

  if (isLegacyReconstructed) {
    const legacyText = hasReceiptSnapshot
      ? 'Legacy Branding Notice: Missing historical shop or customer snapshot details were read from current records without modifying financial values.'
      : 'Legacy Receipt Record: Posting-time allocation split and advance snapshot were not recorded when this payment was created. Original posting breakdown is marked unavailable rather than reconstructed.';
    const legH =
      doc.font('Body').fontSize(8).heightOfString(legacyText, {
        width: CONTENT_WIDTH - 20,
      }) + 10;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, legH, 5)
      .fillAndStroke(PDF_COLORS.amberTint, PDF_COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.amber)
      .text(legacyText, MARGIN_X + 10, y + 5, { width: CONTENT_WIDTH - 20 });
    y += legH + 8;
  }

  // Two-column details cards: RECEIVED FROM + PAYMENT DETAILS
  const cardGap = 14;
  const colW = (CONTENT_WIDTH - cardGap) / 2;

  const maskedRef = maskTransactionReference(payment.referenceNumber) ?? 'Not provided';
  const methodLabel = formatPaymentMethodPdfLabel(payment.paymentMethod);
  const collectorLabel = receiptSnapshot?.collectedByEmployeeName
    ? `${receiptSnapshot.collectedByEmployeeName}${
        receiptSnapshot.collectedByEmployeeCode
          ? ` (${receiptSnapshot.collectedByEmployeeCode})`
          : ''
      }`
    : collectorEmployee
    ? `${collectorEmployee.fullName} (${collectorEmployee.employeeCode})`
    : 'Shop Admin / Counter';

  const custCardTextH = shopInfo.showCustomerMobileAndAddress
    ? 40 +
      doc
        .font('Body')
        .fontSize(8.2)
        .heightOfString(customerInfo.fullAddressDisplay, { width: colW - 20 }) +
      14
    : 56;

  const paymentMetaRows: Array<[string, string]> = [
    ['Payment Method:', methodLabel],
    ['Transaction Ref:', maskedRef],
    ['Collected By:', collectorLabel],
  ];
  if (payment.notes) {
    paymentMetaRows.push(['Notes:', String(payment.notes)]);
  }

  let rightMetaHeight = 24;
  for (const [, val] of paymentMetaRows) {
    const h = doc.font('BodyBold').fontSize(8.2).heightOfString(val, {
      width: colW - 108,
    });
    rightMetaHeight += Math.max(13, h + 3);
  }
  rightMetaHeight += 8;

  const cardH = Math.max(custCardTextH, rightMetaHeight, 80);

  // Left card: Received From
  doc
    .roundedRect(MARGIN_X, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('RECEIVED FROM', MARGIN_X + 10, y + 8);
  doc
    .font('BodyBold')
    .fontSize(10.5)
    .fillColor(accentColor)
    .text(customerInfo.fullName, MARGIN_X + 10, y + 20, { width: colW - 20 });

  if (shopInfo.showCustomerMobileAndAddress) {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(
        `Code: ${customerInfo.customerCode}  ·  Mob: ${formatMobileDisplay(customerInfo.mobile)}`,
        MARGIN_X + 10,
        doc.y + 1,
        { width: colW - 20 }
      )
      .text(customerInfo.fullAddressDisplay, MARGIN_X + 10, doc.y + 2, {
        width: colW - 20,
      });
  } else {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(`Customer Code: ${customerInfo.customerCode}`, MARGIN_X + 10, doc.y + 2, {
        width: colW - 20,
      });
  }

  // Right card: Payment Details
  const rightCardX = MARGIN_X + colW + cardGap;
  doc
    .roundedRect(rightCardX, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('PAYMENT DETAILS', rightCardX + 10, y + 8);

  let ry = y + 22;
  for (const [lbl, val] of paymentMetaRows) {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(lbl, rightCardX + 10, ry, { width: 88 });
    const valH = doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(accentColor)
      .heightOfString(val, { width: colW - 108 });
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(accentColor)
      .text(val, rightCardX + 98, ry, { width: colW - 108, align: 'right' });
    ry += Math.max(13, valH + 3);
  }

  y += cardH + 12;

  // Amount Received Hero Box (INR + Indian words)
  const amountWords = formatPaiseInWordsIndian(payment.amountPaise);
  const wordsH = doc.font('Body').fontSize(8.5).heightOfString(`In Words: ${amountWords}`, {
    width: CONTENT_WIDTH - 32,
  });
  const amtBoxH = 44 + wordsH + 8;

  const amtFill = isReversed ? PDF_COLORS.redTint : primaryTint;
  const amtStroke = isReversed ? PDF_COLORS.redBorder : primaryBorder;
  const amtBar = isReversed ? PDF_COLORS.red : primaryColor;
  const amtTitleColor = isReversed ? PDF_COLORS.red : primaryText;

  doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, amtBoxH, 6).fillAndStroke(amtFill, amtStroke);
  doc.rect(MARGIN_X, y, 4, amtBoxH).fill(amtBar);
  doc
    .font('BodyBold')
    .fontSize(7.8)
    .fillColor(amtTitleColor)
    .text(
      isReversed ? 'ORIGINAL AMOUNT RECEIVED (REVERSED)' : 'AMOUNT RECEIVED',
      MARGIN_X + 14,
      y + 9
    );
  doc
    .font('BodyBold')
    .fontSize(17)
    .fillColor(isReversed ? PDF_COLORS.red : accentColor)
    .text(formatMoney(payment.amountPaise), MARGIN_X + 14, y + 20, {
      width: CONTENT_WIDTH - 28,
    });
  doc
    .font('Body')
    .fontSize(8.5)
    .fillColor(PDF_COLORS.slateText)
    .text(`Amount in Words: ${amountWords}`, MARGIN_X + 14, y + 43, {
      width: CONTENT_WIDTH - 28,
    });

  y += amtBoxH + 14;

  // SECTION 1: Original Posting Allocation & Advance Breakdown (Snapshot)
  ensureSpace(88);
  doc
    .font('BodyBold')
    .fontSize(9)
    .fillColor(accentColor)
    .text('ORIGINAL POSTING BREAKDOWN (IMMUTABLE SNAPSHOT)', MARGIN_X, y);
  y += 14;

  if (!hasReceiptSnapshot || !receiptSnapshot) {
    const notice =
      'Original posting-time allocation breakdown and advance portion are unavailable for this legacy payment record.';
    const nh =
      doc.font('Body').fontSize(8.2).heightOfString(notice, { width: CONTENT_WIDTH - 20 }) +
      14;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, nh, 5)
      .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(notice, MARGIN_X + 10, y + 7, { width: CONTENT_WIDTH - 20 });
    y += nh + 14;
  } else {
    // Summary metadata line for posting-time state
    const strategyText = receiptSnapshot.allocationStrategy.replace(/_/g, ' ');
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(
        `Allocation Strategy: ${strategyText}  ·  Net Balance Before: ${formatNetBalanceLabel(
          receiptSnapshot.originalCustomerNetBalanceBeforePaise,
          currencyGlyph
        )}  ·  After This Payment: ${formatNetBalanceLabel(
          receiptSnapshot.originalCustomerNetBalanceAfterPaise,
          currencyGlyph
        )}`,
        MARGIN_X,
        y,
        { width: CONTENT_WIDTH }
      );
    y = doc.y + 6;

    const origCols = { idx: 28, type: 120, label: 257, amt: CONTENT_WIDTH - 405 };
    const origX = {
      idx: MARGIN_X,
      type: MARGIN_X + origCols.idx,
      label: MARGIN_X + origCols.idx + origCols.type,
      amt: MARGIN_X + origCols.idx + origCols.type + origCols.label,
    };

    const drawOrigHeader = () => {
      doc.rect(MARGIN_X, y, CONTENT_WIDTH, 22).fill(primaryColor);
      doc.font('BodyBold').fontSize(8.2).fillColor(branding.primaryOnColor);
      doc.text('#', origX.idx + 6, y + 6, { width: origCols.idx - 8 });
      doc.text('Target Type', origX.type + 4, y + 6, { width: origCols.type - 8 });
      doc.text('Original Allocation Target', origX.label + 4, y + 6, {
        width: origCols.label - 8,
      });
      doc.text('Amount at Posting', origX.amt, y + 6, {
        width: origCols.amt - 8,
        align: 'right',
      });
      y += 22;
    };

    drawOrigHeader();

    if (receiptSnapshot.originalAllocations.length === 0) {
      doc
        .rect(MARGIN_X, y, CONTENT_WIDTH, 24)
        .fillAndStroke(PDF_COLORS.white, PDF_COLORS.borderLight);
      doc
        .font('Body')
        .fontSize(8.2)
        .fillColor(PDF_COLORS.slateMuted)
        .text(
          'No open bills or dues at posting — 100% of this payment was recorded as unapplied advance credit.',
          MARGIN_X + 10,
          y + 7,
          { width: CONTENT_WIDTH - 20 }
        );
      y += 24;
    } else {
      receiptSnapshot.originalAllocations.forEach((al, idx) => {
        const inv =
          al.targetType === ALLOCATION_TARGET_TYPES.INVOICE
            ? invoiceMap.get(String(al.targetId))
            : null;
        const targetDisplay =
          inv?.invoiceNumber && !al.label.includes(inv.invoiceNumber)
            ? `${inv.invoiceNumber} · ${al.label}`
            : al.label || String(al.targetId);
        const h =
          doc.font('Body').fontSize(8.2).heightOfString(targetDisplay, {
            width: origCols.label - 10,
          }) + 10;
        const rowH = Math.max(22, h);
        if (y + rowH > PAGE_CONTENT_BOTTOM) {
          doc.addPage();
          y = drawContinuationHeader();
          drawOrigHeader();
        }
        const bg = idx % 2 === 1 ? PDF_COLORS.stripe : PDF_COLORS.white;
        doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH).fill(bg);
        doc
          .moveTo(MARGIN_X, y + rowH)
          .lineTo(MARGIN_X + CONTENT_WIDTH, y + rowH)
          .lineWidth(0.5)
          .strokeColor(PDF_COLORS.borderLight)
          .stroke();

        doc
          .font('Body')
          .fontSize(8.2)
          .fillColor(PDF_COLORS.slateMuted)
          .text(String(idx + 1), origX.idx + 6, y + 6, { width: origCols.idx - 8 });
        doc
          .font('Body')
          .fontSize(8.2)
          .fillColor(PDF_COLORS.slateText)
          .text(formatAllocationTargetTypeLabel(al.targetType), origX.type + 4, y + 6, {
            width: origCols.type - 8,
          });
        doc
          .font('BodyBold')
          .fontSize(8.2)
          .fillColor(PDF_COLORS.slateDark)
          .text(targetDisplay, origX.label + 4, y + 6, {
            width: origCols.label - 10,
          });
        doc
          .font('BodyBold')
          .fontSize(8.2)
          .fillColor(PDF_COLORS.slateDark)
          .text(formatMoney(al.allocatedAmountPaise), origX.amt, y + 6, {
            width: origCols.amt - 8,
            align: 'right',
          });
        y += rowH;
      });
    }

    // Snapshot totals strip
    ensureSpace(34);
    doc
      .rect(MARGIN_X, y, CONTENT_WIDTH, 24)
      .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.border);
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(accentColor)
      .text(
        `Original Allocated at Posting: ${formatMoney(
          receiptSnapshot.originalAllocatedAmountPaise
        )}    ·    Advance Portion at Posting: ${formatMoney(
          receiptSnapshot.originalUnappliedAdvancePaise
        )}`,
        MARGIN_X + 10,
        y + 7,
        { width: CONTENT_WIDTH - 20, align: 'right' }
      );
    y += 36;
  }

  // SECTION 2: Current Live Allocations & Account Status
  ensureSpace(96);
  doc
    .font('BodyBold')
    .fontSize(9)
    .fillColor(accentColor)
    .text('CURRENT LIVE STATUS & ALLOCATIONS', MARGIN_X, y);
  y += 14;

  const liveStatsH = 38;
  const statW = CONTENT_WIDTH / 4;
  doc
    .roundedRect(MARGIN_X, y, CONTENT_WIDTH, liveStatsH, 5)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);

  const statItems: Array<[string, string, string]> = [
    ['Active Allocated Now', formatMoney(liveAllocatedPaise), PDF_COLORS.emerald],
    ['Refunded From Receipt', formatMoney(liveRefundedPaise), PDF_COLORS.amber],
    ['Current Unapplied Credit', formatMoney(liveUnappliedPaise), primaryText],
    [
      'Customer Net Balance',
      formatNetBalanceLabel(customerAccount.netBalancePaise, currencyGlyph),
      accentColor,
    ],
  ];

  statItems.forEach(([lbl, val, col], idx) => {
    const sx = MARGIN_X + idx * statW;
    if (idx > 0) {
      doc
        .moveTo(sx, y + 6)
        .lineTo(sx, y + liveStatsH - 6)
        .lineWidth(0.5)
        .strokeColor(PDF_COLORS.borderLight)
        .stroke();
    }
    doc
      .font('Body')
      .fontSize(7.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(lbl, sx + 8, y + 7, { width: statW - 16 });
    doc
      .font('BodyBold')
      .fontSize(8.6)
      .fillColor(col)
      .text(val, sx + 8, y + 19, { width: statW - 16 });
  });
  y += liveStatsH + 10;

  if (allocations.length > 0) {
    const liveCols = { date: 76, target: 235, status: 112, amt: CONTENT_WIDTH - 423 };
    const liveX = {
      date: MARGIN_X,
      target: MARGIN_X + liveCols.date,
      status: MARGIN_X + liveCols.date + liveCols.target,
      amt: MARGIN_X + liveCols.date + liveCols.target + liveCols.status,
    };

    const drawLiveHeader = () => {
      doc
        .rect(MARGIN_X, y, CONTENT_WIDTH, 20)
        .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.border);
      doc.font('BodyBold').fontSize(7.8).fillColor(accentColor);
      doc.text('Allocation Date', liveX.date + 6, y + 6, { width: liveCols.date - 8 });
      doc.text('Live Allocation Target', liveX.target + 4, y + 6, {
        width: liveCols.target - 8,
      });
      doc.text('Live Status', liveX.status + 4, y + 6, { width: liveCols.status - 8 });
      doc.text('Amount', liveX.amt, y + 6, { width: liveCols.amt - 8, align: 'right' });
      y += 20;
    };

    ensureSpace(44);
    drawLiveHeader();

    allocations.forEach((al, idx) => {
      const inv =
        al.targetType === ALLOCATION_TARGET_TYPES.INVOICE
          ? invoiceMap.get(String(al.targetId))
          : null;
      const targetStr = inv
        ? `${inv.invoiceNumber ?? String(al.targetId)} (${inv.billingMonth})`
        : formatAllocationTargetTypeLabel(al.targetType);
      const statusStr =
        al.allocationStatus === ALLOCATION_STATUS.ACTIVE
          ? 'ACTIVE'
          : `REVERSED${al.reversalReason ? ` (${al.reversalReason})` : ''}`;

      const hTarget = doc
        .font('Body')
        .fontSize(8)
        .heightOfString(targetStr, { width: liveCols.target - 10 });
      const hStat = doc
        .font('Body')
        .fontSize(7.8)
        .heightOfString(statusStr, { width: liveCols.status - 8 });
      const rowH = Math.max(21, hTarget + 8, hStat + 8);

      if (y + rowH > PAGE_CONTENT_BOTTOM) {
        doc.addPage();
        y = drawContinuationHeader();
        drawLiveHeader();
      }

      const bg = idx % 2 === 1 ? PDF_COLORS.stripe : PDF_COLORS.white;
      doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH).fill(bg);
      doc
        .moveTo(MARGIN_X, y + rowH)
        .lineTo(MARGIN_X + CONTENT_WIDTH, y + rowH)
        .lineWidth(0.5)
        .strokeColor(PDF_COLORS.borderLight)
        .stroke();

      doc
        .font('Body')
        .fontSize(8)
        .fillColor(PDF_COLORS.slateText)
        .text(formatBusinessDateDisplay(al.allocationDate), liveX.date + 6, y + 6, {
          width: liveCols.date - 8,
        });
      doc
        .font('BodyBold')
        .fontSize(8)
        .fillColor(PDF_COLORS.slateDark)
        .text(targetStr, liveX.target + 4, y + 6, { width: liveCols.target - 10 });
      doc
        .font('BodyBold')
        .fontSize(7.8)
        .fillColor(
          al.allocationStatus === ALLOCATION_STATUS.ACTIVE
            ? PDF_COLORS.emerald
            : PDF_COLORS.slateMuted
        )
        .text(statusStr, liveX.status + 4, y + 6, { width: liveCols.status - 8 });
      doc
        .font('BodyBold')
        .fontSize(8)
        .fillColor(PDF_COLORS.slateDark)
        .text(formatMoney(al.allocatedAmountPaise), liveX.amt, y + 6, {
          width: liveCols.amt - 8,
          align: 'right',
        });
      y += rowH;
    });
    y += 10;
  }

  if (linkedRefunds.length > 0) {
    ensureSpace(36);
    const refLines = linkedRefunds
      .map(
        (rf) =>
          `${rf.refundNumber} (${formatBusinessDateDisplay(rf.refundDate)}, ${formatPaymentMethodPdfLabel(
            rf.refundMethod
          )}: ${formatMoney(rf.amountPaise)})`
      )
      .join('  ·  ');
    const refBoxText = `Linked Refunds Against Customer Advance: ${refLines}`;
    const refH =
      doc.font('Body').fontSize(8).heightOfString(refBoxText, {
        width: CONTENT_WIDTH - 20,
      }) + 12;
    ensureSpace(refH + 8);
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, refH, 5)
      .fillAndStroke(PDF_COLORS.amberTint, PDF_COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.amber)
      .text(refBoxText, MARGIN_X + 10, y + 6, { width: CONTENT_WIDTH - 20 });
    y += refH + 10;
  }

  // Terms, Footer Note & Customer Thank-You
  let footerBlockEst = 34;
  if (shopInfo.termsAndConditions) {
    footerBlockEst +=
      doc.font('Body').fontSize(7.8).heightOfString(shopInfo.termsAndConditions, {
        width: CONTENT_WIDTH,
      }) + 22;
  }
  if (shopInfo.invoiceFooterNote) {
    footerBlockEst +=
      doc.font('Body').fontSize(8).heightOfString(shopInfo.invoiceFooterNote, {
        width: CONTENT_WIDTH,
      }) + 12;
  }
  ensureSpace(footerBlockEst);

  if (shopInfo.termsAndConditions) {
    doc
      .font('BodyBold')
      .fontSize(8)
      .fillColor(primaryText)
      .text('TERMS & CONDITIONS', MARGIN_X, y, { width: CONTENT_WIDTH });
    y = doc.y + 2;
    doc
      .font('Body')
      .fontSize(7.8)
      .fillColor(PDF_COLORS.slateText)
      .text(shopInfo.termsAndConditions, MARGIN_X, y, { width: CONTENT_WIDTH });
    y = doc.y + 8;
  }

  doc
    .font('BodyBold')
    .fontSize(8.5)
    .fillColor(primaryText)
    .text(`Thank you for choosing ${shopInfo.displayName}!`, MARGIN_X, y + 2, {
      width: CONTENT_WIDTH,
    });
  y = doc.y + 2;
  if (shopInfo.invoiceFooterNote) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(shopInfo.invoiceFooterNote, MARGIN_X, y, { width: CONTENT_WIDTH });
  }

  const pageCount = finalizePdfPagesFooter(doc, {
    showPoweredByDailyDoodh: shopInfo.showPoweredByDailyDoodh,
    useUpdatedPlatformBranding: shopInfo.useUpdatedPlatformBranding,
    watermarkText: isReversed ? 'REVERSED' : null,
    watermarkColor: PDF_COLORS.red,
  });

  doc.end();
  const buffer = await pdfBufferPromise;
  const filename = sanitizePdfFilename(
    `DailyDoodh-${payment.paymentNumber}-${payment.paymentDate}.pdf`,
    'payment-receipt'
  );

  return {
    buffer,
    filename,
    pageCount,
    isLegacyReconstructed,
  };
}

export async function generateRefundReceiptPdfBuffer(
  shopId: Types.ObjectId | string,
  refundId: string
): Promise<GeneratedReceiptPdfResult> {
  // Strictly READ-ONLY: zero mutations to MongoDB collections, never creates refunds or numbers
  const refund = await CustomerRefundModel.findOne({
    _id: refundId,
    shopId,
  }).lean();
  if (!refund) {
    throw new AppError(404, 'REFUND_NOT_FOUND', 'Customer refund record not found.');
  }

  const [branding, customerRes] = await Promise.all([
    resolveShopBrandingForPdf(
      shopId,
      (refund.shopSnapshot ?? null) as Record<string, unknown> | null
    ),
    resolveCustomerInfoForPdf(
      shopId,
      refund.customerId,
      (refund.customerSnapshot ?? null) as Record<string, unknown> | null
    ),
  ]);

  const logoBuffer = await loadTenantLogoBuffer(shopId, branding.shopInfo);

  const receiptSnapshot = (refund.receiptSnapshot ?? null) as
    | IRefundReceiptSnapshot
    | null;
  const hasReceiptSnapshot = Boolean(
    receiptSnapshot && typeof receiptSnapshot.snapshotVersion === 'number'
  );

  // Build authoritative source credit rows (prefer snapshot, enrich missing references read-only)
  const rawAllocRows =
    receiptSnapshot?.sourceCredits && receiptSnapshot.sourceCredits.length > 0
      ? receiptSnapshot.sourceCredits.map((sc) => ({
          sourceCreditType: sc.sourceCreditType,
          sourceCreditId: String(sc.sourceCreditId),
          sourceLabel: sc.sourceLabel,
          sourceBusinessDate: sc.sourceBusinessDate ?? null,
          refundedAmountPaise: sc.refundedAmountPaise,
        }))
      : getRefundSourceAllocations(refund).map((sa) => ({
          sourceCreditType: sa.sourceCreditType,
          sourceCreditId: sa.sourceCreditId,
          sourceLabel: '',
          sourceBusinessDate: null as string | null,
          refundedAmountPaise: sa.amountPaise,
        }));

  const paymentSourceIds = Array.from(
    new Set(
      rawAllocRows
        .filter((r) => r.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT)
        .map((r) => r.sourceCreditId)
    )
  );
  const adjustmentSourceIds = Array.from(
    new Set(
      rawAllocRows
        .filter(
          (r) =>
            r.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT
        )
        .map((r) => r.sourceCreditId)
    )
  );

  const [sourcePayments, sourceAdjustments] = await Promise.all([
    paymentSourceIds.length > 0
      ? CustomerPaymentModel.find({
          _id: { $in: paymentSourceIds },
          shopId,
        })
          .select('_id paymentNumber paymentDate')
          .lean()
      : Promise.resolve([]),
    adjustmentSourceIds.length > 0
      ? FinancialAdjustmentModel.find({
          _id: { $in: adjustmentSourceIds },
          shopId,
        })
          .select('_id adjustmentNumber adjustmentKind effectiveDate')
          .lean()
      : Promise.resolve([]),
  ]);

  const paySrcMap = new Map(sourcePayments.map((p) => [String(p._id), p] as const));
  const adjSrcMap = new Map(sourceAdjustments.map((a) => [String(a._id), a] as const));

  const resolvedSourceCredits = rawAllocRows.map((row) => {
    if (row.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.PAYMENT) {
      const sp = paySrcMap.get(row.sourceCreditId);
      return {
        sourceCreditType: row.sourceCreditType,
        sourceCreditId: row.sourceCreditId,
        sourceLabel:
          row.sourceLabel ||
          sp?.paymentNumber ||
          `Payment (${row.sourceCreditId.slice(-6)})`,
        sourceBusinessDate: row.sourceBusinessDate ?? sp?.paymentDate ?? null,
        refundedAmountPaise: row.refundedAmountPaise,
      };
    }
    if (row.sourceCreditType === ALLOCATION_CREDIT_SOURCE_TYPES.CREDIT_ADJUSTMENT) {
      const sa = adjSrcMap.get(row.sourceCreditId);
      return {
        sourceCreditType: row.sourceCreditType,
        sourceCreditId: row.sourceCreditId,
        sourceLabel:
          row.sourceLabel ||
          (sa ? `${sa.adjustmentNumber} (${sa.adjustmentKind})` : null) ||
          `Credit Adjustment (${row.sourceCreditId.slice(-6)})`,
        sourceBusinessDate: row.sourceBusinessDate ?? sa?.effectiveDate ?? null,
        refundedAmountPaise: row.refundedAmountPaise,
      };
    }
    return {
      sourceCreditType: row.sourceCreditType,
      sourceCreditId: row.sourceCreditId,
      sourceLabel: row.sourceLabel || 'Opening Advance Credit',
      sourceBusinessDate: row.sourceBusinessDate ?? null,
      refundedAmountPaise: row.refundedAmountPaise,
    };
  });

  const isLegacyReconstructed = Boolean(
    branding.isShopLegacyReconstructed ||
      customerRes.isCustomerLegacyReconstructed ||
      !hasReceiptSnapshot
  );

  const fontPaths = resolveFontPaths();
  const hasNotoFont = Boolean(fontPaths.regular && fontPaths.bold);
  const currencyGlyph = hasNotoFont ? '₹' : 'Rs. ';

  const { shopInfo, primaryColor, accentColor, primaryText, primaryTint, primaryBorder } =
    branding;
  const { customerInfo } = customerRes;

  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: MARGIN_TOP,
      bottom: 20,
      left: MARGIN_X,
      right: MARGIN_X,
    },
    bufferPages: true,
    info: {
      Title: `${shopInfo.displayName} Refund Receipt ${refund.refundNumber}`,
      Author: shopInfo.displayName,
      Subject: `Customer Advance Refund Receipt - ${refund.refundNumber}`,
      Creator: shopInfo.showPoweredByDailyDoodh ? 'DailyDoodh' : shopInfo.displayName,
    },
  });

  if (fontPaths.regular && fontPaths.bold) {
    doc.registerFont('Body', fontPaths.regular);
    doc.registerFont('BodyBold', fontPaths.bold);
  } else {
    doc.registerFont('Body', 'Helvetica');
    doc.registerFont('BodyBold', 'Helvetica-Bold');
  }

  const chunks: Buffer[] = [];
  const pdfBufferPromise = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const formatMoney = (paise: number) => formatIndianInrFromPaise(paise, currencyGlyph);

  const drawContinuationHeader = () => {
    doc.rect(0, 0, PAGE_WIDTH, 5).fill(primaryColor);
    doc
      .font('BodyBold')
      .fontSize(9.5)
      .fillColor(accentColor)
      .text(shopInfo.displayName, MARGIN_X, 20, { width: 250 });
    doc
      .font('Body')
      .fontSize(8.5)
      .fillColor(PDF_COLORS.slateMuted)
      .text(
        `Refund: ${refund.refundNumber}  ·  ${customerInfo.fullName} (${customerInfo.customerCode})`,
        MARGIN_X,
        21,
        { width: CONTENT_WIDTH, align: 'right' }
      );
    doc
      .moveTo(MARGIN_X, 38)
      .lineTo(MARGIN_X + CONTENT_WIDTH, 38)
      .lineWidth(0.75)
      .strokeColor(PDF_COLORS.borderLight)
      .stroke();
    return 48;
  };

  let y = drawShopHeaderBlock(doc, {
    branding,
    logoBuffer,
    documentHeading: 'REFUND RECEIPT',
    documentNumber: refund.refundNumber,
    dateLabel: `Refund Date: ${formatBusinessDateDisplay(refund.refundDate)}`,
    statusLabel: refund.refundStatus || REFUND_STATUS.POSTED,
    statusColor: PDF_COLORS.amber,
  });

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > PAGE_CONTENT_BOTTOM) {
      doc.addPage();
      y = drawContinuationHeader();
    }
  };

  if (isLegacyReconstructed) {
    const legacyText = hasReceiptSnapshot
      ? 'Legacy Branding Notice: Missing historical shop or customer snapshot details were read from current records without modifying financial values.'
      : 'Legacy Refund Record: Advance balance before/after snapshot was not stored on this historical refund record. Source credit references were resolved from persisted ledger/source links.';
    const legH =
      doc.font('Body').fontSize(8).heightOfString(legacyText, {
        width: CONTENT_WIDTH - 20,
      }) + 10;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, legH, 5)
      .fillAndStroke(PDF_COLORS.amberTint, PDF_COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.amber)
      .text(legacyText, MARGIN_X + 10, y + 5, { width: CONTENT_WIDTH - 20 });
    y += legH + 8;
  }

  // Two-column details cards: REFUNDED TO + REFUND DETAILS
  const cardGap = 14;
  const colW = (CONTENT_WIDTH - cardGap) / 2;

  const maskedRef = maskTransactionReference(refund.referenceNumber) ?? 'Not provided';
  const methodLabel = formatPaymentMethodPdfLabel(refund.refundMethod);

  const custCardTextH = shopInfo.showCustomerMobileAndAddress
    ? 40 +
      doc
        .font('Body')
        .fontSize(8.2)
        .heightOfString(customerInfo.fullAddressDisplay, { width: colW - 20 }) +
      14
    : 56;

  const refundMetaRows: Array<[string, string]> = [
    ['Refund Method:', methodLabel],
    ['Transaction Ref:', maskedRef],
    ['Reason:', String(refund.reason)],
  ];

  let rightMetaHeight = 24;
  for (const [, val] of refundMetaRows) {
    const h = doc.font('BodyBold').fontSize(8.2).heightOfString(val, {
      width: colW - 108,
    });
    rightMetaHeight += Math.max(13, h + 3);
  }
  rightMetaHeight += 8;

  const cardH = Math.max(custCardTextH, rightMetaHeight, 80);

  // Left card: Refunded To
  doc
    .roundedRect(MARGIN_X, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('REFUNDED TO', MARGIN_X + 10, y + 8);
  doc
    .font('BodyBold')
    .fontSize(10.5)
    .fillColor(accentColor)
    .text(customerInfo.fullName, MARGIN_X + 10, y + 20, { width: colW - 20 });

  if (shopInfo.showCustomerMobileAndAddress) {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(
        `Code: ${customerInfo.customerCode}  ·  Mob: ${formatMobileDisplay(customerInfo.mobile)}`,
        MARGIN_X + 10,
        doc.y + 1,
        { width: colW - 20 }
      )
      .text(customerInfo.fullAddressDisplay, MARGIN_X + 10, doc.y + 2, {
        width: colW - 20,
      });
  } else {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(`Customer Code: ${customerInfo.customerCode}`, MARGIN_X + 10, doc.y + 2, {
        width: colW - 20,
      });
  }

  // Right card: Refund Details
  const rightCardX = MARGIN_X + colW + cardGap;
  doc
    .roundedRect(rightCardX, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('REFUND DETAILS', rightCardX + 10, y + 8);

  let ry = y + 22;
  for (const [lbl, val] of refundMetaRows) {
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(lbl, rightCardX + 10, ry, { width: 88 });
    const valH = doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(accentColor)
      .heightOfString(val, { width: colW - 108 });
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(accentColor)
      .text(val, rightCardX + 98, ry, { width: colW - 108, align: 'right' });
    ry += Math.max(13, valH + 3);
  }

  y += cardH + 12;

  // Amount Refunded Hero Box (INR + Indian words)
  const amountWords = formatPaiseInWordsIndian(refund.amountPaise);
  const wordsH = doc.font('Body').fontSize(8.5).heightOfString(`In Words: ${amountWords}`, {
    width: CONTENT_WIDTH - 32,
  });
  const amtBoxH = 44 + wordsH + 8;

  doc
    .roundedRect(MARGIN_X, y, CONTENT_WIDTH, amtBoxH, 6)
    .fillAndStroke(primaryTint, primaryBorder);
  doc.rect(MARGIN_X, y, 4, amtBoxH).fill(primaryColor);
  doc
    .font('BodyBold')
    .fontSize(7.8)
    .fillColor(primaryText)
    .text('REFUND AMOUNT', MARGIN_X + 14, y + 9);
  doc
    .font('BodyBold')
    .fontSize(17)
    .fillColor(accentColor)
    .text(formatMoney(refund.amountPaise), MARGIN_X + 14, y + 20, {
      width: CONTENT_WIDTH - 28,
    });
  doc
    .font('Body')
    .fontSize(8.5)
    .fillColor(PDF_COLORS.slateText)
    .text(`Amount in Words: ${amountWords}`, MARGIN_X + 14, y + 43, {
      width: CONTENT_WIDTH - 28,
    });

  y += amtBoxH + 14;

  // SECTION: Source Credit Breakdown
  ensureSpace(88);
  doc
    .font('BodyBold')
    .fontSize(9)
    .fillColor(accentColor)
    .text('ORIGINAL PAYMENT / CREDIT SOURCE REFERENCES', MARGIN_X, y);
  y += 14;

  const srcCols = {
    idx: 26,
    type: 112,
    label: 185,
    date: 86,
    amt: CONTENT_WIDTH - (26 + 112 + 185 + 86),
  };
  const srcX = {
    idx: MARGIN_X,
    type: MARGIN_X + srcCols.idx,
    label: MARGIN_X + srcCols.idx + srcCols.type,
    date: MARGIN_X + srcCols.idx + srcCols.type + srcCols.label,
    amt: MARGIN_X + srcCols.idx + srcCols.type + srcCols.label + srcCols.date,
  };

  const drawSrcHeader = () => {
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, 22).fill(primaryColor);
    doc.font('BodyBold').fontSize(8.2).fillColor(branding.primaryOnColor);
    doc.text('#', srcX.idx + 6, y + 6, { width: srcCols.idx - 8 });
    doc.text('Credit Type', srcX.type + 4, y + 6, { width: srcCols.type - 8 });
    doc.text('Source Receipt / Ref', srcX.label + 4, y + 6, {
      width: srcCols.label - 8,
    });
    doc.text('Credit Date', srcX.date + 4, y + 6, { width: srcCols.date - 8 });
    doc.text('Refunded Amount', srcX.amt, y + 6, {
      width: srcCols.amt - 8,
      align: 'right',
    });
    y += 22;
  };

  drawSrcHeader();

  resolvedSourceCredits.forEach((sc, idx) => {
    const hLabel =
      doc.font('BodyBold').fontSize(8.2).heightOfString(sc.sourceLabel, {
        width: srcCols.label - 10,
      }) + 10;
    const rowH = Math.max(22, hLabel);

    if (y + rowH > PAGE_CONTENT_BOTTOM) {
      doc.addPage();
      y = drawContinuationHeader();
      drawSrcHeader();
    }

    const bg = idx % 2 === 1 ? PDF_COLORS.stripe : PDF_COLORS.white;
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH).fill(bg);
    doc
      .moveTo(MARGIN_X, y + rowH)
      .lineTo(MARGIN_X + CONTENT_WIDTH, y + rowH)
      .lineWidth(0.5)
      .strokeColor(PDF_COLORS.borderLight)
      .stroke();

    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(String(idx + 1), srcX.idx + 6, y + 6, { width: srcCols.idx - 8 });
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(formatCreditSourceTypeLabel(sc.sourceCreditType), srcX.type + 4, y + 6, {
        width: srcCols.type - 8,
      });
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateDark)
      .text(sc.sourceLabel, srcX.label + 4, y + 6, { width: srcCols.label - 10 });
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateText)
      .text(
        sc.sourceBusinessDate
          ? formatBusinessDateDisplay(sc.sourceBusinessDate)
          : 'Unavailable',
        srcX.date + 4,
        y + 6,
        { width: srcCols.date - 8 }
      );
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateDark)
      .text(formatMoney(sc.refundedAmountPaise), srcX.amt, y + 6, {
        width: srcCols.amt - 8,
        align: 'right',
      });

    y += rowH;
  });

  doc
    .rect(MARGIN_X, y, CONTENT_WIDTH, 24)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.border);
  doc
    .font('BodyBold')
    .fontSize(8.4)
    .fillColor(accentColor)
    .text(
      `Total Refunded Across ${resolvedSourceCredits.length} Source(s): ${formatMoney(
        refund.amountPaise
      )}`,
      MARGIN_X + 10,
      y + 7,
      { width: CONTENT_WIDTH - 20, align: 'right' }
    );
  y += 36;

  // Advance Balance Snapshot Summary
  ensureSpace(64);
  if (hasReceiptSnapshot && receiptSnapshot) {
    const snapH = 38;
    const halfW = CONTENT_WIDTH / 2;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, snapH, 5)
      .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
    doc
      .moveTo(MARGIN_X + halfW, y + 6)
      .lineTo(MARGIN_X + halfW, y + snapH - 6)
      .lineWidth(0.5)
      .strokeColor(PDF_COLORS.borderLight)
      .stroke();

    doc
      .font('Body')
      .fontSize(7.5)
      .fillColor(PDF_COLORS.slateMuted)
      .text('Unapplied Advance Before Refund', MARGIN_X + 10, y + 7, {
        width: halfW - 20,
      });
    doc
      .font('BodyBold')
      .fontSize(8.8)
      .fillColor(accentColor)
      .text(
        formatMoney(receiptSnapshot.originalUnappliedAdvanceBeforePaise),
        MARGIN_X + 10,
        y + 19,
        { width: halfW - 20 }
      );

    doc
      .font('Body')
      .fontSize(7.5)
      .fillColor(PDF_COLORS.slateMuted)
      .text('Remaining Unapplied Advance After Refund', MARGIN_X + halfW + 10, y + 7, {
        width: halfW - 20,
      });
    doc
      .font('BodyBold')
      .fontSize(8.8)
      .fillColor(primaryText)
      .text(
        formatMoney(receiptSnapshot.remainingUnappliedAdvanceAfterPaise),
        MARGIN_X + halfW + 10,
        y + 19,
        { width: halfW - 20 }
      );
    y += snapH + 12;
  } else {
    const notice =
      'Posting-time unapplied advance before/after balance snapshot is unavailable for this legacy refund record.';
    const nh =
      doc.font('Body').fontSize(8).heightOfString(notice, { width: CONTENT_WIDTH - 20 }) +
      12;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, nh, 5)
      .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(notice, MARGIN_X + 10, y + 6, { width: CONTENT_WIDTH - 20 });
    y += nh + 12;
  }

  // Settlement Disclaimer Notice (never claims external bank settlement unless verified)
  const settlementNote =
    'Settlement Notice: This refund receipt records the advance refund entry posted in the shop ledger. It does not certify external bank, UPI, or cheque clearing settlement unless independently verified with the payment provider.';
  const sNoteH =
    doc.font('Body').fontSize(7.8).heightOfString(settlementNote, {
      width: CONTENT_WIDTH - 20,
    }) + 12;
  ensureSpace(sNoteH + 40);
  doc
    .roundedRect(MARGIN_X, y, CONTENT_WIDTH, sNoteH, 5)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('Body')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.slateMuted)
    .text(settlementNote, MARGIN_X + 10, y + 6, { width: CONTENT_WIDTH - 20 });
  y += sNoteH + 12;

  // Terms, Footer Note & Customer Thank-You
  let footerBlockEst = 34;
  if (shopInfo.termsAndConditions) {
    footerBlockEst +=
      doc.font('Body').fontSize(7.8).heightOfString(shopInfo.termsAndConditions, {
        width: CONTENT_WIDTH,
      }) + 22;
  }
  if (shopInfo.invoiceFooterNote) {
    footerBlockEst +=
      doc.font('Body').fontSize(8).heightOfString(shopInfo.invoiceFooterNote, {
        width: CONTENT_WIDTH,
      }) + 12;
  }
  ensureSpace(footerBlockEst);

  if (shopInfo.termsAndConditions) {
    doc
      .font('BodyBold')
      .fontSize(8)
      .fillColor(primaryText)
      .text('TERMS & CONDITIONS', MARGIN_X, y, { width: CONTENT_WIDTH });
    y = doc.y + 2;
    doc
      .font('Body')
      .fontSize(7.8)
      .fillColor(PDF_COLORS.slateText)
      .text(shopInfo.termsAndConditions, MARGIN_X, y, { width: CONTENT_WIDTH });
    y = doc.y + 8;
  }

  doc
    .font('BodyBold')
    .fontSize(8.5)
    .fillColor(primaryText)
    .text(`Thank you for choosing ${shopInfo.displayName}!`, MARGIN_X, y + 2, {
      width: CONTENT_WIDTH,
    });
  y = doc.y + 2;
  if (shopInfo.invoiceFooterNote) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(shopInfo.invoiceFooterNote, MARGIN_X, y, { width: CONTENT_WIDTH });
  }

  const pageCount = finalizePdfPagesFooter(doc, {
    showPoweredByDailyDoodh: shopInfo.showPoweredByDailyDoodh,
    useUpdatedPlatformBranding: shopInfo.useUpdatedPlatformBranding,
  });

  doc.end();
  const buffer = await pdfBufferPromise;
  const filename = sanitizePdfFilename(
    `DailyDoodh-${refund.refundNumber}-${refund.refundDate}.pdf`,
    'refund-receipt'
  );

  return {
    buffer,
    filename,
    pageCount,
    isLegacyReconstructed,
  };
}
