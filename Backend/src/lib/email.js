const nodemailer = require('nodemailer');
const prisma = require('./prisma');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendEmail({ to, subject, html, type }) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html
    });

    await prisma.emailLog.create({
      data: { toAddress: to, subject, type, status: 'sent' }
    });
    return { success: true };
  } catch (error) {
    await prisma.emailLog.create({
      data: {
        toAddress: to,
        subject,
        type,
        status: 'failed',
        errorMsg: error.message
      }
    });
    return { success: false, error: error.message };
  }
}

async function sendVerificationEmail(user, verifyUrl) {
  return sendEmail({
    to: user.email,
    subject: 'Confirmez votre compte FasoTicket',
    type: 'verification',
    html: `
      <p>Bienvenue sur FasoTicket !</p>
      <p>Cliquez sur ce lien pour activer votre compte :</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>Ce lien expire dans 24 heures.</p>
    `
  });
}

async function sendTicketEmail(order, ticket, event) {
  return sendEmail({
    to: order.buyerContact,
    subject: `Votre billet — ${event.title}`,
    type: 'ticket',
    html: `
      <p>Bonjour ${order.buyerName},</p>
      <p>Votre paiement a été confirmé. Voici votre billet :</p>
      <ul>
        <li>Référence : ${ticket.ticketRef}</li>
        <li>Événement : ${event.title}</li>
        <li>Date : ${event.date}</li>
        <li>Lieu : ${event.venue}</li>
        <li>Type : ${order.ticketType === 'vip' ? 'VIP' : 'Simple'}</li>
        <li>Quantité : ${order.quantity}</li>
        <li>Total payé : ${order.totalAmount} FCFA</li>
      </ul>
      <p>Présentez ce billet à l'entrée.</p>
    `
  });
}

async function sendPasswordResetEmail(user, resetUrl) {
  return sendEmail({
    to: user.email,
    subject: 'Réinitialisation de votre mot de passe FasoTicket',
    type: 'password_reset',
    html: `
      <p>Bonjour,</p>
      <p>Cliquez sur ce lien pour réinitialiser votre mot de passe :</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
    `
  });
}

module.exports = { sendEmail, sendVerificationEmail, sendTicketEmail, sendPasswordResetEmail };