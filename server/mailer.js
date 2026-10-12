/**
 * Zynora 2.0 Email Delivery Service (Nodemailer)
 * Sends real-time 6-digit verification codes to actual user & admin email addresses.
 * Supports Gmail, Brevo, SendGrid, Outlook, Amazon SES, or any custom SMTP server.
 */

const nodemailer = require('nodemailer');

function getTransporter() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '').trim();
  let pass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || process.env.EMAIL_PASS || '').trim();

  if (!user || !pass) {
    return null;
  }

  // If using Gmail, Google App Passwords are often copied with spaces (e.g. 'xxxx xxxx xxxx xxxx')
  // Automatically strip all spaces for seamless authentication
  if (user.toLowerCase().includes('@gmail.com') || process.env.GMAIL_USER || host.includes('gmail')) {
    pass = pass.replace(/\s+/g, '');
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });
  }

  // If custom SMTP host is explicitly provided
  if (host) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  // Generic fallback transport
  return nodemailer.createTransport({
    host: 'smtp.' + user.split('@')[1],
    port: 587,
    secure: false,
    auth: { user, pass }
  });
}

/**
 * Sends a real-time 6-digit verification code email
 * @param {string} toEmail - Destination user email address
 * @param {string} code - 6-digit verification OTP
 * @param {string} purpose - 'REGISTER' | 'RESET_PASSWORD'
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 */
async function sendVerificationEmail(toEmail, code, purpose = 'REGISTER') {
  const transporter = getTransporter();

  if (!transporter) {
    console.warn(`[Mailer] ⚠️ SMTP credentials not found in .env!`);
    console.warn(`[Mailer] To send real emails to ${toEmail}, set GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_HOST/USER/PASS) in your .env file.`);
    return {
      success: false,
      error: 'SMTP credentials not configured in .env. Please configure GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_HOST, SMTP_USER, SMTP_PASS) to deliver emails to actual inboxes.'
    };
  }

  const senderUser = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '').trim();
  const senderFrom = process.env.SMTP_FROM || `"Zynora 2.0" <${senderUser}>`;
  const subjectText = purpose === 'RESET_PASSWORD'
    ? `🔑 ${code} is your Zynora Password Reset Code`
    : `🔐 ${code} is your Zynora Email Verification Code`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0b0f19; margin: 0; padding: 24px; color: #1e293b; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
        .header { text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
        .logo-title { font-size: 22px; font-weight: 800; color: #1e293b; letter-spacing: -0.5px; }
        .logo-title span { color: #2563eb; }
        .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
        .code-box { font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #2563eb; background: #f8fafc; border: 2px dashed #93c5fd; border-radius: 8px; text-align: center; padding: 18px 24px; margin: 24px 0; font-family: monospace; }
        .footer { font-size: 12px; color: #94a3b8; text-align: center; margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <div class="logo-title">ZYNORA <span>2.0</span></div>
          <div class="subtitle">Zyngram Knowledge Intelligence Platform</div>
        </div>
        <p style="font-size: 15px; line-height: 1.5; color: #334155;">
          Hello,
        </p>
        <p style="font-size: 14px; line-height: 1.5; color: #475569;">
          ${purpose === 'RESET_PASSWORD'
            ? 'We received a request to reset the password for your Zynora account. Use the verification code below to complete your password update:'
            : 'Welcome to Zynora! Please verify your email address to complete your account registration:'}
        </p>
        <div class="code-box">${code}</div>
        <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
          ⏳ <strong>This code expires in 15 minutes.</strong><br>
          If you did not request this verification, you can safely ignore this email.
        </p>
        <div class="footer">
          © 2026 Zyngram Technology Platform. Secure Air-Gapped Intelligence.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const info = await transporter.sendMail({
      from: senderFrom,
      to: toEmail,
      subject: subjectText,
      text: `Your Zynora verification code is: ${code}. This code is valid for 15 minutes.`,
      html: htmlContent
    });

    console.log(`[Mailer] ✅ Real email dispatched successfully to ${toEmail}. Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Mailer] ❌ Failed to dispatch email to ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  sendVerificationEmail,
  getTransporter
};
