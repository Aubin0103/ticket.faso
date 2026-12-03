const express = require('express');
const crypto = require('crypto');
const prisma = require('../lib/prisma');
const { createTicketData } = require('../lib/ticket');
const { sendTicketEmail } = require('../lib/email');

const router = express.Router();

router.post('/initiate', async (req, res) => {
  try {
    const { orderId, phoneNumber, provider } = req.body;
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });

    if (!order || order.status !== 'pending') {
      return res.status(400).json({ success: false, error: 'Commande invalide ou déjà traitée.' });
    }

    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: provider === 'wave' ? 'wave' : 'orange_money',
        phoneNumber: phoneNumber || order.buyerContact,
        amount: order.totalAmount,
        status: 'initiated'
      }
    });

    res.json({
      success: true,
      paymentId: payment.id,
      paymentUrl: null,
      message: 'Paiement initié. Suivez les instructions envoyées sur votre mobile.'
    });
  } catch (error) {
    console.error('Erreur initiation paiement :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de l\'initiation du paiement.' });
  }
});

router.post('/webhook', express.raw({ type: '*/*' }), async (req, res) => {
  try {
    const rawBody = req.body.toString('utf8');
    const signature = req.headers['x-token'] || req.headers['x-signature'];

    const expectedSignature = crypto
      .createHmac('sha256', process.env.CINETPAY_SECRET_KEY || '')
      .update(rawBody)
      .digest('hex');

    if (!signature || signature !== expectedSignature) {
      console.warn('Webhook rejeté : signature manquante ou invalide.');
      return res.status(401).send('Signature invalide');
    }

    const payload = JSON.parse(rawBody);
    const { orderId, transactionId, status } = payload;

    const existingPayment = await prisma.payment.findUnique({
      where: { providerTransactionId: transactionId }
    });
    if (existingPayment && existingPayment.status === 'succeeded') {
      return res.status(200).send('OK - déjà traité');
    }

    if (status !== 'ACCEPTED' && status !== 'SUCCESS') {
      await prisma.payment.updateMany({
        where: { orderId: Number(orderId) },
        data: { status: 'failed', providerTransactionId: transactionId, rawWebhookPayload: JSON.stringify(payload) }
      });
      await prisma.order.update({ where: { id: Number(orderId) }, data: { status: 'failed' } });
      return res.status(200).send('OK - échec enregistré');
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId: Number(orderId) },
        data: { status: 'succeeded', providerTransactionId: transactionId, rawWebhookPayload: JSON.stringify(payload) }
      });

      const order = await tx.order.update({
        where: { id: Number(orderId) },
        data: { status: 'paid' },
        include: { event: true }
      });

      const { ticketRef, qrSignature } = createTicketData(order.id);
      const ticket = await tx.ticket.create({
        data: { orderId: order.id, ticketRef, qrSignature }
      });

      return { order, ticket };
    });

    await sendTicketEmail(result.order, result.ticket, result.order.event);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Erreur webhook paiement :', error);
    res.status(200).send('Erreur interne, voir logs serveur');
  }
});

module.exports = router;
