import mongoose from "mongoose";

const EmailSchema = new mongoose.Schema(
  {
    to: [{ type: String, required: true }],
    cc: [{ type: String }],
    bcc: [{ type: String }],
    subject: { type: String, required: true },
    content: [
      {
        heading: { type: String, required: true },
        paragraph: { type: String, required: true },
      },
    ],
    attachments: [
      {
        filename: { type: String, required: true },
        source: { type: String, enum: ["path", "inline"], required: true },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model("Email", EmailSchema);
