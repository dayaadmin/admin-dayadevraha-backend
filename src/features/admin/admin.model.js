// src/features/admin/admin.model.js
import mongoose from "mongoose";

/**
 * Schema for admin users of the dashboard.
 */
const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
    },

    // Two-Factor Authentication (2FA)
    twoFactorEnabled: {
      type: Boolean,
      default: true,
    },
    twoFactorOTP: {
      type: String,
    },
    twoFactorOTPExpires: {
      type: Date,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields
    collection: "admins", // Uses "admins" as the collection name
  },
);

export default mongoose.model("Admin", adminSchema);
