// Draws every app icon from Bhai's own art. Run: node scripts/make-icons.cjs (needs Playwright; and Chrome; set PLAYWRIGHT to its path if it isn't installed here)
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const art = readFileSync(join(root, "src/components/shell/art.tsx"), "utf8");
const bhai = JSON.parse(art.match(/const BHAI = (".*");/)[1]);
const GOLD = "#ffbf1f";
const svg = (box, { bg = true, clip = "" } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><style>.m{opacity:0}.m-grin{opacity:1}</style>${clip}<g${clip ? ' clip-path="url(#c)"' : ""}>${bg ? `<path d="M-100-100H300V300H-100Z" fill="${GOLD}"/>` : ""}${bhai}<path d="M-60 222H260V300H-60Z" fill="#9c1458"/></g></svg>`;

const whole = "0 -6 200 200"; // what a launcher shows after it cuts the shape
const round = svg(whole, { clip: '<clipPath id="c"><circle cx="100" cy="94" r="100"/></clipPath>' });
const soft = svg(whole, { clip: '<clipPath id="c"><rect y="-6" width="200" height="200" rx="44"/></clipPath>' });
const layer = svg("-50 -56 300 300", { bg: false }); // Android cuts away the outer third

const onShirt = (part) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="#9c1458"/><svg x="${50 - part / 2}" y="${50 - part / 2}" width="${part}" height="${part}">${round}</svg></svg>`;

const res = "android/app/src/main/res";
const jobs = [["ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", svg(whole), 1024], ["src/app/apple-icon.png", svg(whole), 180], ["public/icon-512.png", svg(whole), 512]];
for (const n of ["", "-1", "-2"]) jobs.push([`ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`, onShirt(13), 2732]);
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }))
  jobs.push([`${res}/mipmap-${d}/ic_launcher.png`, soft, 48 * k], [`${res}/mipmap-${d}/ic_launcher_round.png`, round, 48 * k], [`${res}/mipmap-${d}/ic_launcher_foreground.png`, layer, 108 * k]);

(async () => {
  writeFileSync(join(root, "src/app/icon.svg"), soft);
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 2732, height: 2732 } });
  for (const [file, art, size] of jobs) {
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
    await page.screenshot({ path: join(root, file), clip: { x: 0, y: 0, width: size, height: size }, omitBackground: file.startsWith("android") });
  }
  await browser.close();
  console.log(`${jobs.length} icons drawn`);
})();
