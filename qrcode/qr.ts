const { mkdir } = require("node:fs/promises");
const path = require("node:path");
const QRCode = require("qrcode");
const sharp = require("sharp");

const stores = [
  ["app-store", "App Store", "https://apps.apple.com/in/app/print-campus/id6836199096"],
  ["google-play", "Google Play", "https://play.google.com/store/apps/details?id=app.printcampus"],
];

async function generateCodes() {
  const noBackground = process.argv.includes("--no-bg-logo");
  const logoFile = noBackground ? "pc-logo-black-nobg-png.png" : "pc-logo-black-png.png";
  const logoPath = path.join(__dirname, "../assets", logoFile);
  const scale = 24;
  const labeled = process.argv.includes("--labeled");
  const tightMargin = process.argv.includes("--tight-margin");
  const suffix = (labeled ? "-labeled" : "") + (noBackground ? "-nobg" : "") + (tightMargin ? "-tight" : "");
  const options = { errorCorrectionLevel: "H" as const, margin: tightMargin ? 1 : 4, scale };
  const outputDir = noBackground ? path.join(__dirname, "nobg") : __dirname;
  await mkdir(outputDir, { recursive: true });

  for (const [store, label, url] of stores) {
    const modules = QRCode.create(url, options).modules.size;
    const qr = await QRCode.toBuffer(url, options);

    // Cover an odd number of modules so the centered logo aligns with the grid.
    const badgeSize = (2 * Math.floor(modules / 10) + 1) * scale;
    const logoSize = badgeSize - (labeled ? 4 : 2) * scale;
    const logo = await sharp(logoPath)
      .trim()
      .resize(logoSize, logoSize, { fit: "contain", background: "white" })
      .flatten({ background: "white" })
      .png()
      .toBuffer();

    let badge;
    if (labeled) {
      const { data: caption, info } = await sharp({
        text: {
          text: `<span foreground="#152846" letter_spacing="650">${label}</span>`,
          font: "Segoe UI,sans-serif Semi-Bold 28",
          rgba: true,
        },
      })
        .resize({ width: badgeSize - scale, height: 32, fit: "inside", withoutEnlargement: true })
        .png()
        .toBuffer({ resolveWithObject: true });
      badge = await sharp({
        create: { width: badgeSize, height: badgeSize, channels: 3, background: "white" },
      })
        .composite([
          { input: logo, left: (badgeSize - logoSize) / 2, top: scale },
          { input: caption, left: Math.floor((badgeSize - info.width) / 2), top: badgeSize - scale - info.height },
        ])
        .png()
        .toBuffer();
    } else {
      badge = await sharp(logo)
        .extend({ top: scale, bottom: scale, left: scale, right: scale, background: "white" })
        .png()
        .toBuffer();
    }

    const output = path.join(outputDir, `print-campus-${store}${suffix}.png`);
    await sharp(qr).composite([{ input: badge, gravity: "centre" }]).png().toFile(output);
    console.log(output);
  }
}

generateCodes().catch((error: Error) => {
  console.error(error);
  process.exitCode = 1;
});
