const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const events = await prisma.event.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, events });
  } catch (error) {
    console.error('Erreur lecture événements :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de la lecture des événements.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, category, date, venue, simplePrice, vipPrice, description, imageUrl, mapImageUrl } = req.body;

    if (!title || !date || !venue || !simplePrice || !vipPrice) {
      return res.status(400).json({
        success: false,
        error: 'Titre, date, lieu, prix simple et prix VIP sont obligatoires.'
      });
    }

    const event = await prisma.event.create({
      data: {
        title,
        category,
        date,
        venue,
        simplePrice: Number(simplePrice),
        vipPrice: Number(vipPrice),
        description,
        imageUrl,
        mapImageUrl,
        createdById: req.user.userId
      }
    });

    res.status(201).json({ success: true, event });
  } catch (error) {
    console.error('Erreur création événement :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const eventId = parseInt(req.params.id, 10);
    if (isNaN(eventId)) {
      return res.status(400).json({ success: false, error: 'ID d\'événement invalide.' });
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return res.status(404).json({ success: false, error: 'Événement introuvable.' });
    }

    const orders = await prisma.order.findMany({ where: { eventId }, select: { id: true } });
    const orderIds = orders.map(o => o.id);

    if (orderIds.length > 0) {
      await prisma.ticket.deleteMany({ where: { orderId: { in: orderIds } } });
      await prisma.payment.deleteMany({ where: { orderId: { in: orderIds } } });
      await prisma.order.deleteMany({ where: { eventId } });
    }

    await prisma.event.delete({ where: { id: eventId } });

    res.json({ success: true, message: 'Événement supprimé avec succès.' });
  } catch (error) {
    console.error('Erreur suppression événement :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de la suppression de l\'événement.' });
  }
});

module.exports = router;

