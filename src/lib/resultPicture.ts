// Phase 4, P4-6: a result as a picture for WhatsApp Status (1080 x 1920). Drawn on a canvas in the visitor's browser: nothing is
// sent anywhere, and nothing about the visitor is in it. Layout from the prototype (data/p4.js, picture()). Loaded on the first click.

export interface PictureFacts {
  lang: 'en' | 'hi';
  /** "Assembly · 2023 result" */
  kicker: string;
  seat: string;
  /** State, or block, district and state of a village. */
  place: string;
  /** "won" / "जीतीं" */
  won: string;
  winner: string;
  party: string;
  /** Party colour. */
  colour: string;
  /** "by 321 votes", "won unopposed"; "" when the votes are not known. */
  by: string;
  /** The votes of both, only when both are known. */
  bars: { name: string; votes: number }[];
  /** "Close fight: won by 0.2 of every 100 votes", or "" */
  note: string;
  source: string;
}

const W = 1080;
const H = 1920;
const FONT = '"Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif';
const NAVY = '#0B1530';

/* ---------- colours that can be read ---------- */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (c: number[]) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const light = (c: number[]) => {
  const [r, g, b] = c.map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Moves a party colour towards black or white until it stands out from the background. */
function standOut(hex: string, background: string, towards: string, ratio: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return towards;
  let c = rgb(hex);
  const [bg, to] = [rgb(background), rgb(towards)];
  for (let i = 0; i < 12 && contrast(c, bg) < ratio; i++) c = c.map((x, k) => x + (to[k] - x) * 0.12);
  return hexOf(c);
}

/** The fonts must be there before the first letter is drawn, also the Devanagari ones for a Hindi name on an English page. */
async function fontsFor(text: string) {
  const wait = Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${FONT}`, text)));
  await Promise.race([wait, new Promise((r) => setTimeout(r, 4000))]).catch(() => undefined);
}

interface Block {
  lines: string[];
  size: number;
  weight: number;
}

export async function drawResult(o: PictureFacts): Promise<HTMLCanvasElement> {
  await fontsFor(Object.values(o).flat().map((v) => (typeof v === 'object' ? v.name : v)).join(' ') + ' 0123456789 Chunav Plus');
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext('2d')!;
  const hi = o.lang === 'hi';
  const font = (weight: number, size: number) => (x.font = `${weight} ${size}px ${FONT}`);

  /** Cuts a text into lines. Too many lines: smaller letters, down to min; still too many: "…" at the end. */
  const fit = (text: string, width: number, weight: number, size: number, min: number, max: number): Block => {
    let lines: string[] = [];
    for (; ; size -= 4) {
      font(weight, size);
      lines = [];
      let line = '';
      for (const word of text.split(' ')) {
        const longer = line ? `${line} ${word}` : word;
        if (line && x.measureText(longer).width > width) {
          lines.push(line);
          line = word;
        } else line = longer;
      }
      lines.push(line);
      if ((lines.length <= max && lines.every((l) => x.measureText(l).width <= width)) || size <= min) break;
    }
    if (lines.length > max) lines = [...lines.slice(0, max - 1), lines.slice(max - 1).join(' ')];
    lines = lines.map((l) => {
      if (x.measureText(l).width <= width) return l;
      while (l.length > 2 && x.measureText(`${l}…`).width > width) l = l.slice(0, -1);
      return `${l.trimEnd()}…`;
    });
    return { lines, size, weight };
  };
  /** Writes the lines, first baseline at y; gives back the last baseline. */
  const write = (b: Block, left: number, y: number, step: number) => {
    font(b.weight, b.size);
    b.lines.forEach((l, i) => x.fillText(l, left, y + i * step));
    return y + (b.lines.length - 1) * step;
  };
  const box = (left: number, top: number, width: number, height: number, r: number) => {
    x.beginPath();
    x.moveTo(left + r, top);
    x.arcTo(left + width, top, left + width, top + height, r);
    x.arcTo(left + width, top + height, left, top + height, r);
    x.arcTo(left, top + height, left, top, r);
    x.arcTo(left, top, left + width, top, r);
    x.closePath();
  };
  /** Icons are drawn as lines: every phone has another ✓ and ⚡. Path on a 24 x 24 grid. */
  const icon = (path: string, left: number, top: number, size: number, colour: string, fill: boolean) => {
    x.save();
    x.translate(left, top);
    x.scale(size / 24, size / 24);
    x.lineWidth = 3;
    x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = x.fillStyle = colour;
    const p = new Path2D(path);
    if (fill) x.fill(p);
    else x.stroke(p);
    x.restore();
  };

  // background with a soft light in the party's colour
  const down = x.createLinearGradient(0, 0, 0, H);
  down.addColorStop(0, NAVY);
  down.addColorStop(1, '#1E2A4A');
  x.fillStyle = down;
  x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(900, 380, 40, 900, 380, 700);
  glow.addColorStop(0, `${o.colour}66`);
  glow.addColorStop(1, `${o.colour}00`);
  x.fillStyle = glow;
  x.fillRect(0, 0, W, H);

  font(800, 46);
  x.fillStyle = '#fff';
  x.fillText('Chunav', 90, 150);
  const brand = x.measureText('Chunav ').width;
  x.fillStyle = '#FB923C';
  x.fillText('Plus', 90 + brand, 150);

  // what, where
  let y = 280;
  x.fillStyle = '#FDBA74';
  y = write(fit(o.kicker, 900, 700, 40, 32, 2), 90, y, 52);
  let seat = fit(o.seat, 900, 800, 150, 100, 1);
  if (seat.lines[0].endsWith('…') && !o.seat.endsWith('…')) seat = fit(o.seat, 900, 800, 130, 72, 2);
  x.fillStyle = '#fff';
  y = write(seat, 90, y + seat.size * (hi ? 1.12 : 1) + 20, seat.size * (hi ? 1.25 : 1.05));
  x.fillStyle = 'rgba(255,255,255,.75)';
  y = write(fit(o.place, 900, 600, 42, 32, 2), 90, y + Math.round(seat.size * 0.35) + 42, 54);

  // the winner
  const name = fit(o.winner, 840, 800, 96, 56, 2);
  const party = o.party ? fit(o.party, 840, 700, 44, 32, 2) : null;
  const by = o.by ? fit(o.by, 840, 800, 64, 40, 1) : null;
  const step = name.size * (hi || /[ऀ-ॿ]/.test(o.winner) ? 1.25 : 1.05);
  const top = y + 70;
  const height = 60 + 40 + 30 + name.size + (name.lines.length - 1) * step + (party ? 64 + (party.lines.length - 1) * 54 : 0) + (by ? 44 + by.size : 0) + 56;
  x.fillStyle = '#fff';
  box(60, top, 960, height, 48);
  x.fill();
  x.save();
  box(60, top, 960, height, 48);
  x.clip();
  x.fillStyle = o.colour;
  x.fillRect(60, top, 18, height);
  x.restore();
  let line = top + 100;
  icon('M5 12.5l4.5 4.5L19 7.5', 114, line - 36, 44, '#15803D', false);
  font(800, 40);
  x.fillStyle = '#15803D';
  x.fillText(o.won, 170, line);
  x.fillStyle = '#0F172A';
  line = write(name, 120, line + 30 + name.size, step);
  if (party) {
    x.fillStyle = standOut(o.colour, '#ffffff', '#000000', 4.5);
    line = write(party, 120, line + 64, 54);
  }
  if (by) {
    x.fillStyle = '#0F172A';
    write(by, 120, line + 44 + by.size, by.size);
  }
  y = top + height;

  // winner and runner-up
  if (o.bars.length === 2) {
    y += 90;
    const most = Math.max(...o.bars.map((b) => b.votes), 1);
    o.bars.forEach((b, i) => {
      const at = y + i * 140;
      x.fillStyle = '#fff';
      write(fit(b.name, 640, 700, 40, 30, 1), 90, at, 0);
      font(700, 40);
      x.textAlign = 'right';
      x.fillText(b.votes.toLocaleString('en-IN'), 990, at);
      x.textAlign = 'left';
      x.fillStyle = 'rgba(255,255,255,.15)';
      box(90, at + 24, 900, 30, 15);
      x.fill();
      x.fillStyle = i ? '#94A3B8' : standOut(o.colour, '#17213F', '#ffffff', 2.2);
      box(90, at + 24, Math.max(30, (900 * b.votes) / most), 30, 15);
      x.fill();
    });
    y += 140 + 54;
  }

  // close fight: never runs into the footer
  if (o.note) {
    const note = fit(o.note, 780, 800, 38, 28, 2);
    const h = note.lines.length * 48 + 36;
    const at = Math.min(y + 60, 1690 - h);
    x.fillStyle = '#FB923C';
    box(90, at, 900, h, 28);
    x.fill();
    icon('M13 2.5 4.5 13.5H11L10 21.5 19 10.5H12.5Z', 112, at + (h - 46) / 2, 46, NAVY, true);
    x.fillStyle = NAVY;
    write(note, 172, at + 18 + 38, 48);
  }

  font(700, 40);
  x.fillStyle = 'rgba(255,255,255,.9)';
  x.fillText(`${hi ? 'पूरा नतीजा' : 'Full result'}: chunavplus.com`, 90, 1770);
  x.fillStyle = 'rgba(255,255,255,.65)';
  write(fit(`${hi ? 'स्रोत' : 'Source'}: ${o.source}`, 900, 600, 30, 24, 2), 90, 1825, 38);
  return canvas;
}
