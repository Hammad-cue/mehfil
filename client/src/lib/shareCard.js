// Draws a 1080×1920 story image (WhatsApp/Instagram size) of the mood and the pick.

const W = 1080;
const H = 1920;

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous'; // without CORS the canvas can't be exported, so we skip the poster
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Break text into lines that fit `maxWidth`, at most `maxLines` (the last one ends in …). */
function wrap(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/**
 * @param {{ mood: object, text?: string, pick?: object, playlistTitle?: string, songs?: object[] }} card
 * @returns {Promise<Blob>}
 */
export async function drawShareCard({ mood, text, pick, playlistTitle, songs = [] }) {
  await Promise.all(['400 100px Anton', '500 40px Oswald', '600 40px "DM Sans"', '400 40px "DM Sans"'].map((f) => document.fonts.load(f)));
  const poster = await loadImage(pick?.poster);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Background: the mood's colours with a soft glow.
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, mood.bg);
  bg.addColorStop(1, mood.deep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 760, 50, W / 2, 760, 700);
  glow.addColorStop(0, 'rgba(255,255,255,0.16)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  let y = 150;
  ctx.fillStyle = mood.ink;
  ctx.font = '400 54px Anton';
  ctx.fillText('MEHFIL', W / 2, y);

  y += 100;
  ctx.fillStyle = mood.accent;
  ctx.font = '500 38px Oswald';
  ctx.fillText("TONIGHT I'M FEELING", W / 2, y);
  y += 160;
  ctx.fillStyle = mood.ink;
  ctx.font = '400 170px Anton';
  ctx.fillText(mood.label.toUpperCase(), W / 2, y);

  if (text) {
    ctx.font = 'italic 400 40px "DM Sans"';
    ctx.fillStyle = mood.soft;
    for (const line of wrap(ctx, `“${text}”`, W - 220, 2)) {
      y += 60;
      ctx.fillText(line, W / 2, y);
    }
  }

  if (pick) {
    // The poster, framed in an arch like the app.
    const aw = 500;
    const ah = 620;
    const ax = (W - aw) / 2;
    const ay = y + 70;
    ctx.save();
    archPath(ctx, ax, ay, aw, ah);
    ctx.clip();
    if (poster) {
      const scale = Math.max(aw / poster.width, ah / poster.height);
      const pw = poster.width * scale;
      const ph = poster.height * scale;
      ctx.drawImage(poster, ax + (aw - pw) / 2, ay + (ah - ph) / 2, pw, ph);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(ax, ay, aw, ah);
    }
    ctx.restore();
    ctx.strokeStyle = '#FFD7A0';
    ctx.lineWidth = 4;
    archPath(ctx, ax - 16, ay - 16, aw + 32, ah + 32);
    ctx.stroke();

    y = ay + ah + 120;
    ctx.fillStyle = mood.ink;
    ctx.font = '400 92px Anton';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24;
    for (const line of wrap(ctx, pick.title.toUpperCase(), W - 160, 2)) {
      ctx.fillText(line, W / 2, y);
      y += 92;
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = mood.accent;
    ctx.font = '500 34px Oswald';
    const bits = [pick.type === 'tv' ? 'DRAMA' : 'FILM', pick.year, pick.region?.toUpperCase()].filter(Boolean);
    ctx.fillText(bits.join('  ·  '), W / 2, y + 4);
    y += 40;
  }

  if (songs.length) {
    y += 70;
    ctx.fillStyle = mood.accent;
    ctx.font = '500 34px Oswald';
    ctx.fillText((playlistTitle ? `PLAYLIST · ${playlistTitle}` : 'ON THE PLAYLIST').toUpperCase(), W / 2, y);
    ctx.font = '600 40px "DM Sans"';
    ctx.fillStyle = mood.ink;
    for (const s of songs.slice(0, pick ? 3 : 8)) {
      y += 62;
      ctx.fillText(wrap(ctx, `${s.title} — ${s.artist}`, W - 200, 1)[0], W / 2, y);
    }
  }

  ctx.fillStyle = mood.soft;
  ctx.font = '500 34px Oswald';
  ctx.fillText(`FIND YOURS ON ${window.location.host.toUpperCase()}`, W / 2, H - 110);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the card'))), 'image/jpeg', 0.9));
}

/** Share the image where the phone allows it (WhatsApp, Instagram…), otherwise download it. */
export async function shareImage(blob, title) {
  const file = new File([blob], 'mehfil.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err.name === 'AbortError') return 'cancelled';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mehfil.jpg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return 'downloaded';
}
