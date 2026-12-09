import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import sharp from "sharp";

const directory = import.meta.dirname;
const logoPath = join(directory, "../../assets/pc-logo-black-nobg-png.png");
const pixelsPerModule = 24;

const stores = {
  "app-store": "https://apps.apple.com/in/app/print-campus/id6836199096",
  "google-play": "https://play.google.com/store/apps/details?id=app.printcampus",
};

const styles = {
  classic: { shape: "square", color: "#131313" },
  rounded: { shape: "rounded", color: "#142846", roundedEyes: true },
  dots: { shape: "dot", color: "#173767", roundedEyes: true },
  gradient: { shape: "rounded", color: "#9b4212", gradientTo: "#ac1648", roundedEyes: true },
  diamond: { shape: "diamond", color: "#45266b" },
  capsule: { shape: "capsule", color: "#07504b", roundedEyes: true },
  "round-medallion": { shape: "dot", color: "#142846", roundedEyes: true, medallion: true },
  "reverse-navy": { shape: "square", color: "#ffffff", background: "#142846" },
};

function drawModules(modules, shape, finderOrigins) {
  const elements = [];
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      const inFinder = finderOrigins.some(([x, y]) =>
        column >= x && column < x + 7 && row >= y && row < y + 7,
      );
      if (inFinder || !modules.get(row, column)) continue;

      if (shape === "square" || modules.isReserved(row, column)) {
        elements.push(`<rect x="${column}" y="${row}" width="1" height="1"/>`);
      } else if (shape === "dot") {
        elements.push(`<circle cx="${column + 0.5}" cy="${row + 0.5}" r=".46"/>`);
      } else if (shape === "diamond") {
        elements.push(`<rect x="${column + .15}" y="${row + .15}" width=".7" height=".7"
          transform="rotate(45 ${column + .5} ${row + .5})"/>`);
      } else if (shape === "capsule") {
        const start = column;
        while (column + 1 < modules.size &&
          !modules.isReserved(row, column + 1) && modules.get(row, column + 1)) {
          column++;
        }
        elements.push(`<rect x="${start + .04}" y="${row + .05}" width="${column - start + .92}"
          height=".9" rx=".45"/>`);
      } else {
        elements.push(`<rect x="${column + .02}" y="${row + .02}" width=".96" height=".96" rx=".23"/>`);
      }
    }
  }
  return elements.join("");
}

function drawCode(modules, style) {
  const { size } = modules;
  const background = style.background ?? "#ffffff";
  const quietZone = 1;
  const qrWidth = size + 2 * quietZone;
  const width = style.medallion ? Math.ceil(qrWidth * Math.SQRT2) + 2 : qrWidth;
  const offset = (width - size) / 2;
  const center = width / 2;
  const finderOrigins = [[0, 0], [size - 7, 0], [0, size - 7]];
  const radius = style.roundedEyes ? 1.35 : 0;
  const finders = finderOrigins.map(([x, y]) => `
    <rect x="${x}" y="${y}" width="7" height="7" rx="${radius}"/>
    <rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${radius * .65}" fill="${background}"/>
    <rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${radius * .55}"/>`).join("");
  const gradient = style.gradientTo ? `
    <defs><linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">
      <stop stop-color="${style.color}"/><stop offset="1" stop-color="${style.gradientTo}"/>
    </linearGradient></defs>` : "";
  const rim = style.medallion
    ? `<circle cx="${center}" cy="${center}" r="${center - .9}" fill="none" stroke="${style.color}" stroke-width=".8"/>`
    : "";
  const badgeWidth = 2 * Math.floor(size / 10) + 1;
  const badgePosition = center - badgeWidth / 2;

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width}"
    width="${width * pixelsPerModule}" height="${width * pixelsPerModule}">
    ${gradient}
    <rect width="${width}" height="${width}" fill="${background}"/>
    ${rim}
    <g transform="translate(${offset} ${offset})" fill="${style.gradientTo ? "url(#ink)" : style.color}">
      ${drawModules(modules, style.shape, finderOrigins)}
      ${finders}
    </g>
    <rect x="${badgePosition}" y="${badgePosition}" width="${badgeWidth}" height="${badgeWidth}"
      rx="1.5" fill="white"/>
  </svg>`);
}

const appLink = process.argv.includes("--app-link");
const destinations = appLink ? { "app-link": "https://app.printcampus.in/app" } : stores;
const outputRoot = appLink ? join(directory, "..") : directory;

for (const [destination, url] of Object.entries(destinations)) {
  const outputDir = join(outputRoot, destination);
  await mkdir(outputDir, { recursive: true });

  const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
  const logoSize = (2 * Math.floor(modules.size / 10) - 1) * pixelsPerModule;
  const logo = await sharp(logoPath).trim().resize(logoSize, logoSize, {
    fit: "contain",
    background: "transparent",
  }).png().toBuffer();

  for (const [name, style] of Object.entries(styles)) {
    const output = join(outputDir, `print-campus-${destination}-${name}.png`);
    await sharp(drawCode(modules, style))
      .composite([{ input: logo, gravity: "centre" }])
      .png()
      .toFile(output);
    console.log(output);
  }
}
