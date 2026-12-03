const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

function createTicketData(orderId) {
  const ticketRef = `TKT-${Date.now().toString(36).toUpperCase()}-${uuidv4().slice(0, 6).toUpperCase()}`;
  const qrSignature = signPayload(`${ticketRef}:${orderId}`);
  return { ticketRef, qrSignature };
}

function signPayload(payload) {
  return crypto
    .createHmac('sha256', process.env.TICKET_SIGNING_SECRET || 'change-me')
    .update(payload)
    .digest('hex');
}

function verifyTicketSignature(ticketRef, orderId, signature) {
  const expected = signPayload(`${ticketRef}:${orderId}`);
  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(signature || '');

  // timingSafeEqual lève une exception si les tailles diffèrent : on doit
  // les comparer avant, sinon une signature malformée fait planter la route.
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

module.exports = { createTicketData, verifyTicketSignature };
