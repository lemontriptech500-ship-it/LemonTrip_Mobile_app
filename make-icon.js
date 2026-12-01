const sharp = require('sharp');

(async () => {
  const inner = await sharp('assets/images/icon.png').resize(640, 640).toBuffer();
  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: inner, gravity: 'center' }])
    .png()
    .toFile('assets/images/android-icon-foreground.png');
})();