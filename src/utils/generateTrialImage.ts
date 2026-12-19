import type { Product } from '../types/store';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildTrialFilename(product: Product): string {
  const slug = product.title
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 34);
  return `QubitLab_${slug}_Trial.png`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface GeneratedTrialAsset {
  blob: Blob;
  filename: string;
  sizeLabel: string;
  previewUrl: string;
}

export function generateProductTrialImage(
  product: Product,
  categoryName: string
): Promise<GeneratedTrialAsset> {
  return new Promise((resolve, reject) => {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas 2D context unavailable'));
      return;
    }

    const seed = hashString(product.id + product.title);

    // 1. Strict Obsidian Black base canvas (60%)
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle restrained lime ambient glow
    const orb = ctx.createRadialGradient(
      240 + (seed % 260),
      210,
      20,
      240 + (seed % 260),
      210,
      540
    );
    orb.addColorStop(0, 'rgba(163,230,53,0.18)');
    orb.addColorStop(1, 'rgba(9,9,11,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, W, H);

    // 3. Architectural hairline grid
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 4. Outer Matte Charcoal card
    drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 32);
    ctx.fillStyle = '#111114';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle lime accent top edge
    ctx.fillStyle = '#A3E635';
    ctx.fillRect(108, 56, 180, 4);

    // 5. QubitLab brand mark (lime square + black geometric mark)
    drawRoundedRect(ctx, 108, 108, 54, 54, 14);
    ctx.fillStyle = '#A3E635';
    ctx.fill();
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 4;
    ctx.strokeRect(120, 120, 22, 22);
    ctx.fillStyle = '#09090B';
    ctx.fillRect(138, 138, 14, 14);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.fillText('Qubit', 178, 146);
    const qubitW = ctx.measureText('Qubit').width;
    ctx.fillStyle = '#A3E635';
    ctx.fillText('Lab', 178 + qubitW, 146);

    // 6. TRIAL PREVIEW ASSET badge (Lime bg, Pitch Black bold text)
    const badgeText = 'TRIAL PREVIEW ASSET';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    const bw = ctx.measureText(badgeText).width + 44;
    drawRoundedRect(ctx, W - 108 - bw, 114, bw, 44, 22);
    ctx.fillStyle = '#A3E635';
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.fillText(badgeText, W - 108 - bw + 22, 142);

    // 7. Category label
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#A3E635';
    ctx.fillText(categoryName.toUpperCase(), 108, 252, W - 216);

    // 8. Product Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 58px "Bricolage Grotesque", system-ui, sans-serif';
    const titleLines = wrapText(ctx, product.title, W - 216).slice(0, 3);
    let yCursor = 336;
    for (const line of titleLines) {
      ctx.fillText(line, 108, yCursor);
      yCursor += 68;
    }

    // 9. Description
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
    const descLines = wrapText(ctx, product.description, W - 216).slice(0, 3);
    yCursor += 14;
    for (const line of descLines) {
      ctx.fillText(line, 108, yCursor);
      yCursor += 38;
    }

    // 10. Clean unboxed format metadata
    const fy = yCursor + 34;
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('VIDEO  ·  TEXT  ·  NOTES  ·  CODE', 108, fy);

    // 11. Code metadata card
    const panelY = fy + 44;
    const panelH = 380;
    drawRoundedRect(ctx, 108, panelY, W - 216, panelH, 22);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#71717A';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(`pack_id: ${product.id.toUpperCase()}  ·  ${product.format}`, 140, panelY + 46);

    const codeLines = [
      `// QubitLab Verified Trial Asset`,
      `export const pack = {`,
      `  id: "${product.id}",`,
      `  priceINR: ${product.price},`,
      `  format: "${product.format}",`,
      `  status: "UNLOCKED",`,
      `  includes: ["Video", "Text", "Notes", "Code"]`,
      `};`,
    ];
    ctx.font = '500 22px "JetBrains Mono", monospace';
    codeLines.forEach((line, idx) => {
      const ly = panelY + 106 + idx * 34;
      ctx.fillStyle =
        idx === 0
          ? '#71717A'
          : idx === 5
          ? '#A3E635'
          : '#F4F4F5';
      ctx.fillText(line, 140, ly);
    });

    // Minimal unique geometric bars on right side
    for (let i = 0; i < 5; i++) {
      const barW = 48 + (((seed >> (i * 3)) % 6) * 20);
      const bx = W - 148 - barW;
      const by = panelY + 124 + i * 38;
      drawRoundedRect(ctx, bx, by, barW, 14, 7);
      ctx.fillStyle = i === 0 || i === 3 ? '#A3E635' : 'rgba(255,255,255,0.12)';
      ctx.fill();
    }

    // 12. Highlight line
    const hlY = panelY + panelH + 46;
    ctx.fillStyle = '#D4D4D8';
    ctx.font = '500 23px "DM Sans", system-ui, sans-serif';
    const firstHighlight = product.highlights[0] ?? 'Structured, exam & interview ready.';
    ctx.fillText(`+  ${firstHighlight}`, 108, hlY, W - 216);

    // 13. Footer divider & text
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(108, H - 154);
    ctx.lineTo(W - 108, H - 154);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Unlocked via QubitLab · Build Smarter, Faster.', 108, H - 104);

    ctx.fillStyle = '#A3E635';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    const statusTxt = `₹${product.price} PAID`;
    const sw = ctx.measureText(statusTxt).width;
    ctx.fillText(statusTxt, W - 108 - sw, H - 104);

    const filename = buildTrialFilename(product);
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG blob'));
        return;
      }
      const previewUrl = URL.createObjectURL(blob);
      const sizeKB = Math.round(blob.size / 1024);
      const sizeLabel =
        sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(2)} MB` : `${sizeKB} KB`;
      resolve({ blob, filename, sizeLabel, previewUrl });
    }, 'image/png');
  });
}

export function triggerBlobDownload(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
  }, 500);
}
