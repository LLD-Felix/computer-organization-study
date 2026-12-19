/* util.js — DOM / modal / toast / storage helpers */
(function () {
  const U = (window.U = {});
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  U.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  };
  U.el = {};
  U.initEls = function () {
    U.el.topbar = U.$("#topbar");
    U.el.view = U.$("#view");
    U.el.tabbar = U.$("#tabbar");
    U.el.overlay = U.$("#overlay");
    U.el.toast = U.$("#toast");
  };

  /* ---------- toast ---------- */
  let toastTimer = null;
  U.toast = function (msg, ms) {
    const t = U.el.toast;
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms || 1800);
  };

  /* ---------- modal / bottom sheet ---------- */
  let modalState = null;
  U.modal = function (opts) {
    // opts: {title, html, foot, dialog, onClose, onMount, dismissible}
    U.closeModal(true);
    // 每次弹窗换一个新的 #overlay 节点，彻底清除上一次 modal 绑定的监听器
    const old = U.el.overlay;
    const ov = old.cloneNode(false);
    old.parentNode.replaceChild(ov, old);
    U.el.overlay = ov;
    const cls = "sheet" + (opts.dialog ? " dialog" : "");
    ov.innerHTML =
      '<div class="ov-mask" data-m="mask"></div>' +
      '<div class="' + cls + '" role="dialog" aria-modal="true">' +
      '<div class="sheet-head"><h3>' + U.esc(opts.title || "") + '</h3><button class="icon-btn" data-m="close" aria-label="关闭">✕</button></div>' +
      '<div class="sheet-body">' + (opts.html || "") + "</div>" +
      (opts.foot ? '<div class="sheet-foot">' + opts.foot + "</div>" : "") +
      "</div>";
    ov.classList.add("show");
    modalState = { opts: opts, ov: ov };
    ov.onclick = function (e) {
      const t = e.target.closest("[data-m]");
      if (!t) return;
      if (t.dataset.m === "close" || (t.dataset.m === "mask" && opts.dismissible !== false)) U.closeModal();
    };
    if (opts.onMount) opts.onMount(ov);
    return modalState;
  };
  U.closeModal = function (silent) {
    if (!modalState) return;
    const st = modalState;
    modalState = null;
    st.ov.classList.remove("show");
    st.ov.innerHTML = "";
    st.ov.onclick = null;
    if (!silent && st.opts.onClose) st.opts.onClose();
  };
  U.isModalOpen = () => !!modalState;
  U.modalEl = () => (modalState ? modalState.ov : null);

  /* ---------- confirm ---------- */
  U.confirm = function (title, msg, okText, danger) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (done) return; done = true; resolve(v); };
      U.modal({
        title: title,
        dialog: true,
        dismissible: true,
        html: '<p style="font-size:.94rem;line-height:1.7;margin:.2rem 0 .4rem">' + (msg || "") + "</p>",
        foot: '<button class="btn" data-c="no">取消</button><button class="btn ' + (danger ? "bad" : "primary") + '" data-c="ok">' + U.esc(okText || "确定") + "</button>",
        onMount(ov) {
          ov.addEventListener("click", (e) => {
            const b = e.target.closest("[data-c]");
            if (!b) return;
            finish(b.dataset.c === "ok");
            U.closeModal(true);
          });
        },
        onClose() { finish(false); },
      });
    });
  };

  /* ---------- files ---------- */
  U.download = function (filename, text) {
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 500);
  };
  U.pickFile = function (accept) {
    return new Promise((resolve, reject) => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = accept || ".json,application/json";
      inp.style.display = "none";
      document.body.appendChild(inp);
      inp.onchange = function () {
        const f = inp.files && inp.files[0];
        if (!f) { inp.remove(); reject(new Error("未选择文件")); return; }
        const fr = new FileReader();
        fr.onload = () => { inp.remove(); resolve({ name: f.name, text: String(fr.result || "") }); };
        fr.onerror = () => { inp.remove(); reject(new Error("读取文件失败")); };
        fr.readAsText(f, "utf-8");
      };
      inp.click();
    });
  };

  /* ---------- misc ---------- */
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  U.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.fmtClock = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (n) => (n < 10 ? "0" + n : "" + n);
    return (h > 0 ? h + ":" : "") + p(m) + ":" + p(s);
  };
  U.fmtDate = function (ts) {
    if (!ts) return "";
    const d = new Date(ts), p = (n) => (n < 10 ? "0" + n : "" + n);
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  };
  U.norm = function (s) {
    return String(s == null ? "" : s).replace(/\s+/g, "").replace(/[，。；、,.;]/g, "").toLowerCase();
  };
  U.debounce = function (fn, ms) {
    let t = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(ctx, args), ms || 200);
    };
  };
  U.qs = function (search) {
    const out = {};
    new URLSearchParams(search || "").forEach((v, k) => { out[k] = v; });
    return out;
  };
})();