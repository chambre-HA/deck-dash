import { MODE_NAMES, RoundResult } from './game';
import { imageSources } from './images';

const W = 1080;
const H = 1350;

function load(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadCover(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null;
  for (const src of imageSources(url, 960)) {
    const img = await load(src);
    if (img) return img;
  }
  return null;
}

/** Draws the result as a 4:5 picture for chats and stories. */
export async function drawShareCard(result: RoundResult): Promise<Blob> {
  const [cover, logo] = await Promise.all([loadCover(result.coverImage), load('/deck_dash_logo.svg')]);
  const css = getComputedStyle(document.documentElement);
  const family = css.getPropertyValue('--face-display').trim() || 'sans-serif';
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2b5fc7';
  ctx.fillRect(0, 0, W, H);

  // The logo's two cards: a tilted one behind, the picture in front
  const cw = 560, ch = 640, cx = W / 2, cy = 520;
  const frame = (angle: number, dx: number) => {
    ctx.save();
    ctx.translate(cx + dx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 56);
    ctx.fill();
  };
  frame(0.13, 60);
  ctx.fillStyle = '#c9d8f6';
  ctx.beginPath();
  ctx.roundRect(-cw / 2 + 26, -ch / 2 + 26, cw - 52, ch - 52, 34);
  ctx.fill();
  ctx.restore();
  frame(-0.03, -20);
  ctx.beginPath();
  ctx.roundRect(-cw / 2 + 26, -ch / 2 + 26, cw - 52, ch - 52, 34);
  ctx.clip();
  ctx.fillStyle = '#16327a';
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  if (cover) {
    const scale = Math.max(cw / cover.naturalWidth, ch / cover.naturalHeight);
    const w = cover.naturalWidth * scale, h = cover.naturalHeight * scale;
    ctx.drawImage(cover, -w / 2, -ch / 2 - (h - ch) * 0.2, w, h);
  }
  ctx.restore();

  if (logo) {
    const w = 380;
    ctx.drawImage(logo, (W - w) / 2, 52, w, w * (logo.naturalHeight / logo.naturalWidth || 0.25));
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd93d';
  ctx.font = `italic 800 210px ${family}`;
  ctx.fillText(result.score.toLocaleString('en'), W / 2, 1050);
  ctx.fillStyle = '#fff';
  ctx.font = `italic 700 58px ${family}`;
  const title = result.mode === 'daily' ? 'Daily dash' : `${result.topicName}, ${MODE_NAMES[result.mode]}`;
  ctx.fillText(title, W / 2, 1130, W - 120);

  const answers = result.answers.slice(0, 40);
  const gap = Math.min(44, (W - 160) / answers.length);
  answers.forEach((answer, i) => {
    ctx.fillStyle = answer.correct ? '#ffd93d' : '#ff5a52';
    ctx.beginPath();
    ctx.roundRect(W / 2 + (i - answers.length / 2) * gap + gap * 0.14, 1185, gap * 0.72, 46, 6);
    ctx.fill();
  });

  ctx.fillStyle = '#fff';
  ctx.font = `600 38px ${family}`;
  ctx.fillText('deck-dash.vibeuncle.com', W / 2, 1302);

  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not draw the picture'))), 'image/png'));
}
