export type ShareCardKind = 'cbt_mock' | 'weekly_sprint' | 'duel' | 'milestone';
export type ShareCardTheme = 'emerald_dark' | 'ivory_light';

export interface ShareCardBreakdownRow {
  label: string;
  valueText: string;
  ratio: number; // 0 to 1
}

export interface ShareCardStatItem {
  label: string;
  value: string;
}

export interface ShareCardPayload {
  kind: ShareCardKind;
  studentName: string;
  kicker: string;
  headline: string;
  heroScore: string;
  heroSublabel: string;
  badgeLine: string;
  breakdown?: ShareCardBreakdownRow[];
  stats?: ShareCardStatItem[];
  challengePrompt: string;
  shareUrl: string;
  codeLabel?: string;
  codeValue?: string;
  filenameSlug: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function formatDisplayUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const pathAndQuery = `${u.pathname === '/' ? '' : u.pathname}${u.search}`;
    const combined = `${u.host}${pathAndQuery}`;
    return combined.length > 46 ? `${combined.slice(0, 43)}...` : combined;
  } catch {
    return rawUrl.length > 46 ? `${rawUrl.slice(0, 43)}...` : rawUrl;
  }
}

/**
 * Renders a crisp 1080x1350 (4:5 portrait) WhatsApp Status & group chat PNG scorecard.
 */
export async function renderShareCardCanvas(
  payload: ShareCardPayload,
  theme: ShareCardTheme = 'emerald_dark'
): Promise<HTMLCanvasElement> {
  // Ensure web fonts (Fraunces / Plus Jakarta Sans / IBM Plex Mono) are ready if loaded
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // ignore font loading timeout
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const isDark = theme === 'emerald_dark';
  const palette = isDark
    ? {
        bgTop: '#071512',
        bgBottom: '#0B1220',
        surface: '#0F1C1E',
        surfaceAlt: '#132528',
        border: 'rgba(148, 163, 184, 0.22)',
        accent: '#10B981',
        accentSoft: 'rgba(16, 185, 129, 0.16)',
        accentText: '#6EE7B7',
        gold: '#F59E0B',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        barTrack: 'rgba(148, 163, 184, 0.18)',
      }
    : {
        bgTop: '#F7F8F6',
        bgBottom: '#EEF3F0',
        surface: '#FFFFFF',
        surfaceAlt: '#F3F7F5',
        border: '#D7E2DC',
        accent: '#0B6E4F',
        accentSoft: 'rgba(11, 110, 79, 0.09)',
        accentText: '#0B6E4F',
        gold: '#B45309',
        textPrimary: '#0F172A',
        textSecondary: '#334155',
        textMuted: '#64748B',
        barTrack: '#E2E8F0',
      };

  // 1. Background canvas gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural radial highlight in upper-right
  const glow = ctx.createRadialGradient(width * 0.85, 120, 40, width * 0.85, 120, 560);
  glow.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(11, 110, 79, 0.10)');
  glow.addColorStop(1, 'rgba(11, 110, 79, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural hairline grid in background
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 90; gx < width; gx += 90) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 90; gy < height; gy += 90) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Outer editorial frame border
  const pad = 64;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 36);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top Brand Bar
  ctx.fillStyle = palette.accent;
  drawRoundedRect(ctx, pad, 78, 52, 52, 14);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Fraunces", Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', pad + 17, 105);

  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 34px "Fraunces", Georgia, serif';
  ctx.fillText('SmartYou', pad + 68, 105);

  const dateStr = new Date().toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillStyle = palette.textMuted;
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`WAEC · JAMB · ${dateStr}`, width - pad, 105);
  ctx.textAlign = 'left';

  // Hairline divider
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 156);
  ctx.lineTo(width - pad, 156);
  ctx.stroke();

  // 3. Kicker + Headline
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.accentText;
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.kicker.toUpperCase(), pad, 188);

  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 50px "Fraunces", Georgia, serif';
  const headlineLines = wrapTextLines(ctx, payload.headline, width - pad * 2, 2);
  let y = 232;
  for (const line of headlineLines) {
    ctx.fillText(line, pad, y);
    y += 62;
  }

  // Student attribution line
  ctx.fillStyle = palette.textSecondary;
  ctx.font = '500 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${payload.studentName}  ·  ${payload.badgeLine}`, pad, y + 6);
  y += 58;

  // 4. Dominant Hero Score Card
  const heroBoxY = y;
  const heroBoxH = 248;
  drawRoundedRect(ctx, pad, heroBoxY, width - pad * 2, heroBoxH, 28);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left subtle accent stripe bar inside top of box
  drawRoundedRect(ctx, pad + 36, heroBoxY + 32, 68, 6, 3);
  ctx.fillStyle = palette.accent;
  ctx.fill();

  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 96px "IBM Plex Mono", monospace';
  ctx.fillText(payload.heroScore, pad + 36, heroBoxY + 56);

  ctx.fillStyle = palette.accentText;
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.heroSublabel, pad + 36, heroBoxY + 178);

  if (payload.codeLabel && payload.codeValue) {
    const codeBoxW = 280;
    const codeBoxH = 128;
    const codeBoxX = width - pad - codeBoxW - 32;
    const codeBoxY = heroBoxY + 60;
    drawRoundedRect(ctx, codeBoxX, codeBoxY, codeBoxW, codeBoxH, 20);
    ctx.fillStyle = palette.accentSoft;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.textMuted;
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(payload.codeLabel.toUpperCase(), codeBoxX + codeBoxW / 2, codeBoxY + 26);

    ctx.fillStyle = palette.textPrimary;
    ctx.font = '700 40px "IBM Plex Mono", monospace';
    ctx.fillText(payload.codeValue, codeBoxX + codeBoxW / 2, codeBoxY + 58);
    ctx.textAlign = 'left';
  }

  y = heroBoxY + heroBoxH + 34;

  // 5. Stats Strip (if provided)
  if (payload.stats && payload.stats.length > 0) {
    const visibleStats = payload.stats.slice(0, 3);
    const gap = 20;
    const colW = (width - pad * 2 - gap * (visibleStats.length - 1)) / visibleStats.length;
    const statH = 114;

    visibleStats.forEach((st, idx) => {
      const sx = pad + idx * (colW + gap);
      drawRoundedRect(ctx, sx, y, colW, statH, 20);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = palette.textMuted;
      ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.label, sx + 24, y + 22);

      ctx.fillStyle = palette.textPrimary;
      ctx.font = '700 32px "IBM Plex Mono", monospace';
      ctx.fillText(st.value, sx + 24, y + 56);
    });

    y += statH + 32;
  }

  // 6. Subject / Metric Breakdown Bars (if provided)
  if (payload.breakdown && payload.breakdown.length > 0) {
    const rows = payload.breakdown.slice(0, 4);
    const boxH = 44 + rows.length * 76 + 16;
    drawRoundedRect(ctx, pad, y, width - pad * 2, boxH, 24);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.textMuted;
    ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PERFORMANCE BREAKDOWN', pad + 32, y + 24);

    let ry = y + 64;
    for (const row of rows) {
      const clampedRatio = Math.max(0.04, Math.min(1, row.ratio));
      ctx.fillStyle = palette.textPrimary;
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(row.label, pad + 32, ry);

      ctx.fillStyle = palette.accentText;
      ctx.font = '700 24px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(row.valueText, width - pad - 32, ry);
      ctx.textAlign = 'left';

      const barX = pad + 32;
      const barY = ry + 36;
      const barW = width - pad * 2 - 64;
      const barH = 14;
      drawRoundedRect(ctx, barX, barY, barW, barH, 7);
      ctx.fillStyle = palette.barTrack;
      ctx.fill();

      drawRoundedRect(ctx, barX, barY, Math.max(20, barW * clampedRatio), barH, 7);
      ctx.fillStyle = clampedRatio >= 0.7 ? palette.accent : clampedRatio >= 0.45 ? palette.gold : '#EF4444';
      ctx.fill();

      ry += 74;
    }
  }

  // 7. Bottom Viral Challenge & Link Footer (anchored near bottom)
  const footerH = 196;
  const footerY = height - 36 - 28 - footerH;
  drawRoundedRect(ctx, pad, footerY, width - pad * 2, footerH, 24);
  ctx.fillStyle = palette.surfaceAlt;
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 28px "Fraunces", Georgia, serif';
  const promptLines = wrapTextLines(ctx, payload.challengePrompt, width - pad * 2 - 64, 2);
  let fy = footerY + 28;
  for (const pl of promptLines) {
    ctx.fillText(pl, pad + 32, fy);
    fy += 36;
  }

  ctx.fillStyle = palette.accentText;
  ctx.font = '600 23px "IBM Plex Mono", monospace';
  ctx.fillText(formatDisplayUrl(payload.shareUrl), pad + 32, footerY + footerH - 58);

  ctx.fillStyle = palette.textMuted;
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Verified on SmartYou · Free Diagnostic', width - pad - 32, footerY + footerH - 55);
  ctx.textAlign = 'left';

  return canvas;
}

export async function renderShareCardBlob(
  payload: ShareCardPayload,
  theme: ShareCardTheme = 'emerald_dark'
): Promise<Blob> {
  const canvas = await renderShareCardCanvas(payload, theme);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not export PNG card'));
      },
      'image/png',
      0.96
    );
  });
}

export function buildWhatsAppShareText(payload: ShareCardPayload): string {
  const lines = [
    `*${payload.headline}* — ${payload.heroScore}`,
    `${payload.heroSublabel} (${payload.studentName})`,
  ];
  if (payload.codeLabel && payload.codeValue) {
    lines.push(`${payload.codeLabel}: *${payload.codeValue}*`);
  }
  lines.push('');
  lines.push(payload.challengePrompt);
  lines.push(payload.shareUrl);
  return lines.join('\n');
}

export function triggerPngDownload(blob: Blob, filenameSlug: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameSlug}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
