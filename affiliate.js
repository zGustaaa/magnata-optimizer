/* Área de afiliados + banner de link de indicação (?ref=CODE)
   Usa apenas textContent / DOM (sem innerHTML com dados externos) pra evitar XSS. */
(function () {
  "use strict";

  var API = "https://magnata-license.magnata-optimizer.workers.dev";
  var TOKEN_KEY = "magnata_affiliate_token";
  var REF_STORAGE_KEY = "magnata_ref_code";

  function copyText(text, btn, idleLabel) {
    if (!text) return;
    function done() {
      if (!btn) return;
      btn.textContent = "Copiado!";
      btn.classList.add("is-copied");
      setTimeout(function () {
        btn.textContent = idleLabel;
        btn.classList.remove("is-copied");
      }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onOk) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { if (document.execCommand("copy")) onOk(); } catch (_) {}
    document.body.removeChild(ta);
  }

  // ==================== 1) LINK DE INDICAÇÃO (?ref=CODE) + CAMPO NA COMPRA ====================
  var REF_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias
  var PIX_CODE_NORMAL = "00020126330014br.gov.bcb.pix011120271291702520400005303986540516.995802BR5917MAGNATA OPTIMIZER6009SAO PAULO62070503***630414FF";
  var PIX_CODE_REF    = "00020126330014br.gov.bcb.pix011120271291702520400005303986540514.995802BR5917MAGNATA OPTIMIZER6009SAO PAULO62070503***63044E62";
  var PIX_QR_NORMAL   = "assets/pix-qr.png";
  var PIX_QR_REF      = "assets/pix-qr-1499.png";

  var activeRefCode = "";

  function extractRefFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var fromSearch = params.get("ref");
      if (fromSearch) return fromSearch;
      var hash = window.location.hash || "";
      var qIdx = hash.indexOf("?");
      if (qIdx !== -1) {
        var hp = new URLSearchParams(hash.slice(qIdx + 1));
        var fromHash = hp.get("ref");
        if (fromHash) return fromHash;
      }
    } catch (_) {}
    return "";
  }

  function normalizeRef(raw) {
    if (typeof raw !== "string") return "";
    var clean = raw.trim().toUpperCase().replace(/[\s-]+/g, "");
    if (!/^[A-Z0-9]{4,20}$/.test(clean)) return "";
    return clean;
  }

  function readRefCookie() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)magnata_ref_code=([^;]+)/);
      return m ? normalizeRef(decodeURIComponent(m[1])) : "";
    } catch (_) { return ""; }
  }

  function saveStoredRef(code) {
    var clean = normalizeRef(code);
    if (!clean) return;
    try {
      localStorage.setItem(REF_STORAGE_KEY, JSON.stringify({ code: clean, exp: Date.now() + REF_TTL_MS }));
    } catch (_) {}
    try {
      document.cookie = "magnata_ref_code=" + encodeURIComponent(clean) + "; max-age=2592000; path=/; SameSite=Lax";
    } catch (_) {}
  }

  function clearStoredRef() {
    try { localStorage.removeItem(REF_STORAGE_KEY); } catch (_) {}
    try { document.cookie = "magnata_ref_code=; max-age=0; path=/; SameSite=Lax"; } catch (_) {}
  }

  function loadStoredRef() {
    try {
      var raw = localStorage.getItem(REF_STORAGE_KEY);
      if (raw) {
        if (raw.charAt(0) === "{") {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.code && (!parsed.exp || Date.now() <= Number(parsed.exp))) {
            var c = normalizeRef(parsed.code);
            if (c) return c;
          }
          clearStoredRef();
        } else {
          // Compatibilidade com código salvo no formato antigo
          var legacy = normalizeRef(raw);
          if (legacy) {
            saveStoredRef(legacy);
            return legacy;
          }
        }
      }
    } catch (_) {}
    return readRefCookie();
  }

  var buyRefForm = document.getElementById("buy-ref-form");
  var buyRefInput = document.getElementById("buy-ref-input");
  var buyRefApplyBtn = document.getElementById("buy-ref-apply");
  var buyRefClearBtn = document.getElementById("buy-ref-clear");
  var buyRefMsg = document.getElementById("buy-ref-msg");
  var buyRefDiscordWrap = document.getElementById("buy-ref-discord-wrap");
  var buyRefCopyDiscordBtn = document.getElementById("buy-ref-copy-discord");

  var buyPriceOldEl = document.getElementById("buy-price-old");
  var buyPriceValEl = document.getElementById("buy-price-value");
  var buyPriceNoteEl = document.getElementById("buy-price-note");
  var pixQrImg = document.getElementById("pix-qr-img");
  var pixAmountVal = document.getElementById("pix-amount-value");
  var pixStep1Price = document.getElementById("pix-step1-price");
  var pixStep2Text = document.getElementById("pix-step2-text");
  var pixRefNote = document.getElementById("pix-ref-note");
  var pixCodeInput = document.getElementById("pix-code");

  var refBanners = [
    { wrap: document.getElementById("ref-banner-top"), code: document.getElementById("ref-banner-top-code"), btn: document.getElementById("ref-banner-top-copy") },
    { wrap: document.getElementById("ref-banner-buy"), code: document.getElementById("ref-banner-buy-code"), btn: document.getElementById("ref-banner-buy-copy") }
  ];

  refBanners.forEach(function (b) {
    if (b.btn) {
      b.btn.addEventListener("click", function () {
        if (activeRefCode) copyText(activeRefCode, b.btn, "Copiar código");
      });
    }
  });

  function setBuyRefMessage(text, kind) {
    if (!buyRefMsg) return;
    buyRefMsg.textContent = text || "";
    buyRefMsg.classList.remove("is-ok", "is-err");
    if (kind === "ok") buyRefMsg.classList.add("is-ok");
    else if (kind === "err") buyRefMsg.classList.add("is-err");
  }

  function applyDiscountUi(code) {
    activeRefCode = code || "";
    var hasRef = !!activeRefCode;

    if (buyRefForm) buyRefForm.classList.toggle("is-applied", hasRef);
    if (buyRefInput && hasRef) buyRefInput.value = activeRefCode;
    if (buyRefClearBtn) buyRefClearBtn.hidden = !hasRef;
    if (buyRefDiscordWrap) buyRefDiscordWrap.hidden = !hasRef;

    if (buyPriceOldEl) buyPriceOldEl.hidden = !hasRef;
    if (buyPriceValEl) buyPriceValEl.textContent = hasRef ? "R$ 22,99" : "R$ 24,99";
    if (buyPriceNoteEl) buyPriceNoteEl.textContent = hasRef ? ("Desconto de indicação (" + activeRefCode + ") aplicado!") : "Preço que cabe no bolso";

    window.__magnataRef = activeRefCode;
    try { window.dispatchEvent(new CustomEvent("magnata:refchange", { detail: { code: activeRefCode } })); } catch (_) {}
    if (pixAmountVal) pixAmountVal.textContent = hasRef ? "R$ 22,99" : "R$ 24,99";
    if (pixStep1Price) pixStep1Price.textContent = hasRef ? "R$ 22,99" : "R$ 24,99";
    if (pixStep2Text) {
      pixStep2Text.textContent = "";
      pixStep2Text.appendChild(document.createTextNode(hasRef ? "Mande o comprovante e o código " : "Mande o comprovante no Discord pro "));
      if (hasRef) {
        var codeStrong = document.createElement("strong");
        codeStrong.textContent = activeRefCode;
        pixStep2Text.appendChild(codeStrong);
        pixStep2Text.appendChild(document.createTextNode(" no Discord pro "));
      }
      var gustaStrong = document.createElement("strong");
      gustaStrong.textContent = "gustamalandrex";
      pixStep2Text.appendChild(gustaStrong);
      pixStep2Text.appendChild(document.createTextNode("."));
    }
    if (pixRefNote) {
      pixRefNote.textContent = hasRef
        ? ("Código " + activeRefCode + " aplicado! O QR code e o copia e cola abaixo já estão no valor de R$ 22,99.")
        : "Foi indicado por um amigo ou afiliado? Coloque o código lá em cima pra liberar o Pix de R$ 22,99 na hora.";
    }


    refBanners.forEach(function (b) {
      if (!b.wrap || !b.code) return;
      b.code.textContent = hasRef ? activeRefCode : "—";
      b.wrap.hidden = !hasRef;
    });
  }

  var refValidating = false;
  function validateAndApplyRef(raw, source) {
    var clean = normalizeRef(raw);
    if (!clean) {
      if (source === "manual") {
        setBuyRefMessage("Digite o código de quem te indicou (ex: ABC2345).", "err");
      }
      return;
    }
    if (refValidating && source === "manual") return;
    refValidating = true;
    if (buyRefApplyBtn && source === "manual") {
      buyRefApplyBtn.disabled = true;
      buyRefApplyBtn.textContent = "Validando...";
    }
    if (source === "manual") setBuyRefMessage("Conferindo o código...", "");

    fetch(API + "/referrals?q=" + encodeURIComponent(clean), { cache: "no-store" })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function (r) {
        if (r.ok && r.data && r.data.ok && r.data.referral_code) {
          var validCode = normalizeRef(r.data.referral_code) || clean;
          saveStoredRef(validCode);
          applyDiscountUi(validCode);
          setBuyRefMessage("Indicado por " + validCode + " — desconto aplicado! Pague R$ 22,99 no Pix e mande o comprovante + código no Discord.", "ok");
        } else {
          if (source === "manual") {
            setBuyRefMessage((r.data && r.data.message) ? String(r.data.message) : "Código não encontrado. Confere se digitou certinho e tenta de novo.", "err");
          } else {
            clearStoredRef();
            applyDiscountUi("");
            if (source === "url") {
              setBuyRefMessage("O código do link (" + clean + ") não foi encontrado. Se tiver outro código, digite acima.", "err");
            }
          }
        }
      })
      .catch(function () {
        if (source === "manual") {
          setBuyRefMessage("Sem conexão pra validar o código agora. Tenta de novo já já.", "err");
        } else if (clean) {
          // Offline fallback: mantém código pré-preenchido pra não perder indicação do link
          saveStoredRef(clean);
          applyDiscountUi(clean);
          setBuyRefMessage("Código " + clean + " preenchido pelo link! Mande este código no Discord junto com o comprovante.", "ok");
        }
      })
      .then(function () {
        refValidating = false;
        if (buyRefApplyBtn) {
          buyRefApplyBtn.disabled = false;
          buyRefApplyBtn.textContent = "Aplicar código";
        }
      });
  }

  if (buyRefForm) {
    buyRefForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      validateAndApplyRef(buyRefInput ? buyRefInput.value : "", "manual");
    });
  }

  if (buyRefClearBtn) {
    buyRefClearBtn.addEventListener("click", function () {
      clearStoredRef();
      applyDiscountUi("");
      if (buyRefInput) buyRefInput.value = "";
      setBuyRefMessage("Código removido. Preço voltou pra R$ 24,99.", "");
    });
  }

  if (buyRefCopyDiscordBtn) {
    buyRefCopyDiscordBtn.addEventListener("click", function () {
      if (!activeRefCode) return;
      var msg = "Oi! Paguei o Pix de R$ 22,99 do Magnata Optimizer. Código de indicação: " + activeRefCode;
      copyText(msg, buyRefCopyDiscordBtn, "Copiar mensagem com código pro Discord");
    });
  }

  function initRefFlow() {
    var fromUrl = normalizeRef(extractRefFromUrl());
    if (fromUrl) {
      saveStoredRef(fromUrl);
      if (buyRefInput) buyRefInput.value = fromUrl;
      validateAndApplyRef(fromUrl, "url");
      return;
    }
    var stored = loadStoredRef();
    if (stored) {
      if (buyRefInput) buyRefInput.value = stored;
      validateAndApplyRef(stored, "storage");
    }
  }

  initRefFlow();

  // ==================== 2) ÁREA DE AFILIADOS ====================
  var entryBox = document.getElementById("aff-entry");
  var authBox = document.getElementById("aff-auth");
  var dashBox = document.getElementById("aff-dash");
  if (!entryBox || !authBox || !dashBox) return;

  var openLoginBtn = document.getElementById("aff-open-login");
  var openSignupBtn = document.getElementById("aff-open-signup");
  var tabLogin = document.getElementById("aff-tab-login");
  var tabSignup = document.getElementById("aff-tab-signup");
  var loginForm = document.getElementById("aff-login-form");
  var signupForm = document.getElementById("aff-signup-form");
  var loginMsg = document.getElementById("aff-login-msg");
  var signupMsg = document.getElementById("aff-signup-msg");

  var nameEl = document.getElementById("aff-name");
  var linkEl = document.getElementById("aff-link");
  var copyLinkBtn = document.getElementById("aff-copy-link");
  var codeEl = document.getElementById("aff-code");
  var copyCodeBtn = document.getElementById("aff-copy-code");
  var countEl = document.getElementById("aff-count");
  var daysEl = document.getElementById("aff-days");
  var receivableEl = document.getElementById("aff-receivable");
  var daysNoteEl = document.getElementById("aff-days-note");
  var refreshBtn = document.getElementById("aff-refresh");
  var logoutBtn = document.getElementById("aff-logout");

  var payoutForm = document.getElementById("aff-payout-form");
  var payoutNoteInput = document.getElementById("aff-payout-note");
  var payoutBtn = document.getElementById("aff-payout-btn");
  var payoutMsg = document.getElementById("aff-payout-msg");
  var payoutList = document.getElementById("aff-payout-list");
  var copyDiscordBtn = document.getElementById("aff-copy-discord");
  var templatesWrap = document.getElementById("aff-templates-list");

  var currentProfile = null;

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (_) { return ""; }
  }
  function setToken(t) {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  function say(el, text, kind) {
    if (!el) return;
    el.textContent = text || "";
    el.classList.remove("is-err", "is-ok");
    if (kind === "err") el.classList.add("is-err");
    else if (kind === "ok") el.classList.add("is-ok");
  }

  function setAuthMode(mode) {
    var isSignup = mode === "signup";
    entryBox.hidden = true;
    dashBox.hidden = true;
    authBox.hidden = false;
    tabLogin.classList.toggle("is-active", !isSignup);
    tabSignup.classList.toggle("is-active", isSignup);
    tabLogin.setAttribute("aria-selected", isSignup ? "false" : "true");
    tabSignup.setAttribute("aria-selected", isSignup ? "true" : "false");
    loginForm.hidden = isSignup;
    signupForm.hidden = !isSignup;
    say(loginMsg, "", "");
    say(signupMsg, "", "");
  }

  function showEntry() {
    currentProfile = null;
    dashBox.hidden = true;
    authBox.hidden = true;
    entryBox.hidden = false;
  }

  function fmtDate(sec) {
    if (!sec) return "—";
    try { return new Date(sec * 1000).toLocaleDateString("pt-BR"); } catch (_) { return "—"; }
  }

  function buildPromoTemplates(code, link) {
    return [
      {
        title: "Curta e direta (WhatsApp / Discord)",
        text: "Quer deixar o MTA e o PC bem mais lisos? Testa o Magnata Optimizer! Entrando pelo meu link o desconto já entra sozinho e você paga só R$ 22,99 (código " + code + "): " + link
      },
      {
        title: "Foco em mais FPS e menos travada (MTA e PC todo)",
        text: "Pra quem tá cansado de queda de FPS e travada no MTA 1.6 (e em outros jogos também): o Magnata Optimizer otimiza o Windows inteiro de forma segura, sem mexer no jogo e sem risco de ban. Entra pelo meu link e fala o código " + code + " no Discord pra pegar com desconto: " + link
      },
      {
        title: "Foco no preço (R$ 24,99 → R$ 22,99 + 7 dias grátis)",
        text: "Otimizador de PC bom lá fora sai uns R$ 39, mas o Magnata Optimizer tá só R$ 24,99 — e quem entra pelo meu código " + code + " paga R$ 22,99! Depois você ainda pode indicar amigos e ganhar 7 dias grátis. Garante o seu aqui: " + link
      },
      {
        title: "Pra grupos de GTA RP / servidor / clã",
        text: "Salve rapaziada! Quem tá sofrendo com lag na cidade ou PC pesado no MTA:SA, dá uma olhada no Magnata Optimizer. Deixa o PC mais leve, vem com mira customizada, HUD leve e otimização completa. Quem comprar falando meu código " + code + " paga R$ 22,99: " + link
      }
    ];
  }

  function renderTemplates(profile) {
    if (!templatesWrap) return;
    templatesWrap.textContent = "";
    var items = buildPromoTemplates(profile.referral_code, profile.referral_link);
    items.forEach(function (item) {
      var card = document.createElement("div");
      card.className = "aff-tpl";

      var head = document.createElement("div");
      head.className = "aff-tpl__head";

      var h = document.createElement("strong");
      h.className = "aff-tpl__title";
      h.textContent = item.title;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--primary btn--sm";
      btn.textContent = "Copiar";
      btn.addEventListener("click", function () {
        copyText(item.text, btn, "Copiar");
      });

      head.appendChild(h);
      head.appendChild(btn);

      var body = document.createElement("p");
      body.className = "aff-tpl__text";
      body.textContent = item.text;

      card.appendChild(head);
      card.appendChild(body);
      templatesWrap.appendChild(card);
    });
  }

  function renderPayouts(list) {
    if (!payoutList) return;
    payoutList.textContent = "";
    if (!list || !list.length) {
      var empty = document.createElement("p");
      empty.className = "aff-muted";
      empty.textContent = "Você ainda não fez nenhum pedido de saque.";
      payoutList.appendChild(empty);
      return;
    }
    list.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "aff-payout-row";

      var left = document.createElement("div");
      var amt = document.createElement("strong");
      amt.textContent = "R$ " + String(p.amount);
      var dt = document.createElement("span");
      dt.className = "aff-muted";
      dt.textContent = " · " + fmtDate(p.created_at) + (p.note ? (" · " + p.note) : "");
      left.appendChild(amt);
      left.appendChild(dt);

      var pill = document.createElement("span");
      pill.className = "aff-pill " + (p.status === "pago" ? "aff-pill--ok" : "aff-pill--wait");
      pill.textContent = p.status === "pago" ? "Pago" : "Pendente";

      row.appendChild(left);
      row.appendChild(pill);
      payoutList.appendChild(row);
    });
  }

  var pixForm = document.getElementById("aff-pix-form");
  var pixTypeSel = document.getElementById("aff-pix-type");
  var pixKeyInput = document.getElementById("aff-pix-key");
  var pixMsg = document.getElementById("aff-pix-msg");
  var autoList = document.getElementById("aff-auto-list");

  var AUTO_STATUS = {
    pendente: ["Na fila, já já cai", "aff-pill--wait"],
    enviado: ["Na fila, já já cai", "aff-pill--wait"],
    enviando: ["Na fila, já já cai", "aff-pill--wait"],
    pago: ["Caiu no teu Pix", "aff-pill--ok"],
    falhou: ["Deu ruim, vamo tentar de novo", "aff-pill--bad"],
    bloqueado: ["Barrado (compra tua mesmo)", "aff-pill--block"],
    sem_chave: ["Falta tua chave Pix", "aff-pill--wait"]
  };

  function renderAutoPayouts(list) {
    if (!autoList) return;
    autoList.textContent = "";
    if (!list || !list.length) {
      var empty = document.createElement("p");
      empty.className = "aff-muted";
      empty.textContent = "Ainda não caiu nenhuma venda de 30 dias pelo teu código. Bora divulgar!";
      autoList.appendChild(empty);
      return;
    }
    list.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "aff-payout-row";
      var left = document.createElement("div");
      var amt = document.createElement("strong");
      amt.textContent = "R$ " + String(p.amount_brl || "5,00");
      var dt = document.createElement("span");
      dt.className = "aff-muted";
      dt.textContent = " · " + fmtDate(p.created_at);
      left.appendChild(amt);
      left.appendChild(dt);
      var info = AUTO_STATUS[p.status] || ["Na fila, já já cai", "aff-pill--wait"];
      var pill = document.createElement("span");
      pill.className = "aff-pill " + info[1];
      pill.textContent = info[0];
      row.appendChild(left);
      row.appendChild(pill);
      autoList.appendChild(row);
    });
  }

  function fillPixForm(profile) {
    if (!pixKeyInput) return;
    var t = profile.pix_key_type || "";
    if (t === "PIX_CODE") t = "ALEATORIA";
    if (t && pixTypeSel) pixTypeSel.value = t;
    if (document.activeElement !== pixKeyInput) pixKeyInput.value = profile.pix_key || "";
  }

  if (pixForm) {
    pixForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var type = pixTypeSel ? pixTypeSel.value : "";
      var key = (pixKeyInput.value || "").trim();
      if (!key) {
        pixMsg.textContent = "Coloca tua chave Pix aí, mano.";
        return;
      }
      pixMsg.textContent = "Salvando...";
      apiFetch("/affiliate/pix-key", { method: "POST", body: JSON.stringify({ type: type, key: key }) })
        .then(function (r) {
          if (r.status === 401) {
            pixMsg.textContent = "Tua sessão caiu. Entra de novo.";
            return;
          }
          if (!r.ok) {
            pixMsg.textContent = r.data.message || "Não rolou salvar a chave. Confere e tenta de novo.";
            return;
          }
          pixMsg.textContent = "Chave salva! Os R$ 5 de cada venda caem direto nela.";
          if (currentProfile) {
            currentProfile.pix_key = r.data.pix_key;
            currentProfile.pix_key_type = r.data.pix_key_type;
          }
          renderAutoPayouts(r.data.auto_payouts || []);
        })
        .catch(function () {
          pixMsg.textContent = "Sem conexão agora. Tenta de novo daqui a pouco.";
        });
    });
  }

  function renderDashboard(profile) {
    currentProfile = profile;
    entryBox.hidden = true;
    authBox.hidden = true;
    dashBox.hidden = false;

    nameEl.textContent = profile.name;
    linkEl.value = profile.referral_link;
    codeEl.textContent = profile.referral_code;
    countEl.textContent = String(profile.referrals_count || 0);
    daysEl.textContent = String(profile.days_earned || 0);
    receivableEl.textContent = "R$ " + String(profile.receivable_brl || 0);

    var notes = [];
    if (profile.has_linked_license) {
      notes.push("Sua key está vinculada: os 7 dias grátis entram nela automaticamente quando o Gusta confirma a indicação.");
    } else {
      notes.push("Você ainda não vinculou uma key: seus dias grátis ficam guardados aqui pra você resgatar no Discord quando pegar sua key.");
    }
    if (profile.paid_brl > 0) notes.push("Já recebido: R$ " + profile.paid_brl + ".");
    if (profile.pending_brl > 0) notes.push("Em pedido pendente: R$ " + profile.pending_brl + ".");
    daysNoteEl.textContent = notes.join(" ");

    if (payoutBtn) {
      var avail = Number(profile.available_brl || 0);
      payoutBtn.textContent = avail > 0 ? ("Pedir pra receber (R$ " + avail + ")") : "Pedir pra receber / Entrar em contato";
    }

    renderPayouts(profile.payout_requests || []);
    fillPixForm(profile);
    renderAutoPayouts(profile.auto_payouts || []);
    renderTemplates(profile);
  }

  function apiFetch(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    var tok = getToken();
    if (tok) headers["Authorization"] = "Bearer " + tok;
    return fetch(API + path, Object.assign({ cache: "no-store" }, opts, { headers: headers }))
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { status: res.status, ok: res.ok, data: data };
        });
      });
  }

  function loadMe(silent) {
    if (!getToken()) return Promise.resolve(false);
    return apiFetch("/affiliate/me", { method: "GET" })
      .then(function (r) {
        if (r.ok && r.data && r.data.affiliate) {
          renderDashboard(r.data.affiliate);
          return true;
        }
        if (r.status === 401) {
          setToken("");
          showEntry();
        }
        return false;
      })
      .catch(function () {
        if (!silent) say(payoutMsg, "Sem conexão com o servidor agora. Tenta de novo já já.", "err");
        return false;
      });
  }

  if (openLoginBtn) openLoginBtn.addEventListener("click", function () { setAuthMode("login"); });
  if (openSignupBtn) openSignupBtn.addEventListener("click", function () { setAuthMode("signup"); });
  if (tabLogin) tabLogin.addEventListener("click", function () { setAuthMode("login"); });
  if (tabSignup) tabSignup.addEventListener("click", function () { setAuthMode("signup"); });

  if (linkEl) { linkEl.addEventListener("focus", function () { linkEl.select(); }); }
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", function () {
      if (currentProfile) copyText(currentProfile.referral_link, copyLinkBtn, "Copiar link");
    });
  }
  if (copyCodeBtn) {
    copyCodeBtn.addEventListener("click", function () {
      if (currentProfile) copyText(currentProfile.referral_code, copyCodeBtn, "Copiar código");
    });
  }
  if (copyDiscordBtn) {
    copyDiscordBtn.addEventListener("click", function () {
      copyText("gustamalandrex", copyDiscordBtn, "Copiar gustamalandrex");
    });
  }
  if (linkEl) linkEl.addEventListener("focus", function () { linkEl.select(); });

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      refreshBtn.disabled = true;
      loadMe(false).then(function () { refreshBtn.disabled = false; });
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      var tok = getToken();
      setToken("");
      showEntry();
      if (tok) {
        fetch(API + "/affiliate/logout", {
          method: "POST",
          headers: { "Authorization": "Bearer " + tok }
        }).catch(function () {});
      }
    });
  }

  // Login submit
  var loginBusy = false;
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (loginBusy) return;
    var email = (document.getElementById("aff-login-email").value || "").trim();
    var password = document.getElementById("aff-login-pass").value || "";
    if (!email || !password) {
      say(loginMsg, "Preencha seu e-mail e sua senha.", "err");
      return;
    }
    loginBusy = true;
    say(loginMsg, "Entrando…", "");
    apiFetch("/affiliate/login", {
      method: "POST",
      body: JSON.stringify({ email: email, password: password })
    }).then(function (r) {
      if (r.ok && r.data && r.data.token && r.data.affiliate) {
        setToken(r.data.token);
        document.getElementById("aff-login-pass").value = "";
        say(loginMsg, "", "");
        renderDashboard(r.data.affiliate);
      } else {
        say(loginMsg, (r.data && r.data.message) ? String(r.data.message) : "Não foi possível entrar agora.", "err");
      }
    }).catch(function () {
      say(loginMsg, "Sem conexão com o servidor agora. Tenta de novo já já.", "err");
    }).then(function () { loginBusy = false; });
  });

  // Signup submit
  var signupBusy = false;
  signupForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (signupBusy) return;
    var name = (document.getElementById("aff-signup-name").value || "").trim();
    var email = (document.getElementById("aff-signup-email").value || "").trim();
    var password = document.getElementById("aff-signup-pass").value || "";
    var pixKey = (document.getElementById("aff-signup-pix").value || "").trim();

    if (name.length < 2) { say(signupMsg, "Digite seu nome ou apelido (mínimo 2 letras).", "err"); return; }
    if (!email) { say(signupMsg, "Digite um e-mail válido.", "err"); return; }
    if (password.length < 6) { say(signupMsg, "A senha precisa ter pelo menos 6 caracteres.", "err"); return; }

    signupBusy = true;
    say(signupMsg, "Criando sua conta…", "");
    apiFetch("/affiliate/signup", {
      method: "POST",
      body: JSON.stringify({
        name: name,
        email: email,
        password: password,
        pix_key: pixKey || undefined
      })
    }).then(function (r) {
      if (r.ok && r.data && r.data.token && r.data.affiliate) {
        setToken(r.data.token);
        document.getElementById("aff-signup-pass").value = "";
        say(signupMsg, "", "");
        renderDashboard(r.data.affiliate);
      } else {
        say(signupMsg, (r.data && r.data.message) ? String(r.data.message) : "Não foi possível criar a conta agora.", "err");
      }
    }).catch(function () {
      say(signupMsg, "Sem conexão com o servidor agora. Tenta de novo já já.", "err");
    }).then(function () { signupBusy = false; });
  });

  // Payout request submit
  var payoutBusy = false;
  payoutForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (payoutBusy) return;
    payoutBusy = true;
    payoutBtn.disabled = true;
    say(payoutMsg, "Registrando pedido…", "");
    var note = (payoutNoteInput && payoutNoteInput.value ? payoutNoteInput.value : "").trim();
    apiFetch("/affiliate/payout-request", {
      method: "POST",
      body: JSON.stringify({ note: note })
    }).then(function (r) {
      if (r.ok && r.data && r.data.affiliate) {
        if (payoutNoteInput) payoutNoteInput.value = "";
        renderDashboard(r.data.affiliate);
        say(payoutMsg, r.data.message || "Pedido registrado! Chama o gustamalandrex no Discord pra receber.", "ok");
      } else {
        say(payoutMsg, (r.data && r.data.message) ? String(r.data.message) : "Não foi possível enviar o pedido agora.", "err");
      }
    }).catch(function () {
      say(payoutMsg, "Sem conexão com o servidor agora. Tenta de novo já já.", "err");
    }).then(function () {
      payoutBusy = false;
      payoutBtn.disabled = false;
    });
  });

  // Auto-restaura sessão se já estiver logado
  if (getToken()) {
    loadMe(true);
  }
})();
