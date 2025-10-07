import fs from "fs";
import handlebars from "handlebars";
import path from "path";

import { transporter } from "../emails/smtp.js";

export const sendMail = async (to, subject, templateName, templateData) => {
  const filePath = path.resolve("src/emails/templates", `${templateName}.hbs`);
  const source = fs.readFileSync(filePath, "utf8");
  const compiledTemplate = handlebars.compile(source);
  const html = compiledTemplate(templateData);

  const mailOptions = {
    from: `"No Reply" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  };

  return transporter.sendMail(mailOptions);
};
