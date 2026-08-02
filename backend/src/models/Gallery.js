import mongoose from "mongoose";
const schema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  source: {
    type: String,
    enum: ["catalog", "admin"],
    default: "admin",
    index: true
  },
  description: String,
  prompt: String,
  image: {
    type: String,
    required: true
  },
  category: {
    type: String,
    index: true
  },
  type: String,
  size: String,
  location: String,
  date: String,
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4.8
  },
  views: {
    type: Number,
    default: 0
  },
  width: Number,
  height: Number,
  eventType: String,
  religion: String,
  relatedEvent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event"
  },
  relatedDecor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PlannerSuggestion"
  },
  relatedVenue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PlannerSuggestion"
  },
  relatedCatering: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PlannerSuggestion"
  },
  relatedCake: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Cake"
  },
  relatedPlannerStep: String,
  relatedCakeBuilderStep: String,
  displayOrder: {
    type: Number,
    default: 0,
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
  tags: [String],
  metadata: mongoose.Schema.Types.Mixed,
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "draft",
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }
}, {
  timestamps: true
});
export default mongoose.model("Gallery", schema);
