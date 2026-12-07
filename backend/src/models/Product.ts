import mongoose, { Document, Schema } from "mongoose";

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  // Multilingual support for product name and description
  nameTranslations?: {
    en?: string;
    te?: string;
    hi?: string;
  };
  descriptionTranslations?: {
    en?: string;
    te?: string;
    hi?: string;
  };
  category: string;
  price: number;
  pricePerUnit?: number; // Flexible pricing per unit (₹1, ₹2, ₹5, etc.)
  mrp?: number;
  gstRate?: number; // GST rate as percentage (e.g., 18 for 18%)
  stock: number;
  reservedStock?: number;
  weight: number;
  isActive?: boolean;
  isSellable?: boolean;
  status?: 'draft' | 'published';
  deletedAt?: Date | null;
  images: {
    mediaId?: string;
    publicId?: string;
    variants?: {
      micro?: string;
      thumb?: string;
      small?: string;
      medium?: string;
      large?: string;
      original?: string;
    };
    formats?: {
      avif?: string;
      webp?: string;
      jpg?: string;
    };
    metadata?: {
      width?: number;
      height?: number;
      aspectRatio?: number;
    };
  }[];
  videos?: {
    publicId?: string;
    url: string;
    thumbnailUrl?: string;
    duration?: number;
    format?: string;
  }[];
  sku?: string;
  tags: string[];
  embedding?: number[]; // Semantic vector for Phase 4 AI search
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [200, "Product name cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    // Multilingual translations for product name
    nameTranslations: {
      en: { type: String, trim: true },
      te: { type: String, trim: true },
      hi: { type: String, trim: true },
    },
    // Multilingual translations for product description
    descriptionTranslations: {
      en: { type: String, trim: true },
      te: { type: String, trim: true },
      hi: { type: String, trim: true },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "chocolates",
        "biscuits",
        "ladoos",
        "cakes",
        "hot_snacks",
        "groceries",
        "vegetables",
        "fruits",
        "dairy",
        "meat",
        "beverages",
        "snacks",
        "household",
        "personal_care",
        "medicines",
        "electronics",
        "clothing",
        "other",
      ],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    pricePerUnit: {
      type: Number,
      required: true,
      min: [0.01, "Price per unit must be greater than 0"],
      validate: {
        validator: function(this: any, value: number) {
          const update = typeof this?.getUpdate === "function" ? this.getUpdate() : undefined;
          const updatedFields = update?.$set || update || {};
          const basePrice = updatedFields.price ?? (typeof this?.get === "function" ? this.get("price") : undefined) ?? this.price;
          // Route handlers validate PPU-only changes against the persisted price
          // before the atomic write. Mongoose query validators only expose fields
          // present in that update document.
          return basePrice === undefined || value <= Number(basePrice);
        },
        message: "Price per unit ({VALUE}) cannot exceed base price"
      },
      default: function(this: any) {
        return this.price; // Default to 'price' for backward compatibility
      }
    },
    mrp: {
      type: Number,
      min: [0, "MRP cannot be negative"],
    },
    gstRate: {
      type: Number,
      min: [0, "GST rate cannot be negative"],
      max: [100, "GST rate cannot exceed 100"],
      default: 18, // Default 18% GST
    },
    stock: {
      type: Number,
      required: [true, "Stock quantity is required"],
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    reservedStock: {
      type: Number,
      min: [0, "Reserved stock cannot be negative"],
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isSellable: {
      type: Boolean,
      default: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    weight: {
      type: Number,
      required: [true, "Weight is required"],
      min: [0, "Weight cannot be negative"],
      default: 0,
    },
    images: [
      {
        mediaId: { type: String },
        publicId: { type: String },
        variants: {
          micro: { type: String },
          thumb: { type: String },
          small: { type: String },
          medium: { type: String },
          large: { type: String },
          original: { type: String }
        },
        formats: {
          avif: { type: String },
          webp: { type: String },
          jpg: { type: String }
        },
        metadata: {
          width: { type: Number },
          height: { type: Number },
          aspectRatio: { type: Number }
        }
      }
    ],
    videos: [
      {
        publicId: { type: String },
        url: { type: String, required: true },
        thumbnailUrl: { type: String },
        duration: { type: Number },
        format: { type: String },
      }
    ],
    sku: {
      type: String,
      trim: true,
      set: (value: unknown) => typeof value === "string" ? (value.trim().toUpperCase() || undefined) : value,
      unique: true,
      sparse: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    embedding: {
      type: [Number],
      select: false, // Don't include in queries by default (large array)
    },
  },
  {
    timestamps: true,
  }
);

// Index for better search performance
ProductSchema.index({ 
  name: "text", 
  description: "text", 
  category: "text", 
  tags: "text" 
});
ProductSchema.index({ category: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ isSellable: 1, category: 1, price: 1 });

export const Product = mongoose.model<IProduct>("Product", ProductSchema);
