// src/features/admin/admin.routes.js
import { Router } from "express";

import {
  getAdminProfile,
  loginAdmin,
  logoutAdmin,
  registerAdmin,
  resendAdminOTP,
  validateAdminToken,
  verifyAdminOTP,
} from "./controllers/auth.controller.js";
import { adminProtect } from "../../middlewares/auth.middleware.js";

/**
 * Initializes admin-related authentication routes.
 * @param {string} version - API version (e.g., "1")
 * @returns {Router} - Configured Express router for admin auth
 */
export default function adminRoutes(version) {
  const router = Router();

  /**
   * Defines only the admin registration route.
   * This route is enabled only in non-production environments.
   * @route   POST /api/v{version}/admin/auth/register
   * @desc    Registers a new admin (used only for initial setup)
   * @access  Restricted by ADMIN_SECURITY_CODE and disabled in production
   */
  if (process.env.ENVIRONMENT !== "production") {
    router.post(`/api/v${version}/admin/auth/register`, registerAdmin);
  }

  /**
   * @route   POST /api/v{version}/admin/auth/login
   * @desc    Authenticates an admin and sends OTP if 2FA is enabled
   * @access  Public
   */
  router.post(`/api/v${version}/admin/auth/login`, loginAdmin);

  /**
   * @route   POST /api/v{version}/admin/auth/verify-otp
   * @desc    Verifies a 2FA OTP and completes the admin login
   * @access  Public
   */
  router.post(`/api/v${version}/admin/auth/verify-otp`, verifyAdminOTP);

  /**
   * @route   POST /api/v{version}/admin/auth/resend-otp
   * @desc    Resends the 2FA OTP to admin email
   * @access  Public (only if 2FA is enabled)
   */
  router.post(`/api/v${version}/admin/auth/resend-otp`, resendAdminOTP);

  /**
   * @route   POST /api/v{version}/admin/auth/logout
   * @desc    Logs out the authenticated admin
   * @access  Public (relies on cookie clearing)
   */
  router.post(`/api/v${version}/admin/auth/logout`, logoutAdmin);

  /**
   * @route   GET /api/v{version}/admin/auth/validate-token
   * @desc    Validates the admin's authentication token and returns decoded payload
   * @access  Public (token must be included in cookies or Authorization header)
   */
  router.get(`/api/v${version}/admin/auth/validate-token`, validateAdminToken);

  /**
   * @route   GET /api/v{version}/admin/auth/profile
   * @desc    Returns authenticated admin's profile details
   * @access  Private (requires valid JWT cookie)
   */
  router.get(
    `/api/v${version}/admin/auth/profile`,
    adminProtect,
    getAdminProfile,
  );

  return router;
}
