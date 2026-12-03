const express = require('express');
const prisma = require('../lib/prisma');

const router = express.Router();

// Route de vérification de la validité d'un billet (scan du QR Code)
router.get('/verify/:ticketRef', async (req, res) => {
  try {
    const { ticketRef } = req.params;

    if (!ticketRef) {
      return res.status(400).json({ success: false, valid: false, error: 'Référence du billet manquante.' });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { ticketRef },
      include: {
        order: {
          include: {
            event: true
          }
        }
      }
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: 'Billet inexistant ou invalide.'
      });
    }

    res.json({
      success: true,
      valid: true,
      ticket: {
        ticketRef: ticket.ticketRef,
        qrSignature: ticket.qrSignature,
        createdAt: ticket.createdAt,
        order: {
          buyerName: ticket.order.buyerName,
          buyerContact: ticket.order.buyerContact,
          ticketType: ticket.order.ticketType,
          quantity: ticket.order.quantity,
          status: ticket.order.status,
          event: {
            title: ticket.order.event.title,
            date: ticket.order.event.date,
            venue: ticket.order.event.venue
          }
        }
      }
    });
  } catch (error) {
    console.error('Erreur vérification billet :', error);
    res.status(500).json({ success: false, valid: false, error: 'Erreur serveur lors de la vérification du billet.' });
  }
});

module.exports = router;
