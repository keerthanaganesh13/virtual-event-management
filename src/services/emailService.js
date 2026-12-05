const { createEmailTransport } = require('../config/emailConfig');

async function sendRegistrationConfirmation(attendee, event) {
  const transport = createEmailTransport();
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: attendee.email,
    subject: `Registration confirmed: ${event.title}`,
    text: [
      `Hello ${attendee.name},`,
      '',
      `Your registration for "${event.title}" is confirmed.`,
      `Date: ${event.date}`,
      `Time: ${event.time}`,
    ].join('\n'),
  });
}

module.exports = { sendRegistrationConfirmation };
