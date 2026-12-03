const QRCode = require('qrcode');
const fs = require('fs');

// Payload ticket — modifiable
const payload = {
  ticketId: "TKT-ABC123DEF4",
  uuid: "123e4567-e89b-12d3-a456-426655440000",
  event: "Concert de Sosky Lamelo",
  date: "2026-08-01",
  venue: "Théâtre populaire de Koudougou",
  holder: "Aubin BOUGMA",
  contact: "+226 70 00 00 00",
  qty: 1,
  total: "2000 FCFA",
  payment: "Orange Money",
  paymentPhone: "+226 70 00 00 00",
  txId: "OM-ABC123",
  digitalSignature: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  issuedAt: "2026-07-31T12:00:00.000Z",
  otpVerified: true,
  gatewayStatus: "CONFIRMED_BY_ORANGE_MONEY",
  status: "PAID"
};

const payloadString = JSON.stringify(payload);

// Helper to escape XML special characters for safe insertion into SVG
function escapeXml(unsafe) {
  if (unsafe == null) return '';
  return String(unsafe).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

(async () => {
  try {
    // 1) Generate a CLEAN SVG/PNG QR with a generous quiet zone and high resolution
    //    This version is intended to be scanned (no large central logo occluding modules).
    const svgClean = await QRCode.toString(payloadString, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 10
    });

    const qrCleanSvgPath = 'qr-clean.svg';
    fs.writeFileSync(qrCleanSvgPath, svgClean, 'utf8');
    console.log(`Generated ${qrCleanSvgPath}`);

    const qrCleanPngPath = 'qr-clean.png';
    await QRCode.toFile(qrCleanPngPath, payloadString, {
      type: 'png',
      width: 1200,
      margin: 10,
      errorCorrectionLevel: 'H',
      color: { dark: '#000000', light: '#ffffff' }
    });
    console.log(`Generated ${qrCleanPngPath}`);

    // 2) Create an aesthetic variant with a small unobtrusive logo (keeps central area small)
    const svg = svgClean;

    // 2) Insert a simple centered logo (white circle + initials) into the SVG
    //    Using percent coordinates keeps it scalable. Adjust r (radius) to change logo size.
    const logoSvg = `\n  <g id="ticket-logo">\n    <circle cx="50%" cy="50%" r="70" fill="#ffffff"/>\n    <text x="50%" y="52%" font-family="Arial, Helvetica, sans-serif" font-size="36" fill="#111111" text-anchor="middle" dominant-baseline="middle">TKT</text>\n  </g>\n`;

    // Insert a much smaller logo (radius ~36) to avoid covering many modules.
    // If a real logo file exists in the folder (logo.png or logo.svg), embed it as a data URI.
    let svgWithLogo;
    const logoPng = 'logo.png';
    const logoSvgFile = 'logo.svg';
    if (fs.existsSync(logoPng)) {
      const b64 = fs.readFileSync(logoPng).toString('base64');
      // compute overlay size relative to the QR viewBox so it remains proportional
      const vbParts = qrViewBox.split(/\s+/).map(Number);
      const vbX = vbParts[0] || 0;
      const vbY = vbParts[1] || 0;
      const vbW = (vbParts[2] || 256) - vbX;
      const vbH = (vbParts[3] || 256) - vbY;
      const overlaySize = Math.round(Math.min(vbW, vbH) * 0.18); // 18% of QR width/height
      const cx = vbX + vbW / 2;
      const cy = vbY + vbH / 2;
      const x = Math.round(cx - overlaySize / 2);
      const y = Math.round(cy - overlaySize / 2);

      const embeddedLogo = `\n  <g id="embedded-logo">\n    <circle cx="${cx}" cy="${cy}" r="${Math.round(overlaySize / 2) + 6}" fill="#ffffff"/>\n    <image x="${x}" y="${y}" width="${overlaySize}" height="${overlaySize}" href="data:image/png;base64,${b64}" preserveAspectRatio="xMidYMid slice"/>\n  </g>\n`;

      svgWithLogo = svg.replace('</svg>', `${embeddedLogo}</svg>`);
    } else if (fs.existsSync(logoSvgFile)) {
      // Inline the SVG logo contents (assume it's small and safe)
      const logoContents = fs.readFileSync(logoSvgFile, 'utf8');
      const vbParts = qrViewBox.split(/\s+/).map(Number);
      const vbX = vbParts[0] || 0;
      const vbY = vbParts[1] || 0;
      const vbW = (vbParts[2] || 256) - vbX;
      const vbH = (vbParts[3] || 256) - vbY;
      const overlaySize = Math.round(Math.min(vbW, vbH) * 0.18);
      const cx = vbX + vbW / 2;
      const cy = vbY + vbH / 2;
      const x = Math.round(cx - overlaySize / 2);
      const y = Math.round(cy - overlaySize / 2);

      const embeddedLogo = `\n  <g id="embedded-logo">\n    <circle cx="${cx}" cy="${cy}" r="${Math.round(overlaySize / 2) + 6}" fill="#ffffff"/>\n    <g transform="translate(${x}, ${y}) scale(${overlaySize / 100})">${logoContents}</g>\n  </g>\n`;
      svgWithLogo = svg.replace('</svg>', `${embeddedLogo}</svg>`);
    } else {
      // Fallback: small text-based logo used previously
      const smallLogoSvg = logoSvg.replace('r="70"', 'r="36"').replace('font-size="36"', 'font-size="20"');
      svgWithLogo = svg.replace('</svg>', `${smallLogoSvg}</svg>`);
    }

    // Save aesthetic SVG
    const svgPath = 'qr-test.svg';
    fs.writeFileSync(svgPath, svgWithLogo, 'utf8');
    console.log(`Generated ${svgPath}`);

    // Compose a more realistic ticket SVG and embed the QR inside
    const openingTagEnd = svg.indexOf('>');
    const closingTagStart = svg.lastIndexOf('</svg>');
    const qrInner = svg.slice(openingTagEnd + 1, closingTagStart);

    // Try to get the original viewBox from the CLEAN QR SVG so embedding scales correctly
    const viewBoxMatch = svg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>/);
    const qrViewBox = viewBoxMatch ? viewBoxMatch[1] : '0 0 256 256';

    const ticketSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="420" viewBox="0 0 1000 420">
  <style>
    .bg { fill: #f8f6f2; }
    .accent { fill: #ef6c00; }
    .muted { fill: #6b6b6b; font-family: Arial, Helvetica, sans-serif; }
    .title { font-size: 28px; font-weight: 700; fill: #111; }
    .large { font-size: 20px; fill: #111; }
    .small { font-size: 14px; fill: #333; }
    .ticket-id { font-family: monospace; font-size: 12px; fill: #222; }
    .tear { stroke: #ddd; stroke-dasharray: 4 6; }
  </style>

  <!-- Background -->
  <rect x="0" y="0" width="1000" height="420" rx="18" ry="18" class="bg"/>

  <!-- Left: QR area -->
  <g transform="translate(40,60)">
    <rect x="0" y="0" width="320" height="320" rx="12" ry="12" fill="#ffffff" stroke="#e6e6e6"/>
    <svg x="30" y="30" width="260" height="260" viewBox="${qrViewBox}">
${qrInner}
    </svg>
  </g>

  <!-- Right: Event details -->
  <g transform="translate(400,40)">
    <text x="0" y="34" class="title">${escapeXml(payload.event)}</text>
    <text x="0" y="68" class="large">${escapeXml(payload.venue)}</text>
    <text x="0" y="100" class="small muted">Date: <tspan class="large">${escapeXml(payload.date)}</tspan></text>
    <text x="0" y="130" class="small muted">Nom: <tspan class="large">${escapeXml(payload.holder)}</tspan></text>
    <text x="0" y="160" class="small muted">Quantité: <tspan class="large">${payload.qty}</tspan></text>
    <text x="0" y="190" class="small muted">Prix: <tspan class="large">${escapeXml(payload.total)}</tspan></text>

    <!-- Ticket meta box -->
    <rect x="0" y="210" width="520" height="100" rx="8" ry="8" fill="#ffffff" stroke="#efefef"/>
    <text x="16" y="245" class="small muted">Ticket ID</text>
    <text x="16" y="272" class="ticket-id">${escapeXml(payload.ticketId)}</text>
    <text x="400" y="272" class="small muted">Status</text>
    <text x="400" y="295" class="large accent">${escapeXml(payload.status)}</text>
  </g>

  <!-- Tear line -->
  <line x1="380" y1="20" x2="380" y2="400" class="tear"/>

</svg>`;

    const ticketPath = 'ticket.svg';
    fs.writeFileSync(ticketPath, ticketSvg, 'utf8');
    console.log(`Generated ${ticketPath}`);

    // Optionally render PNG if sharp is installed; otherwise skip and instruct installation
    try {
      const sharp = require('sharp');
      await sharp(Buffer.from(ticketSvg)).png({ quality: 90 }).toFile('ticket.png');
      console.log('Generated ticket.png');
    } catch (e) {
      console.log('`sharp` not available — skipping PNG render. Run `npm install sharp` to enable PNG output.');
    }

    // 5) Optional: try to decode a user-supplied image named `input-qr.png` if present.
    //    Uses `sharp` + `jsqr` if available. If not installed, instructions are shown.
    const inputPath = 'input-qr.png';
    if (fs.existsSync(inputPath)) {
      try {
        const sharp = require('sharp');
        const jsqr = require('jsqr');
        const img = sharp(inputPath).ensureAlpha().raw();
        const { data, info } = await img.toBuffer({ resolveWithObject: true });
        const code = jsqr(new Uint8ClampedArray(data), info.width, info.height);
        if (code) {
          console.log('Decoded input-qr.png ->', code.data);
        } else {
          console.log('Could not decode input-qr.png — it may be malformed or too stylized.');
        }
      } catch (err) {
        console.log('To enable image decoding, install: `npm install jsqr sharp` then re-run the script.');
      }
    } else {
      console.log('No `input-qr.png` found — to attempt decoding, place the problematic QR image at Front-end/input-qr.png and re-run.');
    }

    // 4) Print payload for debugging/inspection
    console.log(`Payload: ${payloadString}`);
  } catch (err) {
    console.error('QR generation failed:', err);
  }
})();
