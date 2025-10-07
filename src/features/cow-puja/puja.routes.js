// src/features/cow-puja/puja.routes.js
import express from "express";

import {
  adminListCowPujaOrders,
  adminGetCowPujaOrder,
  adminConfirmCowPujaDate,
  adminUpdateCowPujaStatus,
  adminUpdateCowPujaNotes,
} from "./puja.controller.js";
import { adminProtect } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.use(adminProtect);

router.get("/orders", adminListCowPujaOrders);
router.get("/orders/:id", adminGetCowPujaOrder);
router.patch("/orders/:id/confirm-date", adminConfirmCowPujaDate);
router.patch("/orders/:id/status", adminUpdateCowPujaStatus);
router.patch("/orders/:id/notes", adminUpdateCowPujaNotes);

export default router;
