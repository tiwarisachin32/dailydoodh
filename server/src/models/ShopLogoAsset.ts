import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const SHOP_LOGO_ASSET_STATUS = {
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;

export type ShopLogoAssetStatus =
  (typeof SHOP_LOGO_ASSET_STATUS)[keyof typeof SHOP_LOGO_ASSET_STATUS];

export interface IShopLogoAsset extends Document {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  mimeType: 'image/png' | 'image/jpeg';
  data: Buffer;
  byteSize: number;
  width: number;
  height: number;
  sha256: string;
  status: ShopLogoAssetStatus;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const shopLogoAssetSchema = new Schema<IShopLogoAsset>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },
    mimeType: {
      type: String,
      enum: ['image/png', 'image/jpeg'],
      required: true,
    },
    data: {
      type: Buffer,
      required: true,
    },
    byteSize: {
      type: Number,
      required: true,
      min: 1,
      max: 1_048_576,
    },
    width: {
      type: Number,
      required: true,
      min: 16,
      max: 4096,
    },
    height: {
      type: Number,
      required: true,
      min: 16,
      max: 4096,
    },
    sha256: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    status: {
      type: String,
      enum: Object.values(SHOP_LOGO_ASSET_STATUS),
      default: SHOP_LOGO_ASSET_STATUS.ACTIVE,
      required: true,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        delete ret.data;
        return ret;
      },
    },
  }
);

shopLogoAssetSchema.index({ shopId: 1, status: 1, createdAt: -1 });

export const ShopLogoAssetModel =
  (mongoose.models.ShopLogoAsset as mongoose.Model<IShopLogoAsset>) ||
  mongoose.model<IShopLogoAsset>('ShopLogoAsset', shopLogoAssetSchema);
