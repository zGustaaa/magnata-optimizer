(function () {
  "use strict";

  var API = "https://magnata-license.magnata-optimizer.workers.dev";

  // Exatamente na mesma ordem do servidor (ROULETTE_SLICES)
  var SLICES = [
    { index: 0, label: "1 DIA", shortLabel: "1 DIA", sub: "Key 24h", days: 1, coupon: 0, odds: "35%", color: "#1E2633", text: "#E6E9EF", rarity: "common" },
    { index: 1, label: "1 DIA + 10% OFF", shortLabel: "1D + 10%", sub: "Key + Cupom", days: 1, coupon: 10, odds: "20%", color: "#362C14", text: "#FFE14D", rarity: "gold" },
    { index: 2, label: "2 DIAS", shortLabel: "2 DIAS", sub: "Key 48h", days: 2, coupon: 0, odds: "15%", color: "#281D3D", text: "#D5B8FF", rarity: "rare" },
    { index: 3, label: "1 DIA + 20% OFF", shortLabel: "1D + 20%", sub: "Key + Cupom", days: 1, coupon: 20, odds: "12%", color: "#453312", text: "#FFD13B", rarity: "gold" },
    { index: 4, label: "3 DIAS", shortLabel: "3 DIAS", sub: "Key 72h", days: 3, coupon: 0, odds: "8%", color: "#331F4F", text: "#E0C4FF", rarity: "rare" },
    { index: 5, label: "1 DIA + 30% OFF", shortLabel: "1D + 30%", sub: "Key + Cupom", days: 1, coupon: 30, odds: "5%", color: "#573B0E", text: "#FFE875", rarity: "gold" },
    { index: 6, label: "7 DIAS", shortLabel: "7 DIAS", sub: "Semana toda", days: 7, coupon: 0, odds: "3,5%", color: "#1C3B14", text: "#8BFF3C", rarity: "epic" },
    { index: 7, label: "15 DIAS", shortLabel: "15 DIAS", sub: "PRÊMIO MÁXIMO", days: 15, coupon: 0, odds: "1,5%", color: "#4A151D", text: "#FF6B7E", rarity: "legend" }
  ];

  var canvas = document.getElementById("roleta-canvas");
  var wheelStage = document.getElementById("roleta-wheel-stage");
  var caixaStage = document.getElementById("roleta-caixa-stage");
  var caixaStrip = document.getElementById("caixa-strip");
  var modeBtns = document.querySelectorAll("[data-roleta-mode]");

  var stepForm = document.getElementById("roleta-step-form");
  var stepQr = document.getElementById("roleta-step-qr");
  var stepResult = document.getElementById("roleta-step-result");
  if (!canvas || !stepForm) return;

  var emailInput = document.getElementById("roleta-email");
  var discordInput = document.getElementById("roleta-discord");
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
  var resKey = document.getElementById("roleta-res-key");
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
  var pollTimer = null;
  var countdownTimer = null;
  var wonCouponCode = "";

  // Carrega o mascote/logo pro miolo da roda
  var hubImg = new Image();
  hubImg.src = "assets/logo-192.png";
  hubImg.onload = function () { drawWheel(currentAngle); };

  function drawWheel(angle) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var w = canvas.width;
    var h = canvas.height;
    var cx = w / 2;
    var cy = h / 2;
    var r = Math.min(cx, cy) - 10;
    var n = SLICES.length;
    var arc = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, w, h);

    // Aro externo
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = "#0B0D10";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#8BFF3C";
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < n; i++) {
      var slice = SLICES[i];
      // Fatia i começa no topo (-PI/2) quando angle = 0
      var start = angle - Math.PI / 2 + i * arc;
      var end = start + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#0B0D10";
      ctx.stroke();

      // Texto da fatia
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = slice.text;
      ctx.font = "800 15px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(slice.shortLabel, r - 14, 5);
      ctx.restore();
    }

    // Miolo central com logo Magnata
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fillStyle = "#0B0D10";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#8BFF3C";
    ctx.stroke();

    if (hubImg.complete && hubImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(hubImg, cx - 34, cy - 34, 68, 68);
      ctx.restore();
    } else {
      ctx.fillStyle = "#8BFF3C";
      ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MAGNATA", cx, cy + 4);
    }
  }

  function buildCaixaCard(slice) {
    var div = document.createElement("div");
    div.className = "caixa-card caixa-card--" + slice.rarity;
    var badge = document.createElement("span");
    badge.className = "caixa-card__odds";
    badge.textContent = slice.odds;
    var title = document.createElement("strong");
    title.className = "caixa-card__title";
    title.textContent = slice.shortLabel;
    var sub = document.createElement("span");
    sub.className = "caixa-card__sub";
    sub.textContent = slice.sub;
    div.appendChild(badge);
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
      spinBtn.textContent = currentMode === "caixa"
        ? "ABRIR CAIXA POR R$ 1 (sempre sai key)"
        : "GIRAR POR R$ 1 (sempre sai key)";
    }
    if (currentMode === "caixa") populateCaixaIdle();
    else drawWheel(currentAngle);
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
    stepResult.hidden = which !== "result";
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
    var n = SLICES.length;
    var arc = (Math.PI * 2) / n;
    // O ponteiro fica no topo (-PI/2). Para o centro da fatia sliceIdx parar no topo:
    // angle + (sliceIdx + 0.5) * arc === 0 (mod 2PI) => targetMod = 2PI - (sliceIdx + 0.5) * arc
    var targetMod = (Math.PI * 2 - (sliceIdx + 0.5) * arc) % (Math.PI * 2);
    var startAngle = currentAngle;
    var currentMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    var delta = targetMod - currentMod;
    if (delta < 0) delta += Math.PI * 2;
    var totalSpin = Math.PI * 2 * 5 + delta; // 5 voltas completas + parada exata
    var duration = 4200;
    var t0 = performance.now();

    function frame(now) {
      var p = Math.min(1, (now - t0) / duration);
      // easeOutQuart
      var eased = 1 - Math.pow(1 - p, 4);
      currentAngle = startAngle + totalSpin * eased;
      drawWheel(currentAngle);
      if (p < 1) requestAnimationFrame(frame);
      else {
        spinning = false;
        if (onDone) onDone();
      }
    }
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

  function renderResult(data) {
    var slice = SLICES[data.prize_slice] || SLICES[0];
    if (resTitle) resTitle.textContent = "Caiu: " + (data.prize_label || slice.label) + "! 🎉";
    var days = data.prize_days || slice.days || 1;
    if (resSub) resSub.textContent = "Tua key de " + days + (days === 1 ? " dia" : " dias") + " tá liberada aqui embaixo:";
    if (resKey) resKey.value = data.license_key || "";

    if (data.coupon_code && data.coupon_percent) {
      wonCouponCode = data.coupon_code;
      if (resCouponBox) resCouponBox.hidden = false;
      if (resCouponCode) resCouponCode.value = data.coupon_code;
      if (resCouponDesc) resCouponDesc.textContent = "Bônus: " + data.coupon_percent + "% OFF no plano de 30 dias (vale por 48h, uso único)!";
    } else {
      wonCouponCode = "";
      if (resCouponBox) resCouponBox.hidden = true;
    }
    showStep("result");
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
          if (d.status === "paid" && d.license_key) {
            stopTimers();
            var idx = typeof d.prize_slice === "number" ? d.prize_slice : 0;
            setMsg(qrMsg, "Pagamento caiu! Girando...", "ok");
            if (currentMode === "caixa") animateCaixaToSlice(idx, function () { renderResult(d); });
            else animateWheelToSlice(idx, function () { renderResult(d); });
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
    fetch(API + "/roulette/recent", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { spins: [] }; })
      .then(function (d) {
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
    var email = emailInput ? emailInput.value.trim() : "";
    var discord = discordInput ? discordInput.value.trim() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setMsg(formMsg, "Coloca um e-mail válido pra girar a roleta.", "err");
      if (emailInput) emailInput.focus();
      return;
    }

    if (spinBtn) { spinBtn.disabled = true; spinBtn.textContent = "Gerando Pix de R$ 1..."; }
    setMsg(formMsg, "Criando teu Pix de R$ 1,00...", "");

    fetch(API + "/checkout/roulette", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, discord: discord }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, data: d }; });
      })
      .then(function (r) {
        if (r.ok && r.data && r.data.ok) {
          if (qrImg && r.data.qr_code_base64) qrImg.src = "data:image/png;base64," + r.data.qr_code_base64;
          if (qrCodeInput) qrCodeInput.value = r.data.qr_code || "";
          setMsg(qrMsg, "Aguardando pagamento... quando cair, gira sozinho!", "ok");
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
        if (spinBtn) spinBtn.disabled = false;
        setMode(currentMode);
      });
  });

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
      showStep("form");
      setMsg(formMsg, "", "");
    });
  }
  if (againBtn) {
    againBtn.addEventListener("click", function () {
      stopTimers();
      showStep("form");
      setMsg(formMsg, "", "");
      if (currentMode === "caixa") populateCaixaIdle();
    });
  }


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
      var discord = discordInput ? discordInput.value.trim() : "";
      var email = emailInput ? emailInput.value.trim() : "";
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
        body: JSON.stringify({ code: code, discord: discord, email: email }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, data: d }; });
        })
        .then(function (r) {
          if (r.ok && r.data && r.data.ok && r.data.license_key) {
            if (freeCodeInput) freeCodeInput.value = "";
            if (freeBox) freeBox.hidden = true;
            setMsg(formMsg, "Giro grátis liberado! Sorteando...", "ok");
            var idx = typeof r.data.prize_slice === "number" ? r.data.prize_slice : 0;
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
  drawWheel(0);
  populateCaixaIdle();
  loadRecent();

  // Hook de prévia visual (apenas para captura de screenshots de validação)
  window.__roletaPreview = function (mode, step) {
    stopTimers();
    setMode(mode || "roleta");
    if (step === "qr") {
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
      var demoSlice = 3; // 1 DIA + 20% OFF
      var arc = (Math.PI * 2) / SLICES.length;
      currentAngle = (Math.PI * 2 - (demoSlice + 0.5) * arc);
      drawWheel(currentAngle);
      if (mode === "caixa" && caixaStrip) {
        var WIN_POS = 12;
        caixaStrip.style.transition = "none";
        caixaStrip.textContent = "";
        for (var i = 0; i < 20; i++) {
          var s = i === WIN_POS ? SLICES[demoSlice] : SLICES[i % SLICES.length];
          var c = buildCaixaCard(s);
          if (i === WIN_POS) c.classList.add("is-winner-slot", "is-landed");
          caixaStrip.appendChild(c);
        }
        var vw = caixaStrip.parentElement ? caixaStrip.parentElement.clientWidth : 460;
        caixaStrip.style.transform = "translateX(" + (-Math.round(WIN_POS * 126 + 58 - vw / 2)) + "px)";
      }
      renderResult({
        prize_slice: demoSlice,
        prize_label: "1 DIA + 20% OFF",
        prize_days: 1,
        license_key: "MAGNATA-ROL1-2027-DEMO",
        coupon_code: "MAG-8K2P-4Q9X",
        coupon_percent: 20,
      });
    } else {
      showStep("form");
    }
  };
})();
