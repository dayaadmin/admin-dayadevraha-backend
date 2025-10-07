import bcrypt from "bcryptjs";
import { z } from "zod";

import {
  generateAdminToken,
  verifyAdminToken,
} from "../../../services/tokenServices.js";
import { authCookieOptions } from "../../../utils/cookies.js";
import logger from "../../../utils/logger.js";
import { generateAndSendOTP } from "../../../utils/otp.js";
import { isOTPResendAllowed } from "../../../utils/otpThrottle.js";
import { sendResponse, formatError } from "../../../utils/response.js";
import Admin from "../admin.model.js";
import { adminRegisterSchema, adminLoginSchema } from "../admin.schema.js";

/**
 * @route   POST /api/v1/admin/auth/register
 * @desc    Register a new admin (for one-time setup use)
 * @access  Protected (via ADMIN_SECURITY_CODE)
 */
export const registerAdmin = async (req, res) => {
  try {
    const parsed = adminRegisterSchema.parse(req.body);

    const inputCode = parsed.securityCode?.trim();
    const expectedCode = process.env.ADMIN_SECURITY_CODE?.trim();

    if (!inputCode || !expectedCode || inputCode !== expectedCode) {
      logger.warn("Invalid security code used during admin registration.");
      return sendResponse(res, 403, false, null, "Invalid security code");
    }

    const existingAdmin = await Admin.findOne({ email: parsed.email });
    if (existingAdmin) {
      logger.warn(`Admin with email ${parsed.email} already exists.`);
      return sendResponse(res, 400, false, null, "Admin already exists");
    }

    const hashedPassword = await bcrypt.hash(parsed.password, 10);

    const newAdmin = await Admin.create({
      name: parsed.name,
      email: parsed.email,
      password: hashedPassword,
    });

    logger.info(`Admin registered: ${newAdmin._id}`);

    return sendResponse(
      res,
      201,
      true,
      {
        _id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
      },
      "Admin registered successfully",
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      logger.warn("Validation error in admin registration");
      return res
        .status(400)
        .json({ success: false, errors: formatError(err.errors) });
    }

    logger.error(`Error in registerAdmin: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const loginAdmin = async (req, res) => {
  try {
    const parsed = adminLoginSchema.parse(req.body);

    const admin = await Admin.findOne({ email: parsed.email });
    if (!admin) {
      logger.warn(`Login failed: ${parsed.email} not found`);
      return sendResponse(res, 401, false, null, "Invalid credentials");
    }

    const isMatch = await bcrypt.compare(parsed.password, admin.password);
    if (!isMatch) {
      logger.warn(`Login failed: wrong password for ${parsed.email}`);
      return sendResponse(res, 401, false, null, "Invalid credentials");
    }

    if (admin.twoFactorEnabled) {
      const { allowed, secondsLeft } = isOTPResendAllowed(
        admin.twoFactorOTPExpires,
      );

      if (!allowed) {
        return sendResponse(
          res,
          429,
          false,
          null,
          `Please wait ${secondsLeft}s before requesting a new OTP`,
        );
      }

      await generateAndSendOTP(admin);

      logger.info(`2FA OTP sent for admin ${admin._id}`);

      return sendResponse(
        res,
        200,
        true,
        { twoFactorRequired: true },
        "OTP sent, please verify to continue login",
      );
    }

    const token = generateAdminToken({ id: admin._id, email: admin.email });
    res.cookie("admin-token", token, authCookieOptions);

    logger.info(`Admin logged in: ${admin._id}, ${admin.name}, ${admin.email}`);

    return sendResponse(
      res,
      200,
      true,
      {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
      },
      "Login successful",
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      logger.warn("Validation error in login");
      return res
        .status(400)
        .json({ success: false, errors: formatError(err.errors) });
    }

    logger.error(`Error in loginAdmin: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const verifyAdminOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      logger.warn("2FA verification failed: Missing email or OTP");
      return sendResponse(res, 400, false, null, "Email and OTP are required");
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      logger.warn(`2FA verification failed: Admin not found (${email})`);
      return sendResponse(res, 401, false, null, "Invalid email or OTP");
    }

    const isOTPExpired =
      !admin.twoFactorOTPExpires || admin.twoFactorOTPExpires < Date.now();
    const isOTPMatch = admin.twoFactorOTP === otp;

    if (!isOTPMatch || isOTPExpired) {
      logger.warn(
        `2FA verification failed for ${admin._id}: ${isOTPExpired ? "Expired" : "Incorrect"} OTP`,
      );
      return sendResponse(res, 401, false, null, "Invalid or expired OTP");
    }

    admin.twoFactorOTP = undefined;
    admin.twoFactorOTPExpires = undefined;
    await admin.save();

    const token = generateAdminToken({ id: admin._id, email: admin.email });
    res.cookie("admin-token", token, authCookieOptions);

    logger.info(
      `Admin 2FA verified and logged in: ${admin._id}, ${admin.name}, ${admin.email}`,
    );
    return sendResponse(
      res,
      200,
      true,
      {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
      },
      "2FA verification successful, login completed",
    );
  } catch (err) {
    logger.error(`Error in verifyAdminOTP: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const resendAdminOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      logger.warn("Resend OTP failed: Email missing");
      return sendResponse(res, 400, false, null, "Email is required");
    }

    const admin = await Admin.findOne({ email });

    if (!admin) {
      logger.warn(`Resend OTP failed: No admin found for ${email}`);
      return sendResponse(res, 404, false, null, "Admin not found");
    }

    if (!admin.twoFactorEnabled) {
      logger.warn(`Resend OTP denied: 2FA not enabled for ${email}`);
      return sendResponse(
        res,
        403,
        false,
        null,
        "2FA not enabled for this account",
      );
    }

    const { allowed, secondsLeft } = isOTPResendAllowed(
      admin.twoFactorOTPExpires,
    );

    if (!allowed) {
      return sendResponse(
        res,
        429,
        false,
        null,
        `Please wait ${secondsLeft}s before requesting a new OTP`,
      );
    }

    await generateAndSendOTP(admin);

    logger.info(`OTP re-sent to admin: ${admin._id}, ${admin.email}`);

    return sendResponse(res, 200, true, null, "OTP re-sent to email");
  } catch (err) {
    logger.error(`Error in resendAdminOTP: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const logoutAdmin = async (req, res) => {
  try {
    let adminInfo = "unknown";
    const token =
      req.cookies?.["admin-token"] ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : undefined);

    if (token) {
      const decoded = verifyAdminToken(token);
      if (decoded) {
        adminInfo = `${decoded.id}, ${decoded.email}`;
      }
    }

    res.clearCookie("admin-token", authCookieOptions);
    logger.info(`Admin logged out: ${adminInfo}`);
    return sendResponse(res, 200, true, null, "Logged out successfully");
  } catch (err) {
    logger.error(`Error in logoutAdmin: ${err.message}`);
    return sendResponse(
      res,
      500,
      false,
      null,
      "Logout failed due to server error",
    );
  }
};

export const validateAdminToken = async (req, res) => {
  try {
    let token;
    if (req.cookies && req.cookies["admin-token"]) {
      token = req.cookies["admin-token"];
    } else if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (!token) {
      logger.warn("No token provided for admin validation.");
      return sendResponse(res, 401, false, null, "No token provided");
    }
    const decoded = verifyAdminToken(token);
    if (!decoded) {
      logger.warn("Invalid admin token provided.");
      return sendResponse(res, 401, false, null, "Invalid token");
    }
    logger.info(`Admin token validated: ${decoded.id}`);

    return sendResponse(res, 200, true, decoded, "Token is valid");
  } catch (err) {
    logger.error(`Error in validateAdminToken: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

export const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id).select("-password");

    if (!admin) {
      logger.warn(`Admin not found for profile retrieval: ${req.admin.id}`);
      return sendResponse(res, 404, false, null, "Admin not found");
    }

    logger.info(`Admin profile retrieved: ${req.admin.id}`);
    return sendResponse(res, 200, true, admin, "Admin profile retrieved");
  } catch (err) {
    logger.error(`Error in getAdminProfile: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};
