import mongoose from "mongoose";
import slugify from "slugify";
const schema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  source: {
    type: String,
    enum: ["catalog", "admin"],
    default: "admin",
    index: true
  },
  kind: {
    type: String,
    enum: ["venue", "catering", "decor", "homeDecor", "package"],
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  address: String,
  category: String,
  city: {
    type: String,
    index: true
  },
  country: String,
  price: {
    type: Number,
    required: true
  },
  capacity: Number,
  rating: {
    type: Number,
    default: 4.5
  },
  image: String,
  features: [String],
  menu: [String],
  colors: [String],
  items: [String],
  cuisine: String,
  packageGroup: String,
  packages: [mongoose.Schema.Types.Mixed],
  badge: String,
  maxGuests: Number,
  duration: String,
  metadata: mongoose.Schema.Types.Mixed,
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "published",
    index: true
  }
}, {
  timestamps: true
});
schema.pre("validate", function (next) {
  if (!this.slug && this.name) {
    this.slug = slugify(`${this.kind || "suggestion"}-${this.name}`, {
      lower: true,
      strict: true
    });
  }
  next();
});
export default mongoose.model("PlannerSuggestion", schema);
