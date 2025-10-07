// src/features/admin/admin.schema.js
import { z } from "zod";

/**
 * Zod schema to validate admin registration input
 */
export const adminRegisterSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z
    .string()
    .email("Invalid email format")
    .refine((val) => val.endsWith("@dayadevraha.com"), {
      message: "Email must be a @dayadevraha.com address",
    }),
  password: z.string().min(6, "Password must be at least 6 characters"),
  securityCode: z.string().min(1, "Security code is required"),
});

/**
 * Zod schema to validate admin login input
 */
export const adminLoginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});
