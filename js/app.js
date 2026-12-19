/* app.js — hash router, tabbar, topbar, global handlers, init */
(function () {
  const U = window.U, S = window.S, V = window.V;
  const App = (window.App = {});
  const pname = window.profileName || function (id) { return id; };

  const TABS = [
    { id: "learn", href: "#/learn", ico: "📘", label: "学习" },
    { id: "bank", href: "#/bank", ico: "📝", label: "题库" },
    { id: "wrong", href: "#/wrong", ico: "🔥", label: "错题本" },
    { id: "me", href: "#/me", ico: "👤", label: "我的" },
  ];

  V.notFound = function () {
    return {
      topbar: V.tb(true, "未找到", ""),
      html: '<div class="empty"><span class="ei">🤔</span>页面不存在或链接有误<br><a class="btn primary" href="#/learn" style="margin-top:1rem">返回学习首页</a></div>',
    };
  };

  function parseHash() {
    let h = location.hash || "#/learn";
    if (h.charAt(0) === "#") h = h.slice(1);
    if (!h) h = "/learn";
    const qi = h.indexOf("?");
    const path = qi >= 0 ? h.slice(0, qi) : h;
    const query = U.qs(qi >= 0 ? h.slice(qi + 1) : "");
    const parts = path.split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch (e) { return s; } });
    return { path: path, parts: parts, query: query };
  }
  function tabOf(parts) {
    const p = parts[0] || "learn";
    if (p === "learn" || p === "search") return "learn";
    if (p === "bank" || p === "build" || p === "paper") return "bank";
    if (p === "wrong") return "wrong";
    if (p === "me") return "me";
    return "learn";
  }

  function renderTabbar(active) {
    const wrongN = Object.keys(S.profile.wrong).filter((id) => S.qById[id]).length;
    let h = "";
    TABS.forEach((t) => {
      h += '<a class="tab' + (t.id === active ? " active" : "") + '" href="' + t.href + '">' +
        '<span class="ico">' + t.ico + "</span>" +
        (t.id === "wrong" && wrongN ? '<span class="badge">' + (wrongN > 99 ? "99+" : wrongN) + "</span>" : "") +
        "<span>" + t.label + "</span></a>";
    });
    U.el.tabbar.innerHTML = h;
  }

  App.curKey = null;
  App.scrollMem = {};
  App.curView = null;
  App.route = null;
  App.reloading = false;

  App.buildView = function (r) {
    if (!S.who()) return V.who();
    const p = r.parts;
    switch (p[0]) {
      case "learn":
        if (!p[1]) return V.learnHome();
        if (p[2]) return V.sectionPage(p[1], p[2], r.query);
        return V.chapterPage(p[1]);
      case "search": return V.searchPage(r.query);
      case "bank": return V.bank();
      case "build": return V.build(r.query);
      case "paper": return V.paper(r.query);
      case "wrong": return V.wrong(r.query);
      case "me": return V.me();
      default: return V.notFound();
    }
  };

  App.render = function (opts) {
    opts = opts || {};
    const r = parseHash();
    if (!r.parts.length) { location.replace("#/learn"); return; }
    const oldView = U.el.view;
    const bar = U.el.paperbar;
    const pathKey = r.path;
    const same = App.curKey === pathKey;

    // remember scroll of the route we are leaving / reloading
    if (App.curKey) {
      if (same) App.scrollMem[pathKey] = oldView.scrollTop;
      else App.scrollMem[App.curKey] = oldView.scrollTop;
    }

    if (App.curView && App.curView.unmount) {
      try { App.curView.unmount(); } catch (e) {}
    }

    let view;
    try {
      view = App.buildView(r);
    } catch (err) {
      console.error(err);
      view = {
        topbar: V.tb(false, "出错了", ""),
        html: '<div class="empty"><span class="ei">⚠️</span>页面渲染出错：' + U.esc(err && err.message ? err.message : String(err)) + '<br><a class="btn primary" href="#/learn" style="margin-top:1rem">返回学习首页</a></div>',
      };
    }

    const who = S.who();
    document.documentElement.dataset.who = who || "";

    // 每次渲染换一个全新的 #view 节点：旧视图绑定在其上的事件监听器随之丢弃，避免跨页面累积
    const viewEl = document.createElement("main");
    viewEl.id = "view";
    viewEl.tabIndex = -1;
    oldView.parentNode.replaceChild(viewEl, oldView);
    U.el.view = viewEl;

    // 顶栏右侧：当前身份标签（小猫蓝 / 兔子紫，两个界面一眼可分）
    const whoIcon = who === "A" ? "🐱" : who === "B" ? "🐰" : "";
    const whoPill = (who && view.hideTab !== true) ? '<a class="who-pill who-' + who.toLowerCase() + '" href="#/me" title="当前学习档案"><span class="who-pill-ico" aria-hidden="true">' + whoIcon + '</span><span class="who-pill-txt">' + U.esc(pname(who)) + "</span></a>" : "";
    U.el.topbar.innerHTML = (view.topbar || "") + whoPill;
    viewEl.innerHTML = view.html || "";
    U.el.topbar.classList.toggle("scrolled", false);
    if (App.bindViewScroll) App.bindViewScroll(viewEl);

    if (view.paperBar) {
      bar.innerHTML = view.paperBar;
      bar.classList.remove("hidden");
    } else {
      bar.innerHTML = "";
      bar.onclick = null;
      bar.classList.add("hidden");
    }
    document.body.classList.toggle("no-tabbar", !!view.paperBar || !!view.hideTab);

    // scroll
    if (opts.keepScroll === false) {
      App.scrollMem[pathKey] = 0;
      viewEl.scrollTop = 0;
    } else if (same) {
      viewEl.scrollTop = App.scrollMem[pathKey] || 0;
    } else {
      viewEl.scrollTop = 0;
    }

    renderTabbar(tabOf(r.parts));
    App.curView = view;
    App.curKey = pathKey;
    App.route = r;
    if (view.onMount) {
      try { view.onMount(viewEl); } catch (err) { console.error(err); }
    }
  };

  App.reload = function (opts) { App.render(opts || {}); };
  App.go = function (hash) {
    if (location.hash === hash) { App.render(); return; }
    location.hash = hash;
  };

  App.exitPaper = async function () {
    const p = S.paper;
    if (!p) { App.go("#/bank"); return; }
    if (p.mode === "exam" && !p.submitted) {
      const ok = await U.confirm("退出考试", "试卷进度会保留，可在「题库 → 继续上次试卷」继续作答。确定退出吗？", "退出");
      if (!ok) return;
    }
    App.go("#/bank");
  };

  /* ---------- 云端自动同步（同一份 Gist：A、B 两份档案一起对齐） ---------- */
  App.syncState = { lastAttempt: 0, running: false, pending: false, lastError: "" };
  App.autoSync = async function (opts) {
    opts = opts || {};
    const cfg = S.gistCfg();
    if (!opts.force && cfg.auto === false) return null;
    if (!(cfg.token || "").trim() || !(cfg.gistId || "").trim()) return null;
    const st = App.syncState;
    if (st.running) { st.pending = true; return null; }
    if (!opts.force && Date.now() - st.lastAttempt < 8000) return null;
    st.running = true; st.lastAttempt = Date.now();
    try {
      const r = await S.gistSync();
      st.lastError = "";
      const ownPulled = r.pulled.indexOf(S.profileId()) >= 0;
      if (ownPulled && !opts.silent) U.toast("已从云端同步最新进度");
      if (ownPulled) {
        const route = App.route && App.route.parts ? App.route.parts[0] : "";
        if (route !== "paper" && !U.isModalOpen()) App.reload({ keepScroll: true });
      }
      return r;
    } catch (err) {
      st.lastError = err && err.message ? err.message : "网络错误";
      if (!opts.silent) U.toast("云同步失败：" + st.lastError, 2600);
      return null;
    } finally {
      st.running = false;
      if (st.pending) { st.pending = false; setTimeout(() => App.autoSync({ silent: true }), 1500); }
    }
  };

  App.init = function () {
    U.initEls();
    S.loadSettings();
    S.applyUrlWho();
    S.profile = S.getProfile(S.who() || S.profileId());
    S.loadPaper();

    // paperbar (bottom action bar for paper view)
    U.el.paperbar = U.$("#paperbar");
    if (!U.el.paperbar) {
      const div = document.createElement("div");
      div.id = "paperbar";
      div.className = "paper-bar hidden";
      const app = U.$("#app");
      app.insertBefore(div, U.el.tabbar);
      U.el.paperbar = div;
    }

    window.addEventListener("hashchange", () => App.render());

    // topbar shadow on scroll（#view 每次渲染都会重建，所以在 render 里绑定）
    App.bindViewScroll = function (viewEl) {
      viewEl.addEventListener("scroll", () => {
        U.el.topbar.classList.toggle("scrolled", viewEl.scrollTop > 4);
      }, { passive: true });
    };

    // global clicks: data-nav / data-go
    document.addEventListener("click", (e) => {
      // 顶栏里的「目录」按钮在 #view 之外，由当前视图暴露的 onToc 处理
      const tocBtn = e.target.closest("[data-toc]");
      if (tocBtn) {
        if (App.curView && App.curView.onToc) App.curView.onToc();
        return;
      }
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        const kind = nav.dataset.nav;
        if (kind === "back") {
          if (history.length > 1) history.back(); else App.go("#/learn");
        } else if (kind === "exit-paper") {
          App.exitPaper();
        }
        return;
      }
      const go = e.target.closest("[data-go]");
      if (go) {
        let v = go.dataset.go;
        if (v.charAt(0) !== "#") v = "#" + v;
        App.go(v);
      }
    });

    if (!location.hash) location.replace("#/learn");
    App.render();

    // 云端自动同步：启动后拉一次；本地保存后防抖上传；切到后台 / 网络恢复时补一次
    S._afterSave = U.debounce(() => { App.autoSync({ silent: true }); }, 4000);
    setTimeout(() => { App.autoSync({ silent: true }); }, 1500);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") App.autoSync({ silent: true });
    });
    window.addEventListener("online", () => { App.autoSync({ silent: true }); });

    // service worker (only http/https；Gist 单文件版没有 sw.js，跳过)
    if (!window.JZ_SINGLE && "serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", App.init);
  else App.init();
})();
