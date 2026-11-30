import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createHardwoodFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const rowH = 512 / plankRows;
  const tones = ['#c89968', '#be8e5d', '#d1a474', '#b88656', '#caa072'];

  for (let r = 0; r < plankRows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 180 + ((r * 73) % 90);
    const plankW = 256;
    for (let x = -plankW; x < 512 + plankW; x += plankW) {
      const px = x + (offset % plankW);
      const tone = tones[(r * 3 + Math.abs(Math.floor(x / plankW))) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(px, y, plankW, rowH);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(92, 56, 28, 0.12)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * ((rowH - 12) / 6);
        ctx.beginPath();
        ctx.moveTo(px, gy);
        ctx.bezierCurveTo(
          px + plankW * 0.33,
          gy + (g % 2 === 0 ? 2.5 : -2.5),
          px + plankW * 0.66,
          gy + (g % 2 === 0 ? -2 : 2),
          px + plankW,
          gy
        );
        ctx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = 'rgba(72, 44, 20, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 0.5, y + 0.5, plankW - 1, rowH - 1);
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 4, 4, true);
}

export function createSubwayTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#ddd7ce';
  ctx.fillRect(0, 0, 512, 256);

  const cols = 4;
  const rows = 4;
  const w = 512 / cols;
  const h = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (w / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * w + shift;
      const y = r * h;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#fcfaf5');
      grad.addColorStop(0.85, '#f2ede4');
      grad.addColorStop(1, '#e7e0d4');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 4, 2, true);
}

export function createCountertopTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#f5f1ea';
  ctx.fillRect(0, 0, 512, 512);

  // Soft quartz speckles & subtle warm gray veins
  for (let i = 0; i < 600; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(170, 162, 152, 0.16)' : 'rgba(215, 208, 198, 0.25)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(165, 158, 148, 0.22)';
  ctx.lineWidth = 2.5;
  for (let v = 0; v < 5; v++) {
    ctx.beginPath();
    ctx.moveTo(0, v * 110 + 30);
    ctx.bezierCurveTo(160, v * 90 + 70, 340, v * 105 - 20, 512, v * 100 + 45);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, 2, 1, true);
}

/**
 * Vivian's iconic warm oatmeal/tan densely-spotted leopard-print long-sleeve top from Photo 1!
 */
export function createLeopardPrintTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  // Warm oatmeal-tan cotton knit base
  ctx.fillStyle = '#c9ae89';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle knitted fabric texture weave
  ctx.fillStyle = 'rgba(130, 96, 62, 0.06)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect(0, y, 512, 1.5);
  }

  // Deterministic dense small-to-medium cheetah/leopard spots matching Photo 1
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 165; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const r = 7 + rand() * 7.5;
    const rot = rand() * Math.PI;

    // Warm caramel rosette center
    ctx.fillStyle = '#996a3f';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.58, r * 0.46, rot, 0, Math.PI * 2);
    ctx.fill();

    // Irregular dark espresso/black outer spot petals
    ctx.fillStyle = '#251a13';
    const petals = 2 + Math.floor(rand() * 3);
    for (let p = 0; p < petals; p++) {
      const ang = rot + (p * Math.PI * 2) / petals + (rand() - 0.5) * 0.6;
      const sx = cx + Math.cos(ang) * (r * 0.68);
      const sy = cy + Math.sin(ang) * (r * 0.62);
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.36, r * 0.22, ang + 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tiny solid dark filler specks between rosettes
  ctx.fillStyle = '#2b1e16';
  for (let i = 0; i < 95; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.beginPath();
    ctx.ellipse(x, y, 2.5 + rand() * 2.5, 2 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, maxAnisotropy, 1.8, 1.8, true);
}

/**
 * Hand-painted stylized face albedo map for Auston (UV mapped onto head sphere:
 * front of face is centered at u = 0.5, v = 0.5 in Three.js SphereGeometry when rotated -PI/2).
 * Captures his warm skin tone, rosy smiling cheeks, laugh lines, clean upper cheeks
 * transitioning into a dark beard/stubble border, and wispy hairline temples from Photo 2.
 */
export function createAustonFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  // Warm peach/fair skin base
  const skinGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, '#efc19e');
  skinGrad.addColorStop(0.55, '#f2c5a3');
  skinGrad.addColorStop(1, '#e5b28e');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle forehead warmth & receding hairline wispy hair shadow at crown/sides
  const hairBack = ctx.createRadialGradient(256, 200, 95, 256, 200, 260);
  hairBack.addColorStop(0, 'rgba(72, 46, 29, 0)');
  hairBack.addColorStop(0.68, 'rgba(72, 46, 29, 0)');
  hairBack.addColorStop(0.84, 'rgba(72, 46, 29, 0.85)');
  hairBack.addColorStop(1, 'rgba(58, 36, 22, 1)');
  ctx.fillStyle = hairBack;
  ctx.fillRect(0, 0, 512, 340);

  // Soft wispy strands near top of high forehead (authentic to Photo 2)
  ctx.strokeStyle = 'rgba(84, 56, 36, 0.42)';
  ctx.lineWidth = 2.5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(256 + i * 11, 130 + Math.abs(i) * 3);
    ctx.quadraticCurveTo(256 + i * 13 + 6, 152, 256 + i * 10 + 2, 168);
    ctx.stroke();
  }

  // Warm rosy cheek flush (happy smiling cheeks!)
  for (const cx of [196, 316]) {
    const blush = ctx.createRadialGradient(cx, 286, 6, cx, 286, 40);
    blush.addColorStop(0, 'rgba(226, 128, 108, 0.42)');
    blush.addColorStop(1, 'rgba(226, 128, 108, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 286, 40, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle warm eye socket shading & friendly crow's feet laugh lines
  for (const side of [-1, 1]) {
    const ex = 256 + side * 44;
    const eyeShade = ctx.createRadialGradient(ex, 242, 4, ex, 242, 26);
    eyeShade.addColorStop(0, 'rgba(176, 118, 88, 0.25)');
    eyeShade.addColorStop(1, 'rgba(176, 118, 88, 0)');
    ctx.fillStyle = eyeShade;
    ctx.beginPath();
    ctx.arc(ex, 242, 26, 0, Math.PI * 2);
    ctx.fill();

    // Smile crease lines
    ctx.strokeStyle = 'rgba(165, 105, 76, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256 + side * 24, 274);
    ctx.quadraticCurveTo(256 + side * 42, 294, 256 + side * 38, 316);
    ctx.stroke();
  }

  // Natural dark beard shadow along lower jawline & chin (underneath the 3D sculpted beard)
  const beardGrad = ctx.createLinearGradient(0, 305, 0, 440);
  beardGrad.addColorStop(0, 'rgba(42, 27, 19, 0)');
  beardGrad.addColorStop(0.28, 'rgba(42, 27, 19, 0.72)');
  beardGrad.addColorStop(0.55, 'rgba(34, 21, 14, 0.96)');
  beardGrad.addColorStop(1, 'rgba(34, 21, 14, 1)');
  ctx.fillStyle = beardGrad;
  ctx.beginPath();
  ctx.moveTo(118, 295);
  ctx.quadraticCurveTo(178, 336, 256, 334);
  ctx.quadraticCurveTo(334, 336, 394, 295);
  ctx.lineTo(420, 480);
  ctx.lineTo(92, 480);
  ctx.closePath();
  ctx.fill();

  // Soft cheek stubble transition stippling
  ctx.fillStyle = 'rgba(44, 29, 20, 0.28)';
  for (let i = 0; i < 220; i++) {
    const t = i / 220;
    const x = 148 + t * 216;
    const curveY = 318 + Math.sin(t * Math.PI) * 14;
    const y = curveY + ((i * 37) % 18) - 9;
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

/**
 * Hand-painted soft toddler face albedo map for Vivian matching Photo 1:
 * smooth peaches-and-cream toddler skin, plump rosy apple cheeks, soft nose blush,
 * delicate natural eyebrows, and sweet rosy toddler lips.
 */
export function createVivianFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  // Soft warm toddler peaches-and-cream skin
  const skinGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, '#f7d1ba');
  skinGrad.addColorStop(0.6, '#f6cbb2');
  skinGrad.addColorStop(1, '#ecc0a5');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft light-brown hairline shadow at back/top of scalp
  const scalp = ctx.createRadialGradient(256, 256, 115, 256, 256, 256);
  scalp.addColorStop(0, 'rgba(155, 118, 76, 0)');
  scalp.addColorStop(0.75, 'rgba(155, 118, 76, 0)');
  scalp.addColorStop(0.95, 'rgba(148, 112, 72, 0.55)');
  ctx.fillStyle = scalp;
  ctx.fillRect(0, 0, 512, 512);

  // Big sweet rosy chubby toddler cheeks
  for (const cx of [186, 326]) {
    const blush = ctx.createRadialGradient(cx, 292, 8, cx, 292, 48);
    blush.addColorStop(0, 'rgba(238, 126, 122, 0.52)');
    blush.addColorStop(0.65, 'rgba(238, 134, 128, 0.22)');
    blush.addColorStop(1, 'rgba(238, 134, 128, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 292, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute faint nose tip blush
  const noseBlush = ctx.createRadialGradient(256, 274, 2, 256, 274, 20);
  noseBlush.addColorStop(0, 'rgba(235, 146, 134, 0.3)');
  noseBlush.addColorStop(1, 'rgba(235, 146, 134, 0)');
  ctx.fillStyle = noseBlush;
  ctx.beginPath();
  ctx.arc(256, 274, 20, 0, Math.PI * 2);
  ctx.fill();

  // Delicate soft light-brown toddler eyebrows (matching Photo 1!)
  ctx.strokeStyle = 'rgba(125, 92, 62, 0.72)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(196, 218);
  ctx.quadraticCurveTo(216, 210, 234, 216);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(278, 216);
  ctx.quadraticCurveTo(296, 210, 316, 218);
  ctx.stroke();

  // Cute soft cupid's-bow lips hint behind the 3D mouth
  ctx.fillStyle = 'rgba(218, 118, 118, 0.55)';
  ctx.beginPath();
  ctx.ellipse(256, 314, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createPlayRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  // Warm cream base with cheerful mint-teal scalloped border and playful stars
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(0, 0, 512, 512);

  // Outer sage/mint border
  ctx.strokeStyle = '#5eb6a8';
  ctx.lineWidth = 36;
  ctx.strokeRect(24, 24, 464, 464);

  // Inner coral dashed stitch
  ctx.strokeStyle = '#ee7b68';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(54, 54, 404, 404);
  ctx.setLineDash([]);

  // Soft geometric dots & stars
  const palette = ['#f4b942', '#ee7b68', '#5eb6a8', '#7ba7e8'];
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 140 : 88;
    const x = 256 + Math.cos(angle) * rad;
    const y = 256 + Math.sin(angle) * rad;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y, i % 2 === 0 ? 11 : 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center ring "PLAY ZONE" visual emblem (simple happy sun/star, no text)
  ctx.fillStyle = '#fae1a8';
  ctx.beginPath();
  ctx.arc(256, 256, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f0a938';
  ctx.lineWidth = 4;
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createWindowViewTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  // Bright sunlit blue sky
  const sky = ctx.createLinearGradient(0, 0, 0, 220);
  sky.addColorStop(0, '#6ec6f5');
  sky.addColorStop(1, '#cdeeff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 320);

  // Fluffy clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 6 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(cx + 46 * s, cy + 2 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(90, 72, 1.1);
  drawCloud(320, 58, 1.25);

  // Sunny green yard & bushes
  ctx.fillStyle = '#6db65b';
  ctx.fillRect(0, 215, 512, 105);
  ctx.fillStyle = '#539e46';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(i * 75 + 20, 220, 48 + (i % 2) * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // White picket fence silhouette
  ctx.fillStyle = '#f6f5f0';
  for (let x = 10; x < 512; x += 26) {
    ctx.fillRect(x, 246, 16, 74);
    ctx.beginPath();
    ctx.moveTo(x, 246);
    ctx.lineTo(x + 8, 234);
    ctx.lineTo(x + 16, 246);
    ctx.fill();
  }
  ctx.fillRect(0, 265, 512, 9);

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 14, 10, 0.48)');
  grad.addColorStop(0.55, 'rgba(20, 14, 10, 0.2)');
  grad.addColorStop(1, 'rgba(20, 14, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createPuddleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Organic watery splat silhouette
  const grad = ctx.createRadialGradient(58, 56, 8, 64, 64, 56);
  grad.addColorStop(0, 'rgba(135, 220, 255, 0.78)');
  grad.addColorStop(0.65, 'rgba(72, 185, 242, 0.62)');
  grad.addColorStop(0.92, 'rgba(210, 244, 255, 0.45)');
  grad.addColorStop(1, 'rgba(210, 244, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.arc(36, 52, 24, 0, Math.PI * 2);
  ctx.arc(90, 74, 22, 0, Math.PI * 2);
  ctx.arc(72, 34, 20, 0, Math.PI * 2);
  ctx.fill();

  // Specular highlight glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(50, 46, 13, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function loadFamilyPhotoTexture(
  url: string,
  maxAnisotropy: number,
  onReady?: (tex: THREE.Texture) => void
): THREE.Texture {
  // Warm polaroid placeholder while image loads
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#e7d8c5';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#c49d78';
  ctx.beginPath();
  ctx.arc(64, 54, 24, 0, Math.PI * 2);
  ctx.fill();
  const fallback = new THREE.CanvasTexture(canvas);
  fallback.colorSpace = THREE.SRGBColorSpace;

  const loader = new THREE.TextureLoader();
  loader.load(
    url,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = Math.min(maxAnisotropy, 4);
      loaded.needsUpdate = true;
      onReady?.(loaded);
    },
    undefined,
    () => {
      // Keep warm fallback quietly
    }
  );

  return fallback;
}

/**
 * Procedural glowing widescreen computer monitor texture for Auston's desk!
 */
export function createMonitorScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);

  // Deep twilight desktop wallpaper gradient
  const bg = ctx.createLinearGradient(0, 0, 512, 320);
  bg.addColorStop(0, '#16233b');
  bg.addColorStop(0.55, '#1f365c');
  bg.addColorStop(1, '#26466d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle decorative hills silhouette on wallpaper
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 265);
  ctx.quadraticCurveTo(130, 175, 270, 235);
  ctx.quadraticCurveTo(395, 280, 512, 195);
  ctx.lineTo(512, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  // Main application window (clean editor / game dashboard vibe)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(36, 28, 305, 224);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(36, 28, 305, 24);

  // Window control dots
  const dotColors = ['#f87171', '#fbbf24', '#34d399'];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(52 + i * 14, 40, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Colorful syntax / productivity bars inside window
  const lineColors = ['#38bdf8', '#fbbf24', '#a78bfa', '#34d399', '#f472b6', '#e2e8f0'];
  for (let row = 0; row < 10; row++) {
    const y = 66 + row * 17;
    const indent = (row % 3) * 14;
    ctx.fillStyle = lineColors[row % lineColors.length];
    ctx.fillRect(54 + indent, y, 60 + ((row * 37) % 130), 7);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.fillRect(195 + ((row * 17) % 45), y, 42 + ((row * 23) % 60), 7);
  }

  // Secondary side widget window
  ctx.fillStyle = '#141e33';
  ctx.fillRect(356, 48, 124, 176);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(370, 68, 96, 56);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(370, 138, 68, 12);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(370, 160, 88, 12);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(370, 182, 54, 12);

  // Bottom taskbar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 290, 512, 30);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = lineColors[i % lineColors.length];
    ctx.fillRect(184 + i * 24, 298, 14, 14);
  }

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

/**
 * Hand-painted stylized face texture for Naruto:
 * warm sunlit skin tone, iconic 3 whisker marks on each cheek, energetic cheek warmth.
 */
export function createNarutoFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const skinGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, '#f7cda5');
  skinGrad.addColorStop(0.55, '#f5c599');
  skinGrad.addColorStop(1, '#e8b384');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle rosy anime cheek tint
  for (const cx of [190, 322]) {
    const blush = ctx.createRadialGradient(cx, 286, 6, cx, 286, 36);
    blush.addColorStop(0, 'rgba(235, 130, 108, 0.34)');
    blush.addColorStop(1, 'rgba(235, 130, 108, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 286, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic 3 dark whisker marks on each cheek!
  ctx.strokeStyle = '#3a2216';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const yBase = 276 + i * 16;
      const xInner = 256 + side * 46;
      const xOuter = 256 + side * 86;
      const yTilt = (i - 1) * 5;
      ctx.beginPath();
      ctx.moveTo(xInner, yBase);
      ctx.quadraticCurveTo(
        (xInner + xOuter) * 0.5,
        yBase + yTilt * 0.4 - 2,
        xOuter,
        yBase + yTilt
      );
      ctx.stroke();
    }
  }

  // Expressive golden-blonde eyebrows
  ctx.strokeStyle = '#c49118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(192, 212);
  ctx.lineTo(234, 224);
  ctx.moveTo(320, 212);
  ctx.lineTo(278, 224);
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

/**
 * Brushed metal Konoha forehead protector plate with etched Hidden Leaf spiral emblem & rivets.
 */
export function createHeadbandPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.5, '#eef4fa');
  grad.addColorStop(1, '#aeb8c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle horizontal brushed steel streaks
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let y = 0; y < 128; y += 5) {
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Border frame
  ctx.strokeStyle = '#5d6875';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // 6 corner rivets (3 left, 3 right)
  ctx.fillStyle = '#4f5a66';
  for (const rx of [22, 234]) {
    for (const ry of [28, 64, 100]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Iconic Hidden Leaf spiral-leaf emblem centered
  ctx.strokeStyle = '#242b33';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Spiral core
  for (let t = 0; t <= Math.PI * 3.1; t += 0.12) {
    const r = 4 + t * 2.8;
    const x = 128 + Math.cos(t - 0.5) * r;
    const y = 66 + Math.sin(t - 0.5) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Leaf stem tail & triangle tip
  ctx.beginPath();
  ctx.moveTo(96, 84);
  ctx.lineTo(74, 94);
  ctx.moveTo(156, 48);
  ctx.lineTo(176, 36);
  ctx.lineTo(164, 62);
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}

/**
 * Red Uzumaki clan swirl patch for the back of Naruto's orange-and-black ninja jacket.
 */
export function createUzumakiSwirlTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f26b1d';
  ctx.fillRect(0, 0, 256, 256);

  // White circle backing
  ctx.fillStyle = '#f8f4ec';
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.fill();

  // Crimson Uzumaki spiral
  ctx.strokeStyle = '#d92626';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t <= Math.PI * 4.5; t += 0.1) {
    const r = 6 + t * 5.2;
    const x = 128 + Math.cos(t) * r;
    const y = 128 + Math.sin(t) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  return finalizeTexture(canvas, maxAnisotropy, 1, 1, true);
}
