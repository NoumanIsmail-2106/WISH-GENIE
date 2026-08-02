import mongoose from "mongoose";
const selectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    index: true
  },
  weight: String,
  theme: String,
  cakeType: String,
  flavour: String,
  customNotes: String,
  userSelection: String,
  price: Number,
  selectedAt: {
    type: Date,
    default: Date.now
  }
}, {
  _id: false
});
const schema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  source: {
    type: String,
    enum: ["catalog", "admin", "ai", "ai-generated", "user-generated"],
    default: "catalog",
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    index: true
  },
  originalPrompt: String,
  prompt: String,
  aiDescription: String,
  occasion: {
    type: String,
    index: true
  },
  category: String,
  eventType: String,
  theme: String,
  cakeType: String,
  flavor: String,
  flavour: String,
  weight: String,
  weightOptions: [String],
  basePrice: Number,
  customizationPrice: Number,
  dietaryOptions: [String],
  allergyInformation: String,
  deliveryOptions: [String],
  pickupOptions: [String],
  price: Number,
  estimatedPrice: Number,
  image: String,
  imageUrl: String,
  imagePath: String,
  galleryImages: [String],
  customNotes: String,
  userSelection: String,
  selectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  selectedDetails: mongoose.Schema.Types.Mixed,
  selections: [selectionSchema],
  tags: [String],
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
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "draft",
    index: true
  }
}, {
  timestamps: true
});
export default mongoose.model("Cake", schema);
