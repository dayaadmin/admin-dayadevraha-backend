// src/routes/donationRoutes.js
import { Router } from "express";

import { adminProtect } from "../middlewares/auth.middleware.js";

const router = Router();

// Admin-only route for viewing all donations
router.get("/admin/all", adminProtect, getAllDonations);

export default router;
