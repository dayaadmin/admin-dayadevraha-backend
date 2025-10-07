// src/routes/cowRoutes.js
import { Router } from "express";

import {
  getCows,
  getCowById,
  createCow,
  updateCow,
  deleteCow,
} from "../controllers/cowController.js";
import { adminProtect } from "../middlewares/auth.middleware.js";
// Use upload.any() so we can process files with custom field names.
import upload from "../middlewares/upload.middleware.js";

const router = Router();

// Public routes
router.get("/", getCows);
router.get("/:id", getCowById);

// Admin routes (protected with adminProtect)
router.post("/admin/cows", adminProtect, upload.any(), createCow);
router.put("/admin/cows/:id", adminProtect, upload.array("images"), updateCow);
router.delete("/admin/cows/:id", adminProtect, deleteCow);

export default router;
