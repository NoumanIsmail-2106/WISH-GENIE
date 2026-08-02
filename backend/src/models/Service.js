import mongoose from "mongoose";
import slugify from "slugify";
const schema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  source: {
    type: String,
    enum: ["catalog", "admin"],
    default: "admin",
    index: true
  },
  category: {
    type: String,
    required: true,
    index: true
  },
  subcategory: String,
  gender: String,
  religion: String,
  eventType: String,
  mode: {
    type: String,
    enum: ["purchase", "rent", "both", ""],
    default: "purchase",
    index: true
  },
  description: String,
  images: [String],
  galleryImages: [String],
  price: {
    type: Number,
    required: true
  },
  purchasePrice: Number,
  rentalPrice: Number,
  rentalDuration: String,
  securityDeposit: Number,
  pickupMethod: String,
  deliveryMethod: String,
  sizes: [String],
  colors: [String],
  brand: String,
  material: String,
  features: [String],
  cityAvailability: [String],
  stockStatus: String,
  displayOrder: {
    type: Number,
    default: 0,
    index: true
  },
  availability: {
    type: String,
    enum: ["available", "limited", "unavailable"],
    default: "available"
  },
  featured: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "draft",
    index: true
  },
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});
schema.pre("validate", function (next) {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name, {
      lower: true,
      strict: true
    });
  }
  next();
});
export default mongoose.model("Service", schema);
