(function () {
  "use strict";

  function magnataDeviceId() {
    try {
      var id = window.MP_DEVICE_SESSION_ID;
      return (typeof id === "string" && id.trim()) ? id.trim() : "";
    } catch (_) { return ""; }
  }



  var API = "https://magnata-license.magnata-optimizer.workers.dev";

  // Exatamente na mesma ordem do servidor (ROULETTE_SLICES)
  var SLICES = [
    { index: 0, label: "1 DIA", shortLabel: "1 DIA", sub: "Key 24h", days: 1, coupon: 0, odds: "38%", color: "#1E2633", gradInner: "#283E5C", gradOuter: "#111A29", rimTint: "#6892C4", pillBorder: "#567AA8", text: "#EAF3FF", rarity: "common" },
    { index: 1, label: "25% OFF", shortLabel: "25% OFF", sub: "Cupom 30d", days: 0, coupon: 25, odds: "33%", color: "#362C14", gradInner: "#755312", gradOuter: "#261A05", rimTint: "#FFD13B", pillBorder: "#E5B429", text: "#FFE875", rarity: "gold" },
    { index: 2, label: "2 DIAS", shortLabel: "2 DIAS", sub: "Key 48h", days: 2, coupon: 0, odds: "12%", color: "#281D3D", gradInner: "#4E2B85", gradOuter: "#1E0F38", rimTint: "#A774FF", pillBorder: "#9660F5", text: "#EBD8FF", rarity: "rare" },
    { index: 3, label: "35% OFF", shortLabel: "35% OFF", sub: "Cupom 30d", days: 0, coupon: 35, odds: "4,8%", color: "#453312", gradInner: "#94620D", gradOuter: "#301E04", rimTint: "#FFE055", pillBorder: "#F7C628", text: "#FFF099", rarity: "gold" },
    { index: 4, label: "3 DIAS", shortLabel: "3 DIAS", sub: "Key 72h", days: 3, coupon: 0, odds: "6%", color: "#331F4F", gradInner: "#6531AD", gradOuter: "#261047", rimTint: "#BD8AFF", pillBorder: "#AE74FF", text: "#F3E5FF", rarity: "rare" },
    { index: 5, label: "40% OFF", shortLabel: "40% OFF", sub: "SUPER CUPOM", days: 0, coupon: 40, odds: "3%", color: "#5C2A06", gradInner: "#C75A08", gradOuter: "#421405", rimTint: "#FFAA2B", pillBorder: "#FFAE2B", text: "#FFF4B8", rarity: "goldfire" },
    { index: 6, label: "7 DIAS", shortLabel: "7 DIAS", sub: "Semana toda", days: 7, coupon: 0, odds: "3%", color: "#1C3B14", gradInner: "#337D16", gradOuter: "#0E2906", rimTint: "#8BFF3C", pillBorder: "#8BFF3C", text: "#C5FF94", rarity: "epic" },
    { index: 7, label: "15 DIAS", shortLabel: "15 DIAS", sub: "PRÊMIO MÁXIMO", days: 15, coupon: 0, odds: "0,2%", color: "#4A151D", gradInner: "#B52035", gradOuter: "#3A0810", rimTint: "#FF5C47", pillBorder: "#FF5B4A", text: "#FFF1C4", rarity: "legend" }
  ];

  var canvas = document.getElementById("roleta-canvas");
  var fxCanvas = document.getElementById("roleta-fx-canvas");
  var wheelWrap = document.getElementById("roleta-wheel-wrap");
  var pointerEl = document.getElementById("roleta-pointer");
  var soundBtn = document.getElementById("roleta-sound-btn");
  var wheelStage = document.getElementById("roleta-wheel-stage");
  var caixaStage = document.getElementById("roleta-caixa-stage");
  var caixaStrip = document.getElementById("caixa-strip");
  var modeBtns = document.querySelectorAll("[data-roleta-mode]");

  var stepForm = document.getElementById("roleta-step-form");
  var stepQr = document.getElementById("roleta-step-qr");
  var stepResult = document.getElementById("roleta-step-result");
  if (!canvas || !stepForm) return;

  var nameInput = document.getElementById("roleta-name");
  var nameFields = document.querySelector(".roleta-fields-row--name");
  var rememberedLine = document.getElementById("roleta-remembered");
  var rememberedName = document.getElementById("roleta-remembered-name");
  var changeNameBtn = document.getElementById("roleta-change-name");
  var STORE_NAME = "magnata_roleta_name";
  var remembered = "";
  try { remembered = (localStorage.getItem(STORE_NAME) || "").replace(/\s+/g, " ").trim(); } catch (_) { remembered = ""; }
  if (remembered.length < 2 || remembered.length > 40) remembered = "";

  function showRemembered(on) {
    if (!rememberedLine || !nameFields) return;
    var use = on && remembered;
    rememberedLine.hidden = !use;
    nameFields.hidden = !!use;
    if (use && rememberedName) rememberedName.textContent = remembered;
    if (use && nameInput) nameInput.value = remembered;
  }
  function rememberName(name) {
    remembered = name;
    try { localStorage.setItem(STORE_NAME, name); } catch (_) {}
  }
  if (changeNameBtn) {
    changeNameBtn.addEventListener("click", function () {
      showRemembered(false);
      if (nameInput) { nameInput.focus(); nameInput.select(); }
    });
  }
  showRemembered(true);
  var stepReady = document.getElementById("roleta-step-ready");
  var goBtn = document.getElementById("roleta-go-btn");
  var readyMsg = document.getElementById("roleta-ready-msg");
  var spinBtn = document.getElementById("roleta-spin-btn");
  var formMsg = document.getElementById("roleta-msg");

  var qrImg = document.getElementById("roleta-qr-img");
  var qrCountdown = document.getElementById("roleta-countdown");
  var qrCodeInput = document.getElementById("roleta-pix-code");
  var qrCopyBtn = document.getElementById("roleta-pix-copy");
  var qrMsg = document.getElementById("roleta-qr-msg");
  var backBtn = document.getElementById("roleta-back-btn");

  var resTitle = document.getElementById("roleta-res-title");
  var resSub = document.getElementById("roleta-res-sub");
  var resKeyBlock = document.getElementById("roleta-key-block");
  var resKey = document.getElementById("roleta-res-key");
  var resUpsellText = document.getElementById("roleta-upsell-text");
  var resUpsellBuy = document.getElementById("roleta-upsell-buy");
  var resKeyCopy = document.getElementById("roleta-res-key-copy");
  var resCouponBox = document.getElementById("roleta-coupon-box");
  var resCouponCode = document.getElementById("roleta-coupon-code");
  var resCouponDesc = document.getElementById("roleta-coupon-desc");
  var resCouponCopy = document.getElementById("roleta-coupon-copy");
  var resCouponUse = document.getElementById("roleta-coupon-use");
  var againBtn = document.getElementById("roleta-again-btn");

  var recentList = document.getElementById("roleta-recent-list");
  var tickerWrap = document.getElementById("roleta-ticker");
  var tickerTrack = document.getElementById("roleta-ticker-track");

  var currentMode = "roleta"; // "roleta" | "caixa"
  var currentAngle = 0;       // radians
  var spinning = false;
  var winHighlightSlice = -1;
  var winFlashUntil = 0;
  var winStartedAt = 0;
  var spinSpeed = 0;
  var spinTravel = 0;
  var celebrationRaf = 0;
  var lightFx = !!((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
                   (navigator.deviceMemory && navigator.deviceMemory <= 2));

  function isBigPrize(slice) {
    return !!slice && (slice.days === 7 || slice.days === 15 || slice.coupon === 35 || slice.coupon === 40);
  }
  var pollTimer = null;
  var countdownTimer = null;
  var wonCouponCode = "";
  var soundEnabled = true;
  var audioCtx = null;

  var reducedMotionMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function prefersReducedMotion() {
    return !!(reducedMotionMQ && reducedMotionMQ.matches);
  }

  // Som (Web Audio API: tick nos pinos + acorde de vitória)
  function getAudioCtx() {
    if (!soundEnabled) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      return audioCtx;
    } catch (_) { return null; }
  }

  var lastTickAudio = -Infinity;
  var tickNoiseBuffer = null;
  var lastPointerTick = -Infinity;

  function playTick(speedNorm) {
    var ac = getAudioCtx();
    if (!ac) return;
    try {
      var wall = performance.now();
      if (wall - lastTickAudio < 55) return;
      lastTickAudio = wall;
      var now = ac.currentTime;
      var speed = Math.min(1, Math.max(0, speedNorm || 0));

      if (!tickNoiseBuffer || tickNoiseBuffer.sampleRate !== ac.sampleRate) {
        var length = Math.max(1, Math.floor(ac.sampleRate * 0.025));
        tickNoiseBuffer = ac.createBuffer(1, length, ac.sampleRate);
        var data = tickNoiseBuffer.getChannelData(0);
        for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      var noise = ac.createBufferSource();
      var filter = ac.createBiquadFilter();
      var noiseGain = ac.createGain();
      noise.buffer = tickNoiseBuffer;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400 + speed * 600, now);
      filter.Q.setValueAtTime(1.2, now);
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(speed > 0.6 ? 0.11 : 0.16, now + 0.002);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.023);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ac.destination);
      noise.start(now);
      noise.stop(now + 0.025);

      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(780 + speed * 300, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.025);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch (_) {}
  }

  function playWinChime(isBig) {
    var ac = getAudioCtx();
    if (!ac) return;
    try {
      var now = ac.currentTime;
      var notes = isBig ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
      for (var i = 0; i < notes.length; i++) {
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = "sine";
        var t = now + i * 0.07;
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      }
    } catch (_) {}
  }

  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
      soundBtn.setAttribute("aria-label", soundEnabled ? "Som da roleta ligado" : "Som da roleta desligado");
      if (soundEnabled) playTick(0.4);
    });
  }

  function triggerPointerTick() {
    if (!pointerEl || prefersReducedMotion()) return;
    pointerEl.classList.remove("is-tick");
    void pointerEl.offsetWidth;
    pointerEl.classList.add("is-tick");
  }

  function updatePointerFlick(now) {
    if (!pointerEl) return;
    var elapsed = now - lastPointerTick;
    var deg = 0;
    if (elapsed >= 0 && elapsed < 180) {
      var q = elapsed / 180;
      deg = -16 * Math.exp(-4 * q) * Math.cos(q * Math.PI * 1.5) * (1 - q);
      pointerEl.style.transform = "translateX(-50%) rotate(" + deg.toFixed(2) + "deg)";
    } else if (pointerEl.style.transform) {
      pointerEl.style.transform = "";
    }
    var glow = elapsed >= 0 && elapsed < 180 ? Math.pow(1 - elapsed / 180, 2) : 0;
    pointerEl.style.setProperty("--ptr-glow", glow.toFixed(3));
  }

  function triggerPointerLand() {
    if (!pointerEl) return;
    pointerEl.classList.remove("is-tick", "is-landed");
    void pointerEl.offsetWidth;
    pointerEl.classList.add("is-landed");
  }

  // Confetti + light burst no fxCanvas
  var fxParticles = [];
  var fxBurstAlpha = 0;
  var fxBurstColor = "#8BFF3C";
  var fxRunning = false;
  var fxLastTime = 0;
  var fxCelebratingBig = false;

  function setupCanvasHiDPI(el, logicalSize) {
    if (!el) return { ctx: null, size: logicalSize };
    var dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
    var targetPx = Math.round(logicalSize * dpr);
    if (el.width !== targetPx || el.height !== targetPx) {
      el.width = targetPx;
      el.height = targetPx;
    }
    var ctx = el.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, size: logicalSize };
  }

  function launchConfetti(sliceIdx) {
    if (!fxCanvas) return;
    var slice = SLICES[sliceIdx] || SLICES[0];
    var isJackpot = isBigPrize(slice);
    fxCelebratingBig = isJackpot;
    var count = isJackpot ? (slice.days === 15 ? 220 : 180) : 100;
    if (lightFx) count = isJackpot ? 120 : 70;
    var palette = isJackpot
      ? (slice.rarity === "legend" ? ["#FF5B4A", "#FFE866", "#8BFF3C", "#FFFFFF", "#FF9F1C"] : ["#8BFF3C", "#D6FF9E", "#FFE866", "#FFFFFF", "#45E520"])
      : ["#8BFF3C", "#FFE866", "#BD8AFF", "#EAF3FF", "#56D4FF"];
    fxBurstColor = "#8BFF3C";
    fxBurstAlpha = 1;
    fxParticles = [];
    var cx = 210;
    var cy = 210;
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (isJackpot ? 3.2 : 2.5) + Math.random() * (isJackpot ? 6.2 : 4.8);
      var secondWave = isJackpot && i % 4 === 3;
      fxParticles.push({
        delay: secondWave ? 18 : 0,
        x: cx + Math.cos(ang) * (12 + Math.random() * 24),
        y: cy + Math.sin(ang) * (12 + Math.random() * 24),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (1.2 + Math.random() * 1.8),
        w: (isJackpot ? 5 : 4) + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28,
        color: palette[i % palette.length],
        life: 1,
        decay: (isJackpot ? 0.006 : 0.008) + Math.random() * 0.008,
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      fxLastTime = performance.now();
      renderFxFrame();
      requestAnimationFrame(stepFx);
    }
  }

  function renderFxFrame() {
    var setup = setupCanvasHiDPI(fxCanvas, 420);
    var ctx = setup.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 420, 420);

    if (fxBurstAlpha > 0.01) {
      ctx.save();
      ctx.translate(210, 210);
      var rayGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 200);
      rayGrad.addColorStop(0, "rgba(255,255,255," + (fxBurstAlpha * 0.55) + ")");
      rayGrad.addColorStop(0.35, fxBurstColor + "55");
      rayGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 200, 0, Math.PI * 2);
      ctx.fill();

      var spread = 1 - fxBurstAlpha;
      ctx.globalAlpha = Math.min(1, fxBurstAlpha * 1.15);
      ctx.strokeStyle = "#B8FF85";
      ctx.lineWidth = (fxCelebratingBig ? 10 : 6) * fxBurstAlpha + 1;
      ctx.beginPath();
      ctx.arc(0, 0, 45 + spread * (fxCelebratingBig ? 160 : 145), 0, Math.PI * 2);
      ctx.stroke();
      if (fxCelebratingBig) {
        ctx.globalAlpha = fxBurstAlpha * 0.65;
        ctx.strokeStyle = "#FFE866";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 30 + spread * 135, 0, Math.PI * 2);
        ctx.stroke();
      }
      var rays = fxCelebratingBig ? 22 : 14;
      ctx.globalAlpha = fxBurstAlpha * 0.36;
      ctx.fillStyle = fxBurstColor;
      for (var r = 0; r < rays; r++) {
        var a = (r / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 198, a, a + 0.12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (var i = 0; i < fxParticles.length; i++) {
      var p = fxParticles[i];
      if (p.delay > 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  function stepFx(now) {
    var time = typeof now === "number" ? now : performance.now();
    var dt = Math.max(0, Math.min(3, (time - fxLastTime) / 16.667));
    fxLastTime = time;
    var alive = false;
    if (fxBurstAlpha > 0.01) {
      fxBurstAlpha *= Math.pow(fxCelebratingBig ? 0.955 : 0.94, dt);
      alive = true;
    } else {
      fxBurstAlpha = 0;
    }
    for (var i = fxParticles.length - 1; i >= 0; i--) {
      var p = fxParticles[i];
      if (p.delay > 0) {
        p.delay -= dt;
        alive = true;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.085 * dt;
      p.vx *= Math.pow(0.985, dt);
      p.rot += p.vrot * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) fxParticles.splice(i, 1);
      else alive = true;
    }
    renderFxFrame();
    if (alive) {
      requestAnimationFrame(stepFx);
    } else {
      fxRunning = false;
      var setup = setupCanvasHiDPI(fxCanvas, 420);
      if (setup.ctx) setup.ctx.clearRect(0, 0, 420, 420);
    }
  }

  // Carrega o mascote/logo Magnata pro miolo e pras fatias
  var hubImg = new Image();
  hubImg.src = "assets/logo-192.png";
  hubImg.onload = function () { drawWheel(currentAngle, performance.now()); };

  function roundRectPath(ctx, x, y, w, h, rad) {
    var r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawMiniLogo(ctx, x, y, size) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#0A0D12";
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = "rgba(139, 255, 60, 0.75)";
    ctx.stroke();
    if (hubImg.complete && hubImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size / 2 - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(hubImg, x - size / 2 + 0.5, y - size / 2 + 0.5, size - 1, size - 1);
      ctx.restore();
    } else {
      ctx.fillStyle = "#8BFF3C";
      ctx.font = "900 10px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("M", x, y + 0.5);
    }
    ctx.restore();
  }

  function drawPercentTag(ctx, x, y, size) {
    ctx.save();
    var r = size / 2;
    var g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, "#FFF08A");
    g.addColorStop(0.5, "#FFD033");
    g.addColorStop(1, "#D98A00");
    roundRectPath(ctx, x - r, y - r, size, size, 5);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = "#0B0D10";
    ctx.stroke();

    ctx.fillStyle = "#0B0D10";
    ctx.font = "900 " + Math.round(size * 0.64) + "px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%", x, y + 0.6);
    ctx.restore();
  }

  function drawWheel(angle, nowMs) {
    var setup = setupCanvasHiDPI(canvas, 380);
    var ctx = setup.ctx;
    if (!ctx) return;
    var t = typeof nowMs === "number" ? nowMs : performance.now();
    var reduced = prefersReducedMotion();

    var size = 380;
    var cx = size / 2;
    var cy = size / 2;
    var outerBezelR = 183;
    var r = 162;
    var hubR = 42;
    var n = SLICES.length;
    var arc = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, size, size);

    // 1. Aro metálico externo espesso + borda neon Magnata
    ctx.save();
    var bezelGrad = ctx.createRadialGradient(cx, cy, r - 2, cx, cy, outerBezelR);
    bezelGrad.addColorStop(0, "#0A0D12");
    bezelGrad.addColorStop(0.22, "#1D2430");
    bezelGrad.addColorStop(0.65, "#0F131A");
    bezelGrad.addColorStop(1, "#273142");
    ctx.beginPath();
    ctx.arc(cx, cy, outerBezelR, 0, Math.PI * 2);
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Linha neon externa Magnata (#8BFF3C)
    ctx.beginPath();
    ctx.arc(cx, cy, outerBezelR - 1.5, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#8BFF3C";
    ctx.shadowColor = "rgba(139, 255, 60, 0.72)";
    ctx.shadowBlur = spinning ? 14 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Anel interno metálico separando o aro das fatias
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#090B0E";
    ctx.stroke();
    ctx.restore();

    // 2. Lâmpadas marquee ao redor do aro (24 pontos)
    var bulbCount = 24;
    var bulbRingR = (outerBezelR + r) / 2;
    var chasePhase = spinning ? Math.floor(spinTravel / (Math.PI * 2) * 6) : (reduced ? 0 : Math.floor(t / 380));
    var winFlashing = t < winFlashUntil;
    for (var b = 0; b < bulbCount; b++) {
      var ba = (b / bulbCount) * Math.PI * 2 - Math.PI / 2;
      var bx = cx + Math.cos(ba) * bulbRingR;
      var by = cy + Math.sin(ba) * bulbRingR;
      var isLit;
      if (winFlashing) {
        isLit = ((Math.floor(t / 90) + b) % 2) === 0;
      } else if (spinning) {
        isLit = ((b - chasePhase) % 3 + 3) % 3 === 0;
      } else if (reduced) {
        isLit = (b % 2) === 0;
      } else {
        isLit = ((b + chasePhase) % 2) === 0;
      }
      var bulbColor = (b % 3 === 0) ? "#8BFF3C" : ((b % 3 === 1) ? "#FFF5C0" : "#FFD13B");

      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, isLit ? 4.1 : 3.2, 0, Math.PI * 2);
      if (isLit) {
        ctx.fillStyle = bulbColor;
        ctx.shadowColor = bulbColor;
        ctx.shadowBlur = spinning ? 11 : 7;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(bx - 0.8, by - 0.8, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
      } else {
        ctx.fillStyle = "#2A3240";
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Fatias com gradientes por raridade + shimmer nas raras/épicas/lendárias
    for (var i = 0; i < n; i++) {
      var slice = SLICES[i];
      // Fatia i começa no topo (-PI/2) quando angle = 0
      var start = angle - Math.PI / 2 + i * arc;
      var end = start + arc;
      var mid = start + arc / 2;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();

      var sGrad = ctx.createRadialGradient(cx, cy, hubR * 0.7, cx, cy, r);
      sGrad.addColorStop(0, slice.gradOuter);
      sGrad.addColorStop(0.55, slice.gradInner);
      sGrad.addColorStop(1, slice.gradOuter);
      ctx.fillStyle = sGrad;
      ctx.fill();

      // Destaque na borda externa de cada fatia conforme raridade
      ctx.clip();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, start, end);
      var isSpecial = slice.rarity === "legend" || slice.rarity === "epic" || slice.rarity === "goldfire";
      ctx.lineWidth = isSpecial ? 5.5 : 3;
      ctx.strokeStyle = slice.rimTint;
      ctx.globalAlpha = isSpecial ? 0.88 : 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Shimmer sutil em 7 DIAS (epic) e 15 DIAS (legend)
      if ((slice.rarity === "epic" || slice.rarity === "legend" || slice.rarity === "goldfire") && !reduced) {
        var sweep = ((t * 0.00055 + i * 0.37) % 1.4) - 0.2;
        var sx = cx + Math.cos(mid) * (hubR + sweep * (r - hubR));
        var sy = cy + Math.sin(mid) * (hubR + sweep * (r - hubR));
        var shGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 48);
        shGrad.addColorStop(0, slice.rarity === "epic" ? "rgba(180, 255, 115, 0.32)" : "rgba(255, 230, 128, 0.40)");
        shGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = shGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }

      // Flash de fatia vencedora quando para
      if (winHighlightSlice === i && t < winFlashUntil) {
        var winAge = Math.max(0, t - winStartedAt);
        var winFade = Math.min(1, (winFlashUntil - t) / 400);
        var pulse = (0.20 + 0.16 * (0.5 + 0.5 * Math.cos(winAge * 0.012))) * winFade;
        ctx.fillStyle = "rgba(139, 255, 60, " + pulse + ")";
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r - 3, start, end);
        ctx.closePath();
        ctx.strokeStyle = "rgba(214, 255, 158, " + ((0.65 + pulse) * winFade > 1 ? 1 : (0.65 + pulse) * winFade) + ")";
        ctx.lineWidth = isBigPrize(slice) ? 9 + pulse * 12 : 6 + pulse * 10;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Separadores finos brilhantes + pinos metálicos na borda
    for (var j = 0; j < n; j++) {
      var sepAngle = angle - Math.PI / 2 + j * arc;
      var sx1 = cx + Math.cos(sepAngle) * hubR;
      var sy1 = cy + Math.sin(sepAngle) * hubR;
      var sx2 = cx + Math.cos(sepAngle) * r;
      var sy2 = cy + Math.sin(sepAngle) * r;

      ctx.save();
      // Contorno escuro cel-shaded
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "#080A0E";
      ctx.stroke();
      // Linha brilhante fina no meio
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = "rgba(218, 255, 184, 0.55)";
      ctx.stroke();

      // Pino metálico no topo de cada separador
      var px = cx + Math.cos(sepAngle) * (r - 1);
      var py = cy + Math.sin(sepAngle) * (r - 1);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = "#E9F3FF";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#0B0D10";
      ctx.stroke();
      ctx.restore();
    }

    // 5. Badges escuros estilo pill DENTRO de cada fatia com logo Magnata / % OFF (sempre legíveis, nunca de cabeça pra baixo)
    for (var k = 0; k < n; k++) {
      var sl = SLICES[k];
      var midA = angle - Math.PI / 2 + (k + 0.5) * arc;
      // Normaliza midA em [-PI, PI]
      var normA = Math.atan2(Math.sin(midA), Math.cos(midA));
      var onLeft = Math.cos(normA) < 0;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(midA);

      // Posiciona o centro da pill no raio médio da fatia (entre hubR=42 e r=162)
      var pillCenterR = 101;
      ctx.translate(pillCenterR, 0);
      if (onLeft) ctx.rotate(Math.PI);

      var isDiscount = sl.coupon > 0;
      var isSpecialPill = sl.rarity === "legend" || sl.rarity === "epic" || sl.rarity === "goldfire";
      var pillW = isDiscount ? 98 : 92;
      var pillH = 29;
      var px0 = -pillW / 2;
      var py0 = -pillH / 2;

      // Sombra e fundo escuro da pill
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      roundRectPath(ctx, px0, py0, pillW, pillH, 9);
      ctx.fillStyle = "rgba(8, 11, 16, 0.90)";
      ctx.fill();
      ctx.restore();

      // Borda colorida pela raridade
      roundRectPath(ctx, px0, py0, pillW, pillH, 9);
      ctx.lineWidth = isSpecialPill ? 2 : 1.45;
      ctx.strokeStyle = sl.pillBorder;
      if (isSpecialPill) {
        ctx.shadowColor = sl.pillBorder;
        ctx.shadowBlur = 9;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (!isDiscount) {
        // Fatia de key: só Logo Magnata M + Nome do prêmio ("1 DIA", "7 DIAS", "15 DIAS")
        drawMiniLogo(ctx, px0 + 15, 0, 20);
        ctx.fillStyle = sl.text;
        ctx.font = "900 12.5px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sl.shortLabel, px0 + 15 + (pillW - 22) / 2, 0.5);
      } else {
        // Fatia de cupom: só Badge % dourado + Nome ("25% OFF", "35% OFF", "40% OFF")
        drawPercentTag(ctx, px0 + 15, 0, 19);
        ctx.fillStyle = sl.text;
        ctx.font = "900 12.5px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sl.shortLabel, px0 + 15 + (pillW - 22) / 2, 0.5);
      }

      // Pequena estrela nos jackpots (15 DIAS e 40% OFF) perto da borda externa da fatia
      if (sl.rarity === "legend" || sl.rarity === "goldfire") {
        ctx.restore();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midA);
        ctx.fillStyle = "#FFE866";
        ctx.font = "900 10px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", r - 9, 0);
        ctx.restore();
        continue;
      }

      ctx.restore();
    }

    // Rastros leves desenhados atrás do sentido de rotação; somem conforme a roda desacelera.
    if (spinning && spinSpeed > 0.08) {
      ctx.save();
      var blur = Math.min(1, (spinSpeed - 0.08) / 0.72);
      var trails = lightFx ? 2 : 3;
      for (var ms = 0; ms < n; ms++) {
        var edge = angle - Math.PI / 2 + ms * arc;
        for (var tr = 0; tr < trails; tr++) {
          var tail = edge - (0.22 + tr * 0.17) * blur;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(edge) * (hubR + 8), cy + Math.sin(edge) * (hubR + 8));
          ctx.arc(cx, cy, r - 5, edge - (tr + 1) * 0.13 * blur, edge);
          ctx.arc(cx, cy, hubR + 8, edge, tail, true);
          ctx.closePath();
          ctx.fillStyle = SLICES[ms].rimTint;
          ctx.globalAlpha = 0.055 * blur;
          ctx.fill();
        }
        ctx.beginPath();
        var streakR = ms % 2 === 0 ? 137 : 88;
        ctx.arc(cx, cy, streakR, edge - 0.48 * blur, edge);
        ctx.strokeStyle = "#E5FFD0";
        ctx.lineWidth = ms % 2 === 0 ? 5 : 3;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.20 * blur;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Miolo central glossy com logo Magnata
    ctx.save();
    // Sombra do miolo sobre as fatias
    ctx.beginPath();
    ctx.arc(cx, cy, hubR + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Anel metálico do hub
    var hubRingGrad = ctx.createLinearGradient(cx - hubR, cy - hubR, cx + hubR, cy + hubR);
    hubRingGrad.addColorStop(0, "#D9FFA8");
    hubRingGrad.addColorStop(0.45, "#8BFF3C");
    hubRingGrad.addColorStop(1, "#2A7A00");
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubRingGrad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#0B0D10";
    ctx.stroke();

    // Fundo escuro interno do hub
    ctx.beginPath();
    ctx.arc(cx, cy, hubR - 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#0A0D12";
    ctx.fill();

    // Logo Magnata no centro
    if (hubImg.complete && hubImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubR - 6, 0, Math.PI * 2);
      ctx.clip();
      var imgD = (hubR - 6) * 2;
      ctx.drawImage(hubImg, cx - (hubR - 6), cy - (hubR - 6), imgD, imgD);
      ctx.restore();
    } else {
      ctx.fillStyle = "#8BFF3C";
      ctx.font = "900 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("MAGNATA", cx, cy);
    }

    // Reflexo glossy de vidro na metade superior do hub
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, hubR - 5, 0, Math.PI * 2);
    ctx.clip();
    var glossGrad = ctx.createLinearGradient(cx, cy - hubR, cx, cy + 4);
    glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    glossGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.06)");
    glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.beginPath();
    ctx.ellipse(cx, cy - hubR * 0.42, hubR * 0.85, hubR * 0.56, 0, 0, Math.PI * 2);
    ctx.fillStyle = glossGrad;
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // Loop leve de brilho/marquee quando a aba Roleta está visível
  var idleRafId = 0;
  var lastIdleDraw = 0;
  function isWheelVisible() {
    var sec = document.getElementById("roleta");
    return !!(sec && !sec.hidden && currentMode === "roleta");
  }
  function idleLoop(now) {
    idleRafId = requestAnimationFrame(idleLoop);
    if (spinning || prefersReducedMotion() || !isWheelVisible()) return;
    if (now - lastIdleDraw >= 70) {
      lastIdleDraw = now;
      drawWheel(currentAngle, now);
    }
  }

  function buildCaixaCard(slice) {
    var div = document.createElement("div");
    div.className = "caixa-card caixa-card--" + slice.rarity;
    var badge = document.createElement("span");
    badge.className = "caixa-card__odds";
    badge.textContent = slice.odds;

    var art = document.createElement("div");
    art.className = "caixa-card__art";
    if (slice.coupon > 0) {
      var pct = document.createElement("span");
      pct.className = "caixa-card__pct";
      pct.textContent = "%";
      art.appendChild(pct);
    } else {
      var img = document.createElement("img");
      img.className = "caixa-card__logo";
      img.src = "assets/logo-192.png";
      img.alt = "Magnata Optimizer";
      img.width = 28;
      img.height = 28;
      art.appendChild(img);
    }

    var title = document.createElement("strong");
    title.className = "caixa-card__title";
    title.textContent = slice.shortLabel;
    var sub = document.createElement("span");
    sub.className = "caixa-card__sub";
    sub.textContent = slice.sub;
    div.appendChild(badge);
    div.appendChild(art);
    div.appendChild(title);
    div.appendChild(sub);
    return div;
  }

  function populateCaixaIdle() {
    if (!caixaStrip) return;
    caixaStrip.style.transition = "none";
    caixaStrip.style.transform = "translateX(0px)";
    caixaStrip.textContent = "";
    for (var r = 0; r < 3; r++) {
      for (var i = 0; i < SLICES.length; i++) {
        caixaStrip.appendChild(buildCaixaCard(SLICES[i]));
      }
    }
  }

  function setMode(mode) {
    currentMode = mode === "caixa" ? "caixa" : "roleta";
    if (wheelStage) wheelStage.hidden = currentMode !== "roleta";
    if (caixaStage) caixaStage.hidden = currentMode !== "caixa";
    for (var i = 0; i < modeBtns.length; i++) {
      var on = modeBtns[i].getAttribute("data-roleta-mode") === currentMode;
      modeBtns[i].classList.toggle("is-active", on);
      modeBtns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (spinBtn && !spinBtn.disabled) {
      spinBtn.textContent = "Gerar Pix de R$ 1";
    }
    if (currentMode === "caixa") populateCaixaIdle();
    else drawWheel(currentAngle, performance.now());
  }

  for (var m = 0; m < modeBtns.length; m++) {
    (function (b) {
      b.addEventListener("click", function () {
        if (!spinning) setMode(b.getAttribute("data-roleta-mode"));
      });
    })(modeBtns[m]);
  }

  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text || "";
    el.className = "form-msg" + (kind ? " is-" + kind : "");
  }

  function showStep(which) {
    stepForm.hidden = which !== "form";
    stepQr.hidden = which !== "qr";
    if (stepReady) stepReady.hidden = which !== "ready";
    stepResult.hidden = which !== "result";
    var pf = document.getElementById("roleta-prizes-form");
    if (pf && which !== "form") pf.hidden = true;
    if (which === "form") renderPrizes();
    if (which === "form") showRemembered(true);
  }

  function stopTimers() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  }

  function copyVal(text, btn, label) {
    if (!text) return;
    var done = function () {
      if (btn) {
        btn.classList.add("is-copied");
        btn.textContent = "Copiado!";
        setTimeout(function () { btn.classList.remove("is-copied"); btn.textContent = label; }, 1800);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else done();
  }

  function animateWheelToSlice(sliceIdx, onDone) {
    spinning = true;
    winHighlightSlice = -1;
    winFlashUntil = 0;
    spinSpeed = 1;
    spinTravel = 0;
    if (celebrationRaf) {
      cancelAnimationFrame(celebrationRaf);
      celebrationRaf = 0;
    }
    fxParticles = [];
    fxBurstAlpha = 0;
    if (wheelWrap) {
      wheelWrap.classList.remove("is-win", "is-win-big");
      wheelWrap.classList.add("is-spinning");
    }
    var n = SLICES.length;
    var arc = (Math.PI * 2) / n;
    // O ponteiro fica no topo (-PI/2). Para o centro da fatia sliceIdx parar no topo:
    // angle + (sliceIdx + 0.5) * arc === 0 (mod 2PI) => targetMod = 2PI - (sliceIdx + 0.5) * arc
    var targetMod = (Math.PI * 2 - (sliceIdx + 0.5) * arc) % (Math.PI * 2);
    var startAngle = currentAngle;
    var currentMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    var delta = targetMod - currentMod;
    if (delta < 0) delta += Math.PI * 2;

    // Mesmo giro com ou sem redução de movimento: 12 a 13 voltas e uma longa frenagem.
    var totalSpin = Math.PI * 2 * 12 + delta;
    var duration = 11000;
    var t0 = performance.now();
    var lastSepIdx = Math.floor(startAngle / arc);
    var finished = false;
    lastPointerTick = -Infinity;
    if (pointerEl) {
      pointerEl.classList.remove("is-tick", "is-landed");
      pointerEl.style.transform = "";
      pointerEl.classList.add("is-spin-flicking");
    }

    function frame(now) {
      if (finished) return;
      var p = Math.max(0, Math.min(1, (now - t0) / duration));
      // Saída rápida e frenagem progressiva, passando devagar pelas últimas fatias.
      var rest = 1 - p;
      var remaining = 0.75 * Math.pow(rest, 4.2) + 0.25 * Math.pow(rest, 1.7);
      currentAngle = startAngle + totalSpin * (1 - remaining);
      spinTravel = currentAngle - startAngle;
      var turnsPerSecond = (0.75 * 4.2 * Math.pow(rest, 3.2) + 0.25 * 1.7 * Math.pow(rest, 0.7)) *
        (totalSpin / (Math.PI * 2)) / (duration / 1000);
      spinSpeed = Math.min(1, turnsPerSecond / 4.15);

      var sepIdx = Math.floor(currentAngle / arc);
      if (sepIdx !== lastSepIdx) {
        lastSepIdx = sepIdx;
        playTick(1 - p);
        lastPointerTick = now;
      }
      updatePointerFlick(now);
      drawWheel(currentAngle, now);
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        finished = true;
        clearTimeout(fallbackTimer);
        currentAngle = startAngle + totalSpin;
        spinning = false;
        spinSpeed = 0;
        if (pointerEl) {
          pointerEl.style.transform = "";
          pointerEl.style.setProperty("--ptr-glow", "0");
          pointerEl.classList.remove("is-spin-flicking");
        }
        winHighlightSlice = sliceIdx;
        winStartedAt = performance.now();
        var wonSlice = SLICES[sliceIdx] || SLICES[0];
        var bigWin = isBigPrize(wonSlice);
        winFlashUntil = winStartedAt + (bigWin ? 3400 : 2600);
        if (wheelWrap) {
          wheelWrap.classList.remove("is-spinning");
          wheelWrap.classList.add("is-win");
          if (bigWin) wheelWrap.classList.add("is-win-big");
        }
        triggerPointerLand();
        playWinChime(bigWin);
        launchConfetti(sliceIdx);
        drawWheel(currentAngle, performance.now());
        if (prefersReducedMotion()) {
          var lastCelebrationDraw = 0;
          var celebrate = function (time) {
            celebrationRaf = 0;
            if (spinning) return;
            if (time - lastCelebrationDraw >= 32 || time >= winFlashUntil) {
              lastCelebrationDraw = time;
              drawWheel(currentAngle, time);
            }
            if (time < winFlashUntil) celebrationRaf = requestAnimationFrame(celebrate);
          };
          celebrationRaf = requestAnimationFrame(celebrate);
        }
        if (onDone) onDone();
      }
    }
    // Se o navegador pausar os quadros (aba em segundo plano), conclui o giro.
    var fallbackTimer = setTimeout(function () { frame(performance.now()); }, duration + 300);
    requestAnimationFrame(frame);
  }

  function animateCaixaToSlice(sliceIdx, onDone) {
    if (!caixaStrip || !caixaStage) { if (onDone) onDone(); return; }
    spinning = true;
    var TOTAL_CARDS = 44;
    var WIN_POS = 34;
    var CARD_W = 126; // 116px + 10px gap
    caixaStrip.style.transition = "none";
    caixaStrip.style.transform = "translateX(0px)";
    caixaStrip.textContent = "";

    for (var i = 0; i < TOTAL_CARDS; i++) {
      var s = i === WIN_POS ? SLICES[sliceIdx] : SLICES[Math.floor(Math.random() * SLICES.length)];
      var card = buildCaixaCard(s);
      if (i === WIN_POS) card.classList.add("is-winner-slot");
      caixaStrip.appendChild(card);
    }

    var viewportW = caixaStrip.parentElement ? caixaStrip.parentElement.clientWidth : 460;
    var targetX = WIN_POS * CARD_W + (116 / 2) - (viewportW / 2);

    // Força reflow e anima com desaceleração suave estilo abertura de caixa
    void caixaStrip.offsetWidth;
    caixaStrip.style.transition = "transform 4.4s cubic-bezier(0.12, 0.82, 0.14, 1)";
    caixaStrip.style.transform = "translateX(" + (-Math.round(targetX)) + "px)";

    setTimeout(function () {
      spinning = false;
      var winCard = caixaStrip.querySelector(".is-winner-slot");
      if (winCard) winCard.classList.add("is-landed");
      if (onDone) onDone();
    }, 4500);
  }

  var STORE_ORDER = "magnata_roleta_order";
  var STORE_PRIZES = "magnata_roleta_prizes";
  var activeOrder = null; // { order_id, secret, name }
  var pendingResult = null;

  function readStore(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  function clearActiveOrder() {
    activeOrder = null;
    try { localStorage.removeItem(STORE_ORDER); } catch (_) {}
  }
  function saveActiveOrder(extra) {
    if (!activeOrder) return;
    writeStore(STORE_ORDER, Object.assign({}, activeOrder, extra || {}));
  }

  function savePrize(data, deferRender) {
    if (!data || !(data.license_key || data.coupon_code)) return;
    var list = readStore(STORE_PRIZES, []);
    if (!Array.isArray(list)) list = [];
    var id = data.order_id || (activeOrder && activeOrder.order_id) || "";
    var exists = list.some(function (p) { return id && p.order_id === id; });
    if (!exists) {
      list.unshift({
        order_id: id,
        prize_label: data.prize_label || "",
        license_key: data.license_key || "",
        coupon_code: data.coupon_code || "",
        coupon_percent: data.coupon_percent || 0,
        at: Math.floor(Date.now() / 1000)
      });
    }
    writeStore(STORE_PRIZES, list.slice(0, 12));
    if (!deferRender) renderPrizes();
  }

  function fillPrizeList(wrapId, listId) {
    var wrap = document.getElementById(wrapId);
    var ul = document.getElementById(listId);
    if (!wrap || !ul) return;
    var list = readStore(STORE_PRIZES, []);
    ul.textContent = "";
    var how = document.getElementById(listId + "-how");
    if (how) how.hidden = !(Array.isArray(list) && list.slice(0, 5).some(function (p) { return !!p.license_key; }));
    if (!Array.isArray(list) || !list.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    list.slice(0, 5).forEach(function (p) {
      var li = document.createElement("li");
      li.className = "roleta-prizes__item";
      var label = document.createElement("span");
      label.className = "roleta-prizes__label";
      label.textContent = p.prize_label || "Prêmio";
      var code = document.createElement("code");
      code.textContent = p.license_key || p.coupon_code || "";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--dark btn--xs";
      btn.textContent = "Copiar";
      btn.addEventListener("click", function () { copyVal(p.license_key || p.coupon_code, btn, "Copiar"); });
      li.appendChild(label);
      li.appendChild(code);
      li.appendChild(btn);
      ul.appendChild(li);
    });
  }
  function renderPrizes() {
    fillPrizeList("roleta-prizes", "roleta-prizes-list");
    fillPrizeList("roleta-prizes-form", "roleta-prizes-form-list");
    var pf = document.getElementById("roleta-prizes-form");
    if (pf && stepForm.hidden) pf.hidden = true;
  }

  function showReady(order) {
    activeOrder = order;
    saveActiveOrder({ state: "ready" });
    stopTimers();
    showStep("ready");
    setMsg(readyMsg, "", "");
    if (goBtn) { goBtn.disabled = false; goBtn.textContent = "GIRAR"; }
  }

  function revealPrize(data) {
    pendingResult = data;
    var idx = typeof data.prize_slice === "number" ? data.prize_slice : 0;
    // Persiste agora, mas só mostra o prêmio quando a animação termina.
    savePrize(data, true);
    saveActiveOrder({ state: "revealed" });
    if (currentMode === "caixa") animateCaixaToSlice(idx, function () { renderResult(data); });
    else animateWheelToSlice(idx, function () { renderResult(data); });
  }

  function renderResult(data) {
    var slice = SLICES[data.prize_slice] || SLICES[0];
    var isCouponOnly = Boolean(data.coupon_code && data.coupon_percent && !data.license_key);
    if (resTitle) resTitle.textContent = "Caiu: " + (data.prize_label || slice.label) + "! 🎉";

    if (isCouponOnly) {
      var pct = Number(data.coupon_percent);
      var discounted = (Math.round((2499 * (100 - pct)) / 100) / 100).toFixed(2).replace(".", ",");
      if (resSub) resSub.textContent = "Tu ganhou cupom de " + pct + "% OFF — o plano de 30 dias sai por R$ " + discounted + "!";
      if (resKeyBlock) resKeyBlock.hidden = true;
      if (resKey) resKey.value = "";
      wonCouponCode = data.coupon_code;
      if (resCouponBox) resCouponBox.hidden = false;
      if (resCouponCode) resCouponCode.value = data.coupon_code;
      if (resCouponDesc) resCouponDesc.textContent = "Cupom de " + pct + "% OFF no plano de 30 dias (vale por 48h, uso único):";
      if (resUpsellText) resUpsellText.textContent = "Quer tentar uma key agora?";
      if (resUpsellBuy) resUpsellBuy.hidden = true;
    } else {
      var days = data.prize_days || slice.days || 1;
      if (resSub) resSub.textContent = "Tua key de " + days + (days === 1 ? " dia" : " dias") + " tá liberada aqui embaixo:";
      if (resKeyBlock) resKeyBlock.hidden = false;
      if (resKey) resKey.value = data.license_key || "";
      wonCouponCode = "";
      if (resCouponBox) resCouponBox.hidden = true;
      if (resUpsellText) resUpsellText.innerHTML = "Curtiu? Pega o plano de 30 dias por <strong>R$ 24,99</strong>";
      if (resUpsellBuy) resUpsellBuy.hidden = false;
    }
    showStep("result");
    renderPrizes();
    loadRecent();
  }

  function startCountdown(expiresAtSec) {
    function tick() {
      var left = Math.max(0, expiresAtSec - Math.floor(Date.now() / 1000));
      var mm = String(Math.floor(left / 60)).padStart(2, "0");
      var ss = String(left % 60).padStart(2, "0");
      if (qrCountdown) qrCountdown.textContent = left > 0 ? ("Expira em " + mm + ":" + ss) : "Pix expirado";
      if (left <= 0) {
        stopTimers();
        setMsg(qrMsg, "Pix expirado. Volta e gera outro!", "err");
      }
    }
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function startPolling(orderId, secret) {
    pollTimer = setInterval(function () {
      fetch(API + "/checkout/status/" + encodeURIComponent(orderId) + "?s=" + encodeURIComponent(secret), { cache: "no-store" })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (!d || !d.ok) return;
          if (d.status === "paid" && (d.license_key || d.coupon_code)) {
            showReady({ order_id: orderId, secret: secret, name: activeOrder ? activeOrder.name : "" });
          } else if (d.status === "expired" || d.status === "cancelled") {
            stopTimers();
            setMsg(qrMsg, "Esse Pix expirou. Volta e gera outro!", "err");
          }
        })
        .catch(function () {});
    }, 3000);
  }

  function fmtAgo(sec) {
    if (!sec) return "";
    var diff = Math.max(0, Math.floor(Date.now() / 1000) - sec);
    if (diff < 60) return "agora";
    if (diff < 3600) return "há " + Math.floor(diff / 60) + " min";
    if (diff < 86400) return "há " + Math.floor(diff / 3600) + " h";
    return "há " + Math.floor(diff / 86400) + " d";
  }

  function loadRecent() {
    if (spinning) return;
    fetch(API + "/roulette/recent", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { spins: [] }; })
      .then(function (d) {
        if (spinning) return;
        var spins = (d && Array.isArray(d.spins)) ? d.spins : [];
        if (recentList) {
          recentList.textContent = "";
          if (!spins.length) {
            var li = document.createElement("li");
            li.className = "roleta-recent__empty";
            li.textContent = "Seja o primeiro a girar hoje!";
            recentList.appendChild(li);
          } else {
            for (var i = 0; i < Math.min(6, spins.length); i++) {
              var s = spins[i];
              var row = document.createElement("li");
              row.className = "roleta-recent__item";
              var left = document.createElement("span");
              left.className = "roleta-recent__prize";
              left.textContent = s.prize_label;
              var right = document.createElement("span");
              right.className = "roleta-recent__time";
              right.textContent = fmtAgo(s.paid_at);
              row.appendChild(left);
              row.appendChild(right);
              recentList.appendChild(row);
            }
          }
        }
        // Ticker de últimos prêmios ganhos (esconde quando não há giros reais ainda — nunca inventa!)
        if (tickerWrap && tickerTrack) {
          if (!spins.length) {
            tickerWrap.hidden = true;
          } else {
            tickerTrack.textContent = "";
            for (var j = 0; j < spins.length; j++) {
              var sp = spins[j];
              var pill = document.createElement("span");
              pill.className = "roleta-ticker__item";
              pill.textContent = (sp.masked_winner || "Cl******") + " ganhou " + sp.prize_label + " · " + fmtAgo(sp.paid_at);
              tickerTrack.appendChild(pill);
            }
            tickerWrap.hidden = false;
          }
        }
      })
      .catch(function () {});
  }

  stepForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = (rememberedLine && !rememberedLine.hidden && remembered) ? remembered : (nameInput ? nameInput.value.replace(/\s+/g, " ").trim() : "");
    if (name.length < 2 || name.length > 40) {
      setMsg(formMsg, "Coloca teu nome (de 2 a 40 letras) pra gerar o Pix.", "err");
      if (nameInput) nameInput.focus();
      return;
    }

    if (spinBtn) { spinBtn.disabled = true; spinBtn.textContent = "Gerando Pix de R$ 1..."; }
    setMsg(formMsg, "Criando teu Pix de R$ 1,00...", "");

    fetch(API + "/checkout/roulette", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify((function () { var b = { name: name }; var id = magnataDeviceId(); if (id) b.device_id = id; return b; })()),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, data: d }; });
      })
      .then(function (r) {
        if (r.ok && r.data && r.data.ok) {
          activeOrder = { order_id: r.data.order_id, secret: r.data.secret, name: name, state: "qr", expires_at: r.data.expires_at, qr_code: r.data.qr_code || "", qr_img: r.data.qr_code_base64 || "" };
          saveActiveOrder();
          rememberName(name);
          if (qrImg && r.data.qr_code_base64) qrImg.src = "data:image/png;base64," + r.data.qr_code_base64;
          if (qrCodeInput) qrCodeInput.value = r.data.qr_code || "";
          setMsg(qrMsg, "Aguardando pagamento... quando cair, o GIRAR libera!", "ok");
          showStep("qr");
          startCountdown(r.data.expires_at);
          startPolling(r.data.order_id, r.data.secret);
        } else {
          setMsg(formMsg, (r.data && r.data.message) ? r.data.message : "Não deu pra gerar o Pix agora. Tenta de novo em instantes.", "err");
        }
      })
      .catch(function () {
        setMsg(formMsg, "Sem conexão com o servidor agora.", "err");
      })
      .then(function () {
        if (spinBtn) { spinBtn.disabled = false; spinBtn.textContent = "Gerar Pix de R$ 1"; }
      });
  });

  if (goBtn) {
    goBtn.addEventListener("click", function () {
      if (!activeOrder || spinning) return;
      getAudioCtx();
      goBtn.disabled = true;
      goBtn.textContent = "Girando...";
      setMsg(readyMsg, "Conferindo teu pagamento...", "");
      fetch(API + "/checkout/roulette/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: activeOrder.order_id, secret: activeOrder.secret }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, status: res.status, data: d }; });
        })
        .then(function (r) {
          if (r.ok && r.data && r.data.ok && (r.data.license_key || r.data.coupon_code)) {
            revealPrize(r.data);
          } else if (r.status === 402) {
            setMsg(readyMsg, (r.data && r.data.message) || "O pagamento ainda não caiu.", "err");
            goBtn.disabled = false;
            goBtn.textContent = "GIRAR";
          } else {
            setMsg(readyMsg, (r.data && r.data.message) || "Não deu pra girar agora. Tenta de novo.", "err");
            goBtn.disabled = false;
            goBtn.textContent = "GIRAR";
          }
        })
        .catch(function () {
          setMsg(readyMsg, "Sem conexão com o servidor agora.", "err");
          goBtn.disabled = false;
          goBtn.textContent = "GIRAR";
        });
    });
  }

  if (qrCopyBtn) qrCopyBtn.addEventListener("click", function () { copyVal(qrCodeInput.value, qrCopyBtn, "Copiar código Pix"); });
  if (resKeyCopy) resKeyCopy.addEventListener("click", function () { copyVal(resKey.value, resKeyCopy, "Copiar key"); });
  if (resCouponCopy) resCouponCopy.addEventListener("click", function () { copyVal(resCouponCode.value, resCouponCopy, "Copiar cupom"); });

  if (resCouponUse) {
    resCouponUse.addEventListener("click", function () {
      var code = wonCouponCode || (resCouponCode ? resCouponCode.value : "");
      var tabComprar = document.getElementById("tab-comprar");
      if (tabComprar) tabComprar.click();
      else window.location.hash = "#comprar";
      if (code && typeof window.__magnataApplyCoupon === "function") {
        setTimeout(function () { window.__magnataApplyCoupon(code); }, 60);
      }
    });
  }

  if (backBtn) {
    backBtn.addEventListener("click", function () {
      stopTimers();
      clearActiveOrder();
      showStep("form");
      setMsg(formMsg, "", "");
      renderPrizes();
    });
  }
  if (againBtn) {
    againBtn.addEventListener("click", function () {
      stopTimers();
      clearActiveOrder();
      showStep("form");
      setMsg(formMsg, "", "");
      renderPrizes();
      if (currentMode === "caixa") populateCaixaIdle();
    });
  }

  // Recupera pedido salvo se a pessoa recarregar a página
  (function restoreOrder() {
    renderPrizes();
    var saved = readStore(STORE_ORDER, null);
    if (!saved || !saved.order_id || !saved.secret) return;
    activeOrder = saved;
    if (saved.name && nameInput && !nameInput.value) nameInput.value = saved.name;
    if (saved.state === "revealed") {
      fetch(API + "/checkout/roulette/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: saved.order_id, secret: saved.secret }),
      })
        .then(function (res) { return res.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (d && d.ok && (d.license_key || d.coupon_code)) {
            savePrize(d);
            renderResult(d);
          }
        })
        .catch(function () {});
      return;
    }
    if (saved.state === "ready") {
      showReady(saved);
      return;
    }
    if (saved.qr_code && qrCodeInput) qrCodeInput.value = saved.qr_code;
    if (saved.qr_img && qrImg) qrImg.src = "data:image/png;base64," + saved.qr_img;
    showStep("qr");
    setMsg(qrMsg, "Aguardando pagamento... quando cair, o GIRAR libera!", "ok");
    if (saved.expires_at) startCountdown(saved.expires_at);
    startPolling(saved.order_id, saved.secret);
    fetch(API + "/checkout/status/" + encodeURIComponent(saved.order_id) + "?s=" + encodeURIComponent(saved.secret), { cache: "no-store" })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (d && d.status === "paid" && (d.license_key || d.coupon_code)) showReady(saved);
      })
      .catch(function () {});
  })();


  var freeToggleBtn = document.getElementById("roleta-free-toggle");
  var freeBox = document.getElementById("roleta-free-box");
  var freeCodeInput = document.getElementById("roleta-free-code");
  var freeApplyBtn = document.getElementById("roleta-free-apply");

  if (freeToggleBtn && freeBox) {
    freeToggleBtn.addEventListener("click", function () {
      freeBox.hidden = !freeBox.hidden;
      if (!freeBox.hidden && freeCodeInput) freeCodeInput.focus();
    });
  }
  if (freeApplyBtn) {
    freeApplyBtn.addEventListener("click", function () {
      var code = freeCodeInput ? freeCodeInput.value.trim().toUpperCase() : "";
      var name = nameInput ? nameInput.value.replace(/\s+/g, " ").trim() : "";
      getAudioCtx();
      if (!code) {
        setMsg(formMsg, "Coloca teu código de giro grátis (ex: GIRO-XXXX-XXXX).", "err");
        if (freeCodeInput) freeCodeInput.focus();
        return;
      }
      freeApplyBtn.disabled = true;
      freeApplyBtn.textContent = "Validando...";
      setMsg(formMsg, "Conferindo teu giro grátis...", "");

      fetch(API + "/checkout/roulette/free-spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code, discord: name || undefined }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, data: d }; });
        })
        .then(function (r) {
          if (r.ok && r.data && r.data.ok && (r.data.license_key || r.data.coupon_code)) {
            if (freeCodeInput) freeCodeInput.value = "";
            if (freeBox) freeBox.hidden = true;
            setMsg(formMsg, "Giro grátis liberado! Sorteando...", "ok");
            var idx = typeof r.data.prize_slice === "number" ? r.data.prize_slice : 0;
            savePrize(r.data, true);
            if (currentMode === "caixa") animateCaixaToSlice(idx, function () { renderResult(r.data); });
            else animateWheelToSlice(idx, function () { renderResult(r.data); });
          } else {
            setMsg(formMsg, (r.data && r.data.message) ? r.data.message : "Código inválido ou já usado.", "err");
          }
        })
        .catch(function () {
          setMsg(formMsg, "Sem conexão com o servidor agora.", "err");
        })
        .then(function () {
          freeApplyBtn.disabled = false;
          freeApplyBtn.textContent = "Usar giro";
        });
    });
  }


  // Detecta ?giro=GIRO-XXXX-XXXX na URL (vindo do app Magnata) e já deixa pronto pra girar
  try {
    var giroParam = new URLSearchParams(window.location.search).get("giro");
    if (giroParam && giroParam.trim()) {
      var cleanGiro = giroParam.trim().toUpperCase();
      if (freeCodeInput) freeCodeInput.value = cleanGiro;
      if (freeBox) freeBox.hidden = false;
      setMsg(formMsg, "Teu giro grátis tá pronto, gira aí! 🎉", "ok");
    }
  } catch (_) {}

  // Inicializa roda + lista
  drawWheel(0, performance.now());
  populateCaixaIdle();
  loadRecent();
  if (!prefersReducedMotion()) {
    idleRafId = requestAnimationFrame(idleLoop);
  }

  // Hook de prévia visual (apenas para captura de screenshots de validação)
  window.__roletaPreview = function (mode, step, sliceOverride) {
    stopTimers();
    spinning = false;
    winHighlightSlice = -1;
    winFlashUntil = 0;
    if (wheelWrap) wheelWrap.classList.remove("is-spinning", "is-win");
    setMode(mode || "roleta");

    if (step === "midspin") {
      spinning = true;
      if (wheelWrap) wheelWrap.classList.add("is-spinning");
      currentAngle = 1.92; // meio do giro com marquee ativo
      drawWheel(currentAngle, performance.now());
      triggerPointerTick();
      showStep("qr");
      if (qrCodeInput) qrCodeInput.value = "00020126580014br.gov.bcb.pix0136roleta-magnata-r1-preview";
      if (qrCountdown) qrCountdown.textContent = "Pagamento confirmado!";
      setMsg(qrMsg, "Pagamento caiu! Girando a Roleta do Magnata...", "ok");
    } else if (step === "qr") {
      if (qrCodeInput) qrCodeInput.value = "00020126580014br.gov.bcb.pix0136roleta-magnata-r1-preview";
      if (qrCountdown) qrCountdown.textContent = "Expira em 29:52";
      setMsg(qrMsg, "Aguardando pagamento... quando cair, gira sozinho!", "ok");
      showStep("qr");
    } else if (step === "opening" && mode === "caixa") {
      showStep("qr");
      setMsg(qrMsg, "Pagamento caiu! Abrindo a Caixa do Magnata...", "ok");
      if (caixaStrip) {
        caixaStrip.style.transition = "none";
        caixaStrip.style.transform = "translateX(-920px)";
      }
    } else if (step === "result") {
      var demoSlice = typeof sliceOverride === "number" ? sliceOverride : 7; // padrão 15 DIAS ou outro slice
      var sl = SLICES[demoSlice] || SLICES[7];
      var arc = (Math.PI * 2) / SLICES.length;
      currentAngle = (Math.PI * 2 - (demoSlice + 0.5) * arc);
      winHighlightSlice = demoSlice;
      winFlashUntil = performance.now() + 3000;
      if (wheelWrap) wheelWrap.classList.add("is-win");
      drawWheel(currentAngle, performance.now());
      triggerPointerLand();
      launchConfetti(demoSlice);
      if (mode === "caixa" && caixaStrip) {
        var WIN_POS = 12;
        caixaStrip.style.transition = "none";
        caixaStrip.textContent = "";
        for (var i = 0; i < 20; i++) {
          var s = i === WIN_POS ? sl : SLICES[i % SLICES.length];
          var c = buildCaixaCard(s);
          if (i === WIN_POS) c.classList.add("is-winner-slot", "is-landed");
          caixaStrip.appendChild(c);
        }
        var vw = caixaStrip.parentElement ? caixaStrip.parentElement.clientWidth : 460;
        caixaStrip.style.transform = "translateX(" + (-Math.round(WIN_POS * 126 + 58 - vw / 2)) + "px)";
      }
      renderResult({
        prize_slice: demoSlice,
        prize_label: sl.label,
        prize_days: sl.days,
        license_key: sl.days > 0 ? "MAGNATA-ROL1-2027-DEMO" : null,
        coupon_code: sl.coupon > 0 ? "MAG-8K2P-4Q9X" : null,
        coupon_percent: sl.coupon || 0,
      });
    } else {
      currentAngle = 0;
      drawWheel(currentAngle, performance.now());
      showStep("form");
    }
  };
})();
