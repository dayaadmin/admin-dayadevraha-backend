// src/controllers/admin/user.controller.js

import User from "./user.model.js";
import { sendResponse } from "../../utils/helpers.js";
import logger from "../../utils/logger.js";

import "../../models/Donation.js";
import "../../models/Cow.js";

/**
 * Get users with filtering, search, and pagination
 * Query parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 * - sort: Field to sort by (default: "createdAt")
 * - name/email/userId/isVerified/twoFactorEnabled/dateOfBirthFrom/dateOfBirthTo
 */
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, sort = "-createdAt", ...filters } = req.query;

    const query = {};

    const rangeFields = {
      dateOfBirthFrom: "dateOfBirth",
      dateOfBirthTo: "dateOfBirth",
    };

    for (const key in filters) {
      const value = filters[key];

      if (rangeFields[key]) {
        const field = rangeFields[key];
        query[field] = query[field] || {};
        if (key.endsWith("From")) {
          query[field]["$gte"] = new Date(value);
        } else if (key.endsWith("To")) {
          query[field]["$lte"] = new Date(value);
        }
      } else if (["name", "email"].includes(key)) {
        query[key] = { $regex: value, $options: "i" };
      } else if (["isVerified", "twoFactorEnabled"].includes(key)) {
        query[key] = value === "true";
      } else if (key === "userId" && !isNaN(value)) {
        query[key] = Number(value);
      }
    }

    const skip = (Number(page) - 1) * Number(limit);

    const users = await User.find(query)
      .select("-password -emailVerificationOTP -twoFactorOTP")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .populate("donations")
      .populate("subscriptions.cowId");

    const total = await User.countDocuments(query);

    return res.json({
      data: users,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    logger.error("Error in getAllUsers: " + err.message);
    return res.status(500).json({ error: "Server error" });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password -emailVerificationOTP -twoFactorOTP")
      .populate("donations")
      .populate("subscriptions.cowId");

    if (!user) {
      return sendResponse(res, 404, false, null, "User not found");
    }

    return sendResponse(res, 200, true, user, "User retrieved successfully");
  } catch (err) {
    logger.error(`Error in getUserById: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const updateUserById = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "email",
      "dateOfBirth",
      "isVerified",
      "twoFactorEnabled",
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true },
    ).select("-password -emailVerificationOTP -twoFactorOTP");

    if (!updatedUser) {
      return sendResponse(res, 404, false, null, "User not found");
    }

    return sendResponse(
      res,
      200,
      true,
      updatedUser,
      "User updated successfully",
    );
  } catch (err) {
    logger.error(`Error in updateUserById: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const deleteUserById = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return sendResponse(res, 404, false, null, "User not found");
    }

    return sendResponse(res, 200, true, null, "User deleted successfully");
  } catch (err) {
    logger.error(`Error in deleteUserById: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};
