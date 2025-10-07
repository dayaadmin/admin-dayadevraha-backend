import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

const smtpPort = Number(process.env.SMTP_PORT) || 465;

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: smtpPort,
  secure: smtpPort !== 587,
  // tls: {
  // 	rejectUnauthorized: false,
  // },
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
