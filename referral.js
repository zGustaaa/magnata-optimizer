(function () {
  "use strict";

  var API = "https://magnata-license.magnata-optimizer.workers.dev/referrals";
  var form = document.getElementById("ref-form");
  if (!form) return;

  var input = document.getElementById("ref-input");
  var btn = document.getElementById("ref-send");
  var msg = document.getElementById("ref-msg");
  var result = document.getElementById("ref-result");
  var codeEl = document.getElementById("ref-code");
  var countEl = document.getElementById("ref-count");
  var daysEl = document.getElementById("ref-days");
  var noteEl = document.getElementById("ref-note");
  var copyBtn = document.getElementById("ref-copy");
  var busy = false;

  function say(text, kind) {
    msg.textContent = text; // sempre textContent (sem XSS)
    msg.className = "depo-form__msg" + (kind ? " is-" + kind : "");
  }

  function show(data) {
    codeEl.textContent = String(data.referral_code || "—");
    var n = Number(data.referrals_count) || 0;
    var d = Number(data.days_earned) || 0;
    countEl.textContent = String(n);
    daysEl.textContent = String(d);
    if (data.lifetime) {
      noteEl.textContent = "Sua licença é vitalícia, então os dias de indicação ficam só registrados.";
    } else if (n === 0) {
      noteEl.textContent = "Você ainda não tem indicações. Manda seu código pra um amigo e ganha 7 dias quando ele comprar!";
    } else {
      noteEl.textContent = n === 1 ? "Valeu por indicar 1 amigo! 🙌" : "Valeu por indicar " + n + " amigos! 🙌";
    }
    result.hidden = false;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var q = input.value.trim();
    result.hidden = true;
    if (!q) { say("Digite sua key ou seu código de indicação.", "err"); input.focus(); return; }
    if (q.length > 128 || !/^[A-Za-z0-9\s-]+$/.test(q)) { say("Isso não parece uma key nem um código de indicação. Confere e tenta de novo.", "err"); return; }

    busy = true;
    btn.disabled = true;
    say("Buscando…", "");

    fetch(API + "?q=" + encodeURIComponent(q), { method: "GET", cache: "no-store" })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
      })
      .then(function (r) {
        if (r.status === 200 && r.data && r.data.ok) {
          show(r.data);
          say("", "");
          return;
        }
        say(r.data && r.data.message ? String(r.data.message) : "Não foi possível consultar agora. Tenta de novo mais tarde.", "err");
      })
      .catch(function () { say("Sem conexão com o servidor agora. Tenta de novo mais tarde.", "err"); })
      .then(function () { busy = false; btn.disabled = false; });
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var code = codeEl.textContent;
      if (!code || code === "—") return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () { copyBtn.textContent = "Copiado!"; setTimeout(function () { copyBtn.textContent = "Copiar código"; }, 1800); },
          function () { copyBtn.textContent = "Copiar código"; });
      }
    });
  }
})();
