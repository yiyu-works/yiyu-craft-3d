// Master-grade handmade storybook papercraft 2D painters for all 4 chapters (13 pages)
// NOTE: paperkit-2d printCard canvas `g` is Y-UP (box = {x0, y0, x1, y1, w, h}, px = 1 print pixel).
// NOTE: paperkit-2d `shade(hex, delta)` uses ADDITIVE delta in [-1, 1].
import { rng, mix, shade, rgba } from 'papercraft/lib/paperkit-2d.js';

const INK = '#3b2416';
const PAPER_LIP = '#f8f0dc';

function paintMottledPaper(g, x0, y0, W, H, baseColor, seed = 1, mottle = 0.08, px = 0.015) {
  const r = rng(seed);
  g.fillStyle = baseColor;
  g.fillRect(x0 - 0.1, y0 - 0.1, W + 0.2, H + 0.2);
  for (let i = 0; i < 34; i++) {
    const cx = x0 + r() * W;
    const cy = y0 + r() * H;
    const rad = Math.min(W, H) * (0.09 + r() * 0.24);
    g.fillStyle = rgba(r() > 0.5 ? shade(baseColor, mottle) : shade(baseColor, -mottle), 0.18);
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = rgba('#5a3d28', 0.08);
  g.lineWidth = 1.2 * px;
  for (let i = 0; i < 40; i++) {
    const fx = x0 + r() * W;
    const fy = y0 + r() * H;
    const fl = (4 + r() * 14) * px;
    const fa = r() * Math.PI * 2;
    g.beginPath();
    g.moveTo(fx, fy);
    g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
    g.stroke();
  }
}

export function makeScallopRoofPainter({
  color = '#b84232',
  rows = 6,
  cols = 8,
  ridgeColor = '#5e3820',
  seed = 11,
} = {}) {
  return (P) => {
    const { g, box, px } = P;
    const r = rng(seed);
    const { x0, y0, x1, y1, w: W, h: H } = box;

    paintMottledPaper(g, x0, y0, W, H, shade(color, -0.18), seed, 0.07, px);
    const rowH = H / rows;
    const colW = W / cols;

    for (let row = 0; row < rows; row++) {
      const stagger = (row % 2) * (colW * 0.5);
      const bottomY = y0 + row * rowH;
      const topY = bottomY + rowH * 1.15;

      g.fillStyle = rgba('#1c0c05', 0.30);
      g.fillRect(x0 - colW, bottomY - rowH * 0.18, W + colW * 2, rowH * 0.24);

      for (let col = -1; col <= cols + 1; col++) {
        const cx = x0 + col * colW + stagger;
        const rx = colW * 0.52;
        const tileCol = shade(color, (r() - 0.5) * 0.16);

        g.save();
        const arcCY = bottomY + rowH * 0.42;
        g.beginPath();
        g.moveTo(cx - rx, topY);
        g.lineTo(cx + rx, topY);
        g.lineTo(cx + rx, arcCY);
        g.arc(cx, arcCY, rx, 0, Math.PI, true);
        g.closePath();

        const grad = g.createLinearGradient(cx, topY, cx, bottomY);
        grad.addColorStop(0, shade(tileCol, 0.10));
        grad.addColorStop(0.60, tileCol);
        grad.addColorStop(1, shade(tileCol, -0.22));
        g.fillStyle = grad;
        g.fill();

        g.strokeStyle = INK;
        g.lineWidth = Math.max(1.8 * px, 0.024);
        g.stroke();

        g.beginPath();
        g.arc(cx, arcCY + rowH * 0.04, rx * 0.80, -0.18 * Math.PI, -0.82 * Math.PI, true);
        g.strokeStyle = rgba(PAPER_LIP, 0.78);
        g.lineWidth = Math.max(1.8 * px, 0.020);
        g.stroke();

        g.beginPath();
        g.moveTo(cx - rx * 0.26, topY - rowH * 0.10);
        g.lineTo(cx - rx * 0.26, bottomY + rowH * 0.28);
        g.strokeStyle = rgba('#fff5e0', 0.22);
        g.lineWidth = Math.max(1.2 * px, 0.015);
        g.stroke();
        g.restore();
      }
    }

    const beamH = rowH * 0.36;
    g.fillStyle = ridgeColor;
    g.fillRect(x0 - 0.1, y1 - beamH, W + 0.2, beamH + 0.1);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2 * px, 0.024);
    g.strokeRect(x0 - 0.1, y1 - beamH, W + 0.2, beamH + 0.1);

    g.fillStyle = shade(ridgeColor, -0.15);
    g.fillRect(x0 - 0.1, y0 - 0.05, W + 0.2, rowH * 0.16);
  };
}

export function makeThatchRoofPainter({ color = '#c79546', tiers = 5, seed = 23 } = {}) {
  return (P) => {
    const { g, box, px } = P;
    const r = rng(seed);
    const { x0, y0, x1, y1, w: W, h: H } = box;

    paintMottledPaper(g, x0, y0, W, H, shade(color, -0.18), seed, 0.08, px);
    const tierH = H / tiers;
    for (let t = 0; t < tiers; t++) {
      const bottomY = y0 + t * tierH;
      const topY = bottomY + tierH * 1.16;
      const tierCol = shade(color, (t - 2) * 0.045);

      g.fillStyle = rgba('#2e1a09', 0.26);
      g.beginPath();
      g.moveTo(x0, topY);
      g.lineTo(x1, topY);
      for (let i = 24; i >= 0; i--) {
        const sx = x0 + (W * i) / 24;
        const jag = ((i % 2) * 2 - 1) * tierH * 0.12 + (r() - 0.5) * tierH * 0.08;
        g.lineTo(sx, bottomY - tierH * 0.12 + jag);
      }
      g.closePath();
      g.fill();

      g.beginPath();
      g.moveTo(x0, topY);
      g.lineTo(x1, topY);
      for (let i = 24; i >= 0; i--) {
        const sx = x0 + (W * i) / 24;
        const jag = ((i % 2) * 2 - 1) * tierH * 0.13 + (r() - 0.5) * tierH * 0.07;
        g.lineTo(sx, bottomY + jag);
      }
      g.closePath();
      const grad = g.createLinearGradient(0, topY, 0, bottomY);
      grad.addColorStop(0, shade(tierCol, 0.12));
      grad.addColorStop(1, shade(tierCol, -0.16));
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = Math.max(1.6 * px, 0.02);
      g.stroke();

      for (let s = 0; s < 42; s++) {
        const sx = x0 + r() * W;
        const sy = topY - r() * tierH * 0.25;
        g.strokeStyle = r() > 0.45 ? rgba('#5c3916', 0.36) : rgba('#fff2cf', 0.46);
        g.lineWidth = Math.max(1.1 * px, 0.013);
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + (r() - 0.5) * 0.08, bottomY + 0.02);
        g.stroke();
      }
    }

    const bh = tierH * 0.32;
    g.fillStyle = '#7c5126';
    g.fillRect(x0 - 0.1, y1 - bh, W + 0.2, bh + 0.1);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2 * px, 0.024);
    g.strokeRect(x0 - 0.1, y1 - bh, W + 0.2, bh + 0.1);
    for (let k = 1; k < 8; k++) {
      const kx = x0 + (W * k) / 8;
      g.beginPath(); g.moveTo(kx, y1 - bh); g.lineTo(kx, y1); g.stroke();
    }
  };
}

export function makeChineseWallPainter({
  plaster = '#efe3c8',
  wood = '#6b4022',
  stone = '#8f9084',
  hasDoor = true,
  windows = 2,
  stories = 1,
  awningColor = null,
  plaqueText = null,
  warmGlow = false,
  seed = 31,
} = {}) {
  return (P) => {
    const { g, box, px } = P;
    const r = rng(seed);
    const { x0, y0, x1, y1, w: W, h: H } = box;

    paintMottledPaper(g, x0, y0, W, H, plaster, seed, 0.05, px);

    const plinthH = H * 0.18;
    g.fillStyle = shade(stone, -0.15);
    g.fillRect(x0, y0, W, plinthH);
    const stoneCols = 7, stoneRows = 2;
    const sw = W / stoneCols, sh = plinthH / stoneRows;
    for (let sr = 0; sr < stoneRows; sr++) {
      const off = (sr % 2) * sw * 0.45;
      for (let sc = -1; sc <= stoneCols; sc++) {
        const bx = x0 + sc * sw + off + 0.02;
        const by = y0 + sr * sh + 0.02;
        g.fillStyle = shade(stone, (r() - 0.5) * 0.16);
        g.beginPath();
        g.roundRect(bx, by, sw - 0.04, sh - 0.04, 0.04);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = Math.max(1.5 * px, 0.018);
        g.stroke();
        g.fillStyle = rgba(PAPER_LIP, 0.32);
        g.fillRect(bx + 0.03, by + sh - 0.08, sw - 0.10, 0.025);
      }
    }

    const postW = Math.max(0.16, W * 0.065);
    const drawBeam = (bx, by, bw, bh) => {
      g.fillStyle = wood;
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = rgba('#f8dec0', 0.16);
      g.fillRect(bx, by + bh - Math.min(0.05, bh * 0.22), bw, Math.min(0.05, bh * 0.22));
      g.strokeStyle = INK;
      g.lineWidth = Math.max(1.6 * px, 0.02);
      g.strokeRect(bx, by, bw, bh);
    };

    drawBeam(x0, y0 + plinthH, postW, H - plinthH);
    drawBeam(x1 - postW, y0 + plinthH, postW, H - plinthH);
    drawBeam(x0, y1 - postW * 0.9, W, postW * 0.9);
    drawBeam(x0, y0 + plinthH - postW * 0.1, W, postW * 0.5);

    const eshad = g.createLinearGradient(0, y1 - postW * 0.9, 0, y1 - H * 0.28);
    eshad.addColorStop(0, rgba('#2b1608', 0.30));
    eshad.addColorStop(1, rgba('#2b1608', 0));
    g.fillStyle = eshad;
    g.fillRect(x0, y1 - H * 0.28, W, H * 0.20);

    if (stories >= 2) {
      drawBeam(x0, y0 + H * 0.54, W, postW * 0.68);
      for (let i = 1; i <= 4; i++) {
        const bx = x0 + (W * i) / 5;
        drawBeam(bx - postW * 0.3, y1 - postW * 1.45, postW * 0.6, postW * 0.55);
      }
    }

    const drawWindow = (wx, wy, ww, wh) => {
      g.fillStyle = rgba('#2a1508', 0.24);
      g.fillRect(wx + 0.04, wy - 0.05, ww, wh);
      const wg = g.createRadialGradient(
        wx + ww * 0.5, wy + wh * 0.45, ww * 0.08,
        wx + ww * 0.5, wy + wh * 0.5, ww * 0.80
      );
      wg.addColorStop(0, warmGlow ? '#fffbe0' : '#fff7cc');
      wg.addColorStop(0.55, warmGlow ? '#ffe078' : '#ffd473');
      wg.addColorStop(1, warmGlow ? '#f0a236' : '#d98a36');
      g.fillStyle = wg;
      g.fillRect(wx, wy, ww, wh);

      g.strokeStyle = wood;
      g.lineWidth = Math.max(1.8 * px, 0.024);
      for (let i = 1; i < 3; i++) {
        const lx = wx + (ww * i) / 3;
        g.beginPath(); g.moveTo(lx, wy); g.lineTo(lx, wy + wh); g.stroke();
      }
      for (let j = 1; j < 3; j++) {
        const ly = wy + (wh * j) / 3;
        g.beginPath(); g.moveTo(wx, ly); g.lineTo(wx + ww, ly); g.stroke();
      }

      g.strokeStyle = wood;
      g.lineWidth = Math.max(3.5 * px, 0.048);
      g.strokeRect(wx, wy, ww, wh);
      g.strokeStyle = INK;
      g.lineWidth = Math.max(1.8 * px, 0.022);
      g.strokeRect(wx - 0.025, wy - 0.025, ww + 0.05, wh + 0.05);
      drawBeam(wx - 0.06, wy - Math.max(0.06, wh * 0.14), ww + 0.12, Math.max(0.07, wh * 0.14));
    };

    if (hasDoor) {
      const dw = W * 0.25;
      const dh = H * (stories >= 2 ? 0.34 : 0.54);
      const dx = x0 + (W - dw) * 0.5;
      const dy = y0 + plinthH;

      g.fillStyle = shade(wood, -0.06);
      g.fillRect(dx, dy, dw, dh);
      g.strokeStyle = INK;
      g.lineWidth = Math.max(1.5 * px, 0.018);
      for (let p = 1; p < 4; p++) {
        g.beginPath(); g.moveTo(dx + (dw * p) / 4, dy); g.lineTo(dx + (dw * p) / 4, dy + dh); g.stroke();
      }
      g.lineWidth = Math.max(2.2 * px, 0.028);
      g.beginPath(); g.moveTo(dx + dw * 0.5, dy); g.lineTo(dx + dw * 0.5, dy + dh); g.stroke();
      g.fillStyle = '#e5b953';
      for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(dx + dw * 0.5 + side * dw * 0.12, dy + dh * 0.46, Math.max(0.04, dw * 0.055), 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.strokeStyle = INK;
      g.lineWidth = Math.max(2 * px, 0.024);
      g.strokeRect(dx, dy, dw, dh);
      drawBeam(dx - 0.09, dy + dh - 0.02, dw + 0.18, postW * 0.55);

      if (windows >= 2) {
        const ww = W * 0.18;
        const wh = H * (stories >= 2 ? 0.20 : 0.28);
        const wy = stories >= 2 ? y0 + H * 0.27 : y0 + H * 0.42;
        drawWindow(x0 + postW + W * 0.05, wy, ww, wh);
        drawWindow(x1 - postW - W * 0.05 - ww, wy, ww, wh);
      }
    } else if (windows > 0) {
      const ww = W * (windows === 1 ? 0.34 : 0.24);
      const wh = H * (stories >= 2 ? 0.20 : 0.28);
      const wy = stories >= 2 ? y0 + H * 0.27 : y0 + H * 0.42;
      if (windows === 1) {
        drawWindow(x0 + (W - ww) * 0.5, wy, ww, wh);
      } else {
        drawWindow(x0 + W * 0.17, wy, ww, wh);
        drawWindow(x1 - W * 0.17 - ww, wy, ww, wh);
      }
    }

    if (stories >= 2) {
      const ww = W * 0.20;
      const wh = H * 0.20;
      const wy = y0 + H * 0.65;
      drawWindow(x0 + W * 0.18, wy, ww, wh);
      drawWindow(x1 - W * 0.18 - ww, wy, ww, wh);
    }

    if (awningColor) {
      const ayTop = stories >= 2 ? y0 + H * 0.55 : y1 - postW * 0.9;
      const ah = H * 0.11;
      const stripes = 9;
      const sw2 = (W - postW * 1.4) / stripes;
      const ax0 = x0 + postW * 0.7;
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = i % 2 === 0 ? awningColor : '#f7efe0';
        g.beginPath();
        g.rect(ax0 + i * sw2, ayTop - ah * 0.72, sw2, ah * 0.72);
        g.arc(ax0 + (i + 0.5) * sw2, ayTop - ah * 0.72, sw2 * 0.48, 0, Math.PI, true);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = Math.max(1.2 * px, 0.015);
        g.stroke();
      }
    }

    // Classical gold-inscribed horizontal plaque (e.g. "邹邑书院" / "明伦堂") — note Y-up flip for text!
    if (plaqueText) {
      const pw = W * 0.36;
      const ph = H * 0.135;
      const px0 = x0 + (W - pw) * 0.5;
      const py0 = stories >= 2 ? y0 + H * 0.545 : y1 - postW * 0.95 - ph;
      g.fillStyle = '#3c2112';
      g.fillRect(px0, py0, pw, ph);
      g.strokeStyle = '#d9b25f';
      g.lineWidth = Math.max(2 * px, 0.028);
      g.strokeRect(px0 + 0.03, py0 + 0.03, pw - 0.06, ph - 0.06);

      g.save();
      g.translate(px0 + pw * 0.5, py0 + ph * 0.5);
      g.scale(1, -1); // printCard canvas is Y-up; invert locally so text renders right-side-up!
      g.fillStyle = '#f8e2a6';
      g.font = `bold ${ph * 0.62}px "Songti SC", "STSong", serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(plaqueText, 0, 0);
      g.restore();
    }
  };
}

export function makeMountainPainter({
  topColor = '#6fa46a',
  bottomColor = '#3f6d4c',
  contourColor = '#2e5038',
  seed = 77,
} = {}) {
  return (P) => {
    const { g, box, px } = P;
    const r = rng(seed);
    const { x0, y0, x1, y1, w: W, h: H } = box;

    const grad = g.createLinearGradient(0, y1, 0, y0);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.55, mix(topColor, bottomColor, 0.55));
    grad.addColorStop(1, bottomColor);
    g.fillStyle = grad;
    g.fillRect(x0 - 0.1, y0 - 0.1, W + 0.2, H + 0.2);

    for (let i = 0; i < 24; i++) {
      const cx = x0 + r() * W;
      const cy = y0 + r() * H;
      const rad = H * (0.14 + r() * 0.24);
      g.fillStyle = rgba(r() > 0.5 ? shade(topColor, 0.10) : shade(bottomColor, -0.10), 0.18);
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    }

    for (let c = 1; c <= 4; c++) {
      const cy = y0 + H * (0.76 - c * 0.16);
      g.beginPath();
      g.moveTo(x0, cy);
      for (let i = 0; i <= 24; i++) {
        const sx = x0 + (W * i) / 24;
        const wy = cy + Math.sin(i * 0.55 + c * 1.4 + seed) * H * 0.05;
        g.lineTo(sx, wy);
      }
      g.lineTo(x1, y0);
      g.lineTo(x0, y0);
      g.closePath();
      g.fillStyle = rgba(contourColor, 0.14 + c * 0.05);
      g.fill();
      g.strokeStyle = rgba(PAPER_LIP, 0.25);
      g.lineWidth = Math.max(1.6 * px, 0.02);
      g.stroke();
    }
  };
}

function paintSpreadFrameAndSpine(g, W, H, dark = false) {
  const edgeGrad = g.createRadialGradient(W * 0.5, H * 0.5, W * 0.25, W * 0.5, H * 0.5, W * 0.62);
  edgeGrad.addColorStop(0, 'rgba(255,248,232,0)');
  edgeGrad.addColorStop(1, dark ? 'rgba(12,16,28,0.28)' : 'rgba(84,56,30,0.14)');
  g.fillStyle = edgeGrad;
  g.fillRect(0, 0, W, H);

  const m = 28;
  g.strokeStyle = dark ? rgba('#d9b878', 0.35) : rgba('#6a482c', 0.34);
  g.lineWidth = 3;
  g.strokeRect(m, m, W - m * 2, H - m * 2);
  g.lineWidth = 1.2;
  g.strokeRect(m + 8, m + 8, W - (m + 8) * 2, H - (m + 8) * 2);

  const spineW = W * 0.07;
  const sg = g.createLinearGradient(W * 0.5 - spineW, 0, W * 0.5 + spineW, 0);
  sg.addColorStop(0.00, 'rgba(30,18,8,0)');
  sg.addColorStop(0.36, 'rgba(30,18,8,0.10)');
  sg.addColorStop(0.49, 'rgba(20,10,4,0.32)');
  sg.addColorStop(0.50, 'rgba(12,6,2,0.44)');
  sg.addColorStop(0.51, 'rgba(20,10,4,0.30)');
  sg.addColorStop(0.64, 'rgba(30,18,8,0.09)');
  sg.addColorStop(1.00, 'rgba(30,18,8,0)');
  g.fillStyle = sg;
  g.fillRect(W * 0.5 - spineW, 0, spineW * 2, H);

  g.strokeStyle = rgba('#2a180c', 0.34);
  g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(W * 0.5, 0); g.lineTo(W * 0.5, H); g.stroke();
}

/** CHAPTER 1 GROUND (Pages 1-4): Sunlit cottage courtyard + turquoise creek + quiet pine grove */
export function createSpread1GroundCanvas(W = 2048, H = 1360) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(101);

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#a6bf74');
  bg.addColorStop(0.48, '#95b268');
  bg.addColorStop(1, '#79995a');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 95; i++) {
    const cx = r() * W, cy = r() * H;
    const rx = 80 + r() * 240, ry = 50 + r() * 140;
    const col = cx < W * 0.52 ? (r() > 0.45 ? '#b7cc80' : '#89a75f') : (r() > 0.5 ? '#6d8d54' : '#85a362');
    g.fillStyle = rgba(col, 0.25);
    g.beginPath(); g.ellipse(cx, cy, rx, ry, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }

  // Left courtyard stone pad
  g.save();
  const cx1 = W * 0.27, cy1 = H * 0.47, rx1 = W * 0.18, ry1 = H * 0.22;
  g.fillStyle = '#dcc496';
  g.beginPath(); g.ellipse(cx1, cy1, rx1, ry1, -0.08, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba('#7c5a34', 0.45); g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 24; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.82;
    const sx = cx1 + Math.cos(a) * rx1 * d, sy = cy1 + Math.sin(a) * ry1 * d;
    g.fillStyle = shade('#cfc3a6', (r() - 0.5) * 0.12);
    g.beginPath(); g.roundRect(sx - 24, sy - 16, 48 + r() * 18, 30 + r() * 12, 8); g.fill();
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 2; g.stroke();
  }
  g.restore();

  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const traceRoad = () => {
    g.beginPath();
    g.moveTo(W * 0.22, H * 0.56);
    g.bezierCurveTo(W * 0.34, H * 0.62, W * 0.42, H * 0.64, W * 0.51, H * 0.64);
    g.bezierCurveTo(W * 0.60, H * 0.64, W * 0.67, H * 0.57, W * 0.77, H * 0.53);
  };
  traceRoad(); g.strokeStyle = rgba('#72522f', 0.55); g.lineWidth = 104; g.stroke();
  traceRoad(); g.strokeStyle = '#dfbe86'; g.lineWidth = 92; g.stroke();
  traceRoad(); g.strokeStyle = '#ecd2a2'; g.lineWidth = 54; g.stroke();
  g.restore();

  g.save();
  const traceStream = () => {
    g.beginPath();
    g.moveTo(W * 0.54, H * 0.08);
    g.bezierCurveTo(W * 0.46, H * 0.28, W * 0.55, H * 0.48, W * 0.49, H * 0.67);
    g.bezierCurveTo(W * 0.44, H * 0.82, W * 0.52, H * 0.92, W * 0.47, H * 1.02);
  };
  traceStream(); g.strokeStyle = rgba('#4a5f32', 0.48); g.lineWidth = 166; g.stroke();
  traceStream(); g.strokeStyle = '#f2e8d2'; g.lineWidth = 148; g.stroke();
  traceStream(); g.strokeStyle = '#4e9ba8'; g.lineWidth = 132; g.stroke();
  traceStream(); g.strokeStyle = '#73becc'; g.lineWidth = 94; g.stroke();

  g.strokeStyle = rgba('#f8f6ec', 0.65); g.lineWidth = 3.5;
  for (let i = 0; i < 28; i++) {
    const t = i / 28, wy = H * (0.12 + t * 0.84);
    const wx = W * (0.49 + Math.sin(t * 7.5) * 0.025) + (r() - 0.5) * 42;
    g.beginPath(); g.moveTo(wx - 14, wy); g.quadraticCurveTo(wx, wy + 7, wx + 14, wy); g.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const t = r(), wy = H * (0.14 + t * 0.78), side = r() > 0.5 ? 1 : -1;
    const wx = W * (0.50 + Math.sin(t * 7.5) * 0.025) + side * (64 + r() * 14);
    g.fillStyle = shade('#dcd6c5', (r() - 0.5) * 0.14);
    g.beginPath(); g.ellipse(wx, wy, 10 + r() * 9, 7 + r() * 6, r() * Math.PI, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 1.8; g.stroke();
  }
  g.restore();

  g.save();
  g.fillStyle = rgba('#5f7d47', 0.35);
  g.beginPath(); g.ellipse(W * 0.76, H * 0.50, W * 0.16, H * 0.21, 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8b68c';
  g.beginPath(); g.ellipse(W * 0.75, H * 0.54, W * 0.10, H * 0.12, 0, 0, Math.PI * 2); g.fill();
  g.restore();

  for (let i = 0; i < 250; i++) {
    const gx = 60 + r() * (W - 120), gy = 60 + r() * (H - 120);
    if (Math.abs(gx - W * 0.5) < 95) continue;
    g.strokeStyle = rgba('#496a30', 0.55); g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(gx, gy); g.lineTo(gx - 5, gy - 11);
    g.moveTo(gx, gy); g.lineTo(gx + 1, gy - 13);
    g.moveTo(gx, gy); g.lineTo(gx + 6, gy - 10);
    g.stroke();
    if (r() < 0.22) {
      g.fillStyle = r() > 0.5 ? '#f5efe0' : (r() > 0.4 ? '#f2c44d' : '#dd5544');
      g.beginPath(); g.arc(gx + (r() - 0.5) * 14, gy - 8, 4.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 1.2; g.stroke();
    }
  }

  paintSpreadFrameAndSpine(g, W, H);
  return c;
}

/** CHAPTER 2 GROUND (Pages 5-7): Concentric hand-laid cobblestone market plaza */
export function createSpread2GroundCanvas(W = 2048, H = 1360) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(202);

  g.fillStyle = '#c8b087';
  g.fillRect(0, 0, W, H);

  for (const [cx, cy, rx, ry] of [[0, 0, 560, 440], [W, 0, 560, 440], [0, H, 520, 380], [W, H, 520, 380]]) {
    g.fillStyle = '#92b360';
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba('#5c4226', 0.42); g.lineWidth = 6; g.stroke();
  }

  g.fillStyle = '#d0bc98';
  g.fillRect(W * 0.36, 0, W * 0.28, H);
  g.fillRect(0, H * 0.37, W, H * 0.30);

  const cx = W * 0.50, cy = H * 0.55;
  const palette = ['#ddd2bc', '#d3c5ad', '#c8b99f', '#e2d7c2', '#bfb198', '#d7c9b1'];

  g.fillStyle = '#9f8e74';
  g.beginPath(); g.ellipse(cx, cy, W * 0.41, H * 0.44, 0, 0, Math.PI * 2); g.fill();

  const rings = 9, maxRx = W * 0.402, maxRy = H * 0.428;
  for (let ring = rings; ring >= 1; ring--) {
    const rOuterX = (maxRx * ring) / rings, rInnerX = (maxRx * (ring - 1)) / rings;
    const rOuterY = (maxRy * ring) / rings, rInnerY = (maxRy * (ring - 1)) / rings;
    const stoneCount = Math.max(10, Math.round(ring * 10.5));
    const phase = (ring % 2) * (Math.PI / stoneCount);
    const gap = 0.0045;

    for (let s = 0; s < stoneCount; s++) {
      const a0 = (s / stoneCount) * Math.PI * 2 + phase + gap;
      const a1 = ((s + 1) / stoneCount) * Math.PI * 2 + phase - gap;
      const col = palette[Math.floor(r() * palette.length)];

      g.beginPath();
      g.moveTo(cx + Math.cos(a0) * (rInnerX + 2), cy + Math.sin(a0) * (rInnerY + 2));
      g.lineTo(cx + Math.cos(a0) * (rOuterX - 2), cy + Math.sin(a0) * (rOuterY - 2));
      g.lineTo(cx + Math.cos((a0 + a1) * 0.5) * (rOuterX - 1), cy + Math.sin((a0 + a1) * 0.5) * (rOuterY - 1));
      g.lineTo(cx + Math.cos(a1) * (rOuterX - 2), cy + Math.sin(a1) * (rOuterY - 2));
      g.lineTo(cx + Math.cos(a1) * (rInnerX + 2), cy + Math.sin(a1) * (rInnerY + 2));
      g.closePath();

      g.fillStyle = shade(col, (r() - 0.5) * 0.11);
      g.fill();
      g.strokeStyle = rgba(INK, 0.54); g.lineWidth = 2.2; g.stroke();
    }
  }

  g.fillStyle = '#e2d6be';
  g.beginPath(); g.ellipse(cx, cy, maxRx / rings - 3, maxRy / rings - 3, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba(INK, 0.62); g.lineWidth = 2.8; g.stroke();

  for (let i = 0; i < 130; i++) {
    const px = 70 + r() * (W - 140), py = 70 + r() * (H - 140);
    const dx = (px - cx) / maxRx, dy = (py - cy) / maxRy;
    if (dx * dx + dy * dy < 1.05) continue;
    if ((px < 360 || px > W - 360) && (py < 290 || py > H - 250)) continue;
    g.fillStyle = shade(palette[Math.floor(r() * palette.length)], (r() - 0.5) * 0.12);
    g.beginPath(); g.roundRect(px - 22, py - 14, 44 + r() * 14, 26 + r() * 10, 7); g.fill();
    g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 2; g.stroke();
  }

  paintSpreadFrameAndSpine(g, W, H);
  return c;
}

/** CHAPTER 3 GROUND (Pages 8-11): Serene Academy stone courtyard + peach blossom lawn */
export function createSpread3GroundCanvas(W = 2048, H = 1360) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(303);

  // Fresh morning spring meadow base
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#adc682');
  bg.addColorStop(0.5, '#9cb874');
  bg.addColorStop(1, '#8da869');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 80; i++) {
    g.fillStyle = rgba(r() > 0.5 ? '#c0d696' : '#85a460', 0.22);
    g.beginPath();
    g.ellipse(r() * W, r() * H, 100 + r() * 200, 60 + r() * 120, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // Neat rectangular flagstone academy courtyard (center-right & front)
  const palette = ['#e4dccb', '#d9d0bd', '#cfc5b0', '#e8e0cf', '#d4cab6'];
  const drawFlagstoneGrid = (x0, y0, w, h, cols, rows) => {
    g.fillStyle = '#a39782';
    g.beginPath(); g.roundRect(x0 - 8, y0 - 8, w + 16, h + 16, 18); g.fill();
    const cw = w / cols, ch = h / rows;
    for (let rr = 0; rr < rows; rr++) {
      const off = (rr % 2) * cw * 0.32;
      for (let cc = 0; cc < cols; cc++) {
        const bx = x0 + cc * cw + (cc > 0 ? off * 0.2 : 0) + 3;
        const by = y0 + rr * ch + 3;
        const bw = cw - 6;
        const bh = ch - 6;
        g.fillStyle = shade(palette[Math.floor(r() * palette.length)], (r() - 0.5) * 0.08);
        g.beginPath(); g.roundRect(bx, by, bw, bh, 6); g.fill();
        g.strokeStyle = rgba(INK, 0.44); g.lineWidth = 2; g.stroke();
      }
    }
  };

  // Main academy plaza + axial approach walk
  drawFlagstoneGrid(W * 0.34, H * 0.16, W * 0.48, H * 0.62, 12, 10);
  // Connecting neat stone terrace to Mencius's left-side cottage courtyard
  drawFlagstoneGrid(W * 0.11, H * 0.36, W * 0.26, H * 0.36, 6, 6);

  // Soft sandy practice-writing patch in front of Mencius's home (for Page 9 writing in earth!)
  g.fillStyle = '#e4cfa2';
  g.beginPath(); g.ellipse(W * 0.28, H * 0.66, W * 0.09, H * 0.09, -0.06, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba('#8a683c', 0.45); g.lineWidth = 3.5; g.stroke();

  // Scattered fallen pink peach blossom petals across grass & flagstones!
  for (let i = 0; i < 190; i++) {
    const px = 55 + r() * (W - 110), py = 55 + r() * (H - 110);
    g.fillStyle = r() > 0.35 ? rgba('#f6b7c2', 0.85) : rgba('#fde4ea', 0.9);
    g.beginPath();
    g.ellipse(px, py, 5 + r() * 4.5, 3 + r() * 2.5, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  paintSpreadFrameAndSpine(g, W, H);
  return c;
}

/** CHAPTER 4 GROUND (Pages 12-13): Warm lantern-lit academy twilight + sunlit sapling garden ring */
export function createSpread4GroundCanvas(W = 2048, H = 1360) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(404);

  // Left: deep serene twilight moss & stone; Right: warm golden-green garden
  const bg = g.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#445850');
  bg.addColorStop(0.46, '#4f6556');
  bg.addColorStop(0.55, '#668256');
  bg.addColorStop(1, '#58784d');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 75; i++) {
    const cx = r() * W, cy = r() * H;
    g.fillStyle = rgba(cx < W * 0.5 ? '#5b7264' : '#7b9960', 0.22);
    g.beginPath(); g.ellipse(cx, cy, 110 + r() * 190, 65 + r() * 110, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }

  // Left Academy warm lantern-lit flagstone terrace
  const lx0 = W * 0.08, ly0 = H * 0.22, lw = W * 0.40, lh = H * 0.62;
  g.fillStyle = '#6f6b64';
  g.beginPath(); g.roundRect(lx0 - 6, ly0 - 6, lw + 12, lh + 12, 16); g.fill();
  const cols = 8, rows = 8, cw = lw / cols, ch = lh / rows;
  for (let rr = 0; rr < rows; rr++) {
    for (let cc = 0; cc < cols; cc++) {
      g.fillStyle = shade('#bfb6a4', (r() - 0.5) * 0.14);
      g.beginPath(); g.roundRect(lx0 + cc * cw + 3, ly0 + rr * ch + 3, cw - 6, ch - 6, 6); g.fill();
      g.strokeStyle = rgba('#2c2118', 0.52); g.lineWidth = 2; g.stroke();
    }
  }
  // Warm golden lantern pool spilling across the academy courtyard
  const glowL = g.createRadialGradient(W * 0.28, H * 0.48, 30, W * 0.28, H * 0.50, W * 0.24);
  glowL.addColorStop(0, 'rgba(255, 214, 120, 0.42)');
  glowL.addColorStop(0.6, 'rgba(255, 192, 92, 0.14)');
  glowL.addColorStop(1, 'rgba(255, 180, 80, 0)');
  g.fillStyle = glowL;
  g.fillRect(0, 0, W * 0.52, H);

  // Right Sapling circular stone terrace (Pages 12-13)
  const rcx = W * 0.74, rcy = H * 0.54;
  // Outer stone curb ring
  g.fillStyle = '#998e7a';
  g.beginPath(); g.ellipse(rcx, rcy, W * 0.21, H * 0.30, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d4cab6';
  g.beginPath(); g.ellipse(rcx, rcy, W * 0.195, H * 0.278, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 3; g.stroke();

  // Concentric terrace paving
  for (let s = 0; s < 24; s++) {
    const a = (s / 24) * Math.PI * 2;
    g.strokeStyle = rgba(INK, 0.36); g.lineWidth = 2;
    g.beginPath();
    g.moveTo(rcx + Math.cos(a) * W * 0.125, rcy + Math.sin(a) * H * 0.18);
    g.lineTo(rcx + Math.cos(a) * W * 0.195, rcy + Math.sin(a) * H * 0.278);
    g.stroke();
  }

  // Lush inner fertile soil & meadow ring for the growing sapling!
  const gardenGrad = g.createRadialGradient(rcx, rcy, 20, rcx, rcy, W * 0.13);
  gardenGrad.addColorStop(0, '#9fc46c');
  gardenGrad.addColorStop(0.7, '#7ba353');
  gardenGrad.addColorStop(1, '#5e8241');
  g.fillStyle = gardenGrad;
  g.beginPath(); g.ellipse(rcx, rcy, W * 0.125, H * 0.18, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba('#49331d', 0.55); g.lineWidth = 4; g.stroke();

  // Warm golden sunlight halo around the sapling garden
  const glowR = g.createRadialGradient(rcx, rcy, 15, rcx, rcy, W * 0.22);
  glowR.addColorStop(0, 'rgba(255, 232, 145, 0.38)');
  glowR.addColorStop(0.65, 'rgba(255, 214, 118, 0.12)');
  glowR.addColorStop(1, 'rgba(255, 200, 100, 0)');
  g.fillStyle = glowR;
  g.fillRect(W * 0.48, 0, W * 0.52, H);

  // Connecting stone garden path across the spine
  g.fillStyle = '#cfc5b0';
  g.beginPath(); g.roundRect(W * 0.44, H * 0.49, W * 0.14, H * 0.11, 10); g.fill();
  g.strokeStyle = rgba(INK, 0.42); g.lineWidth = 2.2; g.stroke();

  // Tiny wildflower blossoms & firefly sparkles
  for (let i = 0; i < 95; i++) {
    const fx = 60 + r() * (W - 120), fy = 60 + r() * (H - 120);
    g.fillStyle = r() > 0.4 ? '#ffe48c' : (r() > 0.5 ? '#f59898' : '#e4eef8');
    g.beginPath(); g.arc(fx, fy, 3 + r() * 3, 0, Math.PI * 2); g.fill();
  }

  paintSpreadFrameAndSpine(g, W, H, true);
  return c;
}

export function createDeskWoodCanvas(W = 1024, H = 1024) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(512);

  g.fillStyle = '#5a3c27';
  g.fillRect(0, 0, W, H);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * H;
    g.strokeStyle = rgba(i % 2 === 0 ? '#442b1a' : '#734e34', 0.22 + r() * 0.2);
    g.lineWidth = 2 + r() * 5;
    g.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const wy = y + Math.sin(x * 0.006 + i * 0.23) * (6 + r() * 4);
      if (x === 0) g.moveTo(x, wy); else g.lineTo(x, wy);
    }
    g.stroke();
  }

  g.strokeStyle = rgba('#26150b', 0.45);
  g.lineWidth = 3;
  for (let p = 1; p < 5; p++) {
    const py = (H * p) / 5;
    g.beginPath(); g.moveTo(0, py); g.lineTo(W, py); g.stroke();
  }

  const lg = g.createRadialGradient(W * 0.5, H * 0.48, W * 0.1, W * 0.5, H * 0.5, W * 0.72);
  lg.addColorStop(0, 'rgba(255,226,178,0.16)');
  lg.addColorStop(0.6, 'rgba(255,210,150,0.03)');
  lg.addColorStop(1, 'rgba(18,10,5,0.48)');
  g.fillStyle = lg;
  g.fillRect(0, 0, W, H);

  return c;
}
