import { sendMailResend } from "../utils/sendMailResend.js";

/**
 * Sends a two-factor authentication OTP email.
 * @param {string} to - Recipient's email address.
 * @param {string} otp - One-time password code.
 * @returns {Promise} - Resolves when the email is sent.
 */
export const sendOTPEmail = async (to, otp) => {
  const subject = `Your OTP Code is ${otp} - Dayadevraha`;
  return sendMailResend({
    to,
    subject,
    templateName: "otp", // matches otp.hbs
    templateData: { otp },
  });
};
