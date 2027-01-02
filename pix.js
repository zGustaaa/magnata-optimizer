(function () {
  "use strict";

  var API = "https://magnata-license.magnata-optimizer.workers.dev";
  var PRICE_REGULAR = 1699;
  var PRICE_REF = 1499;

  var stepForm = document.getElementById("pix-step-form");
  var stepQr = document.getElementById("pix-step-qr");
  var stepPaid = document.getElementById("pix-step-paid");
  if (!stepForm || !stepQr || !stepPaid) return;

  var emailInput = document.getElementById("pix-email");
  var discordInput = document.getElementById("pix-discord");
  var couponInput = document.getElementById("pix-coupon-input");
  var couponApplyBtn = document.getElementById("pix-coupon-apply");
  var couponClearBtn = document.getElementById("pix-coupon-clear");
  var couponMsg = document.getElementById("pix-coupon-msg");
  var buyBtn = document.getElementById("pix-buy-btn");
  var formMsg = document.getElementById("pix-msg");

  var qrImg = document.getElementById("pix-qr-img");
  var amountVal = document.getElementById("pix-amount-value");
  var countdownEl = document.getElementById("pix-countdown");
  var codeInput = document.getElementById("pix-code");
  var copyCodeBtn = document.getElementById("pix-copy");
  var qrMsg = document.getElementById("pix-qr-msg");
  var backBtn = document.getElementById("pix-back-btn");

  var keyOutput = document.getElementById("pix-key-output");
  var copyKeyBtn = document.getElementById("pix-key-copy");
  var paidMsg = document.getElementById("pix-paid-msg");

  var buyPriceOldEl = document.getElementById("buy-price-old");
  var buyPriceValEl = document.getElementById("buy-price-value");
  var buyPriceNoteEl = document.getElementById("buy-price-note");

  var activeCoupon = null; // { code, percent, discounted_cents, discounted_brl }
  var pollTimer = null;
  var countdownTimer = null;
  var currentOrder = null;

  function fmtBrl(cents) {
    return "R$ " + (cents / 100).toFixed(2).replace(".", ",");
  }

  function getActiveRef() {
    return (typeof window.__magnataRef === "string" && window.__magnataRef.trim()) ? window.__magnataRef.trim() : "";
  }

  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text || "";
    el.className = "form-msg" + (kind ? " is-" + kind : "");
  }

  function copyValue(text, btn, defaultLabel, msgEl) {
    if (!text) return;
    var ok = function () {
      if (btn) {
        btn.classList.add("is-copied");
        btn.textContent = "Copiado!";
        setTimeout(function () {
          btn.classList.remove("is-copied");
          btn.textContent = defaultLabel;
        }, 2000);
      }
      if (msgEl) setMsg(msgEl, "Copiado! Cola no app do banco ou no Magnata.", "ok");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(function () { ok(); });
    } else {
      ok();
    }
  }

  function computeEffectivePrice() {
    var ref = getActiveRef();
    var refPrice = ref ? PRICE_REF : PRICE_REGULAR;
    if (activeCoupon && activeCoupon.discounted_cents < refPrice) {
      return { cents: activeCoupon.discounted_cents, source: "coupon", label: "Cupom " + activeCoupon.code + " (" + activeCoupon.percent + "% OFF)" };
    }
    if (ref) {
      return { cents: PRICE_REF, source: "ref", label: "Desconto de indicação (" + ref + ")" };
    }
    return { cents: PRICE_REGULAR, source: null, label: "" };
  }

  function refreshPriceUi() {
    var eff = computeEffectivePrice();
    var brl = fmtBrl(eff.cents);
    if (buyBtn && !buyBtn.disabled) {
      buyBtn.textContent = "Comprar agora no Pix (" + brl + ")";
    }
    if (buyPriceOldEl) buyPriceOldEl.hidden = eff.cents >= PRICE_REGULAR;
    if (buyPriceValEl) buyPriceValEl.textContent = brl;
    if (buyPriceNoteEl) {
      buyPriceNoteEl.textContent = eff.source
        ? (eff.label + " aplicado no Pix automático!")
        : "Preço que cabe no bolso — ou R$ 14,99 com código de afiliado!";
    }
    if (activeCoupon && getActiveRef() && activeCoupon.discounted_cents >= PRICE_REF) {
      setMsg(couponMsg, "Teu código de indicação (R$ 14,99) já sai mais barato que esse cupom — vamos cobrar R$ 14,99!", "ok");
    }
  }

  function showStep(which) {
    stepForm.hidden = which !== "form";
    stepQr.hidden = which !== "qr";
    stepPaid.hidden = which !== "paid";
  }

  function stopTimers() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  }

  function startCountdown(expiresAtSec) {
    function tick() {
      var left = Math.max(0, expiresAtSec - Math.floor(Date.now() / 1000));
      var mm = String(Math.floor(left / 60)).padStart(2, "0");
      var ss = String(left % 60).padStart(2, "0");
      if (countdownEl) countdownEl.textContent = left > 0 ? ("Expira em " + mm + ":" + ss) : "Pix expirado";
      if (left <= 0) {
        stopTimers();
        setMsg(qrMsg, "Esse Pix expirou. Clica em Voltar pra gerar outro.", "err");
      }
    }
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function showPaid(licenseKey) {
    stopTimers();
    if (keyOutput) keyOutput.value = licenseKey || "";
    showStep("paid");
    setMsg(paidMsg, "Pagamento confirmado! Copia e salva tua key agora.", "ok");
  }

  function startPolling(orderId, secret) {
    function check() {
      fetch(API + "/checkout/status/" + encodeURIComponent(orderId) + "?s=" + encodeURIComponent(secret), { cache: "no-store" })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (!d || !d.ok) return;
          if (d.status === "paid" && d.license_key) {
            showPaid(d.license_key);
          } else if (d.status === "expired" || d.status === "cancelled" || d.status === "rejected") {
            stopTimers();
            setMsg(qrMsg, "Esse Pix foi " + (d.status === "expired" ? "expirado" : "cancelado") + ". Gera um novo clicando em Voltar.", "err");
          }
        })
        .catch(function () {});
    }
    pollTimer = setInterval(check, 3000);
  }

  function applyCouponCode(rawCode) {
    var code = String(rawCode || "").trim().toUpperCase();
    if (!code) {
      setMsg(couponMsg, "Cola teu cupom (ex: MAG-XXXX-XXXX).", "err");
      return;
    }
    if (couponApplyBtn) { couponApplyBtn.disabled = true; couponApplyBtn.textContent = "..."; }
    setMsg(couponMsg, "Conferindo cupom...", "");

    fetch(API + "/checkout/coupon/" + encodeURIComponent(code), { cache: "no-store" })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, data: d }; });
      })
      .then(function (r) {
        if (r.ok && r.data && r.data.ok) {
          activeCoupon = r.data;
          if (couponInput) couponInput.value = activeCoupon.code;
          if (couponClearBtn) couponClearBtn.hidden = false;
          setMsg(couponMsg, "Cupom " + activeCoupon.code + " (" + activeCoupon.percent + "% OFF) aplicado — R$ " + activeCoupon.discounted_brl + "!", "ok");
          refreshPriceUi();
        } else {
          activeCoupon = null;
          if (couponClearBtn) couponClearBtn.hidden = true;
          setMsg(couponMsg, (r.data && r.data.message) ? r.data.message : "Cupom inválido ou expirado.", "err");
          refreshPriceUi();
        }
      })
      .catch(function () {
        setMsg(couponMsg, "Sem conexão pra validar o cupom agora.", "err");
      })
      .then(function () {
        if (couponApplyBtn) { couponApplyBtn.disabled = false; couponApplyBtn.textContent = "Aplicar"; }
      });
  }

  if (couponApplyBtn) {
    couponApplyBtn.addEventListener("click", function () {
      applyCouponCode(couponInput ? couponInput.value : "");
    });
  }
  if (couponClearBtn) {
    couponClearBtn.addEventListener("click", function () {
      activeCoupon = null;
      if (couponInput) couponInput.value = "";
      couponClearBtn.hidden = true;
      setMsg(couponMsg, "", "");
      refreshPriceUi();
    });
  }

  // Hook global para o botão "Usar agora no plano de 30 dias" da Roleta
  window.__magnataApplyCoupon = function (code) {
    stopTimers();
    showStep("form");
    if (couponInput) couponInput.value = code || "";
    applyCouponCode(code);
  };

  window.addEventListener("magnata:refchange", refreshPriceUi);
  refreshPriceUi();

  stepForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = emailInput ? emailInput.value.trim() : "";
    var discord = discordInput ? discordInput.value.trim() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setMsg(formMsg, "Coloca um e-mail válido pra gerar o Pix.", "err");
      if (emailInput) emailInput.focus();
      return;
    }

    var payload = { email: email, discord: discord };
    var ref = getActiveRef();
    if (ref) payload.ref = ref;
    if (activeCoupon && activeCoupon.code) payload.coupon = activeCoupon.code;
    else if (couponInput && couponInput.value.trim()) payload.coupon = couponInput.value.trim();

    if (buyBtn) { buyBtn.disabled = true; buyBtn.textContent = "Gerando Pix..."; }
    setMsg(formMsg, "Criando teu QR Code Pix...", "");

    fetch(API + "/checkout/pix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, status: res.status, data: d }; });
      })
      .then(function (r) {
        if (r.ok && r.data && r.data.ok) {
          currentOrder = r.data;
          if (qrImg && r.data.qr_code_base64) {
            qrImg.src = "data:image/png;base64," + r.data.qr_code_base64;
          }
          if (amountVal) amountVal.textContent = "R$ " + r.data.amount_brl;
          if (codeInput) codeInput.value = r.data.qr_code || "";
          setMsg(qrMsg, "Escaneia ou copia o código. Assim que pagar, a key aparece aqui na hora!", "ok");
          showStep("qr");
          startCountdown(r.data.expires_at);
          startPolling(r.data.order_id, r.data.secret);
        } else {
          setMsg(formMsg, (r.data && r.data.message) ? r.data.message : "Não deu pra gerar o Pix agora. Tenta de novo ou chama no Discord.", "err");
        }
      })
      .catch(function () {
        setMsg(formMsg, "Sem conexão com o servidor agora. Tenta de novo ou chama no Discord.", "err");
      })
      .then(function () {
        if (buyBtn) buyBtn.disabled = false;
        refreshPriceUi();
      });
  });

  if (copyCodeBtn) {
    copyCodeBtn.addEventListener("click", function () {
      copyValue(codeInput ? codeInput.value : "", copyCodeBtn, "Copiar código Pix", qrMsg);
    });
  }
  if (copyKeyBtn) {
    copyKeyBtn.addEventListener("click", function () {
      copyValue(keyOutput ? keyOutput.value : "", copyKeyBtn, "Copiar minha key", paidMsg);
    });
  }
  if (backBtn) {
    backBtn.addEventListener("click", function () {
      stopTimers();
      currentOrder = null;
      showStep("form");
      setMsg(formMsg, "", "");
    });
  }

  // Hook de prévia visual (apenas para inspeção automatizada)
  window.__pixPreview = function (mode) {
    stopTimers();
    if (mode === "qr") {
      if (amountVal) amountVal.textContent = fmtBrl(computeEffectivePrice().cents);
      if (codeInput) codeInput.value = "00020126580014br.gov.bcb.pix0136magnata-preview-qr-code-exemplo";
      if (countdownEl) countdownEl.textContent = "Expira em 29:45";
      showStep("qr");
    } else if (mode === "paid") {
      showPaid("MAGNATA-DEMO-2027-KEY1");
    } else {
      showStep("form");
    }
  };
})();
