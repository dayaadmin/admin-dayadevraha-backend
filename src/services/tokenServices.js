// src/services/tokenServices.js

import jwt from "jsonwebtoken";

import logger from "../utils/logger.js";

// ============================
// Configuration
// ============================

const ADMIN_JWT_EXPIRY = "24h"; // Match with cookie maxAge

/**
 * Generates a JWT for an admin user.
 *
 * @param {Object} payload - Data to include in the token (e.g., { id, email }).
 * @returns {string} - Signed JWT.
 */
export const generateAdminToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: ADMIN_JWT_EXPIRY,
  });
};

/**
 * Verifies an admin JWT.
 *
 * @param {string} token - JWT to verify.
 * @returns {(Object|null)} - Decoded payload or null if invalid.
 */
export const verifyAdminToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    logger.warn(`[Token] Invalid admin token: ${error.message}`);
    return null;
  }
};
