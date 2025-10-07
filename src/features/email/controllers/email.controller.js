// src/modules/email/controllers/email.controller.js

import { z } from "zod";

import logger from "../../../utils/logger.js";
import { sendResponse, formatError } from "../../../utils/response.js";
import { sendMailResend } from "../../../utils/sendMailResend.js";
import Email from "../email.model.js";
import { sendEmailSchema } from "../email.schema.js";

/**
 * @route   POST /api/v1/email/send
 * @desc    Sends a custom email with optional attachments, cc, and bcc
 * @access  Public or Protected (based on your needs)
 */
export const sendCustomEmail = async (req, res) => {
  try {
    const parsed = sendEmailSchema.parse(req.body);

    // Save email record to DB
    const emailDoc = await Email.create({
      to: parsed.to,
      cc: parsed.cc || undefined,
      bcc: parsed.bcc || undefined,
      subject: parsed.subject,
      content: parsed.content, // { heading, paragraph }[]
      attachments: parsed.attachments || [],
    });

    // Send the email using Handlebars + Resend SDK
    await sendMailResend({
      to: parsed.to,
      cc: parsed.cc,
      bcc: parsed.bcc,
      subject: parsed.subject,
      templateName: "custom",
      templateData: { content: parsed.content },
      attachments: parsed.attachments || [],
    });

    logger.info(`Custom email sent to: ${JSON.stringify(parsed.to)}`);

    return sendResponse(
      res,
      200,
      true,
      { _id: emailDoc._id },
      "Email sent successfully",
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      logger.warn("Validation failed in sendCustomEmail");
      return res
        .status(400)
        .json({ success: false, errors: formatError(err.errors) });
    }

    logger.error(`Error in sendCustomEmail: ${err.message}`);
    return sendResponse(res, 500, false, null, "Server error");
  }
};
