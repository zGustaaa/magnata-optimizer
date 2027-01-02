/* Interações e roteador de abas do Magnata Optimizer:
   - Cada item do menu abre só sua aba (sem rolar a página inteira)
   - Deep links (#perfis, #comprar, #depoimentos, #faq, #pix, #afiliado, etc.) + voltar/avançar do navegador
   - Preserva ?ref=CODE na URL ao trocar de aba
   - Botões de copiar Discord e prévia de cores/chroma da mira */
(function () {
  "use strict";

  // 1) Roteador de abas
  var panels = Array.prototype.slice.call(document.querySelectorAll(".tab-panel"));
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][data-tab]'));
  var HOME = "inicio";
  var currentTab = null;

  if (panels.length && tabLinks.length) {
    var panelIds = panels.map(function (p) { return p.id; });

    function resolveHash(raw) {
      var clean = (raw || "").replace(/^#/, "").split("?")[0];
      try { clean = decodeURIComponent(clean); } catch (_) {}
      if (!clean || clean === "topo" || clean === "conteudo" || clean === HOME) {
        return { tab: HOME, target: null };
      }
      if (panelIds.indexOf(clean) !== -1) {
        return { tab: clean, target: null };
      }
      var el = document.getElementById(clean);
      if (el) {
        var parentPanel = el.closest(".tab-panel");
        if (parentPanel) return { tab: parentPanel.id, target: el };
      }
      return { tab: HOME, target: null };
    }

    function activateTab(tabId, targetEl, pushUrl) {
      if (panelIds.indexOf(tabId) === -1) tabId = HOME;
      var changed = tabId !== currentTab;
      currentTab = tabId;

      panels.forEach(function (p) {
        var on = p.id === tabId;
        p.hidden = !on;
        p.classList.toggle("is-active", on);
        if (on && changed) {
          // Reinicia a animação curta de entrada da aba
          p.classList.remove("is-entering");
          void p.offsetWidth;
          p.classList.add("is-entering");
        }
      });

      tabLinks.forEach(function (t) {
        var on = t.getAttribute("data-tab") === tabId;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
        if (on && t.parentNode && t.parentNode.scrollWidth > t.parentNode.clientWidth) {
          var bar = t.parentNode;
          var left = t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2;
          if (bar.scrollTo) bar.scrollTo({ left: left, behavior: "smooth" });
          else bar.scrollLeft = left;
        }
      });

      document.body.setAttribute("data-tab", tabId);

      if (pushUrl) {
        var nextHash = "#" + (targetEl && targetEl.id ? targetEl.id : tabId);
        if (window.location.hash !== nextHash) {
          var nextUrl = window.location.pathname + window.location.search + nextHash;
          try { history.pushState({ tab: tabId }, "", nextUrl); } catch (_) { window.location.hash = nextHash; }
        }
      }

      if (targetEl && targetEl.scrollIntoView) {
        try { targetEl.scrollIntoView({ block: "nearest" }); } catch (_) {}
      } else if (changed && window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
    }

    // Cliques em qualquer link interno (#...)
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      e.preventDefault();
      var r = resolveHash(href);
      activateTab(r.tab, r.target, true);
    });

    // Teclado (setas esquerda/direita/Home/End na barra de abas)
    var navBar = document.getElementById("menu");
    if (navBar) {
      var navTabs = Array.prototype.slice.call(navBar.querySelectorAll('[role="tab"][data-tab]'));
      navBar.addEventListener("keydown", function (e) {
        var idx = navTabs.indexOf(document.activeElement);
        if (idx === -1) return;
        var next = -1;
        if (e.key === "ArrowRight") next = (idx + 1) % navTabs.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + navTabs.length) % navTabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = navTabs.length - 1;
        if (next !== -1) {
          e.preventDefault();
          var targetTab = navTabs[next];
          targetTab.focus();
          activateTab(targetTab.getAttribute("data-tab"), null, true);
        }
      });
    }

    // Voltar / avançar do navegador e mudança manual de hash
    function syncFromLocation() {
      var r = resolveHash(window.location.hash);
      activateTab(r.tab, r.target, false);
    }
    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener("hashchange", syncFromLocation);

    // Estado inicial
    syncFromLocation();
  }

  // 2) Accordion suave no FAQ (mantém no máximo 2 abertos ou 1 por vez pra caber na tela)
  var faqItems = document.querySelectorAll("#faq .faq-item");
  for (var f = 0; f < faqItems.length; f++) {
    (function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        for (var j = 0; j < faqItems.length; j++) {
          if (faqItems[j] !== item && faqItems[j].open) {
            faqItems[j].open = false;
          }
        }
      });
    })(faqItems[f]);
  }

  // 3) Botões de copiar usuário do Discord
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

  // 4) Prévia das miras: seletor de cor + modo Chroma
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
        if (chromaBtn) {
          chromaBtn.setAttribute("aria-pressed", "false");
          chromaBtn.textContent = "🌈 Testar Chroma";
        }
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
