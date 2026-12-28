import { dues, rupees, totalPaise, type VasooliEvent } from "@/lib/vasooli";
import { bhaiPicture } from "../art";
import { colourOf, initialOf } from "./People";

const W = 1080;
const PAD = 84;
const HEAD = 860;
const ROW = 236;
const FOOT = 180;

interface Words {
  total: string;
  even: string;
  by: string;
  stamp: string;
  name: (id: string) => string;
}

/** The settle-up picture people share: Bhai on top, then who pays whom along his gold chain. */
export async function drawBill(event: VasooliEvent, words: Words): Promise<Blob> {
  const moves = dues(event).filter((d) => !d.paid);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = HEAD + (moves.length ? moves.length * ROW : 360) + FOOT;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.querySelector(".rk")!).fontFamily;
  const font = (size: number, weight = 700) => `${weight} ${size}px ${family}`;
  const all = [event.title, words.total, words.even, words.by, words.stamp, ...event.people.map((p) => words.name(p.id)), "₹0123456789,."].join("");
  await Promise.all([document.fonts.load(font(60), all), document.fonts.load(font(44, 500), all)]).catch(() => {}); // system fonts still work

  /** Shrinks to fit first, then cuts the end off. */
  const write = (text: string, x: number, y: number, size: number, max: number, weight = 700) => {
    let s = size;
    do c.font = font(s, weight);
    while (c.measureText(text).width > max && (s -= 2) > size * 0.7);
    let shown = text;
    const letters = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].map((g) => g.segment);
    while (c.measureText(shown).width > max && letters.pop()) shown = `${letters.join("")}…`;
    c.fillText(shown, x, y);
  };

  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, canvas.height);
  c.textAlign = "center";

  const bhai = new Image();
  bhai.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(bhaiPicture())}`;
  await bhai.decode();
  c.drawImage(bhai, (W - 640) / 2, 24, 640, 612);
  c.fillStyle = "#9c1458";
  // His shirt starts 223 of 306 units down the picture and becomes the whole band.
  const shirt = 24 + (223 / 306) * 612;
  c.fillRect(0, shirt, (W - 640) / 2 + 2, HEAD - shirt);
  c.fillRect((W + 640) / 2 - 2, shirt, (W - 640) / 2 + 2, HEAD - shirt);
  c.fillRect(0, 630, W, HEAD - 630);
  c.fillStyle = "#fff";
  write(event.title, W / 2, 726, 76, W - PAD * 2);
  c.fillStyle = "#ffdc7d";
  write(`${words.total} ${rupees(totalPaise(event))}`, W / 2, 804, 48, W - PAD * 2);

  const left = PAD + 100;
  const right = W - left;
  moves.forEach((m, i) => {
    const y = HEAD + 124 + i * ROW;
    [[m.from, left], [m.to, right]].forEach(([id, x]) => {
      c.fillStyle = colourOf(event.people, id as string);
      c.beginPath();
      c.arc(x as number, y, 58, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff";
      c.font = font(56);
      c.fillText(initialOf(words.name(id as string)), x as number, y + 20);
      c.fillStyle = "#141c33";
      write(words.name(id as string), x as number, y + 112, 44, 260, 500);
    });
    c.fillStyle = "#141c33";
    write(rupees(m.paise), W / 2, y - 22, 68, right - left - 160);
    const end = right - 100;
    for (let x = left + 84; x < end - 24; x += 21) {
      c.beginPath();
      c.arc(x, y + 14, 8, 0, Math.PI * 2);
      c.fillStyle = "#ffbf1f";
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = "#c98300";
      c.stroke();
    }
    c.beginPath();
    c.moveTo(end - 18, y - 10);
    c.lineTo(end + 8, y + 14);
    c.lineTo(end - 18, y + 38);
    c.lineWidth = 10;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = "#c98300";
    c.stroke();
  });
  if (!moves.length) {
    c.fillStyle = "#141c33";
    write(words.even, W / 2, HEAD + 130, 68, W - PAD * 2);
    // The rubber stamp of a cleared account.
    c.save();
    c.translate(W / 2, HEAD + 265);
    c.rotate(-0.1);
    c.font = font(92);
    const w = c.measureText(words.stamp).width + 90;
    c.fillStyle = c.strokeStyle = "#9c1458";
    c.lineWidth = 10;
    c.beginPath();
    c.roundRect(-w / 2, -72, w, 144, 24);
    c.stroke();
    c.fillText(words.stamp, 0, 32);
    c.restore();
  }
  c.fillStyle = "#5b6072";
  write(words.by, W / 2, canvas.height - 64, 44, W - PAD * 2, 500);

  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/png"));
}
