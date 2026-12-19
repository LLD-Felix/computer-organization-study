/* views_learn.js — 学习首页 / 章节目录 / 小节知识点页 / 搜索 / 修改弹窗 */
(function () {
  const U = window.U, S = window.S;
  const V = (window.V = window.V || {});

  function tb(back, title, sub, right) {
    return (back ? '<button class="icon-btn" data-nav="back" aria-label="返回">←</button>' : "") +
      '<div class="tb-title">' + U.esc(title || "") + (sub ? '<span class="tb-sub">' + U.esc(sub) + "</span>" : "") + "</div>" +
      (right || "");
  }
  V.tb = tb;

  function bar(pct) {
    return '<div class="progress"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>';
  }

  /* ================= 学习首页 ================= */
  V.learnHome = function () {
    const st = S.overallStats();
    const midQ = S.sectionQuestions("midterm");
    const who = S.who();
    const whoName = who ? (window.profileName ? window.profileName(who) : who) : "";
    const petIcon = who === "A" ? "🐱" : who === "B" ? "🐰" : "📘";
    let html = "";
    html += '<div class="hero">' +
      '<div class="hero-who">' + petIcon + ' ' + U.esc(whoName || "学习空间") + '</div>' +
      '<h1>' + petIcon + ' 计算机组成原理</h1>' +
      '<p>' + (whoName ? U.esc(whoName) + "的专属学习空间 · " : "") + '8 章知识点精讲 · ' + S.cards.length + ' 张卡片 · ' + S.questions.length + ' 道题目</p>' +
      '<div class="hero-stats">' +
      '<div><b>' + st.read + "/" + st.cards + "</b><span>已学卡片</span></div>" +
      '<div><b>' + st.done + "/" + st.total + "</b><span>已练题目</span></div>" +
      "<div><b>" + st.rate + "%</b><span>答题正确率</span></div>" +
      "</div></div>";

    html += '<form class="search-box" data-search-form><span>🔍</span><input type="search" name="q" placeholder="搜索知识点、题目关键词…" enterkeyhint="search"></form>';

    if (midQ.length) {
      const ms = S.statsOf(midQ.map((q) => q.id));
      html += '<div class="card chapter-card midterm-card">' +
        '<div class="cc-head"><div class="cc-num">测</div><div class="grow">' +
        '<div class="cc-title">' + U.esc(S.midterm.title) + "</div>" +
        '<div class="cc-meta"><span class="chip">' + midQ.length + " 题</span><span class=\"chip\">已做 " + ms.done + "</span><span class=\"chip\">正确率 " + ms.rate + "%</span></div>" +
        "</div></div>" +
        '<div style="margin-top:.6rem;display:flex;gap:.5rem;flex-wrap:wrap">' +
        '<button class="btn small" style="background:#fff;color:var(--primary);border:none" data-start-section="midterm">开始综合测试</button>' +
        '<button class="btn small" style="background:rgba(255,255,255,.2);color:#fff;border:none" data-build-section="midterm">按题型组卷</button>' +
        "</div>" +
        '<div class="tiny" style="margin-top:.5rem;opacity:.9">' + U.esc(S.midterm.intro || "") + "</div>" +
        "</div>";
    }

    html += '<div class="section-title"><span>章节知识点</span><span class="more">重点章已划分小节</span></div>';
    S.chapters.forEach((ch) => {
      const cs = S.chapterStats(ch);
      const pct = cs.cards ? Math.round((cs.read / cs.cards) * 100) : 0;
      const firstSec = ch.sections[0];
      const href = ch.key ? ("#/learn/" + ch.id) : ("#/learn/" + ch.id + "/" + firstSec.id);
      html += '<div class="card chapter-card">' +
        '<a class="cc-head" href="' + href + '" style="color:inherit">' +
        '<div class="cc-num">' + ch.num + "</div>" +
        '<div class="grow"><div class="cc-title">' + U.esc(ch.title) + (ch.key ? ' <span class="badge-key">重点章</span>' : "") + "</div>" +
        '<div class="cc-meta">' +
        (ch.key ? '<span class="chip">' + ch.sections.length + " 小节</span>" : '<span class="chip">整章一页</span>') +
        '<span class="chip">' + cs.cards + " 张卡片</span>" +
        '<span class="chip">' + cs.total + " 题</span>" +
        (cs.done ? '<span class="chip ' + (cs.rate >= 60 ? "ok" : "warn") + '">正确率 ' + cs.rate + "%</span>" : "") +
        "</div></div>" +
        '<div class="go" style="color:var(--muted);font-size:1.2rem;flex:none">›</div>' +
        "</a>" +
        '<div class="cc-prog">' + bar(pct) + '<span class="tiny muted" style="flex:none">已学 ' + cs.read + "/" + cs.cards + "</span></div>";
      if (ch.key) {
        html += '<div class="sec-chips">';
        ch.sections.forEach((sec) => {
          const ss = S.sectionStats(sec);
          const done = ss.cards > 0 && ss.read >= ss.cards;
          html += '<a class="' + (done ? "done" : "") + '" href="#/learn/' + ch.id + "/" + sec.id + '">' + U.esc(sec.num + " " + sec.title) + "</a>";
        });
        html += "</div>";
      }
      html += "</div>";
    });
    html += '<div class="tiny muted" style="text-align:center;margin:1rem 0 .5rem">数据保存在本机浏览器 · 支持小猫 / 兔子双档案与云端同步（见「我的」）</div>';

    return {
      topbar: tb(false, "计组学习", "计算机组成原理"),
      html: html,
      onMount(el) {
        const form = U.$("form[data-search-form]", el);
        if (form) form.addEventListener("submit", (e) => {
          e.preventDefault();
          const q = (form.q.value || "").trim();
          if (q) location.hash = "#/search?q=" + encodeURIComponent(q);
        });
        el.addEventListener("click", (e) => {
          const ss = e.target.closest("[data-start-section]");
          if (ss) { V.startSection(ss.dataset.startSection); return; }
          const bs = e.target.closest("[data-build-section]");
          if (bs) { location.hash = "#/build?scope=" + bs.dataset.buildSection; return; }
        });
      },
    };
  };

  /* ================= 章节目录（重点章） ================= */
  V.chapterPage = function (chId) {
    const ch = S.chapterById[chId];
    if (!ch) return V.notFound();
    if (!ch.key) return V.sectionPage(chId, ch.sections[0].id, {});
    const cs = S.chapterStats(ch);
    let html = '<div class="ch-dir-head"><div class="row-between"><h2>' + U.esc(ch.title) + ' <span class="badge-key">重点章</span></h2></div>' +
      '<p class="small muted" style="margin-top:.35rem">' + U.esc(ch.intro || "") + "</p>" +
      '<div class="cc-meta" style="margin-top:.5rem"><span class="chip">' + ch.sections.length + ' 小节</span><span class="chip">' + cs.cards + ' 张卡片</span><span class="chip">' + cs.total + ' 题</span><span class="chip blue">已学 ' + cs.read + "/" + cs.cards + "</span></div>" +
      '<div class="cc-prog">' + bar(cs.cards ? Math.round((cs.read / cs.cards) * 100) : 0) + "</div></div>";

    ch.sections.forEach((sec) => {
      const ss = S.sectionStats(sec);
      const firstDigest = sec.cards.length ? S.card(sec.cards[0].id).digest : "";
      html += '<a class="sec-item" href="#/learn/' + ch.id + "/" + sec.id + '" style="color:inherit">' +
        '<div class="num">' + U.esc(sec.num) + "</div>" +
        '<div class="info"><div class="t">' + U.esc(sec.title) + "</div>" +
        '<div class="d">' + U.esc(firstDigest || "") + "</div>" +
        '<div class="cc-meta" style="margin-top:.35rem"><span class="chip">' + ss.cards + ' 卡片</span><span class="chip">' + ss.total + ' 题</span>' +
        (ss.cards && ss.read >= ss.cards ? '<span class="chip ok">已学完</span>' : (ss.done ? '<span class="chip blue">已练 ' + ss.done + ' 题</span>' : "")) +
        "</div></div>" +
        '<div class="go">›</div></a>';
    });

    return { topbar: tb(true, ch.title, "重点章"), html: html };
  };

  /* ================= 小节 / 整章 知识点页 ================= */
  function cardHtml(c) {
    const m = S.card(c.id);
    const read = S.isRead(c.id);
    const edited = S.isCardEdited(c.id);
    return '<article class="card kp-card md' + (edited ? " edited" : "") + '" id="card-' + c.id + '" data-card="' + c.id + '">' +
      '<div class="kp-head">' +
      '<span class="kp-num">' + U.esc(m.num || "") + "</span>" +
      '<div class="kp-title">' + U.esc(m.title) + "</div>" +
      '<div class="kp-tools">' +
      '<button class="text-btn small" data-edit-card="' + c.id + '">修改</button>' +
      '<button class="kp-read' + (read ? " on" : "") + '" data-read-card="' + c.id + '">' + (read ? "已读 ✓" : "标记已读") + "</button>" +
      "</div></div>" +
      '<div class="kp-pages">📄 课件 ' + U.esc(m.pages || "") + "</div>" +
      '<div class="kp-body">' + U.md(m.body) + "</div>" +
      "</article>";
  }

  V.scrollToCard = function (cardId) {
    const target = document.getElementById("card-" + cardId);
    const view = U.el.view;
    if (!target || !view) return;
    view.scrollTo({ top: Math.max(0, target.offsetTop - 54), behavior: "smooth" });
  };

  V.sectionPage = function (chId, secId, params) {
    params = params || {};
    const ch = S.chapterById[chId];
    const sec = S.sectionById[secId];
    if (!ch || !sec) return V.notFound();
    const qs = S.sectionQuestions(sec.id);
    const ss = S.statsOf(qs.map((q) => q.id));
    const readCount = sec.cards.filter((c) => S.isRead(c.id)).length;
    const secIndex = ch.sections.indexOf(sec);
    const prev = ch.sections[secIndex - 1], next = ch.sections[secIndex + 1];
    const title = sec.num ? (sec.num + " " + sec.title) : ch.title;

    let html = "";
    html += '<div class="card" style="padding:.75rem .9rem">' +
      '<div class="row-between wrap"><div class="row wrap">' +
      '<span class="chip blue">' + U.esc(sec.num ? ch.short + " · " + sec.num : "普通章 · 整章一页") + "</span>" +
      '<span class="chip">' + sec.cards.length + " 张卡片</span>" +
      '<span class="chip">已学 ' + readCount + "/" + sec.cards.length + "</span>" +
      (qs.length ? '<span class="chip">本节题目 ' + qs.length + " 题</span>" : '<span class="chip">本节暂无作业题</span>') +
      (ss.done ? '<span class="chip ' + (ss.rate >= 60 ? "ok" : "warn") + '">已练 ' + ss.done + " · 正确率 " + ss.rate + "%</span>" : "") +
      "</div>" +
      '<button class="btn small primary" data-start-section="' + (qs.length ? sec.id : "") + '"' + (qs.length ? "" : " disabled") + ">练本节题" + (qs.length ? "（" + qs.length + "）" : "") + "</button>" +
      "</div></div>";

    // 普通章显示 intro
    if (!ch.key && ch.intro) html += '<p class="small muted" style="margin:-.2rem .2rem .6rem">' + U.esc(ch.intro) + "</p>";

    sec.cards.forEach((c) => { html += cardHtml(c); });

    // bottom actions
    html += '<div class="sec-actions">';
    html += '<button class="btn block primary" data-start-section="' + (qs.length ? sec.id : "") + '"' + (qs.length ? "" : " disabled") + ">" + (qs.length ? "✏️ 练本节题（" + qs.length + " 题）" : "本节暂无题目") + "</button>";
    html += "</div>";
    html += '<div class="btn-row" style="margin-bottom:.6rem">';
    if (prev) html += '<a class="btn small" href="#/learn/' + ch.id + "/" + prev.id + '">‹ ' + U.esc(prev.num || "上一章") + " " + U.esc(prev.title) + "</a>";
    if (next) html += '<a class="btn small" href="#/learn/' + ch.id + "/" + next.id + '">' + U.esc(next.num || "下一章") + " " + U.esc(next.title) + " ›</a>";
    else if (ch.key) html += '<a class="btn small" href="#/learn">返回学习首页 ›</a>';
    html += "</div>";

    const fromQ = params.from === "q" && params.qi;
    const fab = fromQ ? '<button class="fab" data-back-q="' + U.esc(params.qi) + '">↩ 返回题目</button>' : "";

    return {
      topbar: tb(true, title, ch.key ? ch.title : "", '<button class="text-btn" data-toc="1">目录</button>'),
      html: html + fab,
      onToc() { openToc(ch, sec); },
      onMount(el) {
        el.addEventListener("click", (e) => {
          const ed = e.target.closest("[data-edit-card]");
          if (ed) { V.editCardModal(ed.dataset.editCard); return; }
          const rd = e.target.closest("[data-read-card]");
          if (rd) {
            S.toggleRead(rd.dataset.readCard);
            App.reload();
            return;
          }
          const st = e.target.closest("[data-start-section]");
          if (st) { if (st.dataset.startSection) V.startSection(st.dataset.startSection); return; }
          const bk = e.target.closest("[data-back-q]");
          if (bk) {
            if (S.paper && S.paper.qids.indexOf(bk.dataset.backQ) >= 0) {
              location.hash = "#/paper?i=" + S.paper.qids.indexOf(bk.dataset.backQ);
            } else {
              // 单题练习
              V.startSingle(bk.dataset.backQ);
            }
            return;
          }
          const toc = e.target.closest("[data-toc]");
          if (toc) openToc(ch, sec);
        });
        if (params.card) setTimeout(() => V.scrollToCard(params.card), 60);
      },
    };
  };

  function openToc(ch, sec) {
    const cards = sec.cards;
    let list = "";
    cards.forEach((c, i) => {
      const m = S.card(c.id);
      list += '<div class="toc-item" data-jump="' + c.id + '"><span class="n">' + U.esc(m.num || (i + 1)) + "</span><span class=\"grow\">" + U.esc(m.title) + (S.isRead(c.id) ? ' <span class="chip ok">已读</span>' : "") + "</span></div>";
    });
    const allRead = cards.every((c) => S.isRead(c.id));
    U.modal({
      title: "目录 · " + (sec.num ? sec.num + " " + sec.title : ch.title),
      html: '<div id="toc-list">' + list + "</div>",
      foot: '<button class="btn" data-toc-all="' + (allRead ? "unread" : "read") + '">' + (allRead ? "取消全部已读" : "本节全部标为已读") + "</button>",
      onMount(ov) {
        ov.addEventListener("click", (e) => {
          const j = e.target.closest("[data-jump]");
          if (j) {
            const id = j.dataset.jump;
            U.closeModal(true);
            setTimeout(() => V.scrollToCard(id), 80);
            return;
          }
          const all = e.target.closest("[data-toc-all]");
          if (all) {
            const wantRead = all.dataset.tocAll === "read";
            cards.forEach((c) => {
              const on = !!S.profile.read[c.id];
              if (wantRead !== on) S.toggleRead(c.id);
            });
            U.closeModal(true);
            App.reload();
          }
        });
      },
    });
  }

  /* ================= 搜索 ================= */
  function snippet(text, kw) {
    if (!text) return "";
    const low = text.toLowerCase(), k = kw.toLowerCase();
    let i = low.indexOf(k);
    if (i < 0) return U.esc(text.slice(0, 70)) + (text.length > 70 ? "…" : "");
    const s = Math.max(0, i - 24), e = Math.min(text.length, i + kw.length + 46);
    return (s > 0 ? "…" : "") + U.esc(text.slice(s, i)) + "<mark>" + U.esc(text.slice(i, i + kw.length)) + "</mark>" + U.esc(text.slice(i + kw.length, e)) + (e < text.length ? "…" : "");
  }

  V.searchPage = function (params) {
    const q = (params.q || "").trim();
    const kw = q.toLowerCase();
    let html = '<form class="search-box" data-search-form><span>🔍</span><input type="search" name="q" value="' + U.esc(q) + '" placeholder="搜索知识点、题目关键词…" enterkeyhint="search"></form>';

    if (q) {
      const cardsHit = [];
      S.cards.forEach((c) => {
        const m = S.card(c.id);
        const inTitle = (m.title || "").toLowerCase().indexOf(kw) >= 0;
        const inDigest = (m.digest || "").toLowerCase().indexOf(kw) >= 0;
        const inBody = (m.body || "").toLowerCase().indexOf(kw) >= 0;
        if (inTitle || inDigest || inBody) cardsHit.push({ c: c, m: m, score: (inTitle ? 3 : 0) + (inDigest ? 2 : 0) + (inBody ? 1 : 0) });
      });
      cardsHit.sort((a, b) => b.score - a.score);
      const qHit = [];
      S.questions.forEach((q0) => {
        const m = S.question(q0.id);
        const hay = (m.stem || "") + " " + Object.values(m.opts || {}).join(" ") + " " + (m.exp || "");
        if (hay.toLowerCase().indexOf(kw) >= 0) qHit.push(m);
      });

      html += '<p class="small muted" style="margin:.2rem .3rem .6rem">关键词「' + U.esc(q) + "」：知识点 " + cardsHit.length + " 条 · 题目 " + qHit.length + " 道</p>";

      html += '<div class="section-title"><span>知识点（' + cardsHit.length + "）</span></div>";
      if (!cardsHit.length) html += '<div class="card small muted">没有匹配的知识点</div>';
      cardsHit.slice(0, 40).forEach((it) => {
        const c = it.c, m = it.m;
        html += '<a class="card" style="display:block;color:inherit" href="#/learn/' + c._ch + "/" + c._sec + "?card=" + c.id + '">' +
          '<div class="row" style="gap:.45rem"><span class="chip blue">' + U.esc(m.num || "") + "</span><b>" + U.esc(m.title) + "</b></div>" +
          '<div class="small muted" style="margin-top:.3rem">' + snippet(m.digest || m.body, q) + "</div></a>";
      });

      html += '<div class="section-title"><span>题目（' + qHit.length + "）</span></div>";
      if (!qHit.length) html += '<div class="card small muted">没有匹配的题目</div>';
      qHit.slice(0, 60).forEach((m) => {
        html += '<div class="card" data-open-q="' + m.id + '" style="cursor:pointer">' +
          '<div class="row wrap" style="gap:.35rem"><span class="chip blue">' + S.TYPE_NAME[m.type] + '</span><span class="chip">' + U.esc(m.src) + " #" + m.num + "</span></div>" +
          '<div class="small" style="margin-top:.3rem;font-weight:600">' + snippet(m.stem, q) + "</div></div>";
      });
    } else {
      html += '<div class="empty"><span class="ei">🔍</span>输入关键词搜索知识点或题目<br><span class="tiny">例如：补码、Cache、总线仲裁、流水线、IEEE754</span></div>';
    }

    return {
      topbar: tb(true, "搜索", ""),
      html: html,
      onMount(el) {
        const form = U.$("form[data-search-form]", el);
        if (form) {
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            const nq = (form.q.value || "").trim();
            if (nq) location.hash = "#/search?q=" + encodeURIComponent(nq);
          });
          if (q) { /* keep value */ }
        }
        el.addEventListener("click", (e) => {
          const oq = e.target.closest("[data-open-q]");
          if (oq) V.startSingle(oq.dataset.openQ);
        });
      },
    };
  };

  /* ================= 修改知识点弹窗 ================= */
  V.editCardModal = function (cardId) {
    const orig = S.cardById[cardId];
    if (!orig) return;
    const m = S.card(cardId);
    const edited = S.isCardEdited(cardId);
    const html =
      '<label class="field"><span>标题</span><input type="text" id="ec-title" value="' + U.esc(m.title) + '"></label>' +
      '<label class="field"><span>摘要（题目解析处的「知识点摘要」也会同步显示）</span><textarea id="ec-digest" rows="3">' + U.esc(m.digest) + "</textarea></label>" +
      '<label class="field"><span>正文（支持 Markdown：# 小标题、- 列表、| 表格 |、**粗体**、:::example 标题 … :::、:::tip 标题 … :::、![图注](图片路径)）</span>' +
      '<textarea id="ec-body" rows="14" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.82rem;line-height:1.55">' + U.esc(m.body) + "</textarea></label>" +
      (edited ? '<p class="tiny" style="color:var(--warn);margin-bottom:.4rem">该卡片已被修改，保存后将覆盖原文（可随时「还原原文」）。</p>' : "");
    U.modal({
      title: "修改知识点 · " + (m.num ? m.num + " " : "") + m.title.slice(0, 14),
      html: html,
      foot: '<button class="btn ghost" data-e="cancel">取消</button>' +
        (edited ? '<button class="btn" data-e="revert">还原原文</button>' : "") +
        '<button class="btn primary" data-e="save">保存修改</button>',
      onMount(ov) {
        ov.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-e]");
          if (!b) return;
          const act = b.dataset.e;
          if (act === "cancel") { U.closeModal(); return; }
          if (act === "revert") {
            const ok = await U.confirm("还原原文", "确定放弃对该知识点的修改，恢复课件原文吗？", "还原", true);
            if (!ok) return;
            S.revertCard(cardId);
            U.closeModal(true);
            U.toast("已还原原文");
            App.reload();
            return;
          }
          const title = U.$("#ec-title", ov).value.trim();
          const digest = U.$("#ec-digest", ov).value.trim();
          const body = U.$("#ec-body", ov).value.trim();
          if (!title || !body) { U.toast("标题和正文不能为空"); return; }
          S.saveCardOverride(cardId, { title: title, digest: digest, body: body });
          U.closeModal(true);
          U.toast("已保存修改（仅保存在当前档案）");
          App.reload();
        });
      },
    });
  };

  /* ================= 修改题目弹窗 ================= */
  V.editQuestionModal = function (qid) {
    const orig = S.qById[qid];
    if (!orig) return;
    const m = S.question(qid);
    const edited = S.isQEdited(qid);
    const isChoice = m.type === "single" || m.type === "multi";
    const isJudge = m.type === "judge";
    let fields = '<label class="field"><span>题干</span><textarea id="eq-stem" rows="4">' + U.esc(m.stem) + "</textarea></label>";
    if (isChoice || isJudge) {
      fields += '<div class="field"><span style="display:block;font-size:.8rem;color:var(--muted);margin-bottom:.25rem;font-weight:600">选项（可逐项修改）</span>';
      Object.keys(m.opts).forEach((k) => {
        fields += '<div class="row" style="margin-bottom:.4rem;align-items:flex-start"><span class="chip blue" style="margin-top:.55rem">' + k + '</span><textarea rows="2" data-eq-opt="' + k + '" style="flex:1">' + U.esc(m.opts[k]) + "</textarea></div>";
      });
      fields += "</div>";
      fields += '<label class="field"><span>正确答案' + (isChoice ? "（多选填写多个字母，如 AB）" : "（对 / 错）") + '</span><input type="text" id="eq-ans" value="' + U.esc(m.ansDisp || m.ans) + '"></label>';
    } else {
      fields += '<label class="field"><span>参考答案（多个空用「；」分隔）</span><input type="text" id="eq-ans" value="' + U.esc(m.ansDisp || (Array.isArray(m.ans) ? m.ans.join("；") : m.ans)) + '"></label>';
    }
    fields += '<label class="field"><span>答案解析</span><textarea id="eq-exp" rows="4">' + U.esc(m.exp || "") + "</textarea></label>";
    if (isChoice || isJudge) {
      fields += '<div class="field"><span style="display:block;font-size:.8rem;color:var(--muted);margin-bottom:.25rem;font-weight:600">各选项解析</span>';
      Object.keys(m.opts).forEach((k) => {
        const key = isJudge ? (k === "A" ? "对" : "错") : k;
        fields += '<div class="row" style="margin-bottom:.4rem;align-items:flex-start"><span class="chip" style="margin-top:.55rem">' + k + '</span><textarea rows="2" data-eq-oe="' + k + '" style="flex:1">' + U.esc(m.oe[key] || "") + "</textarea></div>";
      });
      fields += "</div>";
    }
    fields += '<label class="field"><span>知识点摘要（显示在解析下方，留空则使用关联知识卡片摘要）</span><textarea id="eq-note" rows="2">' + U.esc(m.kpNote || "") + "</textarea></label>";
    if (edited) fields += '<p class="tiny" style="color:var(--warn);margin-bottom:.4rem">该题已被修改，保存后将覆盖原文（可随时「还原原文」）。</p>';

    U.modal({
      title: "修改题目 · " + m.src + " #" + m.num,
      html: fields,
      foot: '<button class="btn ghost" data-e="cancel">取消</button>' +
        (edited ? '<button class="btn" data-e="revert">还原原文</button>' : "") +
        '<button class="btn primary" data-e="save">保存修改</button>',
      onMount(ov) {
        ov.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-e]");
          if (!b) return;
          const act = b.dataset.e;
          if (act === "cancel") { U.closeModal(); return; }
          if (act === "revert") {
            const ok = await U.confirm("还原原文", "确定放弃对该题的修改，恢复题库原文吗？", "还原", true);
            if (!ok) return;
            S.revertQuestion(qid);
            U.closeModal(true);
            U.toast("已还原原文");
            App.reload();
            return;
          }
          const patch = {};
          patch.stem = U.$("#eq-stem", ov).value.trim();
          patch.exp = U.$("#eq-exp", ov).value.trim().replace(/^\n+|\n+$/g, "");
          patch.kpNote = U.$("#eq-note", ov).value.trim();
          const ansRaw = (U.$("#eq-ans", ov).value || "").trim();
          if (isChoice) {
            const letters = ansRaw.toUpperCase().replace(/[^A-H]/g, "");
            if (!letters) { U.toast("正确答案不能为空"); return; }
            patch.ans = letters; patch.ansDisp = letters;
          } else if (isJudge) {
            patch.ans = /对|正确|√|T/i.test(ansRaw) && !/错/.test(ansRaw) ? "对" : "错";
            patch.ansDisp = patch.ans;
          } else {
            const list = ansRaw.split(/[；;]/).map((s) => s.trim()).filter(Boolean);
            if (!list.length) { U.toast("参考答案不能为空"); return; }
            patch.ans = list; patch.ansDisp = list.join("；");
          }
          if (isChoice || isJudge) {
            const opts = {};
            U.$$("[data-eq-opt]", ov).forEach((ta) => { opts[ta.dataset.eqOpt] = ta.value.trim(); });
            if (Object.keys(opts).length) patch.opts = opts;
            const oe = {};
            U.$$("[data-eq-oe]", ov).forEach((ta) => {
              const k = ta.dataset.eqOe;
              oe[isJudge ? (k === "A" ? "对" : "错") : k] = ta.value.trim();
            });
            if (Object.keys(oe).length) patch.oe = oe;
          }
          if (!patch.stem) { U.toast("题干不能为空"); return; }
          S.saveQOverride(qid, patch);
          U.closeModal(true);
          U.toast("已保存修改（仅保存在当前档案）");
          App.reload();
        });
      },
    });
  };
})();
