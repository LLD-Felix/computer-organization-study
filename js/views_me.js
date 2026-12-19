/* views_me.js — 身份选择页 / 我的：我的档案（界面锁定） / 备份导入 / 云端同步（同一 Gist 双档案） / 修改记录 / 设置 */
(function () {
  const U = window.U, S = window.S, V = (window.V = window.V || {});
  const pname = window.profileName || function (id) { return id; };

  function profStat(id) {
    const p = S.getProfile(id);
    let done = 0, correct = 0;
    Object.keys(p.answered).forEach((k) => {
      if (S.qById[k]) { done++; if (p.answered[k].c) correct++; }
    });
    const read = Object.keys(p.read).filter((k) => S.cardById[k]).length;
    const wrong = Object.keys(p.wrong).filter((k) => S.qById[k]).length;
    return { done: done, rate: done ? Math.round((correct / done) * 100) : 0, read: read, wrong: wrong };
  }

  /* ================= 身份选择页（首次进入 / 更换使用者） ================= */
  V.who = function () {
    const a = profStat("A"), b = profStat("B");
    const cfg = S.gistCfg();
    const cloud = !!((cfg.token || "").trim() && (cfg.gistId || "").trim());
    function card(id, s) {
      const sub = (s.done || s.read) ? ("已学 " + s.read + " 张卡片 · 已答 " + s.done + " 题") : "还没有学习记录，从头开始";
      const petIcon = id === "A" ? "🐱" : "🐰";
      return '<button class="who-card who-' + id.toLowerCase() + '" data-who="' + id + '">' +
        '<span class="who-tag" aria-hidden="true">' + petIcon + "</span>" +
        "<b>" + U.esc(pname(id)) + "</b>" +
        '<span class="who-desc">' + sub + "</span>" +
        '<em>进入' + U.esc(pname(id)) + "的专属界面 →</em></button>";
    }
    const html = '<div class="who-page">' +
      '<div class="who-logo" aria-hidden="true"><span>🐱</span><i>🐾</i><span>🐰</span></div>' +
      "<h1>计算机组成原理 · 学习站</h1>" +
      '<p class="who-sub">请选择你的专属档案<br><span class="tiny">选定后本设备只显示这个档案的界面和记录；要换人用，到「我的」最下方点「更换使用者」</span></p>' +
      '<div class="who-cards">' + card("A", a) + card("B", b) + "</div>" +
      '<p class="tiny muted who-foot">' + (cloud
        ? "两份档案共用同一份云端 Gist：进入后会自动把你的档案与云端对齐；小猫、兔子各存一份、互不覆盖。"
        : "两人的进度、错题、收藏、修改分别独立保存在“小猫”和“兔子”档案；到「我的 → 云端同步」填一次 GitHub Token，即可两人共用一份 Gist 云同步。") +
      "</p></div>";
    return {
      topbar: "",
      hideTab: true,
      html: html,
      onMount(el) {
        el.addEventListener("click", (e) => {
          const b = e.target.closest("[data-who]");
          if (!b) return;
          const id = b.dataset.who === "B" ? "B" : "A";
          S.setWho(id);
          U.toast("已进入" + pname(id) + "的专属界面");
          if (location.hash && location.hash !== "#/learn") location.hash = "#/learn";
          else App.reload({ keepScroll: false });
          setTimeout(() => { App.autoSync({ silent: true }); }, 600);
        });
      },
    };
  };

  /* ================= 我的 ================= */
  V.me = function () {
    const pid = S.who() || S.profileId();
    const st = S.overallStats();
    const cfg = S.gistCfg();
    const p = S.profile;
    const fs = S.settings.fs || 16;
    const ovK = Object.keys(p.overrides.kp), ovQ = Object.keys(p.overrides.q);
    const info = cfg.info || {};

    let html = "";

    /* 我的档案（本设备已锁定的身份） */
    html += '<div class="section-title"><span>我的档案</span></div>' +
      '<div class="card me-profile who-' + pid.toLowerCase() + '">' +
      '<div class="me-who-head"><span class="who-tag" aria-hidden="true">' + (pid === "A" ? "🐱" : "🐰") + '</span><div><div class="me-who-title">' + U.esc(pname(pid)) + " · 专属界面</div>" +
      '<div class="tiny muted">本设备锁定为' + U.esc(pname(pid)) + "，只显示你的进度与记录</div></div></div>" +
      '<div class="stat-grid" style="margin:.6rem 0 .2rem">' +
      "<div><b>" + st.read + "/" + st.cards + "</b><span>已学卡片</span></div>" +
      "<div><b>" + st.done + "/" + st.total + "</b><span>已练题目</span></div>" +
      "<div><b>" + st.rate + "%</b><span>答题正确率</span></div>" +
      "<div><b>" + st.wrong + "</b><span>错题数</span></div>" +
      "</div>" +
      '<div class="cc-prog"><div class="progress"><i style="width:' + (st.cards ? Math.round((st.read / st.cards) * 100) : 0) + '%"></i></div>' +
      '<span class="tiny muted">知识点进度 · 收藏 ' + st.fav + " 题</span></div></div>";

    /* 本地备份与导入 */
    html += '<div class="section-title"><span>本地备份与导入（当前档案：' + U.esc(pname(pid)) + "）</span></div>" +
      '<div class="card me-list">' +
      '<div class="me-row"><div><div class="l">导出档案备份</div><div class="d">下载 JSON 文件（' + U.esc(pname(pid)) + " 档案的全部记录与修改）</div></div><button class=\"btn small primary\" data-data=\"export\">导出</button></div>" +
      '<div class="me-row"><div><div class="l">导入档案备份</div><div class="d">选择之前导出的 JSON 文件，覆盖当前档案 ' + U.esc(pname(pid)) + "</div></div><button class=\"btn small\" data-data=\"import\">导入</button></div>" +
      '<div class="me-row"><div><div class="l" style="color:var(--bad)">清空当前档案</div><div class="d">只清空' + U.esc(pname(pid)) + "档案，另一个档案不受影响</div></div><button class=\"btn small ghost\" data-data=\"clear\" style=\"color:var(--bad)\">清空</button></div>" +
      "</div>";

    /* 云端同步（两人共用一份 Gist，两份档案一起同步） */
    const status = cfg.lastSync
      ? "上次同步：" + U.fmtDate(cfg.lastSync) + " · 云端小猫：" + (info.A ? U.fmtDate(info.A) : "—") + " / 兔子：" + (info.B ? U.fmtDate(info.B) : "—")
      : "尚未同步 · 云端将分别保存小猫和兔子的进度";
    html += '<div class="section-title"><span>云端同步（两人共用一份 Gist）</span></div>' +
      '<div class="card me-list">' +
      '<div class="me-row"><div><div class="l">自动同步</div><div class="d">学习 / 做题时自动上传，打开网站或切回时自动拉取</div></div>' +
      '<button class="switch' + (cfg.auto ? " on" : "") + '" data-gist="auto" role="switch" aria-checked="' + (cfg.auto ? "true" : "false") + '" aria-label="自动同步"><i></i></button></div>' +
      '<div class="btn-row" style="margin-top:.65rem"><button class="btn primary block" data-gist="sync">🔄 立即同步两份档案</button></div>' +
      '<div class="btn-row" style="margin-top:.5rem"><button class="btn small" data-gist="push">⬆️ 只上传我的档案</button><button class="btn small" data-gist="pull">⬇️ 只用云端覆盖我</button></div>' +
      '<div class="gist-status" id="gist-status">' + U.esc(status) + "</div>" +
      '<details class="gist-set"' + (cfg.token ? "" : " open") + '><summary>同步设置（GitHub Token / Gist ID）</summary>' +
      '<label class="field"><span>GitHub Token（只保存在本机；需要 gist 权限）</span><input type="password" id="gist-token" value="' + U.esc(cfg.token || "") + '" placeholder="ghp_… 或 github_pat_…" autocomplete="off"></label>' +
      '<label class="field"><span>Gist ID（已内置时可不用改；首次同步会自动创建）</span><input type="text" id="gist-id" value="' + U.esc(cfg.gistId || "") + '" placeholder="例如 3f2a1b…"></label>' +
      '<div class="btn-row"><button class="btn small primary" data-gist="saveset">保存设置</button></div>' +
      '<p class="tiny muted" style="margin-top:.45rem">用法：到 GitHub → Settings → Developer settings → Personal access tokens 创建一个带 <code>gist</code> 权限的 Token，两个人填同一个 Token 即可共用这份 Gist。同一份 Gist 里固定保存两份独立记录；点「立即同步」时分别比较修改时间——云端较新的拉到本机、本机较新的传到云端，小猫和兔子互不覆盖。</p></details>' +
      "</div>";

    /* 修改记录 */
    html += '<div class="section-title"><span>我的修改记录（' + (ovK.length + ovQ.length) + "）</span></div><div class=\"card me-list\">";
    if (!ovK.length && !ovQ.length) {
      html += '<div class="small muted">暂无修改。在知识点页或做题页点击「修改」即可直接编辑文本，改动只保存在当前档案，可随时还原原文。</div>';
    }
    ovK.forEach((id) => {
      const m = S.card(id);
      if (!m) return;
      html += '<div class="ov-item"><span class="chip blue">知识点</span><span class="grow">' + U.esc((m.num ? m.num + " " : "") + m.title) + '</span><button class="text-btn small" data-revert-card="' + id + '">还原</button></div>';
    });
    ovQ.forEach((id) => {
      const q = S.qById[id];
      if (!q) return;
      html += '<div class="ov-item"><span class="chip warn">题目</span><span class="grow">' + U.esc(q.src + " #" + q.num) + '</span><button class="text-btn small" data-revert-q="' + id + '">还原</button></div>';
    });
    html += "</div>";

    /* 设置 */
    html += '<div class="section-title"><span>外观设置</span></div>' +
      '<div class="card me-list">' +
      '<div class="me-row"><div class="l">主题</div><div class="seg" style="width:auto">' +
      '<button data-set-theme="light"' + (S.settings.theme === "light" ? ' class="on"' : "") + ">浅色</button>" +
      '<button data-set-theme="dark"' + (S.settings.theme === "dark" ? ' class="on"' : "") + ">深色</button>" +
      '<button data-set-theme="auto"' + (S.settings.theme === "auto" ? ' class="on"' : "") + ">跟随系统</button></div></div>" +
      '<div class="me-row"><div><div class="l">字号</div><div class="d">当前 ' + fs + "px · 适合手机/平板阅读</div></div><div class=\"font-btns\">" +
      [[14, "小"], [16, "标准"], [18, "大"], [20, "特大"]].map((x) => '<button data-fs="' + x[0] + '"' + (fs === x[0] ? ' class="on"' : "") + ">" + x[1] + "</button>").join("") +
      "</div></div></div>";

    /* 身份 */
    html += '<div class="section-title"><span>身份</span></div><div class="card me-list">' +
      '<div class="me-row"><div><div class="l">更换使用者</div><div class="d">回到「选择档案」页；本机小猫 / 兔子的数据都会保留，不会丢</div></div><button class="btn small" data-who-change="1">更换</button></div>' +
      "</div>";

    html += '<p class="tiny muted" style="text-align:center;margin:1rem .5rem 1.4rem;line-height:1.7">所有数据保存在本机浏览器（localStorage）中，清除浏览器数据会丢失，请定期「导出档案备份」或使用 Gist 云同步。<br>计组学习网站 · 知识点与课件例题选自 8 章课件 · 题库来自 25 份章节作业与综合测试</p>';

    return {
      topbar: V.tb(false, "我的"),
      html: html,
      onMount(el) {
        function syncCfgFromInputs() {
          const c = S.gistCfg();
          const tk = U.$("#gist-token", el), gi = U.$("#gist-id", el);
          if (tk) c.token = (tk.value || "").trim();
          if (gi) c.gistId = (gi.value || "").trim();
          S.saveGistCfg(c);
          return c;
        }
        function setGistStatus(msg) { const s = U.$("#gist-status", el); if (s) s.textContent = msg; }
        function setBtnBusy(btn, busy, busyText) {
          if (!btn) return;
          if (busy) { btn.dataset.oldText = btn.textContent; btn.textContent = busyText || "处理中…"; btn.disabled = true; }
          else { if (btn.dataset.oldText) btn.textContent = btn.dataset.oldText; btn.disabled = false; }
        }
        function syncSummary(r) {
          const names = (list) => list.map((id) => pname(id)).join("、");
          if (r.created) return "已新建 Gist 并上传档案 " + (r.pushed.length ? names(r.pushed) : "");
          const bits = [];
          if (r.pulled.length) bits.push("从云端拉取 " + names(r.pulled));
          if (r.pushed.length) bits.push("上传 " + names(r.pushed));
          return bits.length ? ("同步完成：" + bits.join(" · ")) : "同步完成：已是最新";
        }

        el.addEventListener("click", async (e) => {
          const wc = e.target.closest("[data-who-change]");
          if (wc) {
            const ok = await U.confirm("更换使用者", "将回到「选择档案」页重新选择小猫或兔子。本机两份档案的数据都会保留，不会丢失。", "更换", false);
            if (!ok) return;
            S.clearWho();
            S.profile = S.getProfile(S.profileId());
            App.reload({ keepScroll: false });
            return;
          }
          const dt = e.target.closest("[data-data]");
          if (dt) {
            const act = dt.dataset.data;
            if (act === "export") {
              const d = new Date(), pad = (n) => (n < 10 ? "0" + n : "" + n);
              const fname = "计组学习-" + pname(pid) + "-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".json";
              U.download(fname, S.exportProfile(pid));
              U.toast("已导出 " + fname, 2400);
            } else if (act === "import") {
              try {
                const f = await U.pickFile();
                const obj = JSON.parse(f.text);
                if (!obj || typeof obj !== "object" || (!obj.read && !obj.answered && !obj.overrides && !obj.wrong)) throw new Error("文件内容不是本网站的档案备份");
                const ok = await U.confirm("导入" + pname(pid) + "档案", "将用「" + U.esc(f.name) + "」的内容覆盖当前" + pname(pid) + "档案的全部记录与修改，另一个档案不受影响。确定导入吗？", "确定导入", true);
                if (!ok) return;
                S.importProfileText(f.text);
                U.toast("导入成功");
                App.reload({ keepScroll: false });
              } catch (err) {
                if (err && err.message && err.message !== "未选择文件") U.toast("导入失败：" + err.message, 2600);
              }
            } else if (act === "clear") {
              const ok = await U.confirm("清空" + pname(pid) + "档案", "将清空" + pname(pid) + "档案的已读进度、做题记录、错题本、收藏和全部文本修改（另一个档案不受影响）。此操作不可撤销，建议先导出备份。", "确认清空", true);
              if (!ok) return;
              S.clearProfile(pid);
              U.toast(pname(pid) + "档案已清空");
              App.reload({ keepScroll: false });
            }
            return;
          }
          const gs = e.target.closest("[data-gist]");
          if (gs) {
            const act = gs.dataset.gist;
            if (act === "auto") {
              const c = S.gistCfg();
              c.auto = !c.auto;
              S.saveGistCfg(c);
              U.toast(c.auto ? "已开启自动同步" : "已关闭自动同步");
              App.reload({ keepScroll: true });
              return;
            }
            if (act === "saveset") {
              syncCfgFromInputs();
              U.toast("同步设置已保存");
              App.reload({ keepScroll: true });
              return;
            }
            if (act === "sync") {
              const c0 = syncCfgFromInputs();
              if (!(c0.token || "").trim()) { setGistStatus("请先填写 GitHub Token"); U.toast("请先填写 GitHub Token", 2200); return; }
              setBtnBusy(gs, true, "同步中…");
              try {
                const r = await S.gistSync();
                const idInp = U.$("#gist-id", el); if (idInp) idInp.value = r.gistId;
                U.toast(syncSummary(r), 2400);
                App.reload({ keepScroll: true });
              } catch (err) {
                setBtnBusy(gs, false);
                const msg = "同步失败：" + (err && err.message ? err.message : "网络错误");
                setGistStatus(msg);
                U.toast(msg, 2600);
              }
              return;
            }
            if (act === "push") {
              const c1 = syncCfgFromInputs();
              if (!(c1.token || "").trim()) { setGistStatus("请先填写 GitHub Token"); U.toast("请先填写 GitHub Token", 2200); return; }
              const other = pname(pid === "A" ? "B" : "A");
              const ok = await U.confirm("上传我的档案", "将用本机的" + pname(pid) + "档案覆盖云端的" + pname(pid) + "档案（不影响" + other + "档案）。确定吗？", "上传", false);
              if (!ok) return;
              setBtnBusy(gs, true, "上传中…");
              try {
                const r = await S.gistPush();
                const idInp = U.$("#gist-id", el); if (idInp) idInp.value = r.gistId;
                U.toast("已上传" + pname(pid) + "档案到 Gist");
                App.reload({ keepScroll: true });
              } catch (err) {
                setBtnBusy(gs, false);
                const msg = "上传失败：" + (err && err.message ? err.message : "网络错误");
                setGistStatus(msg);
                U.toast(msg, 2600);
              }
              return;
            }
            if (act === "pull") {
              const c2 = syncCfgFromInputs();
              if (!(c2.token || "").trim()) { setGistStatus("请先填写 GitHub Token"); U.toast("请先填写 GitHub Token", 2200); return; }
              const other = pname(pid === "A" ? "B" : "A");
              const ok = await U.confirm("用云端覆盖我的档案", "将用云端 Gist 中的" + pname(pid) + "档案覆盖本机" + pname(pid) + "档案的全部记录与修改（不影响" + other + "档案）。确定吗？", "拉取并覆盖", true);
              if (!ok) return;
              setBtnBusy(gs, true, "拉取中…");
              try {
                const remote = await S.gistPull();
                S.replaceProfile(pid, remote);
                U.toast("已用云端恢复" + pname(pid) + "档案");
                App.reload({ keepScroll: true });
              } catch (err) {
                setBtnBusy(gs, false);
                const msg = "拉取失败：" + (err && err.message ? err.message : "网络错误");
                setGistStatus(msg);
                U.toast(msg, 2600);
              }
              return;
            }
          }
          const rc = e.target.closest("[data-revert-card]");
          if (rc) {
            const ok = await U.confirm("还原知识点", "确定放弃对该知识点的修改，恢复课件原文吗？", "还原", true);
            if (!ok) return;
            S.revertCard(rc.dataset.revertCard);
            U.toast("已还原原文");
            App.reload({ keepScroll: false });
            return;
          }
          const rq = e.target.closest("[data-revert-q]");
          if (rq) {
            const ok = await U.confirm("还原题目", "确定放弃对该题的修改，恢复题库原文吗？", "还原", true);
            if (!ok) return;
            S.revertQuestion(rq.dataset.revertQ);
            U.toast("已还原原文");
            App.reload({ keepScroll: false });
            return;
          }
          const th = e.target.closest("[data-set-theme]");
          if (th) { S.settings.theme = th.dataset.setTheme; S.saveSettings(); App.reload(); return; }
          const fz = e.target.closest("[data-fs]");
          if (fz) { S.settings.fs = Number(fz.dataset.fs) || 16; S.saveSettings(); App.reload(); return; }
        });
      },
    };
  };
})();
