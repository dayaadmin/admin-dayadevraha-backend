// src/models/User.js

import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Remove required validation so that a user can be created with only an email.
    name: {
      type: String,
      // required: [true, "Name is required"], // Removed for multi-step registration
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
      // required: [true, "Password is required"], // Removed for multi-step registration
    },
    dateOfBirth: { type: Date },
    lastActive: { type: Date },
    isVerified: { type: Boolean, default: false },
    emailVerificationOTP: { type: String },
    emailVerificationOTPExpires: { type: Date },
    forgotPasswordToken: String,
    forgotPasswordExpires: Date,
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorOTP: String,
    twoFactorOTPExpires: Date,
    donations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Donation" }],
    subscriptions: [
      {
        subscriptionId: { type: String, required: true },
        cowId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Cow",
          required: true,
        },
        status: {
          type: String,
          enum: ["Active", "Cancelled"],
          default: "Active",
        },
      },
    ],
    // New unique 7-digit user ID field.
    userId: { type: Number, unique: true, sparse: true },
  },
  {
    timestamps: true,
    collection: "users",
  },
);

// Pre-save hook to generate a unique 7-digit userId if not already set.
userSchema.pre("save", async function (next) {
  if (!this.userId) {
    const generateUniqueUserId = async () => {
      const randomId = Math.floor(1000000 + Math.random() * 9000000);
      const existingUser = await this.constructor.findOne({ userId: randomId });
      return existingUser ? generateUniqueUserId() : randomId;
    };
    this.userId = await generateUniqueUserId();
  }
  next();
});

export default mongoose.model("User", userSchema);
