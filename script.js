/* Magnata Optimizer — landing page (vanilla JS, opcional) */
(function () {
  "use strict";

  // Menu mobile
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("menu");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      btn.setAttribute("aria-label", open ? "Abrir menu" : "Fechar menu");
      nav.classList.toggle("is-open", !open);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-label", "Abrir menu");
        nav.classList.remove("is-open");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
      }
    });
  }

  // Borda da barra superior ao rolar
  var topbar = document.querySelector(".topbar");
  if (topbar) {
    var onScroll = function () { topbar.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Copiar usuário do Discord
  var status = document.getElementById("copy-status");
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function done(b, ok, text) {
    var label = b.querySelector("span");
    if (ok) {
      b.classList.add("is-copied");
      if (label) label.textContent = "Copiado!";
      if (status) status.textContent = "Usuário " + text + " copiado.";
      setTimeout(function () {
        b.classList.remove("is-copied");
        if (label) label.textContent = "Copiar";
      }, 1800);
    } else if (status) {
      status.textContent = "Não deu pra copiar. Selecione o nome e copie manualmente.";
    }
  }
  var buttons = document.querySelectorAll(".copy-btn[data-copy]");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function () {
      var b = this;
      var text = b.getAttribute("data-copy");
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { done(b, true, text); },
          function () { done(b, fallbackCopy(text), text); }
        );
      } else {
        done(b, fallbackCopy(text), text);
      }
    });
  }

  // Efeitos 3D (opcionais; desligados com "reduzir movimento")
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduceMotion && finePointer) {
    // Inclinação 3D dos cards de recursos
    var cards = document.querySelectorAll(".features .card");
    for (var c = 0; c < cards.length; c++) {
      (function (card) {
        var raf = 0, px = 0, py = 0;
        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          px = (e.clientX - r.left) / r.width;
          py = (e.clientY - r.top) / r.height;
          if (raf) return;
          raf = requestAnimationFrame(function () {
            raf = 0;
            card.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - py) * 12).toFixed(2) + "deg");
            card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
            card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
          });
        });
        card.addEventListener("pointerleave", function () {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      })(cards[c]);
    }

    // Parallax do mouse no mockup do hero
    var mock = document.querySelector(".mock");
    var scene = mock && mock.querySelector(".mock__scene");
    var hero = document.querySelector(".hero");
    if (scene && hero) {
      var mraf = 0, mx = 0, my = 0;
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        if (mraf) return;
        mraf = requestAnimationFrame(function () {
          mraf = 0;
          scene.style.setProperty("--mx", mx.toFixed(3));
          scene.style.setProperty("--my", my.toFixed(3));
        });
      });
      hero.addEventListener("pointerleave", function () {
        scene.style.setProperty("--mx", "0");
        scene.style.setProperty("--my", "0");
      });
    }
  }
})();
