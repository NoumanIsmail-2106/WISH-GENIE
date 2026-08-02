import mongoose from "mongoose";
import bcrypt from "bcryptjs";
const schema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  passwordHash: {
    type: String,
    select: false
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
    index: true
  },
  eventType: String,
  profileImage: String,
  location: {
    country: String,
    countryCode: String,
    city: String
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  lastLoginAt: Date,
  refreshTokens: {
    type: [String],
    select: false
  }
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      delete ret.passwordHash;
      delete ret.refreshTokens;
      return ret;
    }
  }
});
schema.methods.setPassword = async function (password) {
  this.passwordHash = await bcrypt.hash(password, 12);
};
schema.methods.verifyPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};
export default mongoose.model("User", schema);
