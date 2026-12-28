(function () {
  "use strict";

  var API = "https://magnata-license.magnata-optimizer.workers.dev/reviews";
  var NAME_MAX = 40;
  var COMMENT_MAX = 300;

  var grid = document.getElementById("depo-grid");
  var form = document.getElementById("depo-form");
  if (!grid) return;

  var reviews = [];

  function chars(s) { return Array.from(s).length; }
  function cut(s, max) {
    var a = Array.from(s);
    return a.length > max ? a.slice(0, max).join("") : s;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text; // texto de cliente sempre via textContent (sem XSS)
    return e;
  }

  function starsText(n) {
    var s = "";
    for (var i = 1; i <= 5; i++) s += i <= n ? "★" : "☆";
    return s;
  }

  function fmtDate(sec) {
    if (!sec) return "";
    try { return new Date(sec * 1000).toLocaleDateString("pt-BR"); } catch (e) { return ""; }
  }

  function card(r) {
    var art = el("article", "depo-card reveal is-visible");
    var stars = Number(r.stars);
    if (stars >= 1 && stars <= 5) {
      var st = el("p", "depo-stars", starsText(stars));
      st.setAttribute("aria-label", stars + " de 5 estrelas");
      art.appendChild(st);
    }
    art.appendChild(el("blockquote", "depo-card__text", "“" + String(r.comment == null ? "" : r.comment) + "”"));
    art.appendChild(el("p", "depo-card__name", String(r.name == null ? "" : r.name)));
    if (r.name === "BOB MARLEY" && r.comment === "Melhorou" && !(stars >= 1)) {
      art.appendChild(el("p", "depo-card__meta", "No Discord, sobre o Painel"));
    } else {
      var d = fmtDate(r.created_at);
      if (d) art.appendChild(el("p", "depo-card__meta", d));
    }
    return art;
  }

  function render() {
    grid.textContent = "";
    if (!reviews.length) {
      grid.appendChild(el("p", "depo-empty", "Ainda não tem avaliação por aqui. Seja o primeiro a contar o que achou!"));
      return;
    }
    for (var i = 0; i < reviews.length; i++) grid.appendChild(card(reviews[i]));
  }

  function load() {
    return fetch(API, { method: "GET", cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error("http " + res.status); return res.json(); })
      .then(function (data) {
        if (data && Array.isArray(data.reviews)) {
          reviews = data.reviews;
          render();
        }
      })
      .catch(function () { /* mantém o depoimento base que já está na página */ });
  }

  load();

  if (!form) return;

  var nameInput = document.getElementById("depo-name");
  var commentInput = document.getElementById("depo-comment");
  var count = document.getElementById("depo-count");
  var msg = document.getElementById("depo-msg");
  var sendBtn = document.getElementById("depo-send");
  var hp = document.getElementById("depo-website");
  var starBtns = form.querySelectorAll(".depo-star");
  var chosen = 0;
  var sending = false;

  function paintStars(n) {
    for (var i = 0; i < starBtns.length; i++) {
      var v = Number(starBtns[i].getAttribute("data-star"));
      starBtns[i].classList.toggle("is-on", v <= n);
      starBtns[i].setAttribute("aria-checked", v === chosen ? "true" : "false");
    }
  }

  for (var s = 0; s < starBtns.length; s++) {
    (function (btn) {
      btn.addEventListener("click", function () {
        chosen = Number(btn.getAttribute("data-star"));
        paintStars(chosen);
      });
      btn.addEventListener("mouseenter", function () { paintStars(Number(btn.getAttribute("data-star"))); });
      btn.addEventListener("focus", function () { paintStars(Number(btn.getAttribute("data-star"))); });
    })(starBtns[s]);
  }
  var starBox = document.getElementById("depo-stars");
  if (starBox) {
    starBox.addEventListener("mouseleave", function () { paintStars(chosen); });
    starBox.addEventListener("focusout", function () { paintStars(chosen); });
    starBox.addEventListener("keydown", function (e) {
      var next = chosen;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(5, chosen + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(1, chosen - 1);
      else return;
      e.preventDefault();
      chosen = next;
      paintStars(chosen);
      if (starBtns[chosen - 1]) starBtns[chosen - 1].focus();
    });
  }

  function updateCount() {
    if (count) count.textContent = String(chars(commentInput.value));
  }
  commentInput.addEventListener("input", updateCount);
  updateCount();

  function say(text, kind) {
    msg.textContent = text;
    msg.className = "depo-form__msg" + (kind ? " is-" + kind : "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;

    var name = cut(nameInput.value.trim(), NAME_MAX);
    var comment = cut(commentInput.value.trim(), COMMENT_MAX);

    if (!name) { say("Escreva seu nome.", "err"); nameInput.focus(); return; }
    if (!(chosen >= 1 && chosen <= 5)) { say("Escolha de 1 a 5 estrelas.", "err"); return; }
    if (!comment) { say("Escreva um comentário.", "err"); commentInput.focus(); return; }
    if (hp && hp.value) { say("Não foi possível enviar agora. Tenta de novo mais tarde.", "err"); return; }

    sending = true;
    sendBtn.disabled = true;
    say("Enviando…", "");

    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name, stars: chosen, comment: comment })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { status: res.status, data: data };
        });
      })
      .then(function (r) {
        if (r.status === 201 && r.data && r.data.review) {
          reviews = [r.data.review].concat(reviews.filter(function (x) { return x.id !== r.data.review.id; }));
          render();
          form.reset();
          chosen = 0;
          paintStars(0);
          updateCount();
          say("Valeu! Sua avaliação já está aparecendo aqui. 🙌", "ok");
          load();
          return;
        }
        if (r.status === 429) {
          say(r.data && r.data.message ? r.data.message : "Você já enviou uma avaliação há pouco, tenta de novo mais tarde.", "err");
          return;
        }
        if (r.status === 400 || r.status === 413) {
          say(r.data && r.data.message ? r.data.message : "Confere os campos e tenta de novo.", "err");
          return;
        }
        say("Não foi possível enviar agora. Tenta de novo mais tarde.", "err");
      })
      .catch(function () {
        say("Sem conexão com o servidor agora. Tenta de novo mais tarde.", "err");
      })
      .then(function () {
        sending = false;
        sendBtn.disabled = false;
      });
  });
})();
