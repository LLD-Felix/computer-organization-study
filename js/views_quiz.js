/* views_quiz.js — 题库 / 自由组卷 / 做题（滑动切题+答题卡+解析）/ 错题本与收藏 */
(function () {
  const U = window.U, S = window.S, V = (window.V = window.V || {});
  const Q = (V.quiz = {});
  function tb(back, title, sub, right) { return V.tb(back, title, sub, right); }
  const isSubjective = (q) => q.type === "blank" || q.type === "short";
  const optKeys = (q) => Object.keys(q.opts || {}).sort();
  function ansFilled(a) {
    if (!a) return false;
    if (Array.isArray(a.ans)) return a.ans.some((x) => String(x == null ? "" : x).trim() !== "");
    return a.ans !== undefined && a.ans !== null && String(a.ans).trim() !== "";
  }
  function draftFilled(p, id) {
    const d = p.draft ? p.draft[id] : undefined;
    if (d === undefined || d === null) return false;
    if (Array.isArray(d)) return d.some((x) => String(x == null ? "" : x).trim() !== "");
    return String(d).trim() !== "";
  }

  /* ================= 开始做卷 ================= */
  Q.startPaper = function (qids, opts) {
    opts = opts || {};
    if (!qids || !qids.length) { U.toast("没有符合条件的题目"); return; }
    S.createPaper({ qids: qids, mode: opts.mode || "practice", title: opts.title || "临时试卷", shuffleOpts: !!opts.shuffleOpts });
    if (location.hash === "#/paper") App.render({ keepScroll: false });
    else location.hash = "#/paper";
  };
  V.startSection = function (secId) {
    const qs = S.sectionQuestions(secId);
    let title = "练习";
    if (secId === "midterm") title = S.midterm.short || "综合测试1-3";
    else {
      const sec = S.sectionById[secId], ch = sec && S.sectionChapter[secId];
      if (sec && ch) title = sec.num ? (sec.num + " " + sec.title) : ch.short;
    }
    Q.startPaper(qs.map((q) => q.id), { mode: "practice", title: title, shuffleOpts: false });
  };
  V.startSingle = function (qid) {
    const q = S.qById[qid];
    if (!q) return;
    Q.startPaper([qid], { mode: "practice", title: "单题练习 · " + q.src + " #" + q.num, shuffleOpts: false });
  };

  /* ================= 题库页 ================= */
  V.bank = function () {
    const st = S.overallStats();
    const p = S.loadPaper();
    const midQ = S.sectionQuestions("midterm");
    let html = '<div class="quick-grid">' +
      '<button class="quick-card" data-go="#/build"><span class="qi">🛠️</span><b>自由组卷</b><span>任意章节 · 题型 · 题量</span></button>' +
      (p ? '<button class="quick-card" data-go="#/paper"><span class="qi">▶️</span><b>继续上次试卷</b><span>' + U.esc(p.title) + " · 第 " + (p.idx + 1) + "/" + p.qids.length + " 题</span></button>"
        : '<button class="quick-card" data-go="#/build"><span class="qi">🎲</span><b>随机组卷</b><span>选章节、题型与题量</span></button>') +
      '<button class="quick-card" data-go="#/wrong"><span class="qi">🔥</span><b>错题重练</b><span>' + st.wrong + " 道错题待巩固</span></button>" +
      '<button class="quick-card" data-go="#/wrong?tab=fav"><span class="qi">⭐</span><b>我的收藏</b><span>' + st.fav + " 道收藏题</span></button>" +
      "</div>";

    html += '<div class="section-title"><span>按章节刷题</span><span class="more">共 ' + S.questions.length + " 题</span></div>";

    if (midQ.length) {
      const ms = S.statsOf(midQ.map((q) => q.id));
      html += '<div class="bank-row" data-start-section="midterm" role="button">' +
        '<div class="num">测</div><div class="info"><div class="t">' + U.esc(S.midterm.short || "综合测试 1-3") + "</div>" +
        '<div class="m">' + midQ.length + " 题 · 已做 " + ms.done + " · 正确率 " + ms.rate + "%</div></div>" +
        '<span class="go">练整卷</span></div>';
    }

    S.chapters.forEach((ch) => {
      const cs = S.chapterStats(ch);
      html += '<div class="bank-row" data-start-chapter="' + ch.id + '" role="button">' +
        '<div class="num">' + ch.num + "</div>" +
        '<div class="info"><div class="t">' + U.esc(ch.title) + (ch.key ? ' <span class="badge-key">重点</span>' : "") + "</div>" +
        '<div class="m">' + cs.total + " 题 · 已做 " + cs.done + " · 正确率 " + cs.rate + "%</div></div>" +
        '<span class="go">练整章</span></div>';
      if (ch.key) {
        html += '<div class="bank-sub">';
        ch.sections.forEach((sec) => {
          const ss = S.sectionStats(sec);
          if (ss.total > 0) {
            html += '<div class="bank-row" data-start-section="' + sec.id + '" role="button">' +
              '<div class="num">' + U.esc(sec.num) + "</div>" +
              '<div class="info"><div class="t">' + U.esc(sec.title) + "</div>" +
              '<div class="m">' + ss.total + " 题 · 已做 " + ss.done + " · 正确率 " + ss.rate + "%</div></div>" +
              '<span class="go">练本节</span></div>';
          } else {
            html += '<div class="bank-row" style="opacity:.6">' +
              '<div class="num">' + U.esc(sec.num) + "</div>" +
              '<div class="info"><div class="t">' + U.esc(sec.title) + '</div><div class="m">本节暂无作业题目</div></div>' +
              '<span class="go" style="background:var(--card-2);color:var(--muted)">0 题</span></div>';
          }
        });
        html += "</div>";
      }
    });

    return {
      topbar: tb(false, "题库", "共 " + S.questions.length + " 题", '<button class="text-btn" data-go="#/search">搜索</button>'),
      html: html,
      onMount(el) {
        el.addEventListener("click", (e) => {
          const ss = e.target.closest("[data-start-section]");
          if (ss) { V.startSection(ss.dataset.startSection); return; }
          const sc = e.target.closest("[data-start-chapter]");
          if (sc) {
            const ch = S.chapterById[sc.dataset.startChapter];
            Q.startPaper(S.chapterQuestions(ch.id).map((q) => q.id), { mode: "practice", title: ch.short || ch.title, shuffleOpts: false });
          }
        });
      },
    };
  };

  /* ================= 自由组卷 ================= */
  const build = (Q.buildState = { secs: null, types: null, count: 20, countAll: false, mode: "practice", shuffleOpts: true, open: null });
  function resetBuild() { build.secs = new Set(); build.types = new Set(S.TYPE_ORDER); build.open = new Set(); build.count = 20; build.countAll = false; }
  if (!build.secs) resetBuild();

  function buildPool(secIds) {
    const set = secIds || build.secs;
    return S.questions.filter((q) => set.has(q.section));
  }
  V.build = function (params) {
    if (params.scope) {
      resetBuild();
      const sc = params.scope;
      if (sc === "midterm") build.secs.add("midterm");
      else if (S.sectionById[sc]) build.secs.add(sc);
      else if (S.chapterById[sc]) S.chapterById[sc].sections.forEach((s) => { if (S.sectionQuestions(s.id).length) build.secs.add(s.id); });
    }
    const scopePool = buildPool();
    const typeCnt = {}; S.TYPE_ORDER.forEach((t) => { typeCnt[t] = 0; });
    scopePool.forEach((q) => { typeCnt[q.type]++; });

    let html = '<p class="small muted" style="margin:.1rem .2rem .7rem">勾选范围（可跨章、可跨节，任意搭配）→ 选择题型 → 选择题量 → 生成临时试卷。</p>';

    /* 范围 */
    html += '<div class="section-title"><span>① 章节范围</span><span class="more">可任意搭配</span></div>';
    if (S.sectionQuestions("midterm").length) {
      const on = build.secs.has("midterm");
      html += '<div class="scope-ch"><label class="sh"><input type="checkbox" data-sec="midterm"' + (on ? " checked" : "") + '><span class="grow">' + U.esc(S.midterm.short || "综合测试 1-3") + '</span><span class="chip">' + S.sectionQuestions("midterm").length + " 题</span></label></div>";
    }
    S.chapters.forEach((ch) => {
      const activeSecs = ch.sections.filter((s) => S.sectionQuestions(s.id).length > 0);
      const selCount = activeSecs.filter((s) => build.secs.has(s.id)).length;
      const all = selCount === activeSecs.length && activeSecs.length > 0;
      const some = selCount > 0 && !all;
      const chQ = S.chapterQuestions(ch.id).length;
      html += '<div class="scope-ch"><label class="sh"><input type="checkbox" data-ch="' + ch.id + '"' + (all ? " checked" : "") + '><span class="grow">' + U.esc(ch.title) + (ch.key ? ' <span class="badge-key">重点</span>' : "") + '</span><span class="chip">' + chQ + " 题</span></label>";
      if (ch.key) {
        const op = build.open.has(ch.id) || selCount > 0;
        html += '<div class="sb"><details data-det="' + ch.id + '"' + (op ? " open" : "") + "><summary>共 " + ch.sections.length + " 个小节</summary>";
        ch.sections.forEach((sec) => {
          const n = S.sectionQuestions(sec.id).length;
          const on = build.secs.has(sec.id);
          html += '<label class="check-row" style="margin:.3rem 0;' + (n ? "" : "opacity:.55") + '"><input type="checkbox" data-sec="' + sec.id + '"' + (on ? " checked" : "") + (n ? "" : " disabled") + '><span class="grow">' + U.esc(sec.num + " " + sec.title) + '</span><span class="tiny muted">' + n + " 题</span></label>";
        });
        html += "</details></div>";
      }
      html += "</div>";
    });

    /* 题型 */
    html += '<div class="section-title"><span>② 题型</span><span class="more">可多选</span></div><div class="check-grid">';
    S.TYPE_ORDER.forEach((t) => {
      const on = build.types.has(t);
      html += '<label class="check-row"><input type="checkbox" data-type="' + t + '"' + (on ? " checked" : "") + '><span class="grow">' + S.TYPE_NAME[t] + '</span><span class="tiny muted" data-typecnt="' + t + '">' + typeCnt[t] + "</span></label>";
    });
    html += "</div>";

    /* 题量 */
    html += '<div class="section-title"><span>③ 题量</span><span class="more" data-avail></span></div>' +
      '<div class="card" style="padding:.8rem .9rem">' +
      '<div class="row wrap" style="gap:.5rem;margin-bottom:.6rem">' +
      '<button class="btn small" data-count-quick="10">10 题</button>' +
      '<button class="btn small" data-count-quick="20">20 题</button>' +
      '<button class="btn small" data-count-quick="30">30 题</button>' +
      '<button class="btn small" data-count-quick="50">50 题</button>' +
      '<button class="btn small" data-count-quick="all">全部</button>' +
      "</div>" +
      '<div class="stepper"><button data-step="-1">−</button><input type="number" min="1" id="build-count" value="' + build.count + '"><button data-step="1">＋</button><span class="small muted">题（若超过可用题量则取全部）</span></div>' +
      "</div>";

    /* 模式 */
    html += '<div class="section-title"><span>④ 模式</span></div>' +
      '<div class="seg" id="mode-seg">' +
      '<button data-mode="practice"' + (build.mode === "practice" ? ' class="on"' : "") + ">练习模式</button>" +
      '<button data-mode="exam"' + (build.mode === "exam" ? ' class="on"' : "") + ">考试模式</button>" +
      "</div>" +
      '<p class="tiny muted" style="margin:.4rem .2rem .7rem" id="mode-desc">' + (build.mode === "exam" ? "考试模式：作答时不显示对错与解析，可随时交卷，交卷后统一批改、给出成绩和逐题解析（带计时）。" : "练习模式：每选完一题立即显示对错、四选项逐项解析和知识点摘要。") + "</p>";

    /* 乱序 */
    html += '<label class="check-row" style="margin-bottom:.8rem"><input type="checkbox" id="build-shuffle"' + (build.shuffleOpts ? " checked" : "") + '><span class="grow">选项乱序（打乱每道选择题的选项顺序）</span></label>';

    html += '<button class="btn primary block" id="build-go" data-go-paper>生成试卷</button>';

    return {
      topbar: tb(true, "自由组卷", ""),
      html: html,
      onMount(el) {
        const pool = () => S.questions.filter((q) => build.secs.has(q.section) && build.types.has(q.type));
        function refresh() {
          const scopePool = buildPool();
          const tc = {}; S.TYPE_ORDER.forEach((t) => { tc[t] = 0; });
          scopePool.forEach((q) => { tc[q.type]++; });
          S.TYPE_ORDER.forEach((t) => { const n = U.$('[data-typecnt="' + t + '"]', el); if (n) n.textContent = tc[t]; });
          const all = pool();
          const eff = build.countAll ? all.length : Math.min(Math.max(1, build.count || 1), all.length);
          const av = U.$("[data-avail]", el); if (av) av.textContent = "当前范围可用 " + all.length + " 题";
          const go = U.$("#build-go", el);
          if (go) { go.textContent = all.length ? ("生成试卷（" + eff + " 题）") : "请先选择章节与题型"; go.disabled = !all.length; }
          const inp = U.$("#build-count", el);
          if (inp) { inp.disabled = build.countAll; inp.value = build.countAll ? all.length : build.count; }
          U.$$("[data-count-quick]", el).forEach((b) => {
            const on = b.dataset.countQuick === "all" ? build.countAll : (!build.countAll && Number(b.dataset.countQuick) === build.count);
            b.classList.toggle("primary", on);
          });
        }
        function syncCh(chId, checked) {
          const ch = S.chapterById[chId];
          ch.sections.forEach((s) => {
            if (!S.sectionQuestions(s.id).length) return;
            if (checked) build.secs.add(s.id); else build.secs.delete(s.id);
            const cb = U.$('input[data-sec="' + s.id + '"]', el);
            if (cb) cb.checked = checked;
          });
          if (checked) build.open.add(chId);
        }
        function syncChBoxes() {
          S.chapters.forEach((ch) => {
            const activeSecs = ch.sections.filter((s) => S.sectionQuestions(s.id).length > 0);
            const sel = activeSecs.filter((s) => build.secs.has(s.id)).length;
            const cb = U.$('input[data-ch="' + ch.id + '"]', el);
            if (cb) { cb.checked = sel === activeSecs.length && activeSecs.length > 0; cb.indeterminate = sel > 0 && sel < activeSecs.length; }
          });
        }
        el.addEventListener("change", (e) => {
          const t = e.target;
          if (t.matches("input[data-sec]")) {
            if (t.checked) build.secs.add(t.dataset.sec); else build.secs.delete(t.dataset.sec);
            if (t.dataset.sec !== "midterm") syncChBoxes();
            refresh();
          } else if (t.matches("input[data-ch]")) {
            syncCh(t.dataset.ch, t.checked);
            refresh();
          } else if (t.matches("input[data-type]")) {
            if (t.checked) build.types.add(t.dataset.type); else build.types.delete(t.dataset.type);
            refresh();
          } else if (t.id === "build-shuffle") {
            build.shuffleOpts = t.checked;
          } else if (t.id === "build-count") {
            build.count = Math.max(1, parseInt(t.value, 10) || 1);
            build.countAll = false;
            refresh();
          }
        });
        el.addEventListener("click", (e) => {
          const qk = e.target.closest("[data-count-quick]");
          if (qk) {
            if (qk.dataset.countQuick === "all") build.countAll = true;
            else { build.countAll = false; build.count = Number(qk.dataset.countQuick); }
            refresh();
            return;
          }
          const stp = e.target.closest("[data-step]");
          if (stp) {
            build.countAll = false;
            build.count = Math.max(1, (build.count || 1) + Number(stp.dataset.step));
            refresh();
            return;
          }
          const md = e.target.closest("[data-mode]");
          if (md) {
            build.mode = md.dataset.mode;
            U.$$("#mode-seg button", el).forEach((b) => b.classList.toggle("on", b.dataset.mode === build.mode));
            U.$("#mode-desc", el).textContent = build.mode === "exam"
              ? "考试模式：作答时不显示对错与解析，可随时交卷，交卷后统一批改、给出成绩和逐题解析（带计时）。"
              : "练习模式：每选完一题立即显示对错、四选项逐项解析和知识点摘要。";
            return;
          }
          const go = e.target.closest("#build-go");
          if (go) {
            if (!build.secs.size) { U.toast("请先选择章节范围"); return; }
            if (!build.types.size) { U.toast("请至少选择一种题型"); return; }
            const all = U.shuffle(pool());
            if (!all.length) { U.toast("当前范围与题型下没有题目"); return; }
            const eff = build.countAll ? all.length : Math.min(Math.max(1, build.count || 1), all.length);
            const qids = all.slice(0, eff).map((q) => q.id);
            const title = "自由组卷 · " + eff + " 题";
            S.createPaper({ qids: qids, mode: build.mode, title: title, shuffleOpts: build.shuffleOpts });
            location.hash = "#/paper";
          }
        });
        // details toggle记忆
        el.addEventListener("toggle", (e) => {
          const d = e.target.closest("details[data-det]");
          if (d) { if (d.open) build.open.add(d.dataset.det); else build.open.delete(d.dataset.det); }
        }, true);
        // init
        syncChBoxes();
        refresh();
      },
    };
  };

  /* ================= 做题页 ================= */
  Q._busy = false;
  Q.flushDraft = function (qid) {
    const p = S.paper; if (!p) return;
    const q = S.question(qid); if (!q) return;
    p.draft = p.draft || {};
    if (q.type === "blank") {
      const ins = U.$$('[data-draft-qid="' + qid + '"]', U.el.view);
      if (ins.length) p.draft[qid] = ins.map((i) => i.value);
    } else if (q.type === "short") {
      const ta = U.$('textarea[data-draft-qid="' + qid + '"]', U.el.view);
      if (ta) p.draft[qid] = ta.value;
    }
    S.savePaper();
  };
  function choiceCorrect(q, s) {
    if (!s) return false;
    if (q.type === "single") return s === q.ans;
    return s.split("").sort().join("") === q.ans.split("").sort().join("");
  }
  function selectOption(qid, k) {
    const p = S.paper, q = S.question(qid);
    if (!p || p.submitted) return;
    if (p.mode === "practice") {
      if (q.type === "single") {
        const a = p.ans[qid]; if (a && a.graded) return;
        const correct = (k === q.ans);
        p.ans[qid] = { ans: k, correct: correct, graded: true };
        S.recordAnswer(qid, k, correct);
        S.savePaper(); App.reload();
      } else if (q.type === "multi") {
        const a = p.ans[qid]; if (a && a.graded) return;
        p.draft = p.draft || {};
        const tr = (p.trace && p.trace[qid]) || null;
        let cur = p.draft[qid] || (tr && typeof tr.ans === "string" ? tr.ans : "");
        cur = cur.indexOf(k) >= 0 ? cur.replace(k, "") : cur + k;
        p.draft[qid] = cur.split("").sort().join("");
        S.savePaper(); App.reload();
      }
    } else {
      if (q.type === "single") {
        const cur = p.ans[qid] && p.ans[qid].ans;
        if (cur === k) delete p.ans[qid]; else p.ans[qid] = { ans: k };
      } else {
        let cur = (p.ans[qid] && p.ans[qid].ans) || "";
        cur = cur.indexOf(k) >= 0 ? cur.replace(k, "") : cur + k;
        cur = cur.split("").sort().join("");
        if (cur) p.ans[qid] = { ans: cur }; else delete p.ans[qid];
      }
      S.savePaper(); App.reload();
    }
  }
  function confirmMulti(qid) {
    const p = S.paper, q = S.question(qid);
    const cur = (p.draft && p.draft[qid]) || "";
    if (!cur) return;
    const correct = choiceCorrect(q, cur);
    p.ans[qid] = { ans: cur, correct: correct, graded: true };
    if (p.draft) delete p.draft[qid];
    S.recordAnswer(qid, cur, correct);
    S.savePaper(); App.reload();
  }
  function answerJudge(qid, val) {
    const p = S.paper, q = S.question(qid);
    if (!p || p.submitted) return;
    if (p.mode === "practice") {
      const a = p.ans[qid]; if (a && a.graded) return;
      const correct = (val === q.ans);
      p.ans[qid] = { ans: val, correct: correct, graded: true };
      S.recordAnswer(qid, val, correct);
    } else {
      if (p.ans[qid] && p.ans[qid].ans === val) delete p.ans[qid]; else p.ans[qid] = { ans: val };
    }
    S.savePaper(); App.reload();
  }
  function revealSubjective(qid) {
    const p = S.paper; if (!p) return;
    p.reveal = p.reveal || {};
    p.reveal[qid] = true;
    S.savePaper(); App.reload();
  }
  function selfJudge(qid, ok) {
    const p = S.paper; if (!p) return;
    const prev = p.ans[qid];
    const draft = (p.draft && p.draft[qid]) || "";
    p.ans[qid] = { ans: prev && prev.ans !== undefined ? prev.ans : draft, correct: !!ok, graded: true, self: true };
    S.recordAnswer(qid, p.ans[qid].ans || "", !!ok);
    S.savePaper(); App.reload();
  }
  Q.jump = function (idx) {
    const p = S.paper; if (!p) return;
    if (idx < 0 || idx >= p.qids.length || idx === p.idx) return;
    p.idx = idx; S.savePaper();
    App.reload({ keepScroll: false });
  };
  Q.go = function (delta) {
    const p = S.paper; if (!p || Q._busy) return;
    const ni = p.idx + delta;
    if (ni < 0) { U.toast("已经是第一题"); return; }
    if (ni >= p.qids.length) { U.toast("已经是最后一题"); return; }
    const card = U.$("#q-wrap .q-card", U.el.view);
    Q._busy = true;
    if (card) card.classList.add(delta > 0 ? "slide-left" : "slide-right");
    setTimeout(() => {
      p.idx = ni; S.savePaper(); Q._busy = false;
      App.reload({ keepScroll: false });
    }, 130);
  };

  Q.score = function (p) {
    p = p || S.paper;
    const r = { total: p.qids.length, answered: 0, objTotal: 0, objRight: 0, subTotal: 0, subJudged: 0, subRight: 0, right: 0, wrong: 0, graded: 0, rate: 0 };
    p.qids.forEach((id) => {
      const q = S.question(id), a = p.ans[id];
      if (ansFilled(a)) r.answered++;
      if (isSubjective(q)) {
        r.subTotal++;
        if (a && a.graded && typeof a.correct === "boolean") { r.subJudged++; if (a.correct) r.subRight++; }
      } else {
        r.objTotal++;
        if (a && a.correct === true) r.objRight++;
      }
    });
    r.graded = r.objTotal + r.subJudged;
    r.right = r.objRight + r.subRight;
    r.wrong = r.graded - r.right;
    r.rate = r.graded ? Math.round((r.right / r.graded) * 100) : 0;
    return r;
  };

  Q.submitPaper = async function () {
    const p = S.paper; if (!p || p.submitted) return;
    const un = p.qids.filter((id) => !ansFilled(p.ans[id]) && !draftFilled(p, id)).length;
    if (un > 0) {
      const ok = await U.confirm("确认交卷", "还有 " + un + " 题未作答，确定要交卷吗？", "确定交卷", true);
      if (!ok) return;
    }
    p.submitted = true; p.finishedAt = Date.now();
    p.qids.forEach((id) => {
      const q = S.question(id), a = p.ans[id];
      if (!isSubjective(q)) {
        const ans = a && a.ans ? a.ans : "";
        const correct = ans ? (q.type === "judge" ? ans === q.ans : choiceCorrect(q, ans)) : false;
        p.ans[id] = { ans: ans, correct: correct, graded: true };
        S.recordAnswer(id, ans, correct);
      } else {
        let a2 = p.ans[id];
        if (!ansFilled(a2) && draftFilled(p, id)) a2 = p.ans[id] = { ans: p.draft[id], graded: false };
        if (a2 && a2.graded && typeof a2.correct === "boolean") S.recordAnswer(id, a2.ans || "", a2.correct);
      }
    });
    p.idx = 0;
    S.savePaper();
    App.reload({ keepScroll: false });
    setTimeout(() => Q.showExamResult(), 160);
  };

  Q.showExamResult = function () {
    const p = S.paper; if (!p) return;
    const r = Q.score(p);
    const used = Math.max(0, Math.round(((p.finishedAt || Date.now()) - p.startedAt) / 1000));
    const html = '<div class="exam-result">' +
      '<div class="score">' + r.rate + "%</div>" +
      '<div class="sub">已判分 ' + r.graded + " 题 · 答对 " + r.right + " 题 · 答错 " + r.wrong + " 题 · 用时 " + U.fmtClock(used) + "</div>" +
      '<div class="stat-grid">' +
      "<div><b>" + r.objRight + "/" + r.objTotal + "</b><span>客观题答对</span></div>" +
      "<div><b>" + r.subRight + "/" + r.subJudged + "</b><span>主观题自评对</span></div>" +
      "<div><b>" + r.answered + "/" + r.total + "</b><span>已作答</span></div>" +
      "<div><b>" + (r.total - r.answered) + "</b><span>未作答</span></div>" +
      "</div></div>" +
      (r.subTotal > r.subJudged ? '<p class="tiny muted" style="text-align:center">还有 ' + (r.subTotal - r.subJudged) + " 道填空/简答题待自评：可在逐题解析中对照参考答案点击「我答对了 / 我答错了」。</p>" : "");
    U.modal({
      title: "考试结果",
      dialog: true,
      html: html,
      foot: '<button class="btn" data-r="bank">返回题库</button><button class="btn primary" data-r="review">查看逐题解析</button>',
      onMount(ov) {
        ov.addEventListener("click", (e) => {
          const b = e.target.closest("[data-r]");
          if (!b) return;
          U.closeModal(true);
          if (b.dataset.r === "bank") location.hash = "#/bank";
          else { S.paper.idx = 0; S.savePaper(); App.reload({ keepScroll: false }); }
        });
      },
    });
  };

  Q.openSheet = function () {
    const p = S.paper; if (!p) return;
    const review = p.mode === "exam" && p.submitted;
    let grid = "";
    p.qids.forEach((id, i) => {
      const q = S.question(id), cur = p.ans[id];
      const tr = p.mode === "practice" && p.trace ? p.trace[id] : null;
      const a = cur || tr;
      let cls = "";
      const filled = ansFilled(a) || draftFilled(p, id);
      if (p.mode === "practice") {
        if (cur && cur.graded) cls = cur.correct ? " ok" : " bad";
        else if (tr) cls = (tr.c ? " ok" : " bad") + " trace";
        else if (filled) cls = " done";
      } else if (review) {
        if (a && a.graded) cls = a.correct ? " ok" : " bad";
        else if (filled) cls = " done";
      } else {
        if (filled) cls = " done";
      }
      if (i === p.idx) cls += " cur";
      if (S.isFav(id)) cls += " flag";
      grid += '<button class="' + cls.trim() + '" data-j="' + i + '">' + (i + 1) + "</button>";
    });
    const legend = p.mode === "practice" || review
      ? '<div class="sheet-legend"><span><i style="background:var(--ok-soft)"></i>答对</span><span><i style="background:var(--bad-soft)"></i>答错</span><span><i style="background:var(--primary-soft)"></i>未判分</span><span><i style="background:var(--card-2);border:1px solid var(--border)"></i>未做</span><span><i style="background:var(--card-2);border:1.5px dashed var(--muted)"></i>上次记录</span></div>'
      : '<div class="sheet-legend"><span><i style="background:var(--primary-soft)"></i>已答</span><span><i style="background:var(--card-2);border:1px solid var(--border)"></i>未答</span><span>· 点击题号跳转</span></div>';
    U.modal({
      title: "答题卡 · " + (p.idx + 1) + " / " + p.qids.length,
      html: legend + '<div class="sheet-grid">' + grid + "</div>",
      foot: (p.mode === "exam" && !p.submitted ? '<button class="btn bad" data-sheet-submit>交卷</button>' : "") + '<button class="btn" data-m="close">关闭</button>',
      onMount(ov) {
        ov.addEventListener("click", (e) => {
          const j = e.target.closest("[data-j]");
          if (j) { const i = Number(j.dataset.j); U.closeModal(true); Q.jump(i); return; }
          const sb = e.target.closest("[data-sheet-submit]");
          if (sb) { U.closeModal(true); setTimeout(() => Q.submitPaper(), 100); }
        });
      },
    });
  };

  function refList(q) {
    if (q.type === "blank") {
      const arr = Array.isArray(q.ans) ? q.ans : [q.ans];
      return '<div class="exp-box">' + arr.map((x, i) => "第 " + (i + 1) + " 空：<b>" + U.esc(x) + "</b>").join("<br>") + "</div>";
    }
    const arr = Array.isArray(q.ans) ? q.ans : [q.ans];
    return '<div class="exp-box" style="white-space:pre-wrap">' + U.esc(arr.join("\n")) + "</div>";
  }

  function renderCard(q, idx, total, p) {
    const a = p.ans[q.id] || null;
    const inExam = p.mode === "exam";
    const review = inExam && p.submitted;
    const trace = (!inExam && !a && p.trace) ? p.trace[q.id] : null;
    const objective = q.type === "single" || q.type === "multi" || q.type === "judge";
    const graded = inExam ? review : !!(a && a.graded);
    const revealed = graded || (!!trace && objective) || !!(p.reveal && p.reveal[q.id]);
    let h = '<article class="q-card card" data-qid="' + q.id + '">';
    h += '<div class="q-head"><span class="q-no">第 ' + (idx + 1) + " 题</span>" +
      '<span class="chip blue">' + S.TYPE_NAME[q.type] + "</span>" +
      '<span class="chip">' + U.esc(q.src) + " #" + q.num + "</span>" +
      (trace ? '<span class="chip trace-chip">🕘 上次作答</span>' : "") +
      '<span class="spacer"></span>' +
      '<button class="text-btn small" data-fav="' + q.id + '">' + (S.isFav(q.id) ? "★ 已收藏" : "☆ 收藏") + "</button>" +
      '<button class="text-btn small" data-edit-q="' + q.id + '">修改</button></div>';
    h += '<div class="q-stem">' + U.esc(q.stem) + "</div>";

    if (q.type === "single" || q.type === "multi") {
      const order = (p.qOrder && p.qOrder[q.id]) || optKeys(q);
      const draftSel = (p.draft && p.draft[q.id]) || "";
      const selected = graded
        ? ((a && a.ans) || "")
        : (inExam
            ? ((a && a.ans) || "")
            : (draftSel || (trace ? String(trace.ans || "") : "")));
      const marked = graded || !!trace;
      h += '<div class="q-opts">';
      order.forEach((k) => {
        let cls = "opt-btn";
        if (marked) {
          const isAns = q.ans.indexOf(k) >= 0, isSel = selected.indexOf(k) >= 0;
          if (isAns) cls += " correct"; else if (isSel) cls += " wrong"; else cls += " dim";
        } else if (selected.indexOf(k) >= 0) cls += " selected";
        const mark = marked ? (q.ans.indexOf(k) >= 0 ? "✓" : (selected.indexOf(k) >= 0 ? "✗" : "")) : "";
        h += '<button class="' + cls + '" data-opt="' + k + '"' + (graded ? " disabled" : "") + '><span class="ol">' + k + '</span><span class="ot">' + U.esc(q.opts[k]) + "</span>" + (mark ? '<span class="mark">' + mark + "</span>" : "") + "</button>";
      });
      h += "</div>";
      if (q.type === "multi" && !graded && !inExam) {
        const cur = selected;
        h += '<p class="multi-tip">多选题：可选多项，选好后点击「确认答案」。</p>' +
          '<div style="margin-top:.55rem"><button class="btn primary block" data-confirm-multi' + (cur ? "" : " disabled") + ">确认答案" + (cur ? "（已选 " + cur.split("").join("、") + "）" : "") + "</button></div>";
      } else if (q.type === "multi" && !graded && inExam) {
        h += '<p class="multi-tip">多选题：可选多项，选择会自动保存，交卷后统一判分。</p>';
      }
    } else if (q.type === "judge") {
      const sel = graded
        ? ((a && a.ans) || "")
        : (trace ? String(trace.ans || "") : ((a && a.ans) || ""));
      const marked = graded || !!trace;
      h += '<div class="judge-row">';
      ["对", "错"].forEach((val) => {
        let cls = "judge-btn";
        if (marked) { if (q.ans === val) cls += " correct"; else if (sel === val) cls += " wrong"; }
        else if (sel === val) cls += " selected";
        h += '<button class="' + cls + '" data-judge="' + val + '"' + (graded ? " disabled" : "") + ">" + (val === "对" ? "✓ 对" : "✗ 错") + "</button>";
      });
      h += "</div>";
    } else if (q.type === "blank") {
      const n = Array.isArray(q.ans) ? q.ans.length : 1;
      const draft = (p.draft && p.draft[q.id]) || [];
      const dis = revealed ? " disabled" : "";
      h += '<div class="blank-inputs">';
      for (let i = 0; i < n; i++) {
        const val = Array.isArray(draft) ? (draft[i] || "") : "";
        h += '<div class="bi"><span>第 ' + (i + 1) + ' 空</span><input type="text" data-draft-qid="' + q.id + '" data-bi="' + i + '" value="' + U.esc(val) + '" placeholder="输入答案" autocomplete="off"' + dis + "></div>";
      }
      h += "</div>";
      if (!inExam && !revealed) h += '<div style="margin-top:.75rem"><button class="btn primary block" data-reveal="' + q.id + '">查看参考答案并自评</button></div>';
    } else if (q.type === "short") {
      const draft = (p.draft && p.draft[q.id]) || "";
      h += '<div class="short-area"><textarea rows="4" data-draft-qid="' + q.id + '" placeholder="可在此写下你的作答（仅本地保存，不参与自动判分）"' + (revealed ? " disabled" : "") + ">" + U.esc(draft) + "</textarea>";
      if (!inExam && !revealed) h += '<button class="btn primary block" data-reveal="' + q.id + '">查看参考答案并自评</button>';
      h += "</div>";
    }

    /* 主观题参考答案 */
    if (isSubjective(q) && revealed) {
      h += '<div class="ref-ans"><div class="ra-t">📌 参考答案</div>' + refList(q) + "</div>";
    }

    /* 结果条 + 自评按钮 */
    if (isSubjective(q)) {
      const judged = a && typeof a.correct === "boolean";
      if (judged) {
        h += '<div class="result-banner ' + (a.correct ? "ok" : "bad") + '">' + (a.correct ? "✅ 自评：答对了" : "❌ 自评：答错了") + "</div>";
      } else {
        if (trace) h += '<div class="result-banner trace">🕘 上次自评：' + (trace.c ? "答对" : "答错") + " · 已保留上次填写内容，可重新作答</div>";
        if (revealed) {
          if (graded) h += '<div class="result-banner info">📝 主观题：请对照参考答案自评</div>';
          h += '<div class="self-judge"><button class="btn ok" data-self="1">我答对了</button><button class="btn bad" data-self="0">我答错了</button></div>';
        }
      }
    } else if (graded) {
      const ua = a && a.ans;
      if (!ua) h += '<div class="result-banner bad">⏭ 未作答 · 正确答案：' + U.esc(q.ansDisp || q.ans) + "</div>";
      else if (a.correct) h += '<div class="result-banner ok">✅ 回答正确</div>';
      else h += '<div class="result-banner bad">❌ 回答错误 · 正确答案：' + U.esc(q.ansDisp || q.ans) + "</div>";
    } else if (trace) {
      const ta = trace.ans === undefined || trace.ans === null ? "" : String(trace.ans);
      h += '<div class="result-banner trace">🕘 上次作答：' + (ta ? U.esc(ta) : "未作答") + " · " + (trace.c ? "回答正确" : "回答错误") + " · 可重新作答并更新记录</div>";
    }

    /* 解析区 */
    if (revealed) {
      h += '<div class="analysis">';
      if (q.type === "single" || q.type === "multi") {
        h += '<h4>🔍 选项逐项解析</h4><div class="oe-list">';
        optKeys(q).forEach((k) => {
          const isAns = q.ans.indexOf(k) >= 0;
          const chosen = graded ? (a && a.ans) : (trace ? trace.ans : (a && a.ans));
          const isSelWrong = !isAns && chosen && String(chosen).indexOf(k) >= 0 && (graded || !!trace || inExam);
          const cls = isAns ? " correct" : (isSelWrong ? " wrong" : "");
          const tag = isAns ? '<span class="oe-tag">✓ 正确</span>' : (isSelWrong ? '<span class="oe-tag">✗ 所选错误</span>' : "");
          h += '<div class="oe-item' + cls + '"><b>' + k + ". " + U.esc(q.opts[k]) + "</b>" + tag + "<br>" + U.esc(q.oe[k] || (isAns ? "该选项为正确答案。" : "该选项不正确。")) + "</div>";
        });
        h += "</div>";
      } else if (q.type === "judge") {
        h += '<h4>🔍 选项逐项解析</h4><div class="oe-list">';
        ["对", "错"].forEach((v) => {
          const isAns = q.ans === v;
          const chosen = graded ? (a && a.ans) : (trace ? trace.ans : (a && a.ans));
          const isSelWrong = !isAns && chosen === v && (graded || !!trace || inExam);
          const cls = isAns ? " correct" : (isSelWrong ? " wrong" : "");
          h += '<div class="oe-item' + cls + '"><b>' + v + "</b>" + (isAns ? '<span class="oe-tag">✓ 正确</span>' : (isSelWrong ? '<span class="oe-tag">✗ 所选错误</span>' : "")) + "<br>" + U.esc(q.oe[v] || "") + "</div>";
        });
        h += "</div>";
      }
      if (q.exp) h += '<h4>📝 答案解析</h4><div class="exp-box">' + U.esc(q.exp) + "</div>";
      const card = S.card(q.kpId);
      const note = q.kpNote || (card ? card.digest : "");
      if (note || card) {
        h += '<div class="kp-digest"><div class="kd-t"><span>💡 知识点摘要' + (card ? " · " + U.esc(card.title) : "") + "</span></div>" +
          '<div class="kd-b">' + U.esc(note) + "</div>" +
          (card ? '<button class="kd-link" data-open-kp="' + card.id + '" data-qid="' + q.id + '">📖 查看完整知识点 →</button>' : "") +
          "</div>";
      }
      h += "</div>";
    }
    h += "</article>";
    return h;
  }

  Q._renderCard = renderCard;

  V.paper = function (params) {
    S.loadPaper();
    const p = S.paper;
    if (!p) {
      return {
        topbar: tb(false, "做题", ""),
        html: '<div class="empty"><span class="ei">📝</span>当前还没有试卷<br><span class="tiny">去「题库」选择章节练习，或「自由组卷」生成一份临时试卷</span>' +
          '<div class="btn-row" style="margin-top:1rem"><button class="btn primary" data-go="#/build">自由组卷</button><button class="btn" data-go="#/bank">去题库</button></div></div>',
        onMount() {},
      };
    }
    if (params && params.i !== undefined) {
      const i = parseInt(params.i, 10);
      if (i >= 0 && i < p.qids.length && i !== p.idx) { p.idx = i; S.savePaper(); }
      // 应用「返回第 i 题」后立即清掉查询参数，避免之后每次重渲染都被拉回该题
      try { history.replaceState(null, "", "#/paper"); } catch (e) {}
    }
    const total = p.qids.length;
    if (p.idx < 0 || p.idx >= total) p.idx = 0;
    const qid = p.qids[p.idx];
    const q = S.question(qid);
    const inExam = p.mode === "exam";
    const review = inExam && p.submitted;

    let top = '<div class="paper-top">' +
      '<span class="chip ' + (review ? "ok" : (inExam ? "warn" : "blue")) + '">' + (review ? "已交卷 · 解析回顾" : (inExam ? "考试模式" : "练习模式")) + "</span>" +
      (review ? '<span class="chip">得分率 ' + Q.score(p).rate + '%</span><button class="text-btn small" data-redo="1">再做一遍</button>' : "") +
      (inExam && !p.submitted ? '<span class="chip">不显示对错与解析</span>' : "") +
      '<span style="flex:1"></span>' +
      (inExam && !p.submitted ? '<span class="timer" data-timer>00:00</span>' : "") +
      '<span class="pt-count">' + (p.idx + 1) + " / " + total + "</span></div>";

    const html = top + '<div id="q-wrap">' + renderCard(q, p.idx, total, p) + "</div>" +
      '<p class="swipe-hint">← 左右滑动屏幕切换题目 · 点下方「答题卡」可跳到任意一题 →</p>';

    const barHtml =
      '<button class="btn" data-prev' + (p.idx === 0 ? " disabled" : "") + ">‹ 上一题</button>" +
      '<button class="btn mid primary" data-sheet>答题卡 <span>' + (p.idx + 1) + "/" + total + "</span></button>" +
      (inExam && !p.submitted
        ? '<button class="btn bad" data-submit>交卷</button>'
        : '<button class="btn" data-next' + (p.idx === total - 1 ? " disabled" : "") + ">下一题 ›</button>");

    const v = {
      topbar: tb(false, p.title, (p.idx + 1) + "/" + total, '<button class="text-btn" data-nav="exit-paper">退出</button>'),
      html: html,
      paperBar: barHtml,
      onMount(el) {
        const bar = U.el.paperbar;
        /* 计时器 */
        if (inExam && !p.submitted) {
          const tick = () => {
            const t = U.$("[data-timer]", el);
            if (t) t.textContent = U.fmtClock((Date.now() - p.startedAt) / 1000);
          };
          tick();
          v._timer = setInterval(tick, 1000);
        }
        /* 点击事件 */
        el.addEventListener("click", (e) => {
          const qidNow = S.paper.qids[S.paper.idx];
          const opt = e.target.closest("[data-opt]");
          if (opt) { selectOption(qidNow, opt.dataset.opt); return; }
          const cm = e.target.closest("[data-confirm-multi]");
          if (cm) { confirmMulti(qidNow); return; }
          const jd = e.target.closest("[data-judge]");
          if (jd) { answerJudge(qidNow, jd.dataset.judge); return; }
          const rv = e.target.closest("[data-reveal]");
          if (rv) { Q.flushDraft(qidNow); revealSubjective(qidNow); return; }
          const sf = e.target.closest("[data-self]");
          if (sf) { Q.flushDraft(qidNow); selfJudge(qidNow, sf.dataset.self === "1"); return; }
          const fv = e.target.closest("[data-fav]");
          if (fv) { Q.flushDraft(qidNow); const on = S.toggleFav(fv.dataset.fav); U.toast(on ? "已收藏" : "已取消收藏"); App.reload(); return; }
          const ed = e.target.closest("[data-edit-q]");
          if (ed) { Q.flushDraft(qidNow); V.editQuestionModal(ed.dataset.editQ); return; }
          const kp = e.target.closest("[data-open-kp]");
          if (kp) {
            Q.flushDraft(qidNow);
            const card = S.cardById[kp.dataset.openKp];
            if (!card) { U.toast("未找到关联知识点卡片"); return; }
            location.hash = "#/learn/" + card._ch + "/" + card._sec + "?from=q&qi=" + encodeURIComponent(kp.dataset.qid || qidNow) + "&card=" + card.id;
            return;
          }
          const rd = e.target.closest("[data-redo]");
          if (rd) {
            U.confirm("再做一遍", "将清空本次试卷的作答与判分，重新开始一次" + (inExam ? "考试" : "练习") + "，是否继续？", "重新开始").then((ok) => {
              if (!ok) return;
              p.ans = {}; p.draft = {}; p.reveal = {}; p.trace = {}; p.submitted = false; p.idx = 0; p.startedAt = Date.now(); p.finishedAt = 0;
              S.applyAnswerTraces(p);
              S.savePaper(); App.reload({ keepScroll: false });
            });
            return;
          }
        });
        el.addEventListener("input", (e) => {
          const t = e.target.closest("[data-draft-qid]");
          if (t) Q.flushDraft(t.dataset.draftQid);
        });
        /* 底部栏 */
        if (bar) {
          bar.onclick = (e) => {
            if (e.target.closest("[data-prev]")) { Q.flushDraft(S.paper.qids[S.paper.idx]); Q.go(-1); }
            else if (e.target.closest("[data-next]")) { Q.flushDraft(S.paper.qids[S.paper.idx]); Q.go(1); }
            else if (e.target.closest("[data-sheet]")) { Q.flushDraft(S.paper.qids[S.paper.idx]); Q.openSheet(); }
            else if (e.target.closest("[data-submit]")) { Q.flushDraft(S.paper.qids[S.paper.idx]); Q.submitPaper(); }
          };
        }
        /* 滑动手势 */
        const wrap = U.$("#q-wrap", el);
        const card = U.$(".q-card", el);
        let sx = 0, sy = 0, tracking = false, horiz = false;
        if (wrap && card) {
          wrap.addEventListener("touchstart", (e) => {
            if (e.touches.length !== 1) return;
            if (e.target.closest("input,textarea,select")) return;
            sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; horiz = false;
            card.style.transition = "none";
          }, { passive: true });
          wrap.addEventListener("touchmove", (e) => {
            if (!tracking) return;
            const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
            if (!horiz && Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 12) horiz = true;
            if (horiz) card.style.transform = "translateX(" + (dx * 0.55) + "px)";
          }, { passive: true });
          wrap.addEventListener("touchend", (e) => {
            if (!tracking) return;
            tracking = false; card.style.transition = ""; card.style.transform = "";
            if (!horiz) return;
            const dx = e.changedTouches[0].clientX - sx;
            if (dx < -55) Q.go(1); else if (dx > 55) Q.go(-1);
          }, { passive: true });
          wrap.addEventListener("touchcancel", () => { tracking = false; card.style.transition = ""; card.style.transform = ""; });
        }
        /* 键盘 */
        const onKey = (e) => {
          if (U.isModalOpen()) return;
          const t = e.target;
          if (t && t.closest && t.closest("input,textarea,select")) return;
          if (e.key === "ArrowLeft") Q.go(-1);
          else if (e.key === "ArrowRight") Q.go(1);
        };
        document.addEventListener("keydown", onKey);
        v._onKey = onKey;
      },
      unmount() {
        if (v._timer) clearInterval(v._timer);
        if (v._onKey) document.removeEventListener("keydown", v._onKey);
        const bar = U.el.paperbar;
        if (bar) bar.onclick = null;
      },
    };
    return v;
  };

  /* ================= 错题本 / 收藏 ================= */
  let wrongFilter = "all", wrongTab = "wrong";
  V.wrong = function (params) {
    if (params && params.tab === "fav") wrongTab = "fav";
    const p = S.profile;
    const tab = wrongTab;
    const html0 = '<div class="seg" style="margin-bottom:.75rem">' +
      '<button data-wtab="wrong"' + (tab === "wrong" ? ' class="on"' : "") + ">错题本（" + Object.keys(p.wrong).filter((id) => S.qById[id]).length + "）</button>" +
      '<button data-wtab="fav"' + (tab === "fav" ? ' class="on"' : "") + ">收藏（" + Object.keys(p.fav).filter((id) => S.qById[id]).length + "）</button></div>";

    let html = html0;
    const ids = Object.keys(tab === "wrong" ? p.wrong : p.fav).filter((id) => S.qById[id])
      .sort((a, b) => ((tab === "wrong" ? p.wrong : p.fav)[b] || 0) - ((tab === "wrong" ? p.wrong : p.fav)[a] || 0));

    if (tab === "wrong" && ids.length) {
      ids.forEach((id) => {
        const q = S.qById[id];
        if (wrongFilter !== "all" && q.chapter !== wrongFilter) return;
        const m = S.question(id);
        html += '<div class="card" style="padding:.75rem .85rem"><div class="wrong-item"><div class="wi-main">' +
          '<div class="row wrap" style="gap:.3rem;margin-bottom:.3rem"><span class="chip blue">' + S.TYPE_NAME[m.type] + "</span><span class=\"chip\">" + U.esc(m.src) + " #" + m.num + "</span></div>" +
          '<div class="wi-stem">' + U.esc(m.stem) + "</div></div></div>" +
          '<div class="btn-row" style="margin-top:.55rem"><button class="btn small" data-single="' + id + '">重做</button><button class="btn small ghost" data-rm="' + id + '">移出错题本</button></div></div>';
      });
    } else if (tab === "fav" && ids.length) {
      ids.forEach((id) => {
        const m = S.question(id);
        html += '<div class="card" style="padding:.75rem .85rem"><div class="wrong-item"><div class="wi-main">' +
          '<div class="row wrap" style="gap:.3rem;margin-bottom:.3rem"><span class="chip blue">' + S.TYPE_NAME[m.type] + "</span><span class=\"chip\">" + U.esc(m.src) + " #" + m.num + "</span></div>" +
          '<div class="wi-stem">' + U.esc(m.stem) + "</div></div></div>" +
          '<div class="btn-row" style="margin-top:.55rem"><button class="btn small" data-single="' + id + '">练习</button><button class="btn small ghost" data-unfav="' + id + '">取消收藏</button></div></div>';
      });
    } else {
      html += tab === "wrong"
        ? '<div class="empty"><span class="ei">🎉</span>错题本是空的<br><span class="tiny">做错的题会自动收录到这里，也可以重做后移除</span></div>'
        : '<div class="empty"><span class="ei">⭐</span>还没有收藏题目<br><span class="tiny">做题时点击右上角「☆ 收藏」即可加入</span></div>';
    }

    return {
      topbar: tb(false, tab === "wrong" ? "错题本" : "我的收藏", ""),
      html: html,
      onMount(el) {
        el.addEventListener("click", (e) => {
          const wt = e.target.closest("[data-wtab]");
          if (wt) { wrongTab = wt.dataset.wtab; wrongFilter = "all"; App.reload({ keepScroll: false }); return; }
          const sg = e.target.closest("[data-single]");
          if (sg) { V.startSingle(sg.dataset.single); return; }
          const rm = e.target.closest("[data-rm]");
          if (rm) { S.removeWrong(rm.dataset.rm); U.toast("已移出错题本"); App.reload(); return; }
          const uf = e.target.closest("[data-unfav]");
          if (uf) { S.toggleFav(uf.dataset.unfav); U.toast("已取消收藏"); App.reload(); }
        });
      },
    };
  };
})();
