import { Router } from "express";

import { sendCustomEmail } from "./controllers/email.controller.js"; // Corrected relative path

const router = Router();

/**
 * @route   POST /api/v1/email/send
 * @desc    Sends a custom email with structured content
 * @access  Public or Protected (based on your needs)
 */
router.post("/send", sendCustomEmail);

export default router;
