import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  title: String,
  comment: {
    type: String,
    required: true
  },
  eventType: String,
  targetType: {
    type: String,
    enum: ["event", "service", "booking", "general"],
    default: "general"
  },
  target: mongoose.Schema.Types.ObjectId,
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true
  },
  helpfulBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  featured: {
    type: Boolean,
    default: false,
    index: true
  },
  adminLikedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  adminLikedAt: Date,
  adminReply: String,
  adminReplyBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  adminReplyAt: Date
}, {
  timestamps: true
});
export default mongoose.model("Review", schema);
