const express = require('express');
const prisma = require('../lib/prisma');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { eventId, buyerName, buyerContact, ticketType, quantity } = req.body;

    if (!eventId || !buyerName || !buyerContact || !quantity || quantity < 1) {
      return res.status(400).json({ success: false, error: 'Champs de commande invalides.' });
    }

    const event = await prisma.event.findUnique({ where: { id: Number(eventId) } });
    if (!event) {
      return res.status(404).json({ success: false, error: 'Événement introuvable.' });
    }

    const unitPrice = ticketType === 'vip' ? event.vipPrice : event.simplePrice;
    const totalAmount = unitPrice * Number(quantity);

    const order = await prisma.order.create({
      data: {
        eventId: event.id,
        buyerName,
        buyerContact,
        ticketType: ticketType === 'vip' ? 'vip' : 'simple',
        quantity: Number(quantity),
        unitPrice,
        totalAmount,
        status: 'pending'
      }
    });

    res.status(201).json({ success: true, order });
  } catch (error) {
    console.error('Erreur création commande :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
});

router.get('/:id/status', async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: Number(req.params.id) },
      include: { ticket: true, event: true }
    });

    if (!order) {
      return res.status(404).json({ success: false, error: 'Commande introuvable.' });
    }

    res.json({
      success: true,
      status: order.status,
      ticket: order.ticket
        ? { ticketRef: order.ticket.ticketRef, qrSignature: order.ticket.qrSignature }
        : null
    });
  } catch (error) {
    console.error('Erreur statut commande :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
});

module.exports = router;
