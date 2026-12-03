const sharp = require('sharp');
const jsqr = require('jsqr');
const fs = require('fs');

(async () => {
  const input = 'qr-clean.png';
  if (!fs.existsSync(input)) {
    console.error('Input not found:', input);
    process.exit(2);
  }

  try {
    const img = sharp(input).ensureAlpha().raw();
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    // jsqr expects Uint8ClampedArray
    const clamped = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
    const code = jsqr(clamped, info.width, info.height);
    if (code) {
      console.log('Decoded payload:', code.data);
      console.log('Location:', code.location);
    } else {
      console.log('No QR code detected or decode failed.');
    }
  } catch (err) {
    console.error('Decoding failed:', err);
    process.exit(1);
  }
})();
