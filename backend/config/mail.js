const nodemailer = require("nodemailer");

const isMailConfigured = () => {
  return Boolean(process.env.EMAIL_USER || process.env.EMAIL) &&
    Boolean(process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS);
};

let transporter = null;

const getTransporter = () => {
  if (!isMailConfigured()) {
    return null;
  }
  if (!transporter) {
    const user = process.env.EMAIL_USER || process.env.EMAIL;
    const pass = process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS;

    if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true",
        auth: { user, pass },
      });
    } else {
      transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE || "gmail",
        auth: { user, pass },
      });
    }
  }
  return transporter;
};

module.exports = { getTransporter, isMailConfigured };
