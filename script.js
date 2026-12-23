(function () {
  "use strict";

  // Mobile menu toggle
  var menuBtn = document.querySelector(".menu-btn");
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

  // Copy Discord username buttons
  var copyStatus = document.getElementById("copy-status");
  var copyButtons = document.querySelectorAll(".copy-btn[data-copy]");
  for (var i = 0; i < copyButtons.length; i++) {
    (function (btn) {
      var timer = 0;
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy") || "";
        var label = btn.querySelector("span");
        var done = function () {
          btn.classList.add("is-copied");
          if (label) label.textContent = "Copiado!";
          if (copyStatus) copyStatus.textContent = "Usuário " + text + " copiado.";
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.classList.remove("is-copied");
            if (label) label.textContent = "Copiar";
          }, 2200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          document.body.removeChild(ta);
          done();
        }
      });
    })(copyButtons[i]);
  }

  // Scroll-reveal (GTA poster sections)
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add("is-visible");
          io.unobserve(entries[j].target);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    for (var k = 0; k < reveals.length; k++) io.observe(reveals[k]);
  } else {
    for (var m = 0; m < reveals.length; m++) reveals[m].classList.add("is-visible");
  }

  // 3D tilt on desktop pointer devices
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (!reduceMotion && finePointer) {
    var cards = document.querySelectorAll(".card");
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
            card.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
            card.style.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg");
          });
        });
        card.addEventListener("pointerleave", function () {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      })(cards[c]);
    }

    var scene = document.querySelector(".mock__scene");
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

  // Crosshair color swatch picker (#miras + hero mini-card)
  var mirasGrid = document.getElementById("miras-grid");
  var heroMiras = document.querySelector(".mock__miras");
  var swatches = document.querySelectorAll(".swatch[data-color]");
  for (var s = 0; s < swatches.length; s++) {
    (function (sw) {
      sw.addEventListener("click", function () {
        var col = sw.getAttribute("data-color") || "#8BFF3C";
        if (mirasGrid) mirasGrid.style.setProperty("--mira-color", col);
        if (heroMiras) heroMiras.style.setProperty("--mira-color", col);
        for (var u = 0; u < swatches.length; u++) {
          var active = swatches[u] === sw;
          swatches[u].classList.toggle("is-active", active);
          swatches[u].setAttribute("aria-pressed", active ? "true" : "false");
        }
      });
    })(swatches[s]);
  }
})();
