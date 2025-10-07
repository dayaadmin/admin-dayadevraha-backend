// src/utils/response.js

/**
 * Formats and sends a standard API response.
 *
 * @param {import("express").Response} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {boolean} success - Indicates if the operation was successful
 * @param {object|null} data - Payload data (optional)
 * @param {string} message - Human-readable message
 * @returns {void}
 */
export const sendResponse = (res, statusCode, success, data, message) => {
  return res.status(statusCode).json({
    success,
    message,
    data,
  });
};

/**
 * Formats Zod validation errors into a flat list of messages.
 *
 * @param {import("zod").ZodIssue[]} issues - Zod validation errors
 * @returns {string[]} Array of readable error messages
 */
export const formatError = (issues) => {
  return issues.map((issue) => issue.message);
};
