// src/routes/admin/user.routes.js

import { Router } from "express";

import {
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUserById,
} from "./user.controller.js";
import { adminProtect } from "../../middlewares/auth.middleware.js";

/**
 * Initializes admin-protected user management routes.
 *
 * @param {string|number} version - API version string (e.g., "1")
 * @returns {Router} Configured Express router
 */
export default function userAdminRoutes(version) {
  const router = Router();

  // @route   GET /api/v1/admin/users
  // @desc    Get all users
  // @access  Admin
  router.get(`/api/v${version}/admin/users`, adminProtect, getAllUsers);

  // @route   GET /api/v1/admin/users/:id
  // @desc    Get user by ID
  // @access  Admin
  router.get(`/api/v${version}/admin/users/:id`, adminProtect, getUserById);

  //   // @route   PUT /api/v1/admin/users/:id
  //   // @desc    Update user by ID
  //   // @access  Admin
  //   router.put(`/api/v${version}/admin/users/:id`, adminProtect, updateUserById);

  //   // @route   DELETE /api/v1/admin/users/:id
  //   // @desc    Delete user by ID
  //   // @access  Admin
  //   router.delete(
  //     `/api/v${version}/admin/users/:id`,
  //     adminProtect,
  //     deleteUserById,
  //   );

  return router;
}
