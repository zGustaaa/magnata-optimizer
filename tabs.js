/* Abas do site: cada item do menu mostra só a sua seção, sem rolar a página inteira.
   Sem JavaScript, todas as seções continuam aparecendo uma embaixo da outra. */
(function () {
  "use strict";

  var panels = Array.prototype.slice.call(document.querySelectorAll(".tab-panel"));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [role="tab"]'));
  if (!panels.length || !tabs.length) return;

  var ids = panels.map(function (p) { return p.id; });
  var HOME = "inicio";
  var current = null;

  // Qual aba um endereço (#...) abre. Sub-itens (ex.: #minhas-indicacoes) abrem a aba onde estão.
  function resolve(hash) {
    var id = "";
    var rawHash = (hash || "").replace(/^#/, "").split("?")[0];
    try { id = decodeURIComponent(rawHash); } catch (_) { id = rawHash; }
    if (!id || id === "topo" || id === "conteudo" || id === HOME) return { tab: HOME, target: null };
    if (ids.indexOf(id) !== -1) return { tab: id, target: null };
    var el = document.getElementById(id);
    if (el) {
      var panel = el.closest(".tab-panel");
      if (panel) return { tab: panel.id, target: el };
    }
    return { tab: HOME, target: null };
  }

  function revealAll(panel) {
    var hidden = panel.querySelectorAll(".reveal:not(.is-visible)");
    for (var i = 0; i < hidden.length; i++) hidden[i].classList.add("is-visible");
  }

  function show(tab, target, scroll) {
    if (ids.indexOf(tab) === -1) tab = HOME;
    var changed = tab !== current;
    current = tab;

    panels.forEach(function (p) {
      var on = p.id === tab;
      p.hidden = !on;
      p.classList.toggle("is-active", on);
    });
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      if (on && t.scrollIntoView) {
        // mantém a aba ativa visível quando a barra rola de lado (celular)
        var bar = t.parentNode;
        if (bar.scrollWidth > bar.clientWidth) {
          var left = t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2;
          bar.scrollTo ? bar.scrollTo({ left: left, behavior: "smooth" }) : (bar.scrollLeft = left);
        }
      }
    });

    var panel = document.getElementById(tab);
    if (panel) revealAll(panel);
    document.body.setAttribute("data-tab", tab);

    if (scroll !== false) {
      if (target) {
        target.scrollIntoView({ block: "start" });
      } else if (changed || window.scrollY > 0) {
        window.scrollTo(0, 0);
      }
    }
  }

  function go(hash, push) {
    var r = resolve(hash);
    if (push) {
      var h = hash && hash !== "#" ? hash : "#" + HOME;
      if (location.hash !== h) history.pushState(null, "", h);
    }
    show(r.tab, r.target, true);
  }

  document.documentElement.classList.add("tabs-ready");

  // Cliques em links internos (#...) trocam de aba em vez de rolar a página
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute("href");
    e.preventDefault();
    go(hash, true);
  });

  window.addEventListener("hashchange", function () {
    var r = resolve(location.hash);
    show(r.tab, r.target, true);
  });
  window.addEventListener("popstate", function () {
    var r = resolve(location.hash);
    show(r.tab, r.target, true);
  });

  // Teclado: setas andam entre as abas
  var list = document.querySelector(".tabs");
  list.addEventListener("keydown", function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i === -1) return;
    var n = null;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    tabs[n].focus();
    go(tabs[n].getAttribute("href"), true);
  });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  var first = resolve(location.hash);
  show(first.tab, first.target, true);
  // O navegador pula até a âncora (#comprar etc.) depois que a página termina de carregar;
  // garantimos que a aba abra com o conteúdo logo abaixo da barra de abas.
  if (!first.target) {
    var toTop = function () { window.scrollTo(0, 0); };
    window.addEventListener("load", function () { toTop(); setTimeout(toTop, 60); setTimeout(toTop, 300); });
    setTimeout(toTop, 0);
  }
})();
