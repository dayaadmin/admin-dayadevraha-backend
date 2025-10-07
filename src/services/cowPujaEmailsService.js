// src/services/cowPujaEmailsService.js
import { format } from "date-fns-tz";

import { sendMailResend } from "../utils/sendMailResend.js";

const tz = "Asia/Kolkata";

/**
 * Build a safe, formatted display string for the confirmed date.
 * Source of truth: scheduledDate (controller writes this).
 * Fallback: confirmedDate (for legacy records).
 */
function buildConfirmedDateDisplay(order) {
  const confirmed = order?.scheduledDate ?? order?.confirmedDate ?? null;
  if (!confirmed) return "TBD";

  const dt = new Date(confirmed);
  if (Number.isNaN(dt.getTime())) return "TBD";

  return format(dt, "dd MMM yyyy (EEE), hh:mm a zzz", { timeZone: tz });
}

export async function emailPujaDateConfirmed(to, order) {
  const confirmedDateDisplay = buildConfirmedDateDisplay(order);

  return sendMailResend({
    to,
    subject: `Cow Puja Date Confirmed — ${order.orderId}`,
    templateName: "cow-puja/date-confirmed",
    templateData: {
      name: order.customer?.name || "Devotee",
      orderId: order.orderId,
      amount: order.amount,
      confirmedDateDisplay,
      gotra: order.pujaDetails?.gotra || "-",
      sankalpam: order.pujaDetails?.sankalpam || "-",
      namesToInclude: order.pujaDetails?.namesToInclude || "-",
      additionalNotes: order.pujaDetails?.additionalNotes || "-",
    },
  });
}

export async function emailPujaCancelled(to, order, reason = "") {
  return sendMailResend({
    to,
    subject: `Cow Puja Cancelled — ${order.orderId}`,
    templateName: "cow-puja/cancelled",
    templateData: {
      name: order.customer?.name || "Devotee",
      orderId: order.orderId,
      reason,
    },
  });
}
