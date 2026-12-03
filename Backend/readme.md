# FasoTicket — Backend

## Démarrage

```bash
npm install
cp .env.example .env   # puis renseigner les valeurs (DB, SMTP, secrets)
npx prisma migrate dev --name init
npm run dev
```

Le serveur démarre sur `http://localhost:3000`.

## Configuration des inscriptions (Railway + Gmail)

1. Dans Railway, crée un service PostgreSQL dans le même projet que le backend.
2. Dans les variables du service backend, configure `DATABASE_URL` avec la référence Railway vers la base (par exemple `${{Postgres.DATABASE_URL}}`, en remplaçant `Postgres` par le nom réel du service de base).
3. Configure `FRONTEND_URL` avec l’URL publique du site. En développement local, utilise `http://localhost:8080`.
4. Pour Gmail, active la validation en deux étapes sur le compte expéditeur, puis crée un mot de passe d’application Google. N’utilise pas le mot de passe habituel du compte; enlève les espaces du mot de passe d’application avant de le saisir.
5. Configure `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER` avec l’adresse Gmail complète, `SMTP_PASS` avec le mot de passe d’application et `EMAIL_FROM` avec cette même adresse.
6. Dans Railway, redéploie le backend après avoir ajouté les variables. Le démarrage de production exécute déjà `prisma migrate deploy`.
7. En local, renseigne une vraie URL PostgreSQL dans `Backend/.env`, puis exécute `npx prisma migrate dev --name init` depuis `Backend`.
8. Teste une inscription avec une adresse que tu peux consulter : l’API crée le compte en attente et doit envoyer un lien vers `FRONTEND_URL/verify-email.html`. En cas d’échec SMTP, l’API renvoie maintenant une erreur au lieu d’annoncer un succès.

Ne publie jamais les valeurs de `DATABASE_URL`, `SMTP_PASS` ou des secrets JWT dans le dépôt ou dans un message.

## Architecture

- `src/routes/auth.js` — inscription, connexion, vérification email
- `src/routes/events.js` — liste et création d'événements
- `src/routes/orders.js` — création de commande (statut `pending`) et polling de statut
- `src/routes/payments.js` — initiation du paiement + **webhook** (seule route qui marque une commande comme payée)
- `src/routes/tickets.js` — vérification de billet à l'entrée (scan QR)

## Points importants

- **Le paiement n'est jamais confirmé par le navigateur.** Seul le webhook de l'agrégateur (`POST /api/payments/webhook`), après vérification de signature, fait passer une commande de `pending` à `paid`.
- **Idempotence** : `providerTransactionId` est unique en base, et le webhook vérifie `order.status === 'paid'` avant de retraiter — un webhook renvoyé deux fois ne crée pas deux billets.
- **QR codes signés en HMAC** (`src/lib/ticket.js`) — impossible à falsifier sans connaître `TICKET_SIGNING_SECRET`, qui ne quitte jamais le serveur.
- **Emails non bloquants** : un échec d'envoi (SMTP down) ne fait pas échouer le paiement — il est loggé pour renvoi manuel.

## Prochaines étapes suggérées

1. Remplacer l'exemple CinetPay par ton agrégateur définitif (PayDunya a une API similaire).
2. Ajouter un rate-limiting sur `/api/auth/login` (ex. `express-rate-limit`) contre le brute-force.
3. Ajouter une route `POST /api/auth/resend-verification`.
4. Déployer la base sur un service managé (Railway, Neon, Supabase) plutôt qu'en local.