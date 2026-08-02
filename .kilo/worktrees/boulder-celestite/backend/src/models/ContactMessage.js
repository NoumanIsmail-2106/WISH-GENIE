import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  subject: {
    type: String,
    trim: true,
    maxlength: 180
  },
  queryType: {
    type: String,
    enum: ["general", "collaboration", "support", "feedback"],
    default: "general"
  },
  message: {
    type: String,
    required: true,
    trim: true,
    minlength: 20,
    maxlength: 4000
  },
  status: {
    type: String,
    enum: ["new", "read", "replied", "closed"],
    default: "new",
    index: true
  },
  readAt: Date,
  adminReply: String,
  adminReplyAt: Date,
  repliedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }
}, {
  timestamps: true
});
export default mongoose.model("ContactMessage", schema);
