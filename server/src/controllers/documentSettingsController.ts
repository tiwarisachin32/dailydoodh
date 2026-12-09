import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ShopModel } from '../models/Shop.ts';
import {
  MAX_LOGO_UPLOAD_BYTES,
  getShopDocumentSettings,
  getShopLogoAssetForTenant,
  removeShopLogo,
  updateShopDocumentSettings,
  uploadShopLogo,
} from '../services/documentBrandingService.ts';
import {
  generateFixedUpiQrPngBuffer,
  resolveShopUpiSettings,
} from '../services/upiQrService.ts';
import {
  prepareWhatsAppSharePayload,
  type WhatsAppShareType,
} from '../services/whatsappShareService.ts';
import { AppError } from '../utils/errors.ts';
import { sendSuccess } from '../utils/response.ts';

const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_LOGO_UPLOAD_BYTES,
    files: 1,
    fields: 5,
  },
});

export function parseLogoUploadMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  logoUpload.single('logo')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          new AppError(
            413,
            'LOGO_FILE_TOO_LARGE',
            'Logo file exceeds the 1 MB maximum upload size.'
          )
        );
        return;
      }
      next(
        new AppError(
          400,
          'INVALID_LOGO_UPLOAD',
          'Invalid logo upload request. Please upload a single PNG, JPEG, or WebP file under 1 MB.'
        )
      );
      return;
    }

    next(err);
  });
}

export async function handleGetDocumentSettings(
  req: Request,
  res: Response
): Promise<void> {
  const settings = await getShopDocumentSettings(req.tenantShopId!);
  sendSuccess(res, { documentSettings: settings });
}

export async function handleUpdateDocumentSettings(
  req: Request,
  res: Response
): Promise<void> {
  const settings = await updateShopDocumentSettings(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { documentSettings: settings });
}

export async function handleUploadShopLogo(
  req: Request,
  res: Response
): Promise<void> {
  const file = req.file;
  if (!file) {
    throw new AppError(
      400,
      'LOGO_FILE_REQUIRED',
      'Please choose a PNG, JPEG, or WebP logo file under 1 MB.'
    );
  }

  const settings = await uploadShopLogo(
    req.tenantShopId!,
    req.auth!.user._id,
    file.buffer,
    file.mimetype
  );
  sendSuccess(res, { documentSettings: settings });
}

export async function handleRemoveShopLogo(
  req: Request,
  res: Response
): Promise<void> {
  const settings = await removeShopLogo(
    req.tenantShopId!,
    req.auth!.user._id
  );
  sendSuccess(res, { documentSettings: settings });
}

export async function handleGetShopLogoAsset(
  req: Request,
  res: Response
): Promise<void> {
  const assetId =
    typeof req.params.id === 'string' && req.params.id.trim()
      ? req.params.id.trim()
      : undefined;

  const asset = await getShopLogoAssetForTenant(req.tenantShopId!, assetId);

  res.setHeader('Content-Type', asset.mimeType);
  res.setHeader('Content-Length', String(asset.buffer.length));
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'");
  res.status(200).send(asset.buffer);
}

export async function handleDownloadShopUpiQr(
  req: Request,
  res: Response
): Promise<void> {
  const shop = await ShopModel.findById(req.tenantShopId!).lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const resolvedUpi = resolveShopUpiSettings(
    shop as unknown as Record<string, unknown>
  );

  if (
    !resolvedUpi.enableUpiQr ||
    !resolvedUpi.isUpiConfigValid ||
    !resolvedUpi.upiPaymentUri
  ) {
    throw new AppError(
      400,
      'UPI_QR_NOT_CONFIGURED',
      'Enable UPI QR with a valid shop UPI ID before downloading the QR image.'
    );
  }

  const pngBuffer = await generateFixedUpiQrPngBuffer(
    resolvedUpi.upiPaymentUri,
    480
  );
  const safeCode =
    String(shop.shopCode || 'SHOP')
      .trim()
      .replace(/[^A-Za-z0-9_-]+/g, '')
      .slice(0, 32) || 'SHOP';
  const filename = `DailyDoodh-${safeCode}-UPI-QR.png`;

  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Length', String(pngBuffer.length));
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'");
  res.status(200).send(pngBuffer);
}

export async function handlePrepareWhatsAppShare(
  req: Request,
  res: Response
): Promise<void> {
  const q = ((req as Request & { validatedQuery?: unknown }).validatedQuery ??
    req.query) as {
    type: WhatsAppShareType;
    invoiceId?: string;
    paymentId?: string;
    refundId?: string;
    customerId?: string;
    fromDate?: string;
    toDate?: string;
  };

  const payload = await prepareWhatsAppSharePayload(req.tenantShopId!, {
    type: q.type,
    invoiceId: q.invoiceId,
    paymentId: q.paymentId,
    refundId: q.refundId,
    customerId: q.customerId,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });

  sendSuccess(res, { share: payload });
}

