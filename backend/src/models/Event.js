import mongoose from "mongoose";
import slugify from "slugify";
const imageSchema = new mongoose.Schema({
  url: String,
  alt: String
}, {
  _id: false
});
const schema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  source: {
    type: String,
    enum: ["catalog", "admin"],
    default: "admin",
    index: true
  },
  slug: {
    type: String,
    unique: true,
    index: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    index: true
  },
  mainCategory: String,
  eventType: String,
  religion: String,
  subcategory: String,
  tradition: {
    type: String,
    enum: ["muslim", "christian", "general", ""],
    default: "general"
  },
  occasion: {
    type: String,
    index: true
  },
  mode: {
    type: String,
    enum: ["home", "venue", "both"],
    default: "venue"
  },
  indoorOutdoor: String,
  venueMode: String,
  suitableHomeAreas: [String],
  packageType: String,
  tier: String,
  city: String,
  country: String,
  guestCapacity: Number,
  defaultGuests: Number,
  startingPrice: Number,
  fullPrice: Number,
  price: {
    type: Number,
    required: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4.7
  },
  menuPriceDelta: {
    type: Number,
    default: 0
  },
  images: [imageSchema],
  galleryImages: [imageSchema],
  tags: [String],
  features: [String],
  fullDescription: String,
  includedServices: [String],
  displayOrder: {
    type: Number,
    default: 0,
    index: true
  },
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "draft",
    index: true
  },
  featured: {
    type: Boolean,
    default: false,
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
  if (!this.slug) this.slug = slugify(this.title, {
    lower: true,
    strict: true
  });
  next();
});
export default mongoose.model("Event", schema);
