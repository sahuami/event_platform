const nodemailer = require('nodemailer');

let cachedTransporter = null;
let usingEthereal = false;

async function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return cachedTransporter;
  }

  // Fallback to Ethereal test inbox in local dev when SMTP credentials are not configured
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    usingEthereal = true;
    return cachedTransporter;
  } catch (err) {
    console.warn('Email transporter unavailable, falling back to console log:', err.message);
    return null;
  }
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendRegistrationConfirmation({
  toEmail,
  participantName,
  registrationCode,
  eventTitle,
  eventDate,
  startTime,
  venueText,
  ticketName,
  organizationName,
}) {
  const subject = `Registration Confirmed: ${eventTitle} (${registrationCode})`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1f2937; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
      <div style="background: #1e293b; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: #94a3b8;">${escapeHtml(organizationName)}</p>
        <h2 style="margin: 6px 0 0; font-size: 20px;">You're registered for ${escapeHtml(eventTitle)}</h2>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0;">Hi ${escapeHtml(participantName)},</p>
        <p>Your registration has been confirmed. Please keep your registration ID handy at the event check-in.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; margin: 18px 0;">
          <p style="margin: 0 0 8px;"><strong>Registration ID:</strong> ${escapeHtml(registrationCode)}</p>
          <p style="margin: 0 0 8px;"><strong>Ticket Category:</strong> ${escapeHtml(ticketName)}</p>
          <p style="margin: 0 0 8px;"><strong>Date & Time:</strong> ${escapeHtml(eventDate)} at ${escapeHtml(startTime)}</p>
          <p style="margin: 0;"><strong>Location:</strong> ${escapeHtml(venueText)}</p>
        </div>
        <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">If you have any questions, please reach out directly to the event organizer.</p>
      </div>
    </div>
  `;

  try {
    const transporter = await getTransporter();
    if (!transporter) {
      console.log(`[Email Fallback] To: ${toEmail} | Subject: ${subject} | Code: ${registrationCode}`);
      return { sent: false, previewUrl: null };
    }

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"EventDesk" <no-reply@eventdesk.local>',
      to: toEmail,
      subject,
      html,
    });

    const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) {
      console.log(`[Ethereal Email Preview] ${previewUrl}`);
    }
    return { sent: true, previewUrl };
  } catch (err) {
    console.error('Failed to send confirmation email:', err.message);
    return { sent: false, previewUrl: null };
  }
}

module.exports = { sendRegistrationConfirmation };
