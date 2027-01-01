const { getTransporter, isMailConfigured } = require("../config/mail");

const buildEmailTemplate = ({ title, greeting, body, code, note }) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F7F8F5; color: #1E293B; margin: 0; padding: 32px 16px; }
        .card { max-width: 520px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; }
        .header { background: #174F48; color: #FFFFFF; padding: 24px 32px; }
        .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.3px; }
        .brand span { color: #FF6B1A; }
        .content { padding: 32px; }
        h1 { font-size: 22px; margin: 0 0 12px; color: #1E293B; }
        p { font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 16px; }
        .otp-box { background: #F7F8F5; border: 2px dashed #236B5E; border-radius: 12px; text-align: center; padding: 18px; margin: 24px 0; }
        .otp-code { font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #174F48; font-family: ui-monospace, Menlo, monospace; }
        .footer { background: #F7F8F5; padding: 18px 32px; font-size: 12px; color: #64748B; border-top: 1px solid #E2E8F0; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <div class="brand">Skill<span>Bridge</span></div>
        </div>
        <div class="content">
          <h1>${title}</h1>
          <p>${greeting}</p>
          <p>${body}</p>
          ${code ? `<div class="otp-box"><div class="otp-code">${code}</div></div>` : ""}
          ${note ? `<p style="font-size:13px;color:#64748B;">${note}</p>` : ""}
        </div>
        <div class="footer">
          SkillBridge – Peer-to-Peer Skill Exchange Platform. If you did not request this email, you can safely ignore it.
        </div>
      </div>
    </body>
    </html>
  `;
};

const sendEmail = async ({ to, subject, text, html, devMeta }) => {
  if (!isMailConfigured()) {
    // Graceful development fallback: log delivery status without exposing passwords
    if (process.env.NODE_ENV !== "production") {
      console.log(`[MAIL DEV MODE] To: ${to} | Subject: ${subject}`);
      if (devMeta?.otp) {
        console.log(`[MAIL DEV MODE] OTP (${devMeta.purpose || "code"}) for ${to}: ${devMeta.otp}`);
      }
      return { delivered: false, mode: "console_dev" };
    }
    throw new Error("Email service is not configured on the server.");
  }

  const transporter = getTransporter();
  const from = process.env.EMAIL_FROM || process.env.EMAIL_USER || process.env.EMAIL;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, mode: "smtp" };
};

const sendOtpEmail = async ({ to, username, otp, purpose = "verify_email" }) => {
  const isReset = purpose === "reset_password";
  const subject = isReset
    ? "SkillBridge – Password Reset Verification Code"
    : "SkillBridge – Verify Your Email Address";
  const title = isReset ? "Reset your password" : "Verify your email";
  const greeting = username ? `Hi ${username},` : "Hello,";
  const body = isReset
    ? "We received a request to reset your SkillBridge password. Enter the 6-digit verification code below to set a new password."
    : "Welcome to SkillBridge! Enter the 6-digit verification code below to verify your account and start exchanging skills.";
  const note = "This code expires in 5 minutes and can be used once. Do not share it with anyone.";

  const html = buildEmailTemplate({ title, greeting, body, code: otp, note });
  const text = `${greeting}\n\n${body}\n\nYour code: ${otp}\n\n${note}`;

  return sendEmail({ to, subject, text, html, devMeta: { otp, purpose } });
};

const sendNotificationEmail = async ({ to, subject, title, message }) => {
  if (!isMailConfigured()) {
    return { delivered: false, mode: "skipped_unconfigured" };
  }
  const html = buildEmailTemplate({
    title,
    greeting: "Hello,",
    body: message,
    note: "Log in to SkillBridge to view details and respond.",
  });
  return sendEmail({ to, subject, text: `${title}\n\n${message}`, html });
};

module.exports = { sendEmail, sendOtpEmail, sendNotificationEmail };

