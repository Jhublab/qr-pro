// qr.js — QR generation with styles, gradients, and logo overlay

const SIZE = 320;

/**
 * Sanitize and validate input
 */
export function sanitizeInput(raw) {
  const val = raw.trim();
  if (!val) return { ok: false, error: 'error_invalid_url' };
  if (val.length > 2000) return { ok: false, error: 'error_too_long' };

  // Strip dangerous protocols
  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:text/html')) {
    return { ok: false, error: 'error_invalid_url' };
  }

  return { ok: true, value: val };
}

/**
 * Generate QR to canvas with gradient + style + optional logo
 */
export async function generateQR({ text, style, color1, color2, bgColor, logoImg, canvas }) {
  // First generate a plain QR into a temp canvas
  const tmp = document.createElement('canvas');
  tmp.width = SIZE;
  tmp.height = SIZE;

  await QRCode.toCanvas(tmp, text, {
    width: SIZE,
    margin: 2,
    color: { dark: '#000000', light: bgColor || '#ffffff' },
    errorCorrectionLevel: 'H', // High — needed for logo overlay
  });

  // Now draw stylized version to the real canvas
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');

  // Draw background
  ctx.fillStyle = bgColor || '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Create gradient for QR modules
  const grad = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  grad.addColorStop(0, color1 || '#000000');
  grad.addColorStop(1, color2 || '#000000');

  // Read pixels from temp canvas and redraw with style
  const tmpCtx = tmp.getContext('2d');
  const imgData = tmpCtx.getImageData(0, 0, SIZE, SIZE);
  const data = imgData.data;

  const moduleSize = SIZE / (getQRModuleCount(text) + 4);

  if (style === 'square') {
    // Default square — redraw with gradient
    ctx.fillStyle = grad;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const idx = (y * SIZE + x) * 4;
        if (data[idx] < 128) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  } else if (style === 'rounded' || style === 'dots') {
    // Detect modules by sampling
    const modules = sampleModules(data, SIZE, moduleSize);
    const r = style === 'dots' ? moduleSize / 2 : moduleSize * 0.35;

    ctx.fillStyle = grad;
    modules.forEach(({ x, y }) => {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Overlay logo if provided
  if (logoImg) {
    const logoSize = SIZE * 0.22;
    const lx = (SIZE - logoSize) / 2;
    const ly = (SIZE - logoSize) / 2;

    // White backing
    ctx.fillStyle = '#ffffff';
    const pad = 6;
    roundRect(ctx, lx - pad, ly - pad, logoSize + pad * 2, logoSize + pad * 2, 8);
    ctx.fill();

    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
  }

  return canvas;
}

function getQRModuleCount(text) {
  // Estimate — QR version 1 = 21 modules, each version adds 4
  const len = text.length;
  if (len < 25) return 21;
  if (len < 50) return 25;
  if (len < 100) return 29;
  if (len < 200) return 37;
  return 45;
}

function sampleModules(data, size, moduleSize) {
  const modules = [];
  const step = Math.max(1, Math.floor(moduleSize));

  for (let my = 0; my < size; my += step) {
    for (let mx = 0; mx < size; mx += step) {
      // Sample center of potential module
      const cx = Math.min(Math.floor(mx + step / 2), size - 1);
      const cy = Math.min(Math.floor(my + step / 2), size - 1);
      const idx = (cy * size + cx) * 4;
      if (data[idx] < 128) {
        modules.push({ x: mx, y: my });
      }
    }
  }
  return modules;
}

function roundRect(ctx, x, y, w, h, r) {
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

/**
 * Export canvas as PNG blob
 */
export function downloadPNG(canvas, filename = 'qrcode.png') {
  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
}

/**
 * Generate and download SVG
 */
export async function downloadSVG(text, color1, color2, bgColor, filename = 'qrcode.svg') {
  // Use QRCode library to get matrix data
  const qr = await QRCode.create(text, { errorCorrectionLevel: 'H' });
  const modules = qr.modules;
  const count = modules.size;
  const cellSize = 10;
  const margin = 4 * cellSize;
  const svgSize = count * cellSize + margin * 2;

  const gradId = 'qrgrad';
  let cells = '';

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (modules.get(r, c)) {
        const x = margin + c * cellSize;
        const y = margin + r * cellSize;
        cells += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="url(#${gradId})"/>`;
      }
    }
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}">
  <defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color1}"/>
      <stop offset="100%" stop-color="${color2}"/>
    </linearGradient>
  </defs>
  <rect width="${svgSize}" height="${svgSize}" fill="${bgColor}"/>
  ${cells}
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
