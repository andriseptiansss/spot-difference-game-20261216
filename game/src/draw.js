// draw.js — paints one glasshouse panel on canvas. Both panels come from
// the same code and the same seeded scatter, so they match leaf for leaf;
// the right panel only diverges where a difference id says so. All
// coordinates are panel-local (600 x 520), origin at the panel corner.
'use strict';

window.GH = window.GH || {};

// Small deterministic random source: decorative scatter (stars, raindrops,
// shelf clutter) must land identically in both panels and every frame.
GH.makeSeededRandom = function (seed) {
  let state = seed >>> 0;
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

function roundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function filledEllipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function filledCircle(ctx, x, y, r, color) {
  filledEllipse(ctx, x, y, r, r, color);
}

// One curved leaf: a pointed oval rotated to `angle`, base at (x, y).
function drawLeaf(ctx, x, y, length, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width, -length * 0.45, 0, -length);
  ctx.quadraticCurveTo(-width, -length * 0.45, 0, 0);
  ctx.fill();
  ctx.restore();
}

// A fan of leaves from one point — the workhorse plant shape.
function drawLeafFan(ctx, x, y, size, palette, spread) {
  const angles = [-0.95, -0.62, -0.3, 0, 0.3, 0.62, 0.95];
  const colors = [palette.leafDark, palette.leaf, palette.leafLight, palette.leaf,
    palette.leafLight, palette.leaf, palette.leafDark];
  for (let i = 0; i < angles.length; i++) {
    const len = size * (1 - Math.abs(angles[i]) * 0.28);
    drawLeaf(ctx, x, y, len, size * 0.16, angles[i] * (spread || 1), colors[i]);
  }
}

function drawFlowerHead(ctx, x, y, r, petalColor, centerColor) {
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72,
      r * 0.58, r * 0.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  filledCircle(ctx, x, y, r * 0.42, centerColor);
}

// A terracotta pot with a plant in it. `kind` picks the plant silhouette:
// fan, fern, cactus, succulent or sprout. Base of the pot sits at baseY.
function drawPottedPlant(ctx, x, baseY, scale, kind, palette, potColor) {
  const potW = 44 * scale;
  const potH = 34 * scale;
  const rimY = baseY - potH;
  // plant first, so the pot rim overlaps its stems
  if (kind === 'fan') {
    drawLeafFan(ctx, x, rimY + 2, 52 * scale, palette, 1);
  } else if (kind === 'fern') {
    for (let i = -3; i <= 3; i++) {
      drawLeaf(ctx, x, rimY + 2, 46 * scale, 7 * scale, i * 0.34,
        i % 2 === 0 ? palette.leaf : palette.leafLight);
    }
  } else if (kind === 'cactus') {
    ctx.fillStyle = palette.leafDark;
    roundedRectPath(ctx, x - 9 * scale, rimY - 44 * scale, 18 * scale, 48 * scale, 9 * scale);
    ctx.fill();
    roundedRectPath(ctx, x + 8 * scale, rimY - 30 * scale, 10 * scale, 22 * scale, 5 * scale);
    ctx.fill();
    drawFlowerHead(ctx, x, rimY - 48 * scale, 7 * scale, '#e86a92', '#ffd166');
  } else if (kind === 'succulent') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      drawLeaf(ctx, x + Math.cos(a) * 8 * scale, rimY - 2,
        20 * scale, 8 * scale, Math.cos(a) * 0.9, palette.leafLight);
    }
    filledCircle(ctx, x, rimY - 8 * scale, 7 * scale, palette.leaf);
  } else { // sprout
    ctx.strokeStyle = palette.leafDark;
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(x, rimY);
    ctx.quadraticCurveTo(x + 3 * scale, rimY - 20 * scale, x, rimY - 34 * scale);
    ctx.stroke();
    drawLeaf(ctx, x, rimY - 22 * scale, 20 * scale, 8 * scale, -0.8, palette.leafLight);
    drawLeaf(ctx, x, rimY - 30 * scale, 20 * scale, 8 * scale, 0.8, palette.leaf);
  }
  // pot body, rim and a soft shadow line
  ctx.fillStyle = potColor || palette.pot;
  ctx.beginPath();
  ctx.moveTo(x - potW / 2, rimY + 8 * scale);
  ctx.lineTo(x + potW / 2, rimY + 8 * scale);
  ctx.lineTo(x + potW * 0.36, baseY);
  ctx.lineTo(x - potW * 0.36, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.potDark;
  if (potColor) ctx.fillStyle = potColor;
  roundedRectPath(ctx, x - potW / 2 - 3 * scale, rimY, potW + 6 * scale, 10 * scale, 3 * scale);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x - potW * 0.36, baseY - 4 * scale, potW * 0.72, 4 * scale);
}

// One arched window with sky, hills and whatever the level's weather is
// doing outside. `changed` lets the moon switch phase on the right panel.
function drawArchWindow(ctx, level, cx, changed, timeMs) {
  const p = level.palette;
  const w = 150;
  const springY = 118;
  const bottomY = 332;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, bottomY);
  ctx.lineTo(cx - w / 2, springY);
  ctx.arc(cx, springY, w / 2, Math.PI, 0);
  ctx.lineTo(cx + w / 2, bottomY);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 40, 0, bottomY);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(1, p.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(cx - w / 2, 36, w, bottomY - 36);

  if (level.id === 'morning' && cx === 105) {
    // low sun with short rays in the left arch
    ctx.strokeStyle = 'rgba(255,190,80,0.85)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, 102 + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a) * 44, 102 + Math.sin(a) * 44);
      ctx.stroke();
    }
    filledCircle(ctx, cx, 102, 27, '#ffd166');
    filledCircle(ctx, cx, 102, 21, '#ffe29a');
  }
  if (level.id === 'rainy') {
    // grey cloud banks drifting over a washed-out sun
    if (cx === 105) filledCircle(ctx, cx, 100, 24, 'rgba(240,240,235,0.55)');
    ctx.fillStyle = 'rgba(90,105,125,0.55)';
    filledEllipse(ctx, cx - 26, 84, 46, 17, 'rgba(90,105,125,0.55)');
    filledEllipse(ctx, cx + 24, 70, 52, 19, 'rgba(80,96,118,0.5)');
    filledEllipse(ctx, cx + 2, 96, 58, 15, 'rgba(105,120,140,0.45)');
  }
  if (level.id === 'moonlit') {
    const rand = GH.makeSeededRandom(level.seed + cx);
    for (let i = 0; i < 34; i++) {
      const sx = cx - 70 + rand() * 140;
      const sy = 48 + rand() * 190;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(timeMs / 900 + i * 1.7));
      ctx.fillStyle = 'rgba(255,246,214,' + (0.35 + 0.6 * tw).toFixed(3) + ')';
      ctx.fillRect(sx, sy, rand() > 0.85 ? 3 : 2, rand() > 0.85 ? 3 : 2);
    }
    if (cx === 495) {
      filledCircle(ctx, cx, 100, 40, 'rgba(245,240,210,0.16)');
      filledCircle(ctx, cx, 100, 27, '#f5eed2');
      filledCircle(ctx, cx - 8, 92, 5, 'rgba(205,195,160,0.7)');
      filledCircle(ctx, cx + 9, 108, 4, 'rgba(205,195,160,0.7)');
      filledCircle(ctx, cx + 3, 88, 3, 'rgba(205,195,160,0.6)');
      if (changed('moon-phase')) {
        // bite taken out of the moon: a crescent instead of a full disc
        filledCircle(ctx, cx + 15, 92, 24, p.skyTop);
      }
    }
  }

  // two hill lines and a few tree blobs outside the glass
  ctx.fillStyle = p.hillFar;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, 292);
  ctx.quadraticCurveTo(cx - 30, 252, cx + 8, 282);
  ctx.quadraticCurveTo(cx + 44, 306, cx + w / 2, 286);
  ctx.lineTo(cx + w / 2, bottomY);
  ctx.lineTo(cx - w / 2, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.hillNear;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, 318);
  ctx.quadraticCurveTo(cx - 18, 288, cx + 30, 310);
  ctx.quadraticCurveTo(cx + 58, 322, cx + w / 2, 312);
  ctx.lineTo(cx + w / 2, bottomY);
  ctx.lineTo(cx - w / 2, bottomY);
  ctx.closePath();
  ctx.fill();
  const treeRand = GH.makeSeededRandom(level.seed * 3 + cx);
  for (let i = 0; i < 5; i++) {
    const tx = cx - 62 + treeRand() * 124;
    const ty = 292 + treeRand() * 26;
    filledCircle(ctx, tx, ty, 9 + treeRand() * 7, p.hillNear);
  }

  if (level.id === 'rainy') {
    // rain streaks sliding down the glass, same phase in both panels
    const rand = GH.makeSeededRandom(level.seed + cx * 7);
    ctx.strokeStyle = 'rgba(225,238,250,0.5)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const rx = cx - 72 + rand() * 144;
      const speed = 60 + rand() * 70;
      const ry = 46 + ((rand() * 300 + (timeMs / 1000) * speed) % 282);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 13);
      ctx.stroke();
    }
  }

  // glass sheen
  ctx.fillStyle = p.glass;
  ctx.beginPath();
  ctx.moveTo(cx - 58, bottomY);
  ctx.lineTo(cx - 6, 52);
  ctx.lineTo(cx + 22, 52);
  ctx.lineTo(cx - 24, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // frame and mullions over the glass
  ctx.strokeStyle = p.frame;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, bottomY);
  ctx.lineTo(cx - w / 2, springY);
  ctx.arc(cx, springY, w / 2, Math.PI, 0);
  ctx.lineTo(cx + w / 2, bottomY);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, 44);
  ctx.lineTo(cx, bottomY);
  ctx.moveTo(cx - w / 2, 196);
  ctx.lineTo(cx + w / 2, 196);
  ctx.moveTo(cx - w / 2, 264);
  ctx.lineTo(cx + w / 2, 264);
  ctx.stroke();
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(cx - w / 2 - 6, bottomY, w + 12, 9);
}

// A planter hanging from the top beam, vines trailing, flowers dotted in.
// `flowerColor` is what the level-1 difference swaps.
function drawHangingPlanter(ctx, x, palette, flowerColor) {
  ctx.strokeStyle = 'rgba(70,52,34,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, 30);
  ctx.lineTo(x - 22, 94);
  ctx.moveTo(x, 30);
  ctx.lineTo(x + 22, 94);
  ctx.moveTo(x, 30);
  ctx.lineTo(x, 94);
  ctx.stroke();
  // trailing vines first, pot over their tops
  const vineRand = GH.makeSeededRandom(x * 31 + 7);
  for (let i = 0; i < 7; i++) {
    const vx = x - 24 + i * 8;
    const len = 34 + vineRand() * 40;
    ctx.strokeStyle = palette.leafDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vx, 112);
    ctx.quadraticCurveTo(vx + (vineRand() - 0.5) * 14, 112 + len * 0.6, vx + (vineRand() - 0.5) * 10, 112 + len);
    ctx.stroke();
    for (let j = 1; j <= 3; j++) {
      drawLeaf(ctx, vx, 112 + (len / 3.4) * j, 13, 5, (j % 2 ? -1 : 1) * 0.9,
        j % 2 ? palette.leaf : palette.leafLight);
    }
  }
  drawLeafFan(ctx, x, 100, 40, palette, 1.15);
  ctx.fillStyle = palette.pot;
  ctx.beginPath();
  ctx.moveTo(x - 29, 94);
  ctx.lineTo(x + 29, 94);
  ctx.lineTo(x + 20, 124);
  ctx.lineTo(x - 20, 124);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.potDark;
  roundedRectPath(ctx, x - 32, 90, 64, 10, 3);
  ctx.fill();
  const spots = [[-18, 84], [2, 74], [19, 86], [-7, 90], [12, 96]];
  for (const [dx, dy] of spots) {
    drawFlowerHead(ctx, x + dx, dy, 7, flowerColor, '#fff3c4');
  }
}

// Festoon lights sagging across the top. On the moonlit level one bulb
// (the middle one) can be dark — that is a difference, so it is drawn
// grey with no glow while its neighbours shine.
function drawStringLights(ctx, level, changed, timeMs) {
  const p = level.palette;
  const lit = level.id !== 'morning';
  ctx.strokeStyle = 'rgba(52,40,28,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(16, 40);
  ctx.quadraticCurveTo(300, 118, 584, 40);
  ctx.stroke();
  const bulbCount = 13;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const bx = 16 + t * 568;
    const by = 40 + 2 * (1 - t) * t * 78 + 4; // point on the sag curve
    const isDarkBulb = changed('dark-bulb') && i === 6;
    ctx.strokeStyle = 'rgba(52,40,28,0.85)';
    ctx.beginPath();
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx, by + 3);
    ctx.stroke();
    if (isDarkBulb) {
      filledCircle(ctx, bx, by + 10, 7.5, '#38382f');
      filledCircle(ctx, bx - 2, by + 7, 2, 'rgba(255,255,255,0.22)');
    } else if (lit) {
      const flicker = 0.85 + 0.15 * Math.sin(timeMs / 640 + i * 2.3);
      filledCircle(ctx, bx, by + 10, 17, 'rgba(255,196,96,' + (0.20 * flicker).toFixed(3) + ')');
      filledCircle(ctx, bx, by + 10, 7, '#ffd98a');
      filledCircle(ctx, bx - 2, by + 7, 2.6, '#fff6da');
    } else {
      const pastel = ['#f2a7bb', '#f7d08a', '#a7d8b8', '#9fc6e8'][i % 4];
      filledCircle(ctx, bx, by + 10, 7, pastel);
      filledCircle(ctx, bx - 2, by + 7, 2.6, 'rgba(255,255,255,0.65)');
    }
  }
}

// A wall clock. The hands are the level-1 difference, so the caller
// passes the hour each panel should show.
function drawClock(ctx, x, y, r, hour, minute) {
  ctx.strokeStyle = 'rgba(70,52,34,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, 34);
  ctx.stroke();
  filledCircle(ctx, x, y, r, '#7a5230');
  filledCircle(ctx, x, y, r - 5, '#fdf6e3');
  ctx.fillStyle = '#5d4630';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(x + Math.cos(a) * (r - 11) - 1.5, y + Math.sin(a) * (r - 11) - 1.5, 3, 3);
  }
  const hourA = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (minute / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(hourA) * (r - 15), y + Math.sin(hourA) * (r - 15));
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(minA) * (r - 9), y + Math.sin(minA) * (r - 9));
  ctx.stroke();
  filledCircle(ctx, x, y, 3.5, '#b5533c');
}

// Little painted sign hanging by the left window.
function drawSignBoard(ctx, x, y, text, palette) {
  ctx.strokeStyle = 'rgba(70,52,34,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 14);
  ctx.lineTo(x - 22, 32);
  ctx.moveTo(x + 30, y - 14);
  ctx.lineTo(x + 22, 32);
  ctx.stroke();
  ctx.fillStyle = '#8a6238';
  roundedRectPath(ctx, x - 44, y - 15, 88, 32, 5);
  ctx.fill();
  ctx.strokeStyle = palette.frameDark;
  ctx.lineWidth = 2.5;
  roundedRectPath(ctx, x - 44, y - 15, 88, 32, 5);
  ctx.stroke();
  ctx.fillStyle = '#fdf3d8';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

// One shelf unit: three boards of small pots and jars. The seed jar with
// the missing lid (level 2) lives on the right unit's middle board.
function drawShelfUnit(ctx, level, x, changed) {
  const p = level.palette;
  const width = 156;
  const boards = [224, 288, 352];
  ctx.fillStyle = p.frame;
  ctx.fillRect(x, 190, 9, 246);
  ctx.fillRect(x + width - 9, 190, 9, 246);
  const kinds = ['cactus', 'succulent', 'sprout', 'fern', 'fan'];
  const rand = GH.makeSeededRandom(level.seed + x);
  for (let b = 0; b < boards.length; b++) {
    const surfaceY = boards[b];
    for (let i = 0; i < 4; i++) {
      const px = x + 26 + i * 36;
      const isSeedJar = x > 300 && b === 1 && i === 1;
      if (isSeedJar) {
        drawSeedJar(ctx, px + 6, surfaceY, changed('seed-jar-lid'));
      } else if (rand() > 0.82) {
        drawStorageJar(ctx, px, surfaceY, ['#d98e4a', '#8fb573', '#c96f6f'][Math.floor(rand() * 3)]);
      } else {
        drawPottedPlant(ctx, px, surfaceY, 0.62 + rand() * 0.22,
          kinds[Math.floor(rand() * kinds.length)], p);
      }
    }
    ctx.fillStyle = p.frame;
    ctx.fillRect(x - 4, surfaceY, width + 8, 9);
    ctx.fillStyle = p.frameDark;
    ctx.fillRect(x - 4, surfaceY + 9, width + 8, 3);
  }
}

function drawStorageJar(ctx, x, baseY, fillColor) {
  ctx.fillStyle = 'rgba(235,242,240,0.75)';
  roundedRectPath(ctx, x - 13, baseY - 40, 26, 40, 5);
  ctx.fill();
  ctx.fillStyle = fillColor;
  roundedRectPath(ctx, x - 10, baseY - 28, 20, 25, 4);
  ctx.fill();
  ctx.fillStyle = '#8a6238';
  roundedRectPath(ctx, x - 14, baseY - 47, 28, 9, 3);
  ctx.fill();
}

// The seed jar: glass, seeds inside, and a cork lid that the right panel
// of the rainy level does without.
function drawSeedJar(ctx, x, baseY, lidMissing) {
  ctx.fillStyle = 'rgba(235,242,240,0.8)';
  roundedRectPath(ctx, x - 15, baseY - 44, 30, 44, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a24d';
  const rand = GH.makeSeededRandom(4242);
  for (let i = 0; i < 26; i++) {
    filledEllipse(ctx, x - 10 + rand() * 20, baseY - 6 - rand() * 24, 3, 2, '#c9a24d');
  }
  ctx.strokeStyle = 'rgba(120,130,125,0.8)';
  ctx.lineWidth = 2;
  roundedRectPath(ctx, x - 15, baseY - 44, 30, 44, 6);
  ctx.stroke();
  ctx.fillStyle = '#fdf3d8';
  ctx.fillRect(x - 11, baseY - 30, 22, 13);
  ctx.fillStyle = '#7a5230';
  ctx.font = 'bold 8px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEEDS', x, baseY - 23);
  if (!lidMissing) {
    ctx.fillStyle = '#b5814a';
    roundedRectPath(ctx, x - 13, baseY - 54, 26, 12, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x - 13, baseY - 46, 26, 3);
  }
}

// Galvanised watering can. `scale` is the level-2 difference.
function drawWateringCan(ctx, x, baseY, scale, bodyColor) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = bodyColor;
  roundedRectPath(ctx, -27, -42, 54, 42, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(-27, -42, 12, 42);
  // spout with a rose head, handle arching over the top
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, -30);
  ctx.lineTo(52, -52);
  ctx.stroke();
  filledEllipse(ctx, 56, -55, 10, 7, bodyColor);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -42, 24, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-27, -34);
  ctx.quadraticCurveTo(-44, -22, -27, -8);
  ctx.stroke();
  filledCircle(ctx, 0, -30, 8, 'rgba(0,0,0,0.18)');
  ctx.restore();
}

// The potting table and everything on it: the big feature pot (colour
// and flower differences), seed packets, gloves, a trowel, and either a
// herb pot or the firefly jar depending on the level.
function drawPottingTable(ctx, level, changed, timeMs) {
  const p = level.palette;
  // legs and lower shelf with a crate of spare pots
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(196, 376, 12, 92);
  ctx.fillRect(392, 376, 12, 92);
  ctx.fillRect(190, 436, 220, 8);
  ctx.fillStyle = '#9c7248';
  ctx.fillRect(222, 398, 74, 38);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(222, 398, 74, 38);
  ctx.beginPath();
  ctx.moveTo(222, 417);
  ctx.lineTo(296, 417);
  ctx.stroke();
  drawPottedPlant(ctx, 340, 436, 0.8, 'fern', p);
  drawPottedPlant(ctx, 378, 436, 0.66, 'succulent', p);

  // seed packets leaning at the left end of the table
  const packetColors = ['#e86a92', '#f2b544', '#6aa84f'];
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(202 + i * 13, 364);
    ctx.rotate(-0.16 + i * 0.13);
    ctx.fillStyle = packetColors[i];
    ctx.fillRect(-11, -36, 22, 36);
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(-8, -30, 16, 15);
    drawFlowerHead(ctx, 0, -22, 5, packetColors[i], '#ffd166');
    ctx.restore();
  }

  // the big feature pot, centre stage
  const potColor = changed('table-pot-color') ? '#2e8b8b' : null;
  drawLeafFan(ctx, 255, 322, 74, p, 1.05);
  const flowerColor = changed('table-flower-color') ? '#e86a92' : '#fdf6e3';
  drawFlowerHead(ctx, 255, 300, 17, flowerColor, '#f2b544');
  drawFlowerHead(ctx, 224, 318, 11, '#f2a7bb', '#fff3c4');
  drawFlowerHead(ctx, 288, 320, 11, '#f2a7bb', '#fff3c4');
  ctx.fillStyle = potColor || p.pot;
  ctx.beginPath();
  ctx.moveTo(255 - 36, 330);
  ctx.lineTo(255 + 36, 330);
  ctx.lineTo(255 + 27, 364);
  ctx.lineTo(255 - 27, 364);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = potColor || p.potDark;
  roundedRectPath(ctx, 255 - 39, 320, 78, 13, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(255 - 30, 334, 9, 26);

  if (level.id === 'moonlit') {
    drawFireflyJar(ctx, 312, 364, changed('firefly-jar'), timeMs);
  } else {
    drawPottedPlant(ctx, 312, 364, 0.72, 'sprout', p);
  }

  const canScale = changed('watering-can-size') ? 0.7 : 1;
  drawWateringCan(ctx, 356, 364, canScale, level.id === 'rainy' ? '#7d9db5' : '#5f9e6e');

  // gloves and a trowel resting by the can
  ctx.fillStyle = '#d9a441';
  filledEllipse(ctx, 398, 358, 13, 7, '#d9a441');
  filledEllipse(ctx, 410, 360, 11, 6, '#c79334');
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(214, 360);
  ctx.lineTo(230, 352);
  ctx.stroke();
  ctx.fillStyle = '#b9c2c7';
  ctx.beginPath();
  ctx.moveTo(230, 352);
  ctx.lineTo(246, 344);
  ctx.lineTo(240, 358);
  ctx.closePath();
  ctx.fill();

  // table top slab last, over the leg tops
  ctx.fillStyle = p.frame;
  ctx.fillRect(182, 364, 236, 12);
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(182, 376, 236, 4);
}

// Jar of fireflies on the moonlit table. One escapes on the right panel:
// four lights inside instead of five, and the escapee hovering outside.
function drawFireflyJar(ctx, x, baseY, escaped, timeMs) {
  filledCircle(ctx, x, baseY - 22, 34, 'rgba(255,230,140,0.20)');
  ctx.fillStyle = 'rgba(230,240,245,0.35)';
  roundedRectPath(ctx, x - 17, baseY - 46, 34, 46, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,215,225,0.85)';
  ctx.lineWidth = 2;
  roundedRectPath(ctx, x - 17, baseY - 46, 34, 46, 7);
  ctx.stroke();
  ctx.fillStyle = '#8a6238';
  roundedRectPath(ctx, x - 15, baseY - 54, 30, 10, 3);
  ctx.fill();
  const inside = escaped ? 4 : 5;
  for (let i = 0; i < inside; i++) {
    const fx = x + Math.sin(timeMs / 700 + i * 2.4) * 9;
    const fy = baseY - 14 - i * 7 + Math.cos(timeMs / 560 + i * 1.9) * 3;
    filledCircle(ctx, fx, fy, 6, 'rgba(255,232,140,0.45)');
    filledCircle(ctx, fx, fy, 2.6, '#ffe98a');
  }
  if (escaped) {
    const ex = x + 34 + Math.sin(timeMs / 480) * 4;
    const ey = baseY - 62 + Math.cos(timeMs / 620) * 4;
    filledCircle(ctx, ex, ey, 9, 'rgba(255,232,140,0.5)');
    filledCircle(ctx, ex, ey, 3.4, '#fff3b0');
  }
}

// The resident cat, asleep on the rug. Its white tail tip is a moonlit
// difference, so the caller decides whether the tip is painted.
function drawSleepingCat(ctx, whiteTailTip, timeMs) {
  const breathe = Math.sin(timeMs / 1100) * 1.2;
  // tail curling round the left side, tip up by the rug's edge
  ctx.strokeStyle = '#d98a4a';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(202, 488);
  ctx.quadraticCurveTo(164, 498, 166, 456);
  ctx.stroke();
  if (whiteTailTip) {
    ctx.strokeStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(166, 474);
    ctx.quadraticCurveTo(166, 464, 167, 452);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(160,95,45,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(174, 492);
  ctx.lineTo(178, 482);
  ctx.moveTo(190, 494);
  ctx.lineTo(194, 484);
  ctx.stroke();
  // curled body and head
  filledEllipse(ctx, 232, 478 + breathe * 0.3, 54, 25 + breathe, '#e09a55');
  filledEllipse(ctx, 232, 486, 46, 17, '#eda968');
  ctx.strokeStyle = 'rgba(160,95,45,0.75)';
  ctx.lineWidth = 5;
  for (const dx of [-30, -12, 6]) {
    ctx.beginPath();
    ctx.moveTo(232 + dx, 458 + breathe * 0.3);
    ctx.quadraticCurveTo(232 + dx + 4, 470, 232 + dx, 482);
    ctx.stroke();
  }
  filledCircle(ctx, 276, 464, 22, '#e09a55');
  ctx.fillStyle = '#e09a55';
  ctx.beginPath();
  ctx.moveTo(260, 450);
  ctx.lineTo(262, 432);
  ctx.lineTo(274, 446);
  ctx.closePath();
  ctx.moveTo(282, 446);
  ctx.lineTo(292, 432);
  ctx.lineTo(294, 452);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2b8c6';
  ctx.beginPath();
  ctx.moveTo(264, 447);
  ctx.lineTo(265, 438);
  ctx.lineTo(271, 446);
  ctx.closePath();
  ctx.moveTo(286, 446);
  ctx.lineTo(290, 438);
  ctx.lineTo(291, 449);
  ctx.closePath();
  ctx.fill();
  // closed eyes, nose, whiskers
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(268, 464, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(286, 464, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  filledEllipse(ctx, 277, 472, 3.4, 2.4, '#c96f6f');
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(122,74,38,0.65)';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(277 + s * 7, 470 + i * 3);
      ctx.lineTo(277 + s * 24, 466 + i * 5);
      ctx.stroke();
    }
  }
  filledEllipse(ctx, 262, 494, 15, 7, '#eda968');
  filledEllipse(ctx, 292, 494, 15, 7, '#eda968');
}

// Butterfly (or pale moth at night) with gently flapping wings.
function drawButterfly(ctx, x, y, scale, wingColor, spotColor, timeMs) {
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(timeMs / 260 + x));
  ctx.save();
  ctx.translate(x, y + Math.sin(timeMs / 700 + x * 0.1) * 3);
  ctx.scale(scale, scale);
  for (const s of [-1, 1]) {
    ctx.fillStyle = wingColor;
    ctx.beginPath();
    ctx.ellipse(s * 13 * flap, -8, 15 * flap, 10, s * -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s * 11 * flap, 7, 12 * flap, 8, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
    filledCircle(ctx, s * 15 * flap, -9, 3.4, spotColor);
    filledCircle(ctx, s * 11 * flap, 7, 2.6, spotColor);
  }
  filledEllipse(ctx, 0, 0, 3.6, 13, '#4a3626');
  filledCircle(ctx, 0, -14, 4.4, '#4a3626');
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(-8, -26, -12, -24);
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(8, -26, 12, -24);
  ctx.stroke();
  ctx.restore();
}

// The snail that only exists in one of the morning panels.
function drawSnail(ctx, x, y) {
  filledEllipse(ctx, x + 8, y + 10, 26, 9, '#a8c69a');
  filledEllipse(ctx, x + 30, y + 4, 9, 8, '#b7d3a9');
  ctx.strokeStyle = '#8fb573';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 32, y - 2);
  ctx.lineTo(x + 36, y - 16);
  ctx.moveTo(x + 27, y - 2);
  ctx.lineTo(x + 25, y - 15);
  ctx.stroke();
  filledCircle(ctx, x + 36, y - 17, 3.4, '#5d7a4a');
  filledCircle(ctx, x + 25, y - 16, 3.4, '#5d7a4a');
  filledCircle(ctx, x - 6, y - 2, 19, '#c96f4a');
  filledCircle(ctx, x - 6, y - 2, 13, '#e08a5a');
  filledCircle(ctx, x - 6, y - 2, 7.5, '#c96f4a');
  filledCircle(ctx, x - 6, y - 2, 3.2, '#8a4a2e');
}

// Mushroom cluster that sprouts in one rainy panel.
function drawMushrooms(ctx, x, baseY) {
  const caps = [[-18, 30, 15], [2, 42, 19], [20, 26, 13]];
  for (const [dx, h, r] of caps) {
    ctx.fillStyle = '#f0e2c8';
    roundedRectPath(ctx, x + dx - 5, baseY - h, 10, h, 4);
    ctx.fill();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.arc(x + dx, baseY - h, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    filledCircle(ctx, x + dx - r * 0.4, baseY - h - r * 0.45, 3, '#fdf3d8');
    filledCircle(ctx, x + dx + r * 0.35, baseY - h - r * 0.6, 2.4, '#fdf3d8');
    filledCircle(ctx, x + dx + r * 0.05, baseY - h - r * 0.25, 2, '#fdf3d8');
  }
}

// Frog sitting on the bucket rim, present in only one rainy panel.
function drawFrog(ctx, x, y) {
  filledEllipse(ctx, x, y, 17, 13, '#5da85f');
  filledEllipse(ctx, x, y + 6, 11, 7, '#cfe8b8');
  filledCircle(ctx, x - 9, y - 13, 6.5, '#5da85f');
  filledCircle(ctx, x + 9, y - 13, 6.5, '#5da85f');
  filledCircle(ctx, x - 9, y - 14, 4, '#fdfdf5');
  filledCircle(ctx, x + 9, y - 14, 4, '#fdfdf5');
  filledCircle(ctx, x - 9, y - 14, 2.1, '#26302a');
  filledCircle(ctx, x + 9, y - 14, 2.1, '#26302a');
  ctx.strokeStyle = '#3c703e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y - 4, 8, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  filledEllipse(ctx, x - 18, y + 10, 9, 5, '#4c9450');
  filledEllipse(ctx, x + 18, y + 10, 9, 5, '#4c9450');
}

// Small bird on a branch in the rainy level; its tail is the difference.
function drawBranchBird(ctx, longTail) {
  ctx.strokeStyle = '#5d4230';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(600, 208);
  ctx.quadraticCurveTo(545, 196, 478, 202);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(540, 198);
  ctx.quadraticCurveTo(528, 182, 512, 178);
  ctx.stroke();
  for (const [lx, ly, a] of [[566, 192, -0.7], [540, 186, 0.6], [492, 194, -0.9], [582, 202, 0.8]]) {
    drawLeaf(ctx, lx, ly, 20, 7, a, '#4f9a68');
  }
  const x = 512;
  const y = 176;
  // tail feathers fanning behind
  ctx.fillStyle = '#3e6b8a';
  const tailLen = longTail ? 52 : 30;
  for (const a of [-0.32, 0, 0.32]) {
    ctx.save();
    ctx.translate(x + 14, y + 8);
    ctx.rotate(0.85 + a);
    ctx.beginPath();
    ctx.ellipse(0, tailLen / 2, 5.5, tailLen / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  filledEllipse(ctx, x, y, 21, 16, '#5b8db0');
  filledEllipse(ctx, x - 4, y + 6, 13, 9, '#dcebf2');
  filledEllipse(ctx, x + 6, y - 2, 13, 9, '#47779c');
  filledCircle(ctx, x - 16, y - 12, 12, '#5b8db0');
  filledCircle(ctx, x - 19, y - 8, 7, '#dcebf2');
  ctx.fillStyle = '#f2b544';
  ctx.beginPath();
  ctx.moveTo(x - 27, y - 12);
  ctx.lineTo(x - 38, y - 8);
  ctx.lineTo(x - 27, y - 5);
  ctx.closePath();
  ctx.fill();
  filledCircle(ctx, x - 19, y - 14, 2.6, '#1d2733');
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 15);
  ctx.lineTo(x - 4, y + 24);
  ctx.moveTo(x + 6, y + 15);
  ctx.lineTo(x + 6, y + 23);
  ctx.stroke();
}

// Owl on a high branch in the moonlit level, eyes open or shut.
function drawBranchOwl(ctx, asleep) {
  ctx.strokeStyle = '#453322';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(600, 152);
  ctx.quadraticCurveTo(510, 140, 406, 148);
  ctx.stroke();
  drawLeaf(ctx, 578, 140, 22, 7, -0.8, '#2c6b4a');
  drawLeaf(ctx, 492, 138, 20, 7, 0.9, '#2c6b4a');
  drawLeaf(ctx, 414, 140, 20, 7, -0.9, '#2c6b4a');
  const x = 448;
  const y = 114;
  filledEllipse(ctx, x, y + 8, 24, 28, '#8a6a4a');
  filledEllipse(ctx, x, y + 16, 15, 18, '#c9ab7e');
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 16);
  ctx.lineTo(x - 16, y - 34);
  ctx.lineTo(x - 5, y - 20);
  ctx.closePath();
  ctx.moveTo(x + 20, y - 16);
  ctx.lineTo(x + 16, y - 34);
  ctx.lineTo(x + 5, y - 20);
  ctx.closePath();
  ctx.fill();
  filledCircle(ctx, x - 10, y - 10, 11, '#e8d9b8');
  filledCircle(ctx, x + 10, y - 10, 11, '#e8d9b8');
  if (asleep) {
    ctx.strokeStyle = '#4a3626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x - 10, y - 13, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 10, y - 13, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    filledCircle(ctx, x - 10, y - 10, 5.6, '#2b1d12');
    filledCircle(ctx, x + 10, y - 10, 5.6, '#2b1d12');
    filledCircle(ctx, x - 12, y - 12, 1.8, '#fff6da');
    filledCircle(ctx, x + 8, y - 12, 1.8, '#fff6da');
  }
  ctx.fillStyle = '#f2b544';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 2);
  ctx.lineTo(x + 4, y - 2);
  ctx.lineTo(x, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 34);
  ctx.lineTo(x - 9, y + 40);
  ctx.moveTo(x + 9, y + 34);
  ctx.lineTo(x + 9, y + 40);
  ctx.stroke();
}

// Striped umbrella leaning in the corner on the rainy level. The stripe
// colour is the difference.
function drawUmbrella(ctx, stripeColor) {
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(58, 330);
  ctx.lineTo(86, 452);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(78, 458, 9, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  // canopy: alternating gores from the crown
  const cx = 58;
  const cy = 372;
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i / 6) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.fillStyle = i % 2 === 0 ? stripeColor : '#f3d9ae';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 56, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,45,25,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 54);
    ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 56, Math.PI, 0);
  ctx.stroke();
  filledCircle(ctx, cx, cy - 46, 4.5, '#5d4630');
  // drips off the rim
  ctx.strokeStyle = 'rgba(190,215,235,0.8)';
  ctx.lineWidth = 2.4;
  for (const dx of [-48, -18, 22, 50]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 4);
    ctx.lineTo(cx + dx, cy + 14);
    ctx.stroke();
  }
}

// Stack of gardening books on the floor; the middle spine is a difference.
function drawBookStack(ctx, middleSpine) {
  const books = [
    { w: 70, h: 15, color: '#7a4a63', title: 'FERNS' },
    { w: 64, h: 14, color: middleSpine, title: 'HERBS' },
    { w: 58, h: 13, color: '#3e6b8a', title: 'SEEDS' },
  ];
  let y = 502;
  for (const book of books) {
    y -= book.h;
    ctx.fillStyle = book.color;
    roundedRectPath(ctx, 500 - book.w / 2, y, book.w, book.h, 3);
    ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(500 + book.w / 2 - 8, y + 2, 6, book.h - 4);
    ctx.fillStyle = 'rgba(253,246,227,0.92)';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(book.title, 496, y + book.h / 2 + 0.5);
  }
  // reading glasses resting on top
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(488, y - 5, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(508, y - 5, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(496, y - 5);
  ctx.lineTo(500, y - 5);
  ctx.stroke();
}

// Bucket with a trowel in it; the frog sits on this rim.
function drawBucket(ctx, x, baseY, palette) {
  ctx.fillStyle = '#8fa3ad';
  ctx.beginPath();
  ctx.moveTo(x - 26, baseY - 42);
  ctx.lineTo(x + 26, baseY - 42);
  ctx.lineTo(x + 20, baseY);
  ctx.lineTo(x - 20, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x - 22, baseY - 42, 9, 40);
  filledEllipse(ctx, x, baseY - 42, 26, 6, '#6e838e');
  filledEllipse(ctx, x, baseY - 43, 21, 4.4, '#4a4238');
  ctx.strokeStyle = '#6e838e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(x, baseY - 42, 27, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  drawLeafFan(ctx, x - 6, baseY - 44, 30, palette, 0.9);
}

// Leaning ladder against the right shelves.
function drawLadder(ctx, palette) {
  ctx.strokeStyle = '#9c7248';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(424, 440);
  ctx.lineTo(452, 176);
  ctx.moveTo(462, 440);
  ctx.lineTo(490, 176);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#b08150';
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const y = 408 - t * 204;
    const x0 = 427 + t * 26;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + 38, y);
    ctx.stroke();
  }
  drawPottedPlant(ctx, 470, 196, 0.55, 'succulent', palette);
}

// Tall floor plant for the left corner on dry levels, snake plant right.
function drawFloorPlants(ctx, level) {
  const p = level.palette;
  if (level.id !== 'rainy') {
    drawLeafFan(ctx, 54, 446, 118, p, 0.95);
    drawLeaf(ctx, 54, 446, 132, 17, -0.24, p.leafDark);
    drawLeaf(ctx, 54, 446, 126, 16, 0.3, p.leaf);
    ctx.fillStyle = p.pot;
    ctx.beginPath();
    ctx.moveTo(54 - 33, 446);
    ctx.lineTo(54 + 33, 446);
    ctx.lineTo(54 + 25, 496);
    ctx.lineTo(54 - 25, 496);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.potDark;
    roundedRectPath(ctx, 54 - 36, 438, 72, 12, 4);
    ctx.fill();
  }
  // snake plant, upright blades in a blue pot
  const blades = [[-16, 96, -0.16], [-7, 122, -0.06], [2, 134, 0.03], [11, 112, 0.12], [18, 88, 0.2]];
  for (const [dx, len, tilt] of blades) {
    drawLeaf(ctx, 562 + dx, 462, len, 9, tilt, p.leafDark);
    drawLeaf(ctx, 562 + dx, 462, len * 0.82, 4.5, tilt, p.leafLight);
  }
  ctx.fillStyle = '#3e6b8a';
  ctx.beginPath();
  ctx.moveTo(562 - 27, 462);
  ctx.lineTo(562 + 27, 462);
  ctx.lineTo(562 + 21, 502);
  ctx.lineTo(562 - 21, 502);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33587299';
  ctx.fillStyle = '#335872';
  roundedRectPath(ctx, 562 - 30, 454, 60, 11, 4);
  ctx.fill();
}

// Coiled hose and a thermometer on the pillar between the windows.
function drawHoseAndThermometer(ctx, level) {
  ctx.strokeStyle = '#4c7a52';
  ctx.lineWidth = 7;
  for (const r of [24, 16, 9]) {
    ctx.beginPath();
    ctx.ellipse(168, 496, r + 8, r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a24d';
  roundedRectPath(ctx, 196, 488, 14, 8, 3);
  ctx.fill();
  const p = level.palette;
  ctx.fillStyle = '#fdf6e3';
  roundedRectPath(ctx, 196, 196, 13, 62, 6);
  ctx.fill();
  ctx.strokeStyle = p.frameDark;
  ctx.lineWidth = 2;
  roundedRectPath(ctx, 196, 196, 13, 62, 6);
  ctx.stroke();
  ctx.fillStyle = '#c94f4f';
  const mercury = level.id === 'morning' ? 34 : level.id === 'rainy' ? 22 : 13;
  ctx.fillRect(200.5, 252 - mercury, 4, mercury);
  filledCircle(ctx, 202.5, 252, 5, '#c94f4f');
}

// Fireflies drifting through the moonlit panel (same paths both sides).
function drawFireflies(ctx, level, timeMs) {
  const rand = GH.makeSeededRandom(level.seed * 5);
  for (let i = 0; i < 16; i++) {
    const baseX = 40 + rand() * 520;
    const baseY = 90 + rand() * 330;
    const fx = baseX + Math.sin(timeMs / 1300 + i * 2.1) * 14;
    const fy = baseY + Math.cos(timeMs / 1700 + i * 1.6) * 10;
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(timeMs / 800 + i * 2.7));
    filledCircle(ctx, fx, fy, 7, 'rgba(255,232,140,' + (0.28 * glow).toFixed(3) + ')');
    filledCircle(ctx, fx, fy, 2.2, 'rgba(255,243,176,' + glow.toFixed(3) + ')');
  }
}

// Paints a whole panel. `side` is 'left' or 'right'; only the right
// panel applies the level's differences.
GH.drawGlasshouse = function (ctx, level, side, timeMs) {
  const p = level.palette;
  const changed = (id) =>
    side === 'right' && level.differences.some((d) => d.id === id);

  ctx.save();
  roundedRectPath(ctx, 0, 0, GH.PANEL_W, GH.PANEL_H, 14);
  ctx.clip();

  // back wall with a wainscot line
  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, GH.PANEL_W, 432);
  ctx.fillStyle = p.wallShade;
  ctx.fillRect(0, 348, GH.PANEL_W, 84);
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(0, 346, GH.PANEL_W, 4);

  for (const cx of [105, 300, 495]) drawArchWindow(ctx, level, cx, changed, timeMs);

  // floor boards and the rug
  ctx.fillStyle = p.floor;
  ctx.fillRect(0, 432, GH.PANEL_W, GH.PANEL_H - 432);
  ctx.strokeStyle = p.floorLine;
  ctx.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 75 - 30, GH.PANEL_H);
    ctx.lineTo(i * 75 - 8, 432);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 462);
  ctx.lineTo(GH.PANEL_W, 462);
  ctx.moveTo(0, 492);
  ctx.lineTo(GH.PANEL_W, 492);
  ctx.stroke();
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(0, 424, GH.PANEL_W, 9);
  filledEllipse(ctx, 300, 484, 198, 37, p.rug);
  ctx.strokeStyle = p.rugRing;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(300, 484, 178, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(300, 484, 140, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  // shelves, ladder, floor plants and corner clutter
  drawShelfUnit(ctx, level, 16, changed);
  drawShelfUnit(ctx, level, 428, changed);
  drawLadder(ctx, p);
  drawFloorPlants(ctx, level);
  drawHoseAndThermometer(ctx, level);
  drawBucket(ctx, 118, 498, p);
  if (level.id === 'rainy' && !changed('frog-gone')) drawFrog(ctx, 118, 448);
  if (level.id === 'rainy') drawUmbrella(ctx, changed('umbrella-stripes') ? '#3e8e5a' : '#c94f4f');
  drawBookStack(ctx, changed('book-spine') ? '#c9852e' : '#4c7a52');
  if (changed('snail-added')) drawSnail(ctx, 402, 490);
  if (changed('mushrooms-added')) drawMushrooms(ctx, 452, 472);
  if (level.id === 'rainy' && !changed('mushrooms-added')) {
    for (const dx of [-16, -4, 9, 20]) drawLeaf(ctx, 452 + dx, 472, 22, 5, dx * 0.02, p.leaf);
  }

  drawPottingTable(ctx, level, changed, timeMs);
  drawSleepingCat(ctx, !changed('cat-tail-tip'), timeMs);

  // branch visitors
  if (level.id === 'rainy') drawBranchBird(ctx, changed('bird-tail'));
  if (level.id === 'moonlit') drawBranchOwl(ctx, changed('owl-eyes'));

  // top beam, hanging planters, sign, clock, lights
  ctx.fillStyle = p.frame;
  ctx.fillRect(0, 12, GH.PANEL_W, 20);
  ctx.fillStyle = p.frameDark;
  ctx.fillRect(0, 32, GH.PANEL_W, 4);
  for (const bx of [60, 210, 390, 540]) {
    ctx.fillStyle = p.frameDark;
    ctx.fillRect(bx - 5, 12, 10, 24);
  }
  drawHangingPlanter(ctx, 70, p, '#f2a7bb');
  drawHangingPlanter(ctx, 210, p, '#f7d08a');
  drawHangingPlanter(ctx, 390, p, changed('planter-flowers') ? '#f2b544' : '#e86a92');
  drawHangingPlanter(ctx, 530, p, '#b49ae0');
  drawSignBoard(ctx, 132, 108,
    level.id === 'morning' ? 'HERBS' : level.id === 'rainy' ? 'FERNS' : 'MOONLIT', p);
  const clockHour = level.id === 'moonlit' ? 11 : changed('clock-hands') ? 4 : 10;
  const clockMinute = level.id === 'moonlit' ? 55 : 10;
  drawClock(ctx, 300, 150, 30, clockHour, clockMinute);
  drawStringLights(ctx, level, changed, timeMs);

  // winged visitors
  if (level.id === 'morning') {
    if (!changed('butterfly-gone')) drawButterfly(ctx, 452, 116, 1, '#f08c3a', '#7a3a1e', timeMs);
    drawButterfly(ctx, 150, 176, 0.8, '#6aa8e0', '#fdf6e3', timeMs + 400);
    drawButterfly(ctx, 330, 210, 0.65, '#e86a92', '#fdf6e3', timeMs + 900);
  } else if (level.id === 'rainy') {
    drawButterfly(ctx, 210, 150, 0.7, '#9fc6e8', '#335872', timeMs);
  } else {
    drawButterfly(ctx, 170, 150, 0.8, '#cdbb96', '#6b5a43', timeMs);
    drawButterfly(ctx, 400, 196, 0.65, '#c3ae87', '#6b5a43', timeMs + 700);
    drawFireflies(ctx, level, timeMs);
  }

  // warm lamplight wash on the dimmer levels
  if (level.id !== 'morning') {
    const wash = ctx.createRadialGradient(300, 130, 60, 300, 260, 480);
    wash.addColorStop(0, p.glow);
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, GH.PANEL_W, GH.PANEL_H);
  }

  ctx.restore();
  // panel edge
  ctx.strokeStyle = 'rgba(20,32,27,0.55)';
  ctx.lineWidth = 3;
  roundedRectPath(ctx, 1.5, 1.5, GH.PANEL_W - 3, GH.PANEL_H - 3, 14);
  ctx.stroke();
};
