(function () {
  var btn = document.getElementById("pix-copy");
  var input = document.getElementById("pix-code");
  var msg = document.getElementById("pix-msg");
  if (!btn || !input) return;
  var timer = 0;
  function ok() {
    btn.textContent = "Copiado!";
    btn.classList.add("is-copied");
    if (msg) msg.textContent = "Código Pix copiado! Cole no app do seu banco pra pagar.";
    clearTimeout(timer);
    timer = setTimeout(function () {
      btn.textContent = "Copiar código Pix";
      btn.classList.remove("is-copied");
    }, 2600);
  }
  function fallback() {
    input.focus();
    input.select();
    input.setSelectionRange(0, input.value.length);
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (_) {}
    if (copied) ok();
    else if (msg) msg.textContent = "Não deu pra copiar sozinho. O código já está selecionado: copie e cole no app do banco.";
  }
  btn.addEventListener("click", function () {
    var text = input.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else {
      fallback();
    }
  });
  input.addEventListener("focus", function () { input.select(); });
})();
