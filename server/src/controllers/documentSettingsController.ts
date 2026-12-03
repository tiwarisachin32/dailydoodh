import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import {
  MAX_LOGO_UPLOAD_BYTES,
  getShopDocumentSettings,
  getShopLogoAssetForTenant,
  removeShopLogo,
  updateShopDocumentSettings,
  uploadShopLogo,
} from '../services/documentBrandingService.ts';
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
