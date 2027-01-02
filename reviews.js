(function () {
  "use strict";

  var API_ORIGIN = "https://magnata-license.magnata-optimizer.workers.dev";
  var API = API_ORIGIN + "/reviews";
  var NAME_MAX = 40;
  var COMMENT_MAX = 300;
  var MAX_IMG_DIM = 1280;
  var TARGET_IMG_BYTES = 300 * 1024;
  var MAX_IMG_BYTES = 950 * 1024;

  var grid = document.getElementById("depo-grid");
  var form = document.getElementById("depo-form");
  if (!grid) return;

  var lightbox = document.getElementById("depo-lightbox");
  var lightboxImg = document.getElementById("depo-lightbox-img");
  var lightboxCap = document.getElementById("depo-lightbox-cap");
  var lightboxClose = document.getElementById("depo-lightbox-close");

  var reviews = [];

  function chars(s) { return Array.from(s).length; }
  function cut(s, max) {
    var a = Array.from(s);
    return a.length > max ? a.slice(0, max).join("") : s;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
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

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || "Print enviado na avaliação";
    if (lightboxCap) lightboxCap.textContent = caption || "";
    lightbox.hidden = false;
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (lightboxImg) lightboxImg.src = "";
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  function resolveImgUrl(u) {
    if (!u) return "";
    return u.indexOf("http") === 0 ? u : (API_ORIGIN + u);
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
    if (r.image_url) {
      var fullUrl = resolveImgUrl(r.image_url);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "depo-card__thumb-btn";
      btn.setAttribute("aria-label", "Abrir print enviado por " + String(r.name || "cliente"));
      var img = document.createElement("img");
      img.className = "depo-card__thumb";
      img.src = fullUrl;
      img.loading = "lazy";
      img.alt = "Print enviado por " + String(r.name || "cliente");
      btn.appendChild(img);
      btn.addEventListener("click", function () {
        openLightbox(fullUrl, "Print enviado por " + String(r.name || "cliente"));
      });
      art.appendChild(btn);
    }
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
      .catch(function () {});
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

  var fileInput = document.getElementById("depo-image");
  var previewWrap = document.getElementById("depo-image-preview-wrap");
  var previewImg = document.getElementById("depo-image-preview");
  var clearImgBtn = document.getElementById("depo-image-clear");

  var chosen = 0;
  var sending = false;
  var pendingImageDataUrl = null;

  function dataUrlBytes(du) {
    var idx = du.indexOf(",");
    return idx >= 0 ? Math.floor((du.length - idx - 1) * 3 / 4) : 0;
  }

  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
        reject(new Error("Só aceitamos print em JPG, PNG ou WebP."));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (w > MAX_IMG_DIM || h > MAX_IMG_DIM) {
          if (w >= h) { h = Math.round((h * MAX_IMG_DIM) / w); w = MAX_IMG_DIM; }
          else { w = Math.round((w * MAX_IMG_DIM) / h); h = MAX_IMG_DIM; }
        }
        var c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        var mime = "image/webp";
        var q = 0.82;
        var out = c.toDataURL(mime, q);
        if (out.indexOf("data:image/webp") !== 0) {
          mime = "image/jpeg";
          out = c.toDataURL(mime, q);
        }
        while (dataUrlBytes(out) > TARGET_IMG_BYTES && q > 0.35) {
          q -= 0.12;
          out = c.toDataURL(mime, q);
        }
        if (dataUrlBytes(out) > MAX_IMG_BYTES) {
          reject(new Error("Esse print ficou grande demais (> 1 MB). Tenta cortar ou mandar outro."));
          return;
        }
        resolve(out);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Não deu pra ler essa imagem. Tenta outro print."));
      };
      img.src = url;
    });
  }

  function clearSelectedImage() {
    pendingImageDataUrl = null;
    if (fileInput) fileInput.value = "";
    if (previewImg) previewImg.src = "";
    if (previewWrap) previewWrap.hidden = true;
  }

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) { clearSelectedImage(); return; }
      say("Preparando teu print...", "");
      compressImageFile(f)
        .then(function (dataUrl) {
          pendingImageDataUrl = dataUrl;
          if (previewImg) previewImg.src = dataUrl;
          if (previewWrap) previewWrap.hidden = false;
          say("Print pronto! Ele aparece no site assim que o dono aprovar.", "ok");
        })
        .catch(function (err) {
          clearSelectedImage();
          say(err && err.message ? err.message : "Erro ao preparar o print.", "err");
        });
    });
  }
  if (clearImgBtn) clearImgBtn.addEventListener("click", clearSelectedImage);

  function paintStars(n) {
    for (var i = 0; i < starBtns.length; i++) {
      var v = Number(starBtns[i].getAttribute("data-star"));
      starBtns[i].classList.toggle("is-on", v <= n);
      starBtns[i].setAttribute("aria-checked", v === chosen ? "true" : "false");
    }
  }

  for (var s = 0; s < starBtns.length; s++) {
    (function (btn) {
      btn.addEventListener("click", function () { chosen = Number(btn.getAttribute("data-star")); paintStars(chosen); });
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
    msg.className = "form-msg" + (kind ? " is-" + kind : "");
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

    var payload = { name: name, stars: chosen, comment: comment };
    if (pendingImageDataUrl) payload.image = pendingImageDataUrl;

    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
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
          clearSelectedImage();
          chosen = 0;
          paintStars(0);
          updateCount();
          say(
            r.data.image_pending
              ? "Valeu! Tua avaliação já tá no ar e teu print foi pra aprovação do dono. 🙌"
              : "Valeu! Sua avaliação já está aparecendo aqui. 🙌",
            "ok"
          );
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
