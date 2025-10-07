import logger from "./logger.js";
import { sendOTPEmail } from "../emails/emailService.js";

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes in milliseconds

/**
 * Generates and sends a new OTP to the admin.
 * Also updates admin's OTP fields and saves to DB.
 *
 * @param {Object} admin - Mongoose Admin document
 * @returns {Promise<void>}
 */
export const generateAndSendOTP = async (admin) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = Date.now() + OTP_EXPIRY_MS;

  admin.twoFactorOTP = otp;
  admin.twoFactorOTPExpires = expiry;
  await admin.save();

  await sendOTPEmail(admin.email, otp);
  logger.info(`2FA OTP sent for admin: ${admin._id}`);
};

/**
 * Returns OTP expiry duration in milliseconds
 * @returns {number}
 */
export const getOTPExpiryMs = () => OTP_EXPIRY_MS;
