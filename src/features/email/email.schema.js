import { z } from "zod";

const emailListSchema = z
  .union([z.string().email(), z.array(z.string().email())])
  .optional();

export const sendEmailSchema = z.object({
  to: z
    .union([z.string().email(), z.array(z.string().email())])
    .refine((val) => (Array.isArray(val) ? val.length > 0 : !!val), {
      message: "At least one recipient is required",
    }),
  cc: emailListSchema,
  bcc: emailListSchema,
  subject: z.string().min(3).max(100),
  content: z
    .array(
      z.object({
        heading: z.string().min(1).max(150),
        paragraph: z.string().min(1).max(2000),
      }),
    )
    .min(1, { message: "At least one content block is required" }),
  attachments: z
    .array(
      z.object({
        filename: z.string().min(1),
        path: z.string().min(1).optional(),
        content: z.union([z.string(), z.instanceof(Buffer)]).optional(),
      }),
    )
    .optional(),
});
