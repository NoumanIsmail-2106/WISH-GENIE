import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ["events", "services", "cakes"],
    required: true
  },
  itemId: {
    type: String,
    required: true
  },
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});
schema.index({
  user: 1,
  type: 1,
  itemId: 1
}, {
  unique: true
});
export default mongoose.model("Wishlist", schema);
