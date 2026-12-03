// Handcraft 3D Studio · 三大手工工艺纯代码绘制原语库（零外部依赖 / 零生图可用）
// 支持工艺：
//   1. createCardstockArtist(w, h) — 水彩卡纸（宣纸纤维 + 水彩晕边 + 叠层落影 + 5px 暖白手剪外边）
//   2. createPapercutArtist(w, h)  — 镂空纸雕（特种艺术纸 + 0px 锐利切边 + 真镂空打孔 + 暖色叠影）
//   3. createClayArtist(w, h)      — 黏土毛毡（零黑描边 + 3D 球状径向体积着色 + 哑光颗粒与指纹压痕 + 羊毛毡绒丝 + 棉花球）

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

export function rgbaColor(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// =========================================================================
// 公共缓存肌理：宣纸纤维 / 软陶微颗粒
// =========================================================================
let _paperGrain = null;
export function getPaperGrainCanvas() {
  if (_paperGrain) return _paperGrain;
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const r = makeRng(2026);
  g.fillStyle = '#f2ede3';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, rad = 12 + r() * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, r() > 0.45 ? 'rgba(255,252,244,0.16)' : 'rgba(130,104,76,0.10)');
    grd.addColorStop(1, 'rgba(240,234,220,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = r() * S, y = r() * S, len = 5 + r() * 18, ang = r() * Math.PI * 2, bend = (r() - 0.5) * 4;
    g.strokeStyle = r() > 0.35 ? 'rgba(255,252,246,0.34)' : 'rgba(110,82,54,0.14)';
    g.lineWidth = 0.6 + r() * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend,
      y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    g.stroke();
  }
  for (let i = 0; i < 85; i++) {
    g.fillStyle = 'rgba(92,66,42,0.18)';
    g.beginPath(); g.arc(r() * S, r() * S, 0.5 + r() * 0.9, 0, Math.PI * 2); g.fill();
  }
  _paperGrain = c;
  return c;
}

let _claySpeckle = null;
export function getClaySpeckleCanvas() {
  if (_claySpeckle) return _claySpeckle;
  const S = 192;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const r = makeRng(8848);
  // 超细软陶微颗粒（无光泽哑光泥感）
  for (let i = 0; i < 1600; i++) {
    const x = r() * S, y = r() * S, rad = 0.4 + r() * 1.1;
    g.fillStyle = r() > 0.5 ? 'rgba(255,248,236,0.10)' : 'rgba(72,44,24,0.08)';
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // 极淡云雾泥团明暗
  for (let i = 0; i < 36; i++) {
    const x = r() * S, y = r() * S, rad = 10 + r() * 24;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, r() > 0.5 ? 'rgba(255,250,242,0.08)' : 'rgba(84,52,28,0.07)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  _claySpeckle = c;
  return c;
}

let _woodGrain = null;
export function getWoodGrainCanvas() {
  if (_woodGrain) return _woodGrain;
  const S = 256;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const r = makeRng(4096);
  g.fillStyle = '#d8b482';
  g.fillRect(0, 0, S, S);
  // 椴木 / 胡桃木细密年轮纹理
  for (let y = 0; y < S; y += 3) {
    const wave = Math.sin(y * 0.09) * 5 + (r() - 0.5) * 2;
    g.strokeStyle = r() > 0.45 ? 'rgba(98, 58, 26, 0.10)' : 'rgba(255, 244, 224, 0.14)';
    g.lineWidth = 0.8 + r() * 1.1;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(S * 0.33, y + wave, S * 0.66, y - wave, S, y);
    g.stroke();
  }
  for (let i = 0; i < 180; i++) {
    g.fillStyle = 'rgba(78, 44, 18, 0.08)';
    g.fillRect(r() * S, r() * S, 4 + r() * 14, 0.8);
  }
  _woodGrain = c;
  return c;
}

/**
 * 4. 榫卯木艺 & 激光木片拼插工艺 Artist（yiyu-craft-3d 原创第 4 种工艺）：
 * 温润椴木纹理 + 1.5px 激光焦褐切边 + 榫头暗榫与黄铜销钉点缀 + 0px 实体切面
 */
export function createWoodblockArtist(w = 600, h = 900) {
  const main = makeCanvas(w, h);
  const ctx = main.getContext('2d');
  const scratch = makeCanvas(w, h);
  const sctx = scratch.getContext('2d');
  const woodPattern = sctx.createPattern(getWoodGrainCanvas(), 'repeat');

  function woodPiece({
    drawPath,
    fill = '#d9b584',
    holes = null,
    detail = null,
    brassPins = [],
    charEdgeColor = '#4a2812',
    charEdgeWidth = 2.0,
    shadowX = 6,
    shadowY = 8,
    shadowBlur = 10,
    shadowColor = 'rgba(34, 18, 8, 0.38)',
  }) {
    sctx.clearRect(0, 0, w, h);
    sctx.save();
    drawPath(sctx);
    sctx.fillStyle = fill;
    sctx.fill();

    // 叠木纹肌理
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = 0.24;
    sctx.fillStyle = woodPattern;
    sctx.fillRect(0, 0, w, h);

    // 轻微左上受光斜面
    const grad = sctx.createLinearGradient(0, 0, w * 0.55, h * 0.7);
    grad.addColorStop(0, 'rgba(255, 246, 224, 0.20)');
    grad.addColorStop(1, 'rgba(62, 34, 14, 0.14)');
    sctx.globalAlpha = 1;
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);

    if (detail) detail(sctx);

    // 黄铜销钉点缀
    for (const [px, py, pr = 3.5] of brassPins) {
      sctx.fillStyle = '#d99b38';
      sctx.beginPath();
      sctx.arc(px, py, pr, 0, Math.PI * 2);
      sctx.fill();
      sctx.strokeStyle = '#684114';
      sctx.lineWidth = 1;
      sctx.stroke();
    }
    sctx.restore();

    if (holes) {
      sctx.save();
      sctx.globalCompositeOperation = 'destination-out';
      holes(sctx);
      sctx.restore();
    }

    // 激光焦褐倒角外边
    sctx.save();
    drawPath(sctx);
    sctx.strokeStyle = charEdgeColor;
    sctx.lineWidth = charEdgeWidth;
    sctx.lineJoin = 'round';
    sctx.stroke();
    sctx.restore();

    sctx.restore();

    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = shadowX;
    ctx.shadowOffsetY = shadowY;
    ctx.drawImage(scratch, 0, 0);
    ctx.restore();
  }

  return { canvas: main, ctx, woodPiece, layer: woodPiece };
}

// =========================================================================
// 1. 镂空纸雕 & 水彩卡纸共用分层纸艺 Artist
// =========================================================================
function createPaperBaseArtist(w = 600, h = 900, defaults = {}) {
  const main = makeCanvas(w, h);
  const ctx = main.getContext('2d');
  const scratch = makeCanvas(w, h);
  const sctx = scratch.getContext('2d');
  const pattern = sctx.createPattern(getPaperGrainCanvas(), 'repeat');

  function layer({
    drawPath,
    fill,
    holes = null,
    detail = null,
    shadowX = defaults.shadowX ?? 5,
    shadowY = defaults.shadowY ?? 7,
    shadowBlur = defaults.shadowBlur ?? 11,
    shadowColor = defaults.shadowColor ?? 'rgba(42, 22, 10, 0.34)',
    rimColor = defaults.rimColor ?? 'rgba(255, 248, 232, 0.72)',
    edgeColor = defaults.edgeColor ?? 'rgba(54, 30, 14, 0.55)',
    edgeWidth = defaults.edgeWidth ?? 1.4,
    lipWidth = defaults.lipWidth ?? 2.0,
    paperAlpha = defaults.paperAlpha ?? 0.24,
    watercolorEdge = defaults.watercolorEdge ?? false,
  }) {
    sctx.clearRect(0, 0, w, h);
    sctx.save();

    sctx.beginPath();
    drawPath(sctx);
    sctx.fillStyle = typeof fill === 'function' ? fill(sctx) : fill;
    sctx.fill();

    // 纸纤维肌理
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.globalAlpha = paperAlpha;
    sctx.fillStyle = pattern;
    sctx.fillRect(0, 0, w, h);
    sctx.restore();

    // 水彩卡纸专属：颜料在轮廓内缘的柔和深水痕
    if (watercolorEdge) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.beginPath();
      drawPath(sctx);
      sctx.strokeStyle = 'rgba(72, 38, 18, 0.22)';
      sctx.lineWidth = 8;
      sctx.filter = 'blur(3px)';
      sctx.stroke();
      sctx.filter = 'none';
      sctx.restore();
    }

    if (detail) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      detail(sctx);
      sctx.restore();
    }

    // 受光左上边缘薄亮切边
    if (lipWidth > 0) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.translate(1.4, 1.4);
      sctx.beginPath();
      drawPath(sctx);
      sctx.strokeStyle = rimColor;
      sctx.lineWidth = lipWidth;
      sctx.stroke();
      sctx.restore();
    }

    // 锐利切刀线
    if (edgeWidth > 0) {
      sctx.save();
      sctx.beginPath();
      drawPath(sctx);
      sctx.strokeStyle = edgeColor;
      sctx.lineWidth = edgeWidth;
      sctx.lineJoin = 'round';
      sctx.stroke();
      sctx.restore();
    }

    // 真镂空打孔（先描暗边，再 destination-out 切穿）
    if (holes) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.translate(1.2, 1.4);
      sctx.strokeStyle = 'rgba(42, 20, 8, 0.42)';
      sctx.lineWidth = 2.2;
      holes(sctx, 'rim');
      sctx.restore();

      sctx.save();
      sctx.globalCompositeOperation = 'destination-out';
      sctx.fillStyle = '#000';
      holes(sctx, 'cut');
      sctx.restore();
    }

    sctx.restore();

    ctx.save();
    if (shadowBlur > 0 || shadowX !== 0 || shadowY !== 0) {
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = shadowX;
      ctx.shadowOffsetY = shadowY;
    }
    ctx.drawImage(scratch, 0, 0);
    ctx.restore();
  }

  function ink(fn) {
    ctx.save();
    fn(ctx);
    ctx.restore();
  }

  // 水彩卡纸收尾：给整体非透明轮廓外扩 5-6px 暖白手剪厚卡纸边（#f7f0e0）
  function finishCardstockRim(rimPx = 6, rimColor = '#f7f0e0') {
    const out = makeCanvas(w, h);
    const octx = out.getContext('2d');
    // 多方向偏移合成膨胀轮廓
    const mask = makeCanvas(w, h);
    const mctx = mask.getContext('2d');
    mctx.drawImage(main, 0, 0);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = rimColor;
    mctx.fillRect(0, 0, w, h);

    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      octx.drawImage(mask, Math.cos(a) * rimPx, Math.sin(a) * rimPx);
    }
    octx.drawImage(main, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(out, 0, 0);
    return main;
  }

  return { canvas: main, ctx, layer, ink, finishCardstockRim };
}

export function createPapercutArtist(w = 600, h = 900) {
  return createPaperBaseArtist(w, h, {
    shadowX: 5, shadowY: 7, shadowBlur: 11,
    edgeWidth: 1.4, lipWidth: 2.0, paperAlpha: 0.24, watercolorEdge: false,
  });
}

export function createCardstockArtist(w = 600, h = 900) {
  return createPaperBaseArtist(w, h, {
    shadowX: 4, shadowY: 6, shadowBlur: 10,
    edgeWidth: 1.6, lipWidth: 2.0, paperAlpha: 0.28, watercolorEdge: true,
  });
}

// =========================================================================
// 2. 黏土毛毡（Clay & Felt）专属纯代码 3D 体积感 Artist
// =========================================================================
export function createClayArtist(w = 600, h = 900) {
  const main = makeCanvas(w, h);
  const ctx = main.getContext('2d');
  const scratch = makeCanvas(w, h);
  const sctx = scratch.getContext('2d');
  const clayPattern = sctx.createPattern(getClaySpeckleCanvas(), 'repeat');

  /**
   * 绘制一块圆润立体的软陶黏土部件：
   * - 严禁硬黑描边！靠偏心径向体积着色 + 柔内暗边 + 柔和底部 AO 投影做出真 3D 捏塑感
   * - 自动叠加哑光颗粒与隐约同心指纹压痕
   */
  function clayPart({
    drawPath,
    color = '#e69864',
    cx, cy, radius,
    lightDx = -0.32,
    lightDy = -0.34,
    fingerprint = true,
    seed = 7,
    shadowX = 4,
    shadowY = 10,
    shadowBlur = 16,
    shadowColor = 'rgba(54, 28, 12, 0.30)',
    detail = null,
  }) {
    sctx.clearRect(0, 0, w, h);
    sctx.save();

    // 1. 球面/软陶偏心径向体积渐变（左上柔暖光 -> 饱和陶土本色 -> 暗转折 -> 微弱回光边）
    const lx = cx + radius * lightDx;
    const ly = cy + radius * lightDy;
    const grd = sctx.createRadialGradient(lx, ly, radius * 0.06, cx, cy, radius * 1.18);
    grd.addColorStop(0.0, mixColor(color, '#fff6e4', 0.34));
    grd.addColorStop(0.46, color);
    grd.addColorStop(0.84, mixColor(color, '#3a1e10', 0.32));
    grd.addColorStop(1.0, mixColor(color, '#5c3620', 0.18)); // 环境漫反射回光

    sctx.beginPath();
    drawPath(sctx);
    sctx.fillStyle = grd;
    sctx.fill();

    // 2. 柔内缘体积压暗（无硬线，却有饱满弧面厚度）
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.beginPath();
    drawPath(sctx);
    sctx.strokeStyle = rgbaColor('#32190b', 0.24);
    sctx.lineWidth = Math.max(8, radius * 0.14);
    sctx.filter = 'blur(5px)';
    sctx.stroke();
    sctx.filter = 'none';
    sctx.restore();

    // 3. 左上柔和哑光漫反射高光斑（绝不死白塑料感）
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    const hiGrd = sctx.createRadialGradient(lx, ly, 0, lx, ly, radius * 0.55);
    hiGrd.addColorStop(0, 'rgba(255, 250, 238, 0.26)');
    hiGrd.addColorStop(1, 'rgba(255, 250, 238, 0)');
    sctx.fillStyle = hiGrd;
    sctx.beginPath();
    sctx.arc(lx, ly, radius * 0.55, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    // 4. 软陶超细哑光颗粒
    sctx.save();
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = clayPattern;
    sctx.fillRect(0, 0, w, h);
    sctx.restore();

    // 5. 手工拇指轻按同心弧形指纹压痕
    if (fingerprint && radius >= 28) {
      const r = makeRng(seed);
      const fx = cx + (r() - 0.5) * radius * 0.38;
      const fy = cy + (r() - 0.5) * radius * 0.38;
      const rot = (r() - 0.5) * 1.4;
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.translate(fx, fy);
      sctx.rotate(rot);
      sctx.strokeStyle = 'rgba(66, 36, 18, 0.055)';
      sctx.lineWidth = 1.3;
      for (let i = 1; i <= 5; i++) {
        sctx.beginPath();
        sctx.ellipse(0, 0, i * 6.5, i * 4.2, 0, -0.9, 1.3);
        sctx.stroke();
      }
      sctx.restore();
    }

    if (detail) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      detail(sctx);
      sctx.restore();
    }

    sctx.restore();

    // 合成到主画布（带柔和底影 AO，绝无硬线）
    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = shadowX;
    ctx.shadowOffsetY = shadowY;
    ctx.drawImage(scratch, 0, 0);
    ctx.restore();
  }

  /**
   * 绘制羊毛毡块面（草丛、树冠、围巾、帽檐、毛领）：
   * 蓬松有机质感 + 随机短绒毛丝 + 外缘微探绒丝 + 可选粗针脚缝线
   */
  function feltPart({
    drawPath,
    color = '#7fa176',
    cx, cy, radius,
    fuzzCount = 260,
    stitches = null,
    seed = 19,
  }) {
    clayPart({
      drawPath,
      color,
      cx, cy, radius,
      fingerprint: false,
      seed,
      shadowBlur: 12,
      detail: (g) => {
        const r = makeRng(seed + 101);
        g.lineCap = 'round';
        for (let i = 0; i < fuzzCount; i++) {
          const ang = r() * Math.PI * 2;
          const dist = Math.sqrt(r()) * radius * 1.15;
          const x = cx + Math.cos(ang) * dist;
          const y = cy + Math.sin(ang) * dist;
          const len = 4 + r() * 7;
          const a = r() * Math.PI * 2;
          g.strokeStyle = r() > 0.45
            ? rgbaColor(mixColor(color, '#fff6e4', 0.55), 0.36)
            : rgbaColor(mixColor(color, '#2e1b0e', 0.48), 0.24);
          g.lineWidth = 0.8 + r() * 0.7;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
          g.stroke();
        }
        if (stitches) {
          g.save();
          g.strokeStyle = 'rgba(255, 246, 224, 0.75)';
          g.lineWidth = 2.6;
          g.lineCap = 'round';
          g.setLineDash([7, 7]);
          stitches(g);
          g.stroke();
          g.restore();
        }
      },
    });
  }

  /**
   * 绘制黏土小黑珠子眼睛 + 压痕笑嘴 + 粉泥腮红
   */
  function drawClayFace({ cx, cy, eyeSpan = 26, eyeR = 7.5, smile = true, blushColor = '#e98d86' }) {
    ctx.save();
    // 腮红柔晕
    for (const s of [-1, 1]) {
      const bx = cx + s * (eyeSpan + 11);
      const by = cy + 12;
      const gr = ctx.createRadialGradient(bx, by, 1, bx, by, 16);
      gr.addColorStop(0, rgbaColor(blushColor, 0.55));
      gr.addColorStop(1, rgbaColor(blushColor, 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
    }
    // 嵌入软陶的黑亮玻璃珠小眼睛
    for (const s of [-1, 1]) {
      const ex = cx + s * eyeSpan;
      const ey = cy;
      ctx.save();
      ctx.shadowColor = 'rgba(42, 20, 8, 0.38)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#231610';
      ctx.beginPath(); ctx.ellipse(ex, ey, eyeR * 0.92, eyeR * 1.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 双柔白高光点
      ctx.fillStyle = 'rgba(255,252,246,0.92)';
      ctx.beginPath(); ctx.arc(ex - eyeR * 0.3, ey - eyeR * 0.32, eyeR * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,252,246,0.55)';
      ctx.beginPath(); ctx.arc(ex + eyeR * 0.26, ey + eyeR * 0.28, eyeR * 0.16, 0, Math.PI * 2); ctx.fill();
    }
    // 牙签压痕凹嘴（深褐弧线 + 下缘微亮高光模拟凹槽）
    if (smile) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 246, 232, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 11, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = '#5c311c';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(cx, cy + 8.5, 11, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 棉花球（炊烟、白云、蓬松绵羊）
   */
  function cottonPuff(cx, cy, r = 36, color = '#faf4e8') {
    const offsets = [
      [0, 0, 1], [-0.55, 0.18, 0.72], [0.55, 0.14, 0.74], [-0.22, -0.42, 0.68], [0.28, -0.36, 0.65],
    ];
    offsets.forEach(([ox, oy, sc], idx) => {
      clayPart({
        drawPath: (g) => { g.arc(cx + ox * r, cy + oy * r, r * sc, 0, Math.PI * 2); },
        color,
        cx: cx + ox * r,
        cy: cy + oy * r,
        radius: r * sc,
        fingerprint: false,
        shadowBlur: 10,
        shadowY: 5,
        seed: 50 + idx,
      });
    });
  }

  return { canvas: main, ctx, clayPart, feltPart, drawClayFace, cottonPuff };
}

// =========================================================================
// 3. 通用纸雕镂空与工笔五官辅助
// =========================================================================
export function pathTeardrop(g, cx, cy, rx, ry, rot = 0) {
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.beginPath();
  g.moveTo(0, -ry);
  g.bezierCurveTo(rx, -ry * 0.25, rx * 0.9, ry * 0.85, 0, ry);
  g.bezierCurveTo(-rx * 0.9, ry * 0.85, -rx, -ry * 0.25, 0, -ry);
  g.closePath();
  g.restore();
}

export function cutFloralMedallion(g, cx, cy, R, petals = 6, mode = 'cut') {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = cx + Math.cos(a) * R * 0.56;
    const py = cy + Math.sin(a) * R * 0.56;
    pathTeardrop(g, px, py, R * 0.23, R * 0.36, a + Math.PI / 2);
    if (mode === 'cut') g.fill();
    else g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, R * 0.16, 0, Math.PI * 2);
  if (mode === 'cut') g.fill();
  else g.stroke();
}

export function cutCloudScroll(g, cx, cy, scale = 1, mode = 'cut') {
  g.save();
  g.translate(cx, cy);
  g.scale(scale, scale);
  g.beginPath();
  g.moveTo(-26, 4);
  g.bezierCurveTo(-30, -10, -10, -16, -2, -6);
  g.bezierCurveTo(6, -18, 28, -14, 28, 2);
  g.bezierCurveTo(28, 12, 12, 14, 4, 7);
  g.bezierCurveTo(-4, 14, -22, 14, -26, 4);
  g.closePath();
  if (mode === 'cut') g.fill();
  else g.stroke();
  g.restore();
}
