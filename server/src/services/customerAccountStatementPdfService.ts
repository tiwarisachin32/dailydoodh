import PDFDocument from 'pdfkit';
import type { Types } from 'mongoose';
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
  loadTenantLogoBuffer,
  resolveCustomerInfoForPdf,
  resolveFontPaths,
  resolveShopBrandingForPdf,
  sanitizePdfFilename,
} from '../utils/pdfShared.ts';
import {
  getCustomerAccountStatement,
  type CustomerAccountStatementResult,
  type StatementBalanceLabel,
} from './customerAccountStatementService.ts';

export interface GeneratedStatementPdfResult {
  buffer: Buffer;
  filename: string;
  pageCount: number;
  statement: CustomerAccountStatementResult;
}

function formatLabeledSignedBalance(
  netBalancePaise: number,
  label: StatementBalanceLabel,
  currencyGlyph: string
): string {
  if (label === 'DUE') {
    return `${formatIndianInrFromPaise(Math.abs(netBalancePaise), currencyGlyph)} DUE`;
  }
  if (label === 'ADVANCE') {
    return `${formatIndianInrFromPaise(Math.abs(netBalancePaise), currencyGlyph)} ADVANCE`;
  }
  return `${formatIndianInrFromPaise(0, currencyGlyph)} SETTLED`;
}

function getBalanceToneColor(
  label: StatementBalanceLabel,
  fallbackColor: string
): string {
  if (label === 'DUE') return PDF_COLORS.red;
  if (label === 'ADVANCE') return PDF_COLORS.emerald;
  return fallbackColor;
}

function formatNetAdjustmentSummary(
  netPaise: number,
  currencyGlyph: string
): string {
  if (netPaise === 0) return formatIndianInrFromPaise(0, currencyGlyph);
  const abs = formatIndianInrFromPaise(Math.abs(netPaise), currencyGlyph);
  return netPaise > 0 ? `+${abs} Dr` : `-${abs} Cr`;
}

export async function generateCustomerAccountStatementPdfBuffer(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  fromDate?: string;
  toDate?: string;
}): Promise<GeneratedStatementPdfResult> {
  // Strictly READ-ONLY: zero mutations to MongoDB collections and generates no new document numbers
  const statement = await getCustomerAccountStatement({
    shopId: params.shopId,
    customerId: params.customerId,
    fromDate: params.fromDate,
    toDate: params.toDate,
  });

  const { customer, period, summary, transactions, generatedAt } = statement;

  const [branding, customerRes] = await Promise.all([
    resolveShopBrandingForPdf(params.shopId, {
      platformBrandingVersion: 2,
    }),
    resolveCustomerInfoForPdf(params.shopId, customer._id, {
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      mobile: customer.mobile,
      whatsappNumber: customer.whatsappNumber,
      addressLine1: customer.addressLine1,
      locality: customer.locality,
      city: customer.city,
      state: customer.state,
      postalCode: customer.postalCode,
    }),
  ]);

  const logoBuffer = await loadTenantLogoBuffer(
    params.shopId,
    branding.shopInfo
  );

  const fontPaths = resolveFontPaths();
  const hasNotoFont = Boolean(fontPaths.regular && fontPaths.bold);
  const currencyGlyph = hasNotoFont ? '₹' : 'Rs. ';

  const {
    shopInfo,
    primaryColor,
    accentColor,
    primaryOnColor,
    primaryText,
    primaryTint,
    primaryBorder,
  } = branding;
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
      Title: `${shopInfo.displayName} Account Statement - ${customerInfo.customerCode}`,
      Author: shopInfo.displayName,
      Subject: `Customer Account Statement (${period.fromDate} to ${period.toDate})`,
      Creator: shopInfo.showPoweredByDailyDoodh
        ? 'DailyDoodh'
        : shopInfo.displayName,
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

  const formatMoney = (paise: number) =>
    formatIndianInrFromPaise(paise, currencyGlyph);

  const periodRangeDisplay = `${formatBusinessDateDisplay(
    period.fromDate
  )} – ${formatBusinessDateDisplay(period.toDate)}`;
  const generatedIstDisplay = formatIstTimestampDisplay(generatedAt);

  const drawContinuationHeader = () => {
    doc.rect(0, 0, PAGE_WIDTH, 5).fill(primaryColor);
    doc
      .font('BodyBold')
      .fontSize(9.5)
      .fillColor(accentColor)
      .text(shopInfo.displayName, MARGIN_X, 20, { width: 230 });
    doc
      .font('Body')
      .fontSize(8.2)
      .fillColor(PDF_COLORS.slateMuted)
      .text(
        `Account Statement: ${customerInfo.fullName} (${customerInfo.customerCode})  ·  ${periodRangeDisplay}`,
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
    documentHeading: 'ACCOUNT STATEMENT',
    documentNumber: customerInfo.customerCode,
    dateLabel: `Period: ${periodRangeDisplay}`,
    metaExtraLine: `Generated on demand · ${generatedIstDisplay}`,
    statusLabel: `${summary.closingBalanceAtEndDateLabel} (${formatLabeledSignedBalance(
      summary.closingBalanceAtEndDatePaise,
      summary.closingBalanceAtEndDateLabel,
      currencyGlyph
    )})`,
    statusColor: getBalanceToneColor(
      summary.closingBalanceAtEndDateLabel,
      primaryText
    ),
  });

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > PAGE_CONTENT_BOTTOM) {
      doc.addPage();
      y = drawContinuationHeader();
    }
  };

  if (statement.unmigratedOpeningBalance.present) {
    const noticeText = `Note: Customer profile also holds an unmigrated opening ${statement.unmigratedOpeningBalance.type} balance of ${formatMoney(
      statement.unmigratedOpeningBalance.amountPaise
    )} not yet imported into the ledger.`;
    const nh =
      doc.font('Body').fontSize(8).heightOfString(noticeText, {
        width: CONTENT_WIDTH - 20,
      }) + 10;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, nh, 5)
      .fillAndStroke(PDF_COLORS.amberTint, PDF_COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.amber)
      .text(noticeText, MARGIN_X + 10, y + 5, { width: CONTENT_WIDTH - 20 });
    y += nh + 8;
  }

  // Two-column top info cards: CUSTOMER ACCOUNT + STATEMENT SUMMARY
  const cardGap = 14;
  const colW = (CONTENT_WIDTH - cardGap) / 2;

  const custCardTextH = shopInfo.showCustomerMobileAndAddress
    ? 44 +
      doc
        .font('Body')
        .fontSize(8.2)
        .heightOfString(customerInfo.fullAddressDisplay, { width: colW - 20 }) +
      14
    : 58;

  const metaRows: Array<[string, string, string?]> = [
    ['Statement Period:', periodRangeDisplay],
    [
      'Opening Balance:',
      formatLabeledSignedBalance(
        summary.openingBalanceBeforeRangePaise,
        summary.openingBalanceBeforeRangeLabel,
        currencyGlyph
      ),
      getBalanceToneColor(summary.openingBalanceBeforeRangeLabel, accentColor),
    ],
    [
      'Closing Balance:',
      formatLabeledSignedBalance(
        summary.closingBalanceAtEndDatePaise,
        summary.closingBalanceAtEndDateLabel,
        currencyGlyph
      ),
      getBalanceToneColor(summary.closingBalanceAtEndDateLabel, accentColor),
    ],
    ['Entries in Period:', `${summary.transactionsCount} transaction(s)`],
  ];

  if (summary.hasClosingVsCurrentDifference) {
    metaRows.push([
      'Current Live Balance:',
      formatLabeledSignedBalance(
        summary.currentAccountBalancePaise,
        summary.currentAccountBalanceLabel,
        currencyGlyph
      ),
      getBalanceToneColor(summary.currentAccountBalanceLabel, accentColor),
    ]);
  }

  let rightMetaHeight = 24;
  for (const [, val] of metaRows) {
    const h = doc.font('BodyBold').fontSize(8).heightOfString(val, {
      width: colW - 114,
    });
    rightMetaHeight += Math.max(13, h + 3);
  }
  rightMetaHeight += 8;

  const cardH = Math.max(custCardTextH, rightMetaHeight, 84);

  // Left card: Customer Account
  doc
    .roundedRect(MARGIN_X, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('CUSTOMER ACCOUNT', MARGIN_X + 10, y + 8);
  doc
    .font('BodyBold')
    .fontSize(10.5)
    .fillColor(accentColor)
    .text(customerInfo.fullName, MARGIN_X + 10, y + 20, { width: colW - 20 });

  if (shopInfo.showCustomerMobileAndAddress) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateText)
      .text(
        `Code: ${customerInfo.customerCode}  ·  Status: ${customer.status}  ·  Mob: ${formatMobileDisplay(
          customerInfo.mobile
        )}`,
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
      .fontSize(8)
      .fillColor(PDF_COLORS.slateText)
      .text(
        `Customer Code: ${customerInfo.customerCode}  ·  Account Status: ${customer.status}`,
        MARGIN_X + 10,
        doc.y + 2,
        { width: colW - 20 }
      );
  }

  // Right card: Statement Metadata
  const rightCardX = MARGIN_X + colW + cardGap;
  doc
    .roundedRect(rightCardX, y, colW, cardH, 6)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.5)
    .fillColor(primaryText)
    .text('STATEMENT DETAILS (IST · ON DEMAND)', rightCardX + 10, y + 8);

  let ry = y + 22;
  for (const [lbl, val, color] of metaRows) {
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(lbl, rightCardX + 10, ry, { width: 98 });
    const valH = doc.font('BodyBold').fontSize(8).heightOfString(val, {
      width: colW - 118,
    });
    doc
      .font('BodyBold')
      .fontSize(8)
      .fillColor(color ?? accentColor)
      .text(val, rightCardX + 108, ry, { width: colW - 118, align: 'right' });
    ry += Math.max(13, valH + 3);
  }

  y += cardH + 12;

  // Period Financial Summary Strip (5 cells)
  const summaryBoxH = 44;
  ensureSpace(summaryBoxH + 16);
  const cellW = CONTENT_WIDTH / 5;
  doc
    .roundedRect(MARGIN_X, y, CONTENT_WIDTH, summaryBoxH, 6)
    .fillAndStroke(primaryTint, primaryBorder);

  const summaryCells: Array<[string, string, string]> = [
    [
      'Opening Balance',
      formatLabeledSignedBalance(
        summary.openingBalanceBeforeRangePaise,
        summary.openingBalanceBeforeRangeLabel,
        currencyGlyph
      ),
      getBalanceToneColor(summary.openingBalanceBeforeRangeLabel, accentColor),
    ],
    [
      'Invoices (Net)',
      formatMoney(summary.totalBilledPaise),
      PDF_COLORS.slateDark,
    ],
    [
      'Payments (Net)',
      formatMoney(summary.totalPaymentsPaise),
      PDF_COLORS.emerald,
    ],
    [
      'Adj. (Net) / Refunds',
      `${formatNetAdjustmentSummary(
        summary.totalAdjustmentsNetPaise,
        currencyGlyph
      )} / ${formatMoney(summary.totalRefundsPaise)}`,
      PDF_COLORS.slateText,
    ],
    [
      'Closing Balance',
      formatLabeledSignedBalance(
        summary.closingBalanceAtEndDatePaise,
        summary.closingBalanceAtEndDateLabel,
        currencyGlyph
      ),
      getBalanceToneColor(summary.closingBalanceAtEndDateLabel, accentColor),
    ],
  ];

  summaryCells.forEach(([label, value, color], idx) => {
    const cx = MARGIN_X + idx * cellW;
    if (idx > 0) {
      doc
        .moveTo(cx, y + 6)
        .lineTo(cx, y + summaryBoxH - 6)
        .lineWidth(0.5)
        .strokeColor(primaryBorder)
        .stroke();
    }
    doc
      .font('Body')
      .fontSize(7)
      .fillColor(PDF_COLORS.slateMuted)
      .text(label, cx + 6, y + 7, { width: cellW - 12 });
    doc
      .font('BodyBold')
      .fontSize(8.2)
      .fillColor(color)
      .text(value, cx + 6, y + 19, { width: cellW - 12 });
  });

  y += summaryBoxH + 14;

  // Chronological Ledger Statement Table
  doc
    .font('BodyBold')
    .fontSize(9)
    .fillColor(accentColor)
    .text('CHRONOLOGICAL ACCOUNT ACTIVITY', MARGIN_X, y);
  y += 14;

  const cols = {
    date: 66,
    ref: 94,
    desc: 163.28,
    debit: 62,
    credit: 62,
    balance: 68,
  };
  const colX = {
    date: MARGIN_X,
    ref: MARGIN_X + cols.date,
    desc: MARGIN_X + cols.date + cols.ref,
    debit: MARGIN_X + cols.date + cols.ref + cols.desc,
    credit: MARGIN_X + cols.date + cols.ref + cols.desc + cols.debit,
    balance:
      MARGIN_X + cols.date + cols.ref + cols.desc + cols.debit + cols.credit,
  };

  const drawTableHeader = () => {
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, 22).fill(primaryColor);
    doc.font('BodyBold').fontSize(7.8).fillColor(primaryOnColor);
    doc.text('Date', colX.date + 6, y + 7, { width: cols.date - 8 });
    doc.text('Reference', colX.ref + 4, y + 7, { width: cols.ref - 8 });
    doc.text('Description', colX.desc + 4, y + 7, { width: cols.desc - 8 });
    doc.text('Debit', colX.debit, y + 7, {
      width: cols.debit - 6,
      align: 'right',
    });
    doc.text('Credit', colX.credit, y + 7, {
      width: cols.credit - 6,
      align: 'right',
    });
    doc.text('Running Bal.', colX.balance, y + 7, {
      width: cols.balance - 6,
      align: 'right',
    });
    y += 22;
  };

  ensureSpace(48);
  drawTableHeader();

  // Opening Balance Carry-Forward Row
  const openingDesc = `Opening balance brought forward before ${formatBusinessDateDisplay(
    period.fromDate
  )}`;
  const openingDescH = doc
    .font('Body')
    .fontSize(7.8)
    .heightOfString(openingDesc, { width: cols.desc - 8 });
  const openingRowH = Math.max(22, openingDescH + 10);

  doc
    .rect(MARGIN_X, y, CONTENT_WIDTH, openingRowH)
    .fillAndStroke(PDF_COLORS.stripe, PDF_COLORS.borderLight);
  doc
    .font('BodyBold')
    .fontSize(7.6)
    .fillColor(PDF_COLORS.slateText)
    .text(formatBusinessDateDisplay(period.fromDate), colX.date + 6, y + 6, {
      width: cols.date - 8,
    });
  doc
    .font('BodyBold')
    .fontSize(7.6)
    .fillColor(PDF_COLORS.slateMuted)
    .text('OPENING', colX.ref + 4, y + 6, { width: cols.ref - 8 });
  doc
    .font('Body')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.slateDark)
    .text(openingDesc, colX.desc + 4, y + 6, { width: cols.desc - 8 });
  doc
    .font('Body')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.slateMuted)
    .text('—', colX.debit, y + 6, { width: cols.debit - 6, align: 'right' });
  doc
    .font('Body')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.slateMuted)
    .text('—', colX.credit, y + 6, { width: cols.credit - 6, align: 'right' });
  doc
    .font('BodyBold')
    .fontSize(7.6)
    .fillColor(
      getBalanceToneColor(summary.openingBalanceBeforeRangeLabel, accentColor)
    )
    .text(
      formatLabeledSignedBalance(
        summary.openingBalanceBeforeRangePaise,
        summary.openingBalanceBeforeRangeLabel,
        currencyGlyph
      ),
      colX.balance,
      y + 6,
      { width: cols.balance - 6, align: 'right' }
    );
  y += openingRowH;

  if (transactions.length === 0) {
    ensureSpace(28);
    doc
      .rect(MARGIN_X, y, CONTENT_WIDTH, 24)
      .fillAndStroke(PDF_COLORS.white, PDF_COLORS.borderLight);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.slateMuted)
      .text(
        'No transactions recorded during the selected statement period.',
        MARGIN_X + 10,
        y + 7,
        { width: CONTENT_WIDTH - 20, align: 'center' }
      );
    y += 24;
  } else {
    transactions.forEach((row, idx) => {
      const refText =
        row.referenceNumber && row.referenceNumber !== row.entryNumber
          ? `${row.referenceNumber}`
          : row.entryNumber;
      const hRef = doc.font('BodyBold').fontSize(7.4).heightOfString(refText, {
        width: cols.ref - 8,
      });
      const hDesc = doc
        .font('Body')
        .fontSize(7.6)
        .heightOfString(row.description, { width: cols.desc - 8 });
      const balText = formatLabeledSignedBalance(
        row.runningBalancePaise,
        row.runningBalanceLabel,
        currencyGlyph
      );
      const hBal = doc.font('BodyBold').fontSize(7.4).heightOfString(balText, {
        width: cols.balance - 6,
      });
      const rowH = Math.max(21, hRef + 9, hDesc + 9, hBal + 9);

      if (y + rowH > PAGE_CONTENT_BOTTOM) {
        doc.addPage();
        y = drawContinuationHeader();
        drawTableHeader();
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
        .fontSize(7.5)
        .fillColor(PDF_COLORS.slateText)
        .text(formatBusinessDateDisplay(row.businessDate), colX.date + 6, y + 5, {
          width: cols.date - 8,
        });
      doc
        .font('BodyBold')
        .fontSize(7.4)
        .fillColor(PDF_COLORS.slateDark)
        .text(refText, colX.ref + 4, y + 5, { width: cols.ref - 8 });
      doc
        .font('Body')
        .fontSize(7.6)
        .fillColor(PDF_COLORS.slateText)
        .text(row.description, colX.desc + 4, y + 5, { width: cols.desc - 8 });
      doc
        .font('BodyBold')
        .fontSize(7.6)
        .fillColor(row.debitPaise > 0 ? PDF_COLORS.red : PDF_COLORS.slateMuted)
        .text(
          row.debitPaise > 0 ? formatMoney(row.debitPaise) : '—',
          colX.debit,
          y + 5,
          { width: cols.debit - 6, align: 'right' }
        );
      doc
        .font('BodyBold')
        .fontSize(7.6)
        .fillColor(
          row.creditPaise > 0 ? PDF_COLORS.emerald : PDF_COLORS.slateMuted
        )
        .text(
          row.creditPaise > 0 ? formatMoney(row.creditPaise) : '—',
          colX.credit,
          y + 5,
          { width: cols.credit - 6, align: 'right' }
        );
      doc
        .font('BodyBold')
        .fontSize(7.4)
        .fillColor(getBalanceToneColor(row.runningBalanceLabel, accentColor))
        .text(balText, colX.balance, y + 5, {
          width: cols.balance - 6,
          align: 'right',
        });

      y += rowH;
    });
  }

  // Closing Balance Row at bottom of table
  const closingText = formatLabeledSignedBalance(
    summary.closingBalanceAtEndDatePaise,
    summary.closingBalanceAtEndDateLabel,
    currencyGlyph
  );
  const closingTextH = doc
    .font('BodyBold')
    .fontSize(7.6)
    .heightOfString(closingText, { width: cols.balance - 6 });
  const closingRowH = Math.max(25, closingTextH + 11);
  if (y + closingRowH > PAGE_CONTENT_BOTTOM) {
    doc.addPage();
    y = drawContinuationHeader();
    drawTableHeader();
  }

  doc
    .rect(MARGIN_X, y, CONTENT_WIDTH, closingRowH)
    .fillAndStroke(primaryTint, primaryBorder);
  doc
    .font('BodyBold')
    .fontSize(8)
    .fillColor(accentColor)
    .text(
      `Closing Balance (${formatBusinessDateDisplay(period.toDate)})`,
      colX.date + 6,
      y + 7,
      { width: cols.date + cols.ref + cols.desc - 12 }
    );
  doc
    .font('BodyBold')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.red)
    .text(formatMoney(summary.periodDebitsPaise), colX.debit, y + 7, {
      width: cols.debit - 6,
      align: 'right',
    });
  doc
    .font('BodyBold')
    .fontSize(7.8)
    .fillColor(PDF_COLORS.emerald)
    .text(formatMoney(summary.periodCreditsPaise), colX.credit, y + 7, {
      width: cols.credit - 6,
      align: 'right',
    });
  doc
    .font('BodyBold')
    .fontSize(7.8)
    .fillColor(
      getBalanceToneColor(summary.closingBalanceAtEndDateLabel, accentColor)
    )
    .text(closingText, colX.balance, y + 7, {
      width: cols.balance - 6,
      align: 'right',
    });

  y += closingRowH + 12;

  if (summary.hasClosingVsCurrentDifference) {
    const diffMsg = `Post-Period Activity Notice: Transactions dated after ${formatBusinessDateDisplay(
      period.toDate
    )} exist on this account. The current live account balance as of ${generatedIstDisplay} is ${formatLabeledSignedBalance(
      summary.currentAccountBalancePaise,
      summary.currentAccountBalanceLabel,
      currencyGlyph
    )}.`;
    const diffH =
      doc.font('Body').fontSize(8).heightOfString(diffMsg, {
        width: CONTENT_WIDTH - 20,
      }) + 12;
    ensureSpace(diffH + 10);
    doc
      .roundedRect(MARGIN_X, y, CONTENT_WIDTH, diffH, 5)
      .fillAndStroke(PDF_COLORS.amberTint, PDF_COLORS.amberBorder);
    doc
      .font('Body')
      .fontSize(8)
      .fillColor(PDF_COLORS.amber)
      .text(diffMsg, MARGIN_X + 10, y + 6, { width: CONTENT_WIDTH - 20 });
    y += diffH + 10;
  }

  // Terms, Footer Note & Customer Appreciation
  let footerBlockEst = 36;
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
    `DailyDoodh-Statement-${customer.customerCode}-${period.fromDate}-to-${period.toDate}.pdf`,
    'account-statement'
  );

  return {
    buffer,
    filename,
    pageCount,
    statement,
  };
}
