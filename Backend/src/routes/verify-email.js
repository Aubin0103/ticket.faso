const express = require('express');
const prisma = require('../lib/prisma');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ success: false, error: 'Token manquant.' });
    }

    const user = await prisma.user.findFirst({ where: { emailVerifyToken: token } });
    if (!user) {
      return res.status(400).json({ success: false, error: 'Lien invalide ou déjà utilisé.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { status: 'active', emailVerifyToken: null }
    });

    res.json({ success: true, message: 'Compte activé, vous pouvez vous connecter.' });
  } catch (error) {
    console.error('Erreur vérification email :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur.' });
  }
});

module.exports = router;
