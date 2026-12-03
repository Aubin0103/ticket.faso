const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const orderRoutes = require('./routes/orders');
const paymentRoutes = require('./routes/payments');
const verifyEmailRoutes = require('./routes/verify-email');
const ticketRoutes = require('./routes/tickets');

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(cors());

// Le webhook de paiement a besoin du corps BRUT (non parsé) pour vérifier la
// signature HMAC (voir src/routes/payments.js). On exclut donc cette route
// précise du parseur JSON global, sinon le corps est déjà consommé/déformé
// avant d'atteindre express.raw() et la signature ne correspond jamais.
app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') {
    return next();
  }
  express.json()(req, res, next);
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/verify-email', verifyEmailRoutes);
app.use('/api/tickets', ticketRoutes);

app.get('/', (req, res) => {
  res.send('FasoTicket backend opérationnel');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV || 'development' });
});

app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ success: false, error: 'Erreur interne du serveur.' });
});

app.listen(port, () => {
  console.log(`Backend FasoTicket démarré sur http://localhost:${port}`);
});
