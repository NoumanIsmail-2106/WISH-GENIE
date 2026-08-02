import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  plan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SavedPlan"
  },
  customer: {
    fullName: String,
    email: String,
    phone: String,
    address: String,
    preferredContact: String
  },
  eventDate: {
    type: Date,
    required: true
  },
  specialRequest: String,
  planningSummary: mongoose.Schema.Types.Mixed,
  venue: mongoose.Schema.Types.Mixed,
  decor: mongoose.Schema.Types.Mixed,
  catering: mongoose.Schema.Types.Mixed,
  services: [mongoose.Schema.Types.Mixed],
  cake: mongoose.Schema.Types.Mixed,
  cakeSelectionMode: String,
  subtotal: Number,
  tax: Number,
  totalAmount: Number,
  trackingId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  bookingId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  trackingStatus: {
    type: String,
    enum: ["processing", "shipped", "out_for_delivery", "delivered", "cancelled"],
    default: "processing"
  },
  currentLocation: String,
  estimatedDeliveryAt: Date,
  rentalDetails: [mongoose.Schema.Types.Mixed],
  status: {
    type: String,
    enum: ["pending", "confirmed", "cancelled", "completed"],
    default: "pending",
    index: true
  }
}, {
  timestamps: true
});
export default mongoose.model("Booking", schema);
