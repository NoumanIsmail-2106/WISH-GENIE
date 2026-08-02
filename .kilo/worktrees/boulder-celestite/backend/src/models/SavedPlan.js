import mongoose from "mongoose";
const selection = new mongoose.Schema({
  id: String,
  category: String,
  name: String,
  title: String,
  description: String,
  selectedPackage: String,
  price: Number,
  selectedPrice: Number,
  location: String,
  image: String,
  items: [mongoose.Schema.Types.Mixed],
  cakeDesignId: String,
  source: String,
  customization: mongoose.Schema.Types.Mixed,
  dressOptions: mongoose.Schema.Types.Mixed,
  rentalDetails: mongoose.Schema.Types.Mixed
}, {
  _id: false
});
const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event"
  },
  title: String,
  eventKey: {
    type: String,
    index: true
  },
  religion: String,
  source: {
    type: String,
    enum: ["planner", "events"],
    default: "planner"
  },
  mode: {
    type: String,
    enum: ["home", "venue"]
  },
  city: String,
  country: String,
  eventDate: Date,
  guests: Number,
  budget: Number,
  venue: mongoose.Schema.Types.Mixed,
  decor: mongoose.Schema.Types.Mixed,
  catering: mongoose.Schema.Types.Mixed,
  services: [selection],
  cake: selection,
  cakeSelectionMode: String,
  totalAmount: Number,
  currentStage: String,
  active: {
    type: Boolean,
    default: false,
    index: true
  },
  status: {
    type: String,
    enum: ["draft", "saved", "discarded", "archived"],
    default: "draft"
  }
}, {
  timestamps: true
});
export default mongoose.model("SavedPlan", schema);
