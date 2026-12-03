const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const prisma = require('../lib/prisma');
const { sendVerificationEmail } = require('../lib/email');

const router = express.Router();

// Protection contre le brute-force : 10 tentatives / 15 min / IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Trop de tentatives. Réessayez dans quelques minutes.' }
});

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Email valide et mot de passe de 8 caractères minimum requis.'
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.status === 'pending' && existing.emailVerifyToken) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
        const verifyUrl = `${frontendUrl}/verify-email.html?token=${existing.emailVerifyToken}`;
        const emailResult = await sendVerificationEmail(existing, verifyUrl);
        if (!emailResult.success) {
          return res.status(502).json({
            success: false,
            error: 'Impossible de renvoyer le mail de confirmation. Vérifiez la configuration SMTP.'
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Si ce compte doit être activé, un email de confirmation a été envoyé.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const emailVerifyToken = crypto.randomBytes(32).toString('hex');

    const user = await prisma.user.create({
      data: { email, passwordHash, emailVerifyToken, status: 'pending' }
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    const verifyUrl = `${frontendUrl}/verify-email.html?token=${emailVerifyToken}`;
    const emailResult = await sendVerificationEmail(user, verifyUrl);
    if (!emailResult.success) {
      return res.status(502).json({
        success: false,
        error: 'Compte créé, mais le mail de confirmation n’a pas pu être envoyé. Vérifiez la configuration SMTP.'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Compte créé. Vérifiez votre boîte mail pour l\'activer.'
    });
  } catch (error) {
    console.error('Erreur inscription :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de l\'inscription.' });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, error: 'Identifiants incorrects.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: 'Compte non activé. Vérifiez votre email.'
      });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role || 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      user: { id: user.id, email: user.email, role: user.role || 'user' }
    });
  } catch (error) {
    console.error('Erreur connexion :', error);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de la connexion.' });
  }
});

module.exports = router;


