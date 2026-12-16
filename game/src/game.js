// game.js — Twin Greenhouses: state, input, HUD and overlays. The scenes
// themselves are painted by draw.js; this file owns the hunt: clicking
// either panel, the countdown, streaks, hints and the screens between.
'use strict';

(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1280;
  const H = 720;
  const PANEL_Y = 108;
  const LEFT_X = 24;
  const RIGHT_X = 656; // 24 + 600 panel + 32 gap

  const params = new URLSearchParams(window.location.search);
  const shotMode = params.get('shot'); // title | play | clear | win, for screenshots

  const game = {
    state: 'title', // title | playing | paused | clear | timeout | win
    levelIndex: 0,
    foundIds: new Set(),
    foundAt: {}, // difference id -> timestamp, for the marker pop
    timeLeft: 0,
    score: 0,
    scoreAtLevelStart: 0,
    streak: 0,
    hintsLeft: 0,
    message: '',
    messageUntil: 0,
    hintId: null,
    hintUntil: 0,
    wrongMarks: [], // {x, y, side, at}
    particles: [], // {x, y, vx, vy, born, life, color, size, spin}
    shakeUntil: 0,
    lastTickSecond: -1,
    bestScore: 0,
    crosshair: { side: 'left', x: 300, y: 260, visible: false },
    hover: null, // {side, x, y}
    startedAt: performance.now(),
  };

  try {
    game.bestScore = Number(window.localStorage.getItem('twin-greenhouses-best')) || 0;
  } catch (err) {
    game.bestScore = 0;
  }

  function level() {
    return GH.LEVELS[game.levelIndex];
  }

  function remainingCount() {
    return level().differences.length - game.foundIds.size;
  }

  function panelOrigin(side) {
    return side === 'left' ? LEFT_X : RIGHT_X;
  }

  function setMessage(text, now) {
    game.message = text;
    game.messageUntil = now + 3400;
  }

  // ---- level flow -------------------------------------------------------

  function startLevel(index, now) {
    game.levelIndex = index;
    game.foundIds = new Set();
    game.foundAt = {};
    game.timeLeft = level().seconds;
    game.hintsLeft = level().hints;
    game.streak = 0;
    game.hintId = null;
    game.wrongMarks = [];
    game.particles = [];
    game.lastTickSecond = -1;
    game.scoreAtLevelStart = game.score;
    game.state = 'playing';
    setMessage(level().differences.length + ' differences are hiding in the ' +
      level().shortName + '.', now);
  }

  function startGame(now) {
    game.score = 0;
    startLevel(0, now);
  }

  function finishLevel(now) {
    const timeBonus = Math.ceil(game.timeLeft) * 10;
    game.score += timeBonus;
    game.lastTimeBonus = timeBonus;
    if (game.levelIndex >= GH.LEVELS.length - 1) {
      game.state = 'win';
      if (game.score > game.bestScore) {
        game.bestScore = game.score;
        try {
          window.localStorage.setItem('twin-greenhouses-best', String(game.bestScore));
        } catch (err) { /* private mode: best score just stays in memory */ }
      }
      GH.sound.playWin();
      spawnLeafConfetti(now);
    } else {
      game.state = 'clear';
      GH.sound.playLevelClear();
    }
  }

  function retryLevel(now) {
    game.score = game.scoreAtLevelStart;
    startLevel(game.levelIndex, now);
  }

  // ---- marking differences ---------------------------------------------

  function spawnFindSparkles(side, diff, now) {
    const rand = GH.makeSeededRandom(Math.floor(now) % 100000 + diff.x);
    for (const s of ['left', 'right']) {
      const cx = panelOrigin(s) + diff.x;
      const cy = PANEL_Y + diff.y;
      for (let i = 0; i < 12; i++) {
        const angle = rand() * Math.PI * 2;
        const speed = 40 + rand() * 110;
        game.particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          born: now, life: 620 + rand() * 380,
          color: ['#ffd166', '#8fd07a', '#fdf6e3', '#f2a7bb'][i % 4],
          size: 3 + rand() * 4,
          spin: rand() * Math.PI,
        });
      }
    }
  }

  function spawnLeafConfetti(now) {
    const rand = GH.makeSeededRandom(777);
    for (let i = 0; i < 90; i++) {
      game.particles.push({
        x: rand() * W, y: -20 - rand() * 260,
        vx: (rand() - 0.5) * 40, vy: 55 + rand() * 80,
        born: now, life: 4200 + rand() * 2200,
        color: ['#8fd07a', '#ffd166', '#f2a7bb', '#a7d8b8'][i % 4],
        size: 5 + rand() * 6,
        spin: rand() * Math.PI,
        confetti: true,
      });
    }
  }

  // A click (or Enter) at panel-local x, y on either side. Both pictures
  // accept marks; the ring appears on both.
  function markAt(side, x, y, now) {
    if (game.state !== 'playing') return;
    const hit = level().differences.find((d) =>
      !game.foundIds.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
    if (hit) {
      game.foundIds.add(hit.id);
      game.foundAt[hit.id] = now;
      game.streak += 1;
      const gained = 100 + (game.streak - 1) * 25;
      game.score += gained;
      if (game.hintId === hit.id) game.hintId = null;
      GH.sound.playFind(game.streak);
      spawnFindSparkles(side, hit, now);
      const left = remainingCount();
      setMessage('+' + gained + ' — ' + hit.label + '.' +
        (left > 0 ? ' ' + left + ' still hiding.' : ''), now);
      if (left === 0) finishLevel(now);
    } else {
      // Clicking a spot already ringed is free; anywhere else costs time.
      const already = level().differences.some((d) =>
        game.foundIds.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
      if (already) {
        setMessage('That one is already ringed.', now);
        return;
      }
      game.streak = 0;
      game.timeLeft = Math.max(0, game.timeLeft - 5);
      game.wrongMarks.push({ x: x, y: y, side: side, at: now });
      game.shakeUntil = now + 200;
      GH.sound.playWrong();
      setMessage('Not that one — 5 seconds gone.', now);
      if (game.timeLeft <= 0) timeOut(now);
    }
  }

  function useHint(now) {
    if (game.state !== 'playing') return;
    if (game.hintsLeft <= 0) {
      setMessage('No hints left in this glasshouse.', now);
      return;
    }
    const unfound = level().differences.filter((d) => !game.foundIds.has(d.id));
    if (unfound.length === 0) return;
    game.hintsLeft -= 1;
    game.score = Math.max(0, game.score - 50);
    game.hintId = unfound[Math.floor(Math.random() * unfound.length)].id;
    game.hintUntil = now + 1600;
    GH.sound.playHint();
    setMessage('Hint used (−50). Watch for the amber ring.', now);
  }

  function timeOut(now) {
    game.state = 'timeout';
    game.timeLeft = 0;
    GH.sound.playTimeout();
  }

  function togglePause() {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  }

  // ---- drawing: frame, HUD, footer --------------------------------------

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const BUTTONS = [
    { id: 'hint', x: 1006, y: 52, w: 104, h: 36 },
    { id: 'pause', x: 1120, y: 52, w: 62, h: 36 },
    { id: 'sound', x: 1192, y: 52, w: 64, h: 36 },
  ];

  function drawButton(button, label, enabled) {
    ctx.fillStyle = enabled ? '#2c4a3a' : '#22382d';
    roundedRect(button.x, button.y, button.w, button.h, 9);
    ctx.fill();
    ctx.strokeStyle = enabled ? 'rgba(253,246,227,0.35)' : 'rgba(253,246,227,0.14)';
    ctx.lineWidth = 1.6;
    roundedRect(button.x, button.y, button.w, button.h, 9);
    ctx.stroke();
    ctx.fillStyle = enabled ? '#fdf6e3' : 'rgba(253,246,227,0.4)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  }

  function formatClock(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function drawHud(now) {
    ctx.fillStyle = '#1b2f26';
    ctx.fillRect(0, 0, W, 96);
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(0, 96, W, 3);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('Twin Greenhouses', 24, 40);
    ctx.fillStyle = '#a9c6a4';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(game.state === 'title'
      ? 'Spot the difference in three glasshouses'
      : level().name, 24, 66);
    ctx.fillStyle = 'rgba(253,246,227,0.55)';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('either picture can be clicked', 24, 86);

    // the counter the whole game hangs on: how many are still hiding
    const remaining = game.state === 'title'
      ? GH.LEVELS[0].differences.length : remainingCount();
    ctx.fillStyle = '#f2b544';
    roundedRect(478, 14, 324, 68, 16);
    ctx.fill();
    ctx.fillStyle = '#3d2c1c';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(remaining === 1 ? '1 still hiding' : remaining + ' still hiding', 640, 52);
    const total = level().differences.length;
    for (let i = 0; i < total; i++) {
      const dx = 640 + (i - (total - 1) / 2) * 22;
      ctx.beginPath();
      ctx.arc(dx, 70, 6, 0, Math.PI * 2);
      if (i < game.foundIds.size) {
        ctx.fillStyle = '#2c6b3a';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(61,44,28,0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // score, streak and the countdown
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Score ' + game.score.toLocaleString('en-US'), 1256, 34);
    const urgent = game.state === 'playing' && game.timeLeft <= 10;
    const pulse = urgent ? 0.72 + 0.28 * Math.sin(now / 130) : 1;
    ctx.fillStyle = urgent
      ? 'rgba(255,107,91,' + pulse.toFixed(3) + ')' : '#ffd98a';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(formatClock(game.state === 'title' ? GH.LEVELS[0].seconds : game.timeLeft), 852, 42);
    ctx.fillStyle = '#a9c6a4';
    ctx.font = '14px Georgia, serif';
    ctx.fillText(game.streak >= 2 ? 'streak ×' + game.streak + ' — keep going' : 'on the clock', 852, 64);

    drawButton(BUTTONS[0], 'Hint ×' + game.hintsLeft, game.state === 'playing' && game.hintsLeft > 0);
    drawButton(BUTTONS[1], game.state === 'paused' ? '▶' : '❚❚',
      game.state === 'playing' || game.state === 'paused');
    drawButton(BUTTONS[2], GH.sound.isMuted() ? '♪ off' : '♪ on', true);

    // timer bar stretched over both panels, draining left to right
    const fraction = game.state === 'title'
      ? 1 : Math.max(0, Math.min(1, game.timeLeft / level().seconds));
    ctx.fillStyle = 'rgba(253,246,227,0.14)';
    roundedRect(24, 100, 1232, 6, 3);
    ctx.fill();
    const barColor = fraction > 0.45 ? '#8fd07a' : fraction > 0.2 ? '#f2b544' : '#ff6b5b';
    ctx.fillStyle = barColor;
    if (fraction > 0) {
      roundedRect(24, 100, Math.max(6, 1232 * fraction), 6, 3);
      ctx.fill();
    }
  }

  function drawFooter(now) {
    ctx.fillStyle = '#16241d';
    ctx.fillRect(0, 636, W, H - 636);
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(0, 636, W, 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(253,246,227,0.62)';
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Click either picture · arrows + Enter mark · Tab switch side · ' +
      'H hint · P pause · R restart · M sound', 24, 666);
    ctx.fillStyle = 'rgba(253,246,227,0.4)';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Wrong clicks cost 5 seconds. A hint costs 50 points. ' +
      'Finishing with time to spare pays 10 a second.', 24, 692);
    if (game.message && now < game.messageUntil) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd98a';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText(game.message, 1256, 668);
    }
  }

  // ---- drawing: markers, hint ring, wrong crosses, particles ------------

  function easeOutBack(t) {
    const c = 1.9;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  }

  function drawFoundMarker(cx, cy, diff, now) {
    const age = now - (game.foundAt[diff.id] || 0);
    const pop = age >= 300 ? 1 : easeOutBack(Math.max(0, age) / 300);
    const radius = Math.max(30, diff.r * 0.84) * pop;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#2fae5f';
    ctx.lineWidth = 4;
    ctx.stroke();
    // tick badge on the ring's shoulder
    const bx = cx + radius * 0.72;
    const by = cy - radius * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#2fae5f';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + 0.5);
    ctx.lineTo(bx - 1.5, by + 5);
    ctx.lineTo(bx + 6.5, by - 5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawHintRing(cx, cy, diff, now) {
    const pulse = 1 + 0.1 * Math.sin(now / 130);
    const radius = Math.max(32, diff.r * 0.9) * pulse;
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -now / 40;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#f2b544';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }

  function drawWrongCross(cx, cy, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e0483e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 13);
    ctx.lineTo(cx + 13, cy + 13);
    ctx.moveTo(cx + 13, cy - 13);
    ctx.lineTo(cx - 13, cy + 13);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(now) {
    game.particles = game.particles.filter((pt) => now - pt.born < pt.life);
    for (const pt of game.particles) {
      const age = (now - pt.born) / 1000;
      const fade = 1 - (now - pt.born) / pt.life;
      const x = pt.x + pt.vx * age + (pt.confetti ? Math.sin(age * 3 + pt.spin) * 22 : 0);
      const y = pt.y + pt.vy * age + (pt.confetti ? 0 : 150 * age * age);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.translate(x, y);
      ctx.rotate(pt.spin + age * 4);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCrosshair() {
    const c = game.crosshair;
    if (!c.visible || game.state !== 'playing') return;
    const cx = panelOrigin(c.side) + c.x;
    const cy = PANEL_Y + c.y;
    ctx.strokeStyle = 'rgba(20,32,27,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fdf6e3';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
      ctx.moveTo(cx + dx * 0.72, cy + dy * 0.72);
      ctx.lineTo(cx + dx, cy + dy);
    }
    ctx.stroke();
    ctx.fillStyle = '#f2b544';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHoverRing() {
    if (!game.hover || game.state !== 'playing' || game.crosshair.visible) return;
    const cx = panelOrigin(game.hover.side) + game.hover.x;
    const cy = PANEL_Y + game.hover.y;
    ctx.strokeStyle = 'rgba(253,246,227,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ---- drawing: overlay plates ------------------------------------------

  function drawPlate(title, lines, buttonLabel) {
    ctx.fillStyle = 'rgba(16,28,22,0.52)';
    ctx.fillRect(0, 99, W, 537);
    const plateX = 352;
    const plateY = 188;
    const plateW = 576;
    const plateH = 350;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundedRect(plateX + 6, plateY + 9, plateW, plateH, 20);
    ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    roundedRect(plateX, plateY, plateW, plateH, 20);
    ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 4;
    roundedRect(plateX, plateY, plateW, plateH, 20);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2c4a3a';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.fillText(title, W / 2, plateY + 72);
    ctx.fillStyle = '#5d4a33';
    ctx.font = '19px Georgia, serif';
    lines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, plateY + 118 + i * 29);
    });
    if (buttonLabel) {
      const bw = 300;
      const bx = W / 2 - bw / 2;
      const by = plateY + plateH - 74;
      ctx.fillStyle = '#2c6b3a';
      roundedRect(bx, by, bw, 54, 14);
      ctx.fill();
      ctx.fillStyle = '#fdf6e3';
      ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText(buttonLabel, W / 2, by + 36);
      game.plateButton = { x: bx, y: by, w: bw, h: 54 };
    } else {
      game.plateButton = null;
    }
  }

  function drawOverlay(now) {
    if (game.state === 'title') {
      drawPlate('Twin Greenhouses', [
        'Two glasshouses, near enough identical.',
        'Ring every difference before the light runs out.',
        '',
        'Morning · Rainy · Moonlit — 5, then 6, then 7 to find.',
        'Wrong clicks cost 5 seconds. Hints cost 50 points.',
        game.bestScore > 0 ? 'Best score so far: ' + game.bestScore.toLocaleString('en-US') : '',
      ], 'Start hunting');
    } else if (game.state === 'paused') {
      drawPlate('Paused', [
        'The cat is still asleep. The clock is not moving.',
        '',
        'P or the button resumes. R restarts this glasshouse.',
      ], 'Keep hunting');
    } else if (game.state === 'clear') {
      const next = GH.LEVELS[game.levelIndex + 1];
      drawPlate(level().shortName + ' cleared!', [
        'Every difference ringed, with ' + formatClock(game.timeLeft) + ' to spare.',
        'Time bonus: +' + game.lastTimeBonus + ' points.',
        'Score so far: ' + game.score.toLocaleString('en-US') + '.',
        '',
        'Next: the ' + next.shortName + ' — ' +
          next.differences.length + ' differences, ' + next.seconds + ' seconds.',
      ], 'Into the ' + next.shortName);
    } else if (game.state === 'timeout') {
      drawPlate('Out of light!', [
        'The ' + level().shortName + ' went dark with ' +
          remainingCount() + ' still hiding.',
        'Score before this glasshouse: ' +
          game.scoreAtLevelStart.toLocaleString('en-US') + '.',
        '',
        'Same glasshouse, same hiding places. Go again.',
      ], 'Try this glasshouse again');
    } else if (game.state === 'win') {
      drawPlate('All three glasshouses solved!', [
        'Morning, rainy and moonlit — every difference ringed.',
        '',
        'Final score: ' + game.score.toLocaleString('en-US') + ' points.',
        'Best score: ' + game.bestScore.toLocaleString('en-US') + ' points.',
      ], 'Hunt again');
    } else {
      game.plateButton = null;
    }
  }

  // ---- render ------------------------------------------------------------

  function render(now) {
    ctx.fillStyle = '#14201b';
    ctx.fillRect(0, 0, W, H);
    const shake = now < game.shakeUntil
      ? Math.sin(now / 18) * 3.5 * ((game.shakeUntil - now) / 200) : 0;
    const sceneTime = shotMode ? 2600 : now - game.startedAt;
    for (const side of ['left', 'right']) {
      ctx.save();
      ctx.translate(panelOrigin(side) + shake, PANEL_Y);
      GH.drawGlasshouse(ctx, level(), side, sceneTime);
      ctx.restore();
    }
    // rings and hint sit over both panels at the mirrored spot
    for (const diff of level().differences) {
      if (game.foundIds.has(diff.id)) {
        drawFoundMarker(LEFT_X + diff.x + shake, PANEL_Y + diff.y, diff, now);
        drawFoundMarker(RIGHT_X + diff.x + shake, PANEL_Y + diff.y, diff, now);
      }
    }
    if (game.hintId && now < game.hintUntil) {
      const diff = level().differences.find((d) => d.id === game.hintId);
      if (diff) {
        drawHintRing(LEFT_X + diff.x, PANEL_Y + diff.y, diff, now);
        drawHintRing(RIGHT_X + diff.x, PANEL_Y + diff.y, diff, now);
      }
    }
    game.wrongMarks = game.wrongMarks.filter((m) => now - m.at < 650);
    for (const mark of game.wrongMarks) {
      const alpha = 1 - (now - mark.at) / 650;
      drawWrongCross(LEFT_X + mark.x, PANEL_Y + mark.y, alpha);
      drawWrongCross(RIGHT_X + mark.x, PANEL_Y + mark.y, alpha);
    }
    drawHoverRing();
    drawCrosshair();
    drawHud(now);
    drawFooter(now);
    if (game.state !== 'playing') drawOverlay(now);
    drawParticles(now);
  }

  // ---- update ------------------------------------------------------------

  let lastFrame = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (game.state === 'playing' && !shotMode) {
      game.timeLeft -= dt;
      const whole = Math.ceil(game.timeLeft);
      if (whole <= 10 && whole >= 1 && whole !== game.lastTickSecond) {
        game.lastTickSecond = whole;
        GH.sound.playTick();
      }
      if (game.timeLeft <= 0) timeOut(now);
    }
    render(now);
    window.requestAnimationFrame(frame);
  }

  // ---- input -------------------------------------------------------------

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  }

  function panelAt(point) {
    if (point.y < PANEL_Y || point.y > PANEL_Y + GH.PANEL_H) return null;
    if (point.x >= LEFT_X && point.x <= LEFT_X + GH.PANEL_W) {
      return { side: 'left', x: point.x - LEFT_X, y: point.y - PANEL_Y };
    }
    if (point.x >= RIGHT_X && point.x <= RIGHT_X + GH.PANEL_W) {
      return { side: 'right', x: point.x - RIGHT_X, y: point.y - PANEL_Y };
    }
    return null;
  }

  function inside(point, rect) {
    return rect && point.x >= rect.x && point.x <= rect.x + rect.w &&
      point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function primaryAction(now) {
    if (game.state === 'title' || game.state === 'win') startGame(now);
    else if (game.state === 'clear') startLevel(game.levelIndex + 1, now);
    else if (game.state === 'timeout') retryLevel(now);
    else if (game.state === 'paused') game.state = 'playing';
  }

  canvas.addEventListener('pointerdown', function (event) {
    GH.sound.unlock();
    canvas.focus();
    const now = performance.now();
    const point = canvasPoint(event);
    for (const button of BUTTONS) {
      if (inside(point, button)) {
        if (button.id === 'hint') useHint(now);
        else if (button.id === 'pause') togglePause();
        else GH.sound.toggleMuted();
        GH.sound.playClick();
        return;
      }
    }
    if (game.state !== 'playing') {
      if (inside(point, game.plateButton)) {
        GH.sound.playClick();
        primaryAction(now);
      }
      return;
    }
    const panel = panelAt(point);
    if (panel) {
      game.crosshair.visible = false;
      markAt(panel.side, panel.x, panel.y, now);
    }
  });

  canvas.addEventListener('pointermove', function (event) {
    const panel = panelAt(canvasPoint(event));
    game.hover = panel;
  });
  canvas.addEventListener('pointerleave', function () {
    game.hover = null;
  });

  canvas.addEventListener('keydown', function (event) {
    GH.sound.unlock();
    const now = performance.now();
    const key = event.key;
    const step = event.shiftKey ? 4 : 16;
    if (key.startsWith('Arrow')) {
      event.preventDefault();
      game.crosshair.visible = true;
      if (key === 'ArrowLeft') game.crosshair.x -= step;
      if (key === 'ArrowRight') game.crosshair.x += step;
      if (key === 'ArrowUp') game.crosshair.y -= step;
      if (key === 'ArrowDown') game.crosshair.y += step;
      game.crosshair.x = Math.max(8, Math.min(GH.PANEL_W - 8, game.crosshair.x));
      game.crosshair.y = Math.max(8, Math.min(GH.PANEL_H - 8, game.crosshair.y));
    } else if (key === 'Tab') {
      event.preventDefault();
      game.crosshair.visible = true;
      game.crosshair.side = game.crosshair.side === 'left' ? 'right' : 'left';
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (game.state === 'playing' && game.crosshair.visible) {
        markAt(game.crosshair.side, game.crosshair.x, game.crosshair.y, now);
      } else {
        primaryAction(now);
      }
    } else if (key === 'h' || key === 'H') {
      useHint(now);
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      togglePause();
    } else if (key === 'r' || key === 'R') {
      if (game.state === 'playing' || game.state === 'paused' || game.state === 'timeout') {
        retryLevel(now);
      }
    } else if (key === 'm' || key === 'M') {
      GH.sound.toggleMuted();
    }
  });

  // ---- screenshot staging --------------------------------------------------
  // ?shot=play&level=2&found=3&time=41&score=850&hint=1 freezes a mid-hunt
  // frame so screenshots are taken from the real game, deterministically.
  function stageShot() {
    const levelParam = Math.max(1, Math.min(3, Number(params.get('level')) || 1));
    game.levelIndex = levelParam - 1;
    game.score = Number(params.get('score')) || 0;
    game.streak = Number(params.get('streak')) || 0;
    game.hintsLeft = level().hints;
    game.timeLeft = Number(params.get('time')) || level().seconds;
    const found = Math.max(0, Math.min(level().differences.length,
      Number(params.get('found')) || 0));
    const now = performance.now();
    for (let i = 0; i < found; i++) {
      game.foundIds.add(level().differences[i].id);
      game.foundAt[level().differences[i].id] = now - 10000;
    }
    if (params.get('hint') === '1' && found < level().differences.length) {
      game.hintId = level().differences[found].id;
      game.hintUntil = now + 60000;
      game.hintsLeft = Math.max(0, game.hintsLeft - 1);
    }
    game.message = params.get('message') || '';
    game.messageUntil = now + 60000;
    if (shotMode === 'title') game.state = 'title';
    else if (shotMode === 'clear') { game.state = 'clear'; game.lastTimeBonus = 420; }
    else if (shotMode === 'win') {
      game.state = 'win';
      game.bestScore = Math.max(game.bestScore, game.score);
      spawnLeafConfetti(now - 1500);
    } else game.state = 'playing';
  }

  if (shotMode) stageShot();
  canvas.focus();
  window.requestAnimationFrame(frame);
})();
