import json
import qrcode


payload = {
    "ticketId": "TKT-ABC123DEF4",
    "uuid": "123e4567-e89b-12d3-a456-426655440000",
    "event": "Concert de Sosky Lamelo",
    "date": "2026-08-01",
    "venue": "Théâtre populaire de Koudougou",
    "holder": "Aubin BOUGMA",
    "contact": "+226 70 00 00 00",
    "qty": 1,
    "total": "2000 FCFA",
    "payment": "Orange Money",
    "paymentPhone": "+226 70 00 00 00",
    "txId": "OM-ABC123",
    "digitalSignature": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "issuedAt": "2026-07-31T12:00:00.000Z",
    "otpVerified": True,
    "gatewayStatus": "CONFIRMED_BY_ORANGE_MONEY",
    "status": "PAID"
}

payload_str = json.dumps(payload, ensure_ascii=False)
img = qrcode.make(payload_str)
img.save('qr-test.png')
print('Generated qr-test.png')
print(payload_str)

