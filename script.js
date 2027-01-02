/* Interações leves do Magnata Optimizer: menu mobile, copiar Discord e prévia de cores/chroma da mira */
(function () {
  "use strict";

  // 1) Menu mobile
  var menuBtn = document.getElementById("menu-btn");
  var nav = document.getElementById("menu");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target && e.target.tagName === "A") {
        nav.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 2) Botões de copiar usuário do Discord
  var copyStatus = document.getElementById("copy-status");
  var copyBtns = document.querySelectorAll(".copy-btn[data-copy]");
  for (var i = 0; i < copyBtns.length; i++) {
    (function (btn) {
      var idle = btn.textContent;
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-copy") || "";
        function ok() {
          btn.textContent = "Copiado!";
          btn.classList.add("is-copied");
          if (copyStatus) copyStatus.textContent = "Usuário " + val + " copiado.";
          setTimeout(function () {
            btn.textContent = idle;
            btn.classList.remove("is-copied");
          }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(ok, function () { fallbackCopy(val, ok); });
        } else {
          fallbackCopy(val, ok);
        }
      });
    })(copyBtns[i]);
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

  // 3) Prévia das miras: seletor de cor + modo Chroma
  var mirasGrid = document.getElementById("miras-grid");
  var chromaBtn = document.getElementById("mira-chroma-toggle");
  var swatches = document.querySelectorAll(".swatch[data-color]");

  for (var s = 0; s < swatches.length; s++) {
    (function (sw) {
      sw.addEventListener("click", function () {
        var col = sw.getAttribute("data-color") || "#8BFF3C";
        if (mirasGrid) {
          mirasGrid.classList.remove("is-chroma");
          mirasGrid.style.setProperty("--mira-color", col);
        }
        if (chromaBtn) chromaBtn.setAttribute("aria-pressed", "false");
        for (var u = 0; u < swatches.length; u++) {
          var active = swatches[u] === sw;
          swatches[u].classList.toggle("is-active", active);
          swatches[u].setAttribute("aria-pressed", active ? "true" : "false");
        }
      });
    })(swatches[s]);
  }

  if (chromaBtn && mirasGrid) {
    chromaBtn.addEventListener("click", function () {
      var on = mirasGrid.classList.toggle("is-chroma");
      chromaBtn.setAttribute("aria-pressed", on ? "true" : "false");
      chromaBtn.textContent = on ? "🌈 Chroma ligado!" : "🌈 Testar Chroma";
    });
  }
})();
