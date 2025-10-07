// src/features/cow-puja/puja.controller.js
import CowPujaOrder from "./puja.model.js";
import {
  emailPujaDateConfirmed,
  emailPujaCancelled,
} from "../../services/cowPujaEmailsService.js";
import { sendResponse } from "../../utils/helpers.js";

/**
 * GET /api/v1/admin/cow-puja/orders
 * Query: page?, limit?, q?, status?, fromDate?, toDate?, dateField? ('order'|'confirmed'), sortBy?, sortDir?
 */
export const adminListCowPujaOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      q,
      status,
      fromDate,
      toDate,
      dateField = "order",
      sortBy = "createdAt",
      sortDir = "desc",
    } = req.query;

    const query = {};
    if (status) query.status = status;

    if (q) {
      const rx = new RegExp(String(q).trim(), "i");
      query.$or = [
        { orderId: rx },
        { "customer.name": rx },
        { "customer.email": rx },
        { "customer.phone": rx },
      ];
    }

    // Date range filter: target createdAt (order date) or scheduledDate (confirmed date)
    const parseDate = (v) => {
      if (!v) return undefined;
      const d = new Date(v);
      return isNaN(d.getTime()) ? undefined : d;
    };
    const from = parseDate(fromDate);
    const to = parseDate(toDate);

    if (from || to) {
      const range = {};
      if (from) range.$gte = from;
      if (to) range.$lte = to;

      const field = dateField === "confirmed" ? "scheduledDate" : "createdAt";
      query[field] = { ...(query[field] || {}), ...range };
    }

    const sort = { [sortBy]: sortDir === "asc" ? 1 : -1 };

    const [items, total, sumAgg] = await Promise.all([
      CowPujaOrder.find(query)
        .sort(sort)
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit)),
      CowPujaOrder.countDocuments(query),
      CowPujaOrder.aggregate([
        { $match: query },
        { $group: { _id: null, totalAmount: { $sum: "$amount" } } },
      ]),
    ]);

    const totalAmount = sumAgg?.[0]?.totalAmount ?? 0;

    return sendResponse(
      res,
      200,
      true,
      {
        data: items,
        total,
        page: Number(page),
        limit: Number(limit),
        totalAmount,
      },
      "OK",
    );
  } catch (err) {
    console.error("adminListCowPujaOrders error:", err);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

/**
 * GET /api/v1/admin/cow-puja/orders/:id
 */
export const adminGetCowPujaOrder = async (req, res) => {
  try {
    const doc = await CowPujaOrder.findById(req.params.id);
    if (!doc) return sendResponse(res, 404, false, null, "Not found");
    return sendResponse(res, 200, true, doc, "OK");
  } catch (err) {
    console.error("adminGetCowPujaOrder error:", err);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

/**
 * PATCH /api/v1/admin/cow-puja/orders/:id/confirm-date
 * Body: { confirmedDate: ISO, adminNotes? }
 * Only allowed if status is 'SuccessfulPayment' (payment received)
 */
export const adminConfirmCowPujaDate = async (req, res) => {
  try {
    const { confirmedDate, adminNotes } = req.body;
    if (!confirmedDate)
      return sendResponse(res, 422, false, null, "confirmedDate is required");

    const doc = await CowPujaOrder.findById(req.params.id);
    if (!doc) return sendResponse(res, 404, false, null, "Not found");

    if (doc.status !== "SuccessfulPayment") {
      return sendResponse(
        res,
        400,
        false,
        null,
        "Order must be in 'SuccessfulPayment' state to confirm date",
      );
    }

    doc.scheduledDate = new Date(confirmedDate);
    doc.status = "DateConfirmed";
    if (adminNotes) doc.adminNotes = adminNotes;
    doc.timeline.push({
      type: "date_confirmed",
      by: `admin:${req.admin?.id ?? "system"}`,
    });
    await doc.save();

    try {
      await emailPujaDateConfirmed(doc.customer.email, doc);
    } catch (e) {
      console.error("emailPujaDateConfirmed failed:", e);
    }

    return sendResponse(res, 200, true, doc, "Date confirmed");
  } catch (err) {
    console.error("adminConfirmCowPujaDate error:", err);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

/**
 * PATCH /api/v1/admin/cow-puja/orders/:id/status
 * Body: { status: 'Completed' | 'Cancelled', reason? }
 */
export const adminUpdateCowPujaStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;
    if (!["Completed", "Cancelled"].includes(status)) {
      return sendResponse(res, 422, false, null, "Invalid status");
    }

    const doc = await CowPujaOrder.findById(req.params.id);
    if (!doc) return sendResponse(res, 404, false, null, "Not found");

    doc.status = status;
    if (status === "Cancelled" && reason) {
      doc.adminNotes = `${
        doc.adminNotes ? doc.adminNotes + "\n" : ""
      }Cancelled: ${reason}`;
    }
    doc.timeline.push({
      type: `status_${status.toLowerCase()}`,
      by: `admin:${req.admin?.id ?? "system"}`,
    });
    await doc.save();

    if (status === "Cancelled") {
      try {
        await emailPujaCancelled(doc.customer.email, doc, reason || "");
      } catch (e) {
        console.error("emailPujaCancelled failed:", e);
      }
    }

    return sendResponse(res, 200, true, doc, "Status updated");
  } catch (err) {
    console.error("adminUpdateCowPujaStatus error:", err);
    return sendResponse(res, 500, false, null, "Server error");
  }
};

/**
 * PATCH /api/v1/admin/cow-puja/orders/:id/notes
 * Body: { adminNotes: string }
 */
export const adminUpdateCowPujaNotes = async (req, res) => {
  try {
    const { adminNotes } = req.body;
    const doc = await CowPujaOrder.findByIdAndUpdate(
      req.params.id,
      {
        adminNotes,
        $push: {
          timeline: {
            type: "admin_notes_updated",
            by: `admin:${req.admin?.id ?? "system"}`,
          },
        },
      },
      { new: true },
    );
    if (!doc) return sendResponse(res, 404, false, null, "Not found");
    return sendResponse(res, 200, true, doc, "Notes updated");
  } catch (err) {
    console.error("adminUpdateCowPujaNotes error:", err);
    return sendResponse(res, 500, false, null, "Server error");
  }
};
