/* state.js — data indices, profiles (A/B), overrides, settings, paper session, gist sync */
(function () {
  const U = window.U;
  const S = (window.S = {});
  const pname = window.profileName || function (id) { return id; };

  const LS_PROFILE = "jz_profile_";
  const LS_ACTIVE = "jz_active_profile";
  const LS_WHO = "jz_who";
  const LS_SETTINGS = "jz_settings";
  const LS_GIST = "jz_gist_cfg";
  const LS_PAPER = "jz_paper_sess";
  S.PROFILE_IDS = ["A", "B"];

  /* ---------------- static data ---------------- */
  S.course = window.COURSE || {};
  S.kp = window.KP || {};
  S.questions = window.QUESTIONS || [];
  S.TYPE_NAME = { single: "单选", multi: "多选", judge: "判断", blank: "填空", short: "简答" };
  S.TYPE_ORDER = ["single", "multi", "judge", "blank", "short"];

  S.qById = {};
  S.questions.forEach((q) => { S.qById[q.id] = q; });
  S.chapters = (S.course.chapterOrder || []).map((id) => S.kp[id]).filter(Boolean);
  S.chapterById = {};
  S.sectionById = {};
  S.sectionChapter = {};
  S.cardById = {};
  S.cards = [];
  S.sections = [];
  S.chapters.forEach((ch) => {
    S.chapterById[ch.id] = ch;
    ch.sections.forEach((sec) => {
      sec._ch = ch.id;
      S.sectionById[sec.id] = sec;
      S.sectionChapter[sec.id] = ch;
      S.sections.push(sec);
      sec.cards.forEach((c) => { c._ch = ch.id; c._sec = sec.id; S.cardById[c.id] = c; S.cards.push(c); });
    });
  });

  S.sectionQuestions = function (secId) {
    return S.questions.filter((q) => q.section === secId);
  };
  S.chapterQuestions = function (chId) {
    return S.questions.filter((q) => q.chapter === chId);
  };
  S.midterm = S.course.midterm || { id: "midterm", title: "章节测试 1–3", short: "综合测试 1-3", intro: "" };
  S.sectionLabel = function (sec) {
    const ch = S.sectionChapter[sec.id];
    return sec.num ? (sec.num + " " + sec.title) : (ch ? ch.title : sec.title);
  };
  S.secShort = function (sec) {
    const ch = S.sectionChapter[sec.id];
    if (sec.num) return sec.num;
    return ch ? ch.short : sec.id;
  };

  /* ---------------- profile storage ---------------- */
  function blankProfile() {
    return { version: 1, updatedAt: 0, read: {}, overrides: { kp: {}, q: {} }, answered: {}, wrong: {}, fav: {} };
  }
  S.blankProfile = blankProfile;
  function normalizeProfile(p) {
    const b = blankProfile();
    if (!p || typeof p !== "object") return b;
    const out = Object.assign(b, p);
    out.read = (p.read && typeof p.read === "object") ? p.read : {};
    out.answered = (p.answered && typeof p.answered === "object") ? p.answered : {};
    out.wrong = (p.wrong && typeof p.wrong === "object") ? p.wrong : {};
    out.fav = (p.fav && typeof p.fav === "object") ? p.fav : {};
    out.overrides = (p.overrides && typeof p.overrides === "object") ? p.overrides : { kp: {}, q: {} };
    out.overrides.kp = out.overrides.kp || {};
    out.overrides.q = out.overrides.q || {};
    // prune unknown ids
    Object.keys(out.read).forEach((k) => { if (!S.cardById[k]) delete out.read[k]; });
    Object.keys(out.answered).forEach((k) => { if (!S.qById[k]) delete out.answered[k]; });
    Object.keys(out.wrong).forEach((k) => { if (!S.qById[k]) delete out.wrong[k]; });
    Object.keys(out.fav).forEach((k) => { if (!S.qById[k]) delete out.fav[k]; });
    return out;
  }
  S.normalizeProfile = normalizeProfile;

  S.profileId = function () {
    let id = "A";
    try { id = localStorage.getItem(LS_ACTIVE) || "A"; } catch (e) {}
    return id === "B" ? "B" : "A";
  };
  S.getProfile = function (id) {
    id = id || S.profileId();
    let raw = null;
    try { raw = localStorage.getItem(LS_PROFILE + id); } catch (e) {}
    let p = null;
    if (raw) { try { p = JSON.parse(raw); } catch (e) { p = null; } }
    return normalizeProfile(p);
  };
  S.saveProfile = function (p) {
    p = p || S.profile;
    p.updatedAt = Date.now();
    S.profile = p;
    try { localStorage.setItem(LS_PROFILE + S.profileId(), JSON.stringify(p)); } catch (e) { U.toast("本地保存失败：存储空间可能不足"); }
    if (S._afterSave) { try { S._afterSave(); } catch (e) {} }
    return p;
  };
  S.switchProfile = function (id) {
    id = id === "B" ? "B" : "A";
    try { localStorage.setItem(LS_WHO, id); localStorage.setItem(LS_ACTIVE, id); } catch (e) {}
    S.profile = S.getProfile(id);
    return S.profile;
  };
  S.replaceProfile = function (id, obj) {
    const p = normalizeProfile(obj);
    p.updatedAt = Date.now();
    try { localStorage.setItem(LS_PROFILE + id, JSON.stringify(p)); } catch (e) {}
    if (id === S.profileId()) S.profile = p;
    return p;
  };
  S.clearProfile = function (id) {
    return S.replaceProfile(id || S.profileId(), blankProfile());
  };

  /* ---------------- identity：两个人，两份档案，界面分开 ---------------- */
  /** 本设备绑定的身份（"A" | "B" | ""）。为空时进入「选择档案」页 */
  S.who = function () {
    try { const v = localStorage.getItem(LS_WHO); return v === "A" || v === "B" ? v : ""; } catch (e) { return ""; }
  };
  S.setWho = function (id) {
    id = id === "B" ? "B" : "A";
    try { localStorage.setItem(LS_WHO, id); localStorage.setItem(LS_ACTIVE, id); } catch (e) {}
    S.profile = S.getProfile(id);
    return S.profile;
  };
  S.clearWho = function () {
    try { localStorage.removeItem(LS_WHO); } catch (e) {}
  };
  /** 专属入口链接 index.html?p=A / ?p=B（或 a.html / b.html）只生效一次：写入本机身份后从地址栏去掉参数 */
  S.applyUrlWho = function () {
    let p = "";
    try {
      const q = U.qs(location.search || "");
      p = String(q.p || q.who || "").toUpperCase();
      if (!p && location.hash && location.hash.indexOf("?") >= 0) {
        const hq = U.qs(location.hash.slice(location.hash.indexOf("?") + 1));
        p = String(hq.p || hq.who || "").toUpperCase();
      }
    } catch (e) {}
    if (p !== "A" && p !== "B") return "";
    S.setWho(p);
    try {
      const url = new URL(location.href);
      url.searchParams.delete("p"); url.searchParams.delete("who");
      if (url.hash.indexOf("?") >= 0) {
        const hp = url.hash.slice(1).split("?");
        const hq = new URLSearchParams(hp[1] || "");
        hq.delete("p"); hq.delete("who");
        const rest = hq.toString();
        url.hash = "#" + hp[0] + (rest ? "?" + rest : "");
      }
      history.replaceState(null, "", url.pathname + (url.search || "") + (url.hash || ""));
    } catch (e) {}
    return p;
  };

  /* ---------------- settings (global) ---------------- */
  S.settings = { theme: "auto", fs: 16 };
  S.loadSettings = function () {
    try {
      const raw = localStorage.getItem(LS_SETTINGS);
      if (raw) Object.assign(S.settings, JSON.parse(raw));
    } catch (e) {}
    S.applySettings();
  };
  S.saveSettings = function () {
    try { localStorage.setItem(LS_SETTINGS, JSON.stringify(S.settings)); } catch (e) {}
    S.applySettings();
  };
  S.applySettings = function () {
    const root = document.documentElement;
    let theme = S.settings.theme;
    if (theme === "auto") {
      theme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    }
    root.dataset.theme = theme;
    root.style.setProperty("--fs", (S.settings.fs || 16) + "px");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0f1420" : "#2563eb");
  };
  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (S.settings.theme === "auto") S.applySettings(); });
    } catch (e) {}
  }

  /* ---------------- overrides (edit text) ---------------- */
  S.card = function (cardId) {
    const c = S.cardById[cardId];
    if (!c) return null;
    const ov = S.profile && S.profile.overrides.kp[cardId];
    return ov ? Object.assign({}, c, ov) : c;
  };
  S.isCardEdited = (cardId) => !!(S.profile && S.profile.overrides.kp[cardId]);
  S.question = function (qid) {
    const q = S.qById[qid];
    if (!q) return null;
    const ov = S.profile && S.profile.overrides.q[qid];
    if (!ov) return q;
    const m = Object.assign({}, q, ov);
    if (ov.opts) m.opts = Object.assign({}, q.opts, ov.opts);
    if (ov.oe) m.oe = Object.assign({}, q.oe, ov.oe);
    return m;
  };
  S.isQEdited = (qid) => !!(S.profile && S.profile.overrides.q[qid]);
  S.saveCardOverride = function (cardId, patch) {
    const o = S.profile.overrides.kp;
    o[cardId] = Object.assign({}, o[cardId] || {}, patch);
    // drop entries equal to original
    const orig = S.cardById[cardId];
    Object.keys(o[cardId]).forEach((k) => { if (o[cardId][k] === orig[k]) delete o[cardId][k]; });
    if (!Object.keys(o[cardId]).length) delete o[cardId];
    S.saveProfile();
  };
  S.revertCard = function (cardId) {
    delete S.profile.overrides.kp[cardId];
    S.saveProfile();
  };
  S.saveQOverride = function (qid, patch) {
    const o = S.profile.overrides.q;
    o[qid] = Object.assign({}, o[qid] || {}, patch);
    if (patch.opts) o[qid].opts = Object.assign({}, o[qid].opts || {}, patch.opts);
    if (patch.oe) o[qid].oe = Object.assign({}, o[qid].oe || {}, patch.oe);
    const orig = S.qById[qid];
    Object.keys(o[qid]).forEach((k) => {
      const v = o[qid][k];
      if (k === "opts" || k === "oe") {
        if (v && typeof v === "object" && !Object.keys(v).length) delete o[qid][k];
        else if (JSON.stringify(v) === JSON.stringify(orig[k])) delete o[qid][k];
      } else if (v === orig[k]) delete o[qid][k];
    });
    if (!Object.keys(o[qid]).length) delete o[qid];
    S.saveProfile();
  };
  S.revertQuestion = function (qid) {
    delete S.profile.overrides.q[qid];
    S.saveProfile();
  };

  /* ---------------- progress / answers ---------------- */
  S.isRead = (cardId) => !!(S.profile && S.profile.read[cardId]);
  S.toggleRead = function (cardId) {
    const r = S.profile.read;
    if (r[cardId]) delete r[cardId]; else r[cardId] = Date.now();
    S.saveProfile();
    return !!r[cardId];
  };
  S.isFav = (qid) => !!(S.profile && S.profile.fav[qid]);
  S.toggleFav = function (qid) {
    const f = S.profile.fav;
    if (f[qid]) delete f[qid]; else f[qid] = Date.now();
    S.saveProfile();
    return !!f[qid];
  };
  S.removeWrong = function (qid) {
    delete S.profile.wrong[qid];
    const a = S.profile.answered[qid];
    if (a) { a.removedWrong = true; }
    S.saveProfile();
  };
  /** record graded answer into profile (last-answer stats + wrong book) */
  S.recordAnswer = function (qid, userName, correct) {
    const p = S.profile;
    p.answered[qid] = { ans: userName, c: correct === true, t: Date.now() };
    if (correct === false) {
      if (!p.wrong[qid]) p.wrong[qid] = Date.now();
    } else if (correct === true) {
      delete p.wrong[qid];
    }
    S.saveProfile();
  };
  /** 把当前档案中“做过的题”复制到练习卷的只读痕迹区；重新作答会照常覆盖档案记录 */
  S.applyAnswerTraces = function (paper) {
    if (!paper || !Array.isArray(paper.qids)) return paper;
    paper.trace = {};
    if ((paper.mode || "practice") !== "practice") return paper;
    paper.draft = paper.draft || {};
    paper.qids.forEach((id) => {
      const prev = S.profile && S.profile.answered ? S.profile.answered[id] : null;
      if (!prev) return;
      paper.trace[id] = { ans: prev.ans, c: prev.c === true, t: prev.t || 0 };
      const q = S.qById[id];
      if (!q || (q.type !== "blank" && q.type !== "short")) return;
      const current = paper.draft[id];
      const hasDraft = Array.isArray(current)
        ? current.some((v) => String(v == null ? "" : v).trim() !== "")
        : (current != null && String(current).trim() !== "");
      if (hasDraft) return;
      if (q.type === "blank") {
        paper.draft[id] = Array.isArray(prev.ans)
          ? prev.ans.slice()
          : [prev.ans == null ? "" : String(prev.ans)];
      } else {
        paper.draft[id] = prev.ans == null ? "" : String(prev.ans);
      }
    });
    return paper;
  };
  S.statsOf = function (ids) {
    const p = S.profile;
    let done = 0, correct = 0;
    ids.forEach((id) => {
      const a = p.answered[id];
      if (a) { done++; if (a.c) correct++; }
    });
    return { total: ids.length, done: done, correct: correct, rate: done ? Math.round((correct / done) * 100) : 0 };
  };
  S.sectionStats = function (sec) {
    const qids = S.sectionQuestions(sec.id).map((q) => q.id);
    const st = S.statsOf(qids);
    st.cards = sec.cards.length;
    st.read = sec.cards.filter((c) => S.isRead(c.id)).length;
    return st;
  };
  S.chapterStats = function (ch) {
    const qids = S.chapterQuestions(ch.id).map((q) => q.id);
    const st = S.statsOf(qids);
    const cards = [];
    ch.sections.forEach((s) => s.cards.forEach((c) => cards.push(c.id)));
    st.cards = cards.length;
    st.read = cards.filter((id) => S.isRead(id)).length;
    return st;
  };
  S.overallStats = function () {
    const qids = S.questions.map((q) => q.id);
    const st = S.statsOf(qids);
    st.cards = S.cards.length;
    st.read = S.cards.filter((c) => S.isRead(c.id)).length;
    st.wrong = Object.keys(S.profile.wrong).filter((id) => S.qById[id]).length;
    st.fav = Object.keys(S.profile.fav).filter((id) => S.qById[id]).length;
    return st;
  };

  /* ---------------- paper (session) ---------------- */
  S.paper = null;
  S.loadPaper = function () {
    let p = null;
    try { p = JSON.parse(sessionStorage.getItem(LS_PAPER) || "null"); } catch (e) {}
    if (p && Array.isArray(p.qids) && p.qids.length && p.qids.every((id) => S.qById[id])) {
      if (!p.trace) S.applyAnswerTraces(p);
      S.paper = p;
    }
    else S.paper = null;
    return S.paper;
  };
  S.savePaper = function () {
    try {
      if (S.paper) sessionStorage.setItem(LS_PAPER, JSON.stringify(S.paper));
      else sessionStorage.removeItem(LS_PAPER);
    } catch (e) {}
  };
  S.createPaper = function (opts) {
    // opts: {qids:[], mode:'practice'|'exam', title, shuffleOpts, sources}
    const qOrder = {};
    opts.qids.forEach((id) => {
      const q = S.qById[id];
      if (!q) return;
      const keys = q.type === "judge" ? ["A", "B"] : Object.keys(q.opts || {});
      qOrder[id] = opts.shuffleOpts ? U.shuffle(keys) : keys;
    });
    S.paper = {
      id: U.uid(), mode: opts.mode || "practice", title: opts.title || "临时试卷",
      qids: opts.qids.slice(), qOrder: qOrder, ans: {}, draft: {}, trace: {}, idx: 0,
      submitted: false, startedAt: Date.now(), finishedAt: 0,
    };
    S.applyAnswerTraces(S.paper);
    S.savePaper();
    return S.paper;
  };
  S.clearPaper = function () { S.paper = null; S.savePaper(); };

  /* ---------------- backup / import ---------------- */
  S.exportProfile = function (id) {
    id = id || S.profileId();
    const p = S.getProfile(id);
    p.exportedAt = Date.now();
    p.exportProfile = id;
    p.app = "jz-study";
    return JSON.stringify(p, null, 1);
  };
  S.importProfileText = function (text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error("文件不是有效的 JSON"); }
    if (!obj || typeof obj !== "object" || (!obj.read && !obj.answered && !obj.overrides && !obj.wrong)) {
      throw new Error("文件内容不是本网站的档案备份");
    }
    const p = S.replaceProfile(S.profileId(), obj);
    return p;
  };

  /* ---------------- GitHub Gist：同一份 Gist，两份档案一起云同步 ---------------- */
  S.gistCfg = function () {
    let c = { token: "", gistId: "", lastSync: 0, auto: true, info: {} };
    try {
      const raw = localStorage.getItem(LS_GIST);
      if (raw) Object.assign(c, JSON.parse(raw));
    } catch (e) {}
    if (!c.gistId && window.CLOUD && window.CLOUD.gistId) c.gistId = window.CLOUD.gistId;
    if (typeof c.auto !== "boolean") c.auto = true;
    if (!c.info || typeof c.info !== "object") c.info = {};
    return c;
  };
  S.saveGistCfg = function (c) {
    try { localStorage.setItem(LS_GIST, JSON.stringify(c)); } catch (e) {}
  };
  function gistFileName(id) { return "jz-study-profile-" + id + ".json"; }
  S.gistFileName = gistFileName;

  function hasLocalProfile(id) { try { return localStorage.getItem(LS_PROFILE + id) != null; } catch (e) { return false; } }
  S.hasLocalProfile = hasLocalProfile;
  function readLocalProfile(id) {
    if (!hasLocalProfile(id)) return null;
    let p = null;
    try { p = JSON.parse(localStorage.getItem(LS_PROFILE + id)); } catch (e) {}
    return normalizeProfile(p);
  }
  function writeLocalProfile(id, p) {
    p = normalizeProfile(p);
    try { localStorage.setItem(LS_PROFILE + id, JSON.stringify(p)); } catch (e) {}
    if (id === S.profileId()) S.profile = p;
    return p;
  }
  function profileHasData(p) {
    if (!p) return false;
    return Object.keys(p.answered).length > 0 || Object.keys(p.read).length > 0 ||
      Object.keys(p.wrong).length > 0 || Object.keys(p.fav).length > 0 ||
      Object.keys(p.overrides.kp || {}).length > 0 || Object.keys(p.overrides.q || {}).length > 0;
  }
  async function ghFetch(url, method, token, body) {
    let res;
    try {
      res = await fetch(url, {
        method: method || "GET",
        headers: {
          "Authorization": "Bearer " + token,
          "Accept": "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new Error("网络请求失败（无法连接 GitHub）");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      let msg = (data && data.message) ? data.message : ("HTTP " + res.status);
      if (res.status === 401) msg = "Token 无效或已过期（401）";
      else if (res.status === 404) msg = "找不到 Gist（请检查 Gist ID）";
      else if (res.status === 403) msg = "没有权限或请求过于频繁（" + msg + "）";
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }
  async function gistReadFiles(gistId, token) {
    const data = await ghFetch("https://api.github.com/gists/" + encodeURIComponent(gistId), "GET", token);
    const out = { A: null, B: null, files: (data && data.files) || {} };
    for (const id of S.PROFILE_IDS) {
      const f = out.files[gistFileName(id)];
      if (!f) continue;
      let content = f.content;
      if (f.truncated && f.raw_url) {
        const r = await fetch(f.raw_url);
        content = await r.text();
      }
      try {
        const o = JSON.parse(content);
        if (o && typeof o === "object") out[id] = normalizeProfile(o);
      } catch (e) {}
    }
    return out;
  }

  /** 双向同步：两份档案一起对齐（每个档案各自比较 updatedAt，较新的那份生效）
   *  - 云端较新 → 拉取到本机（A、B 都拉）
   *  - 本机较新 → 上传到 Gist（A、B 都传）
   *  - 还没配置 Gist ID 时，自动新建一个私有 Gist 并把本机已有档案放进去 */
  let _gistSyncing = null;
  S.gistSync = function () {
    if (_gistSyncing) return _gistSyncing;
    _gistSyncing = (async function () {
      const cfg = S.gistCfg();
      const token = (cfg.token || "").trim();
      if (!token) throw new Error("请先填写 GitHub Token");
      const me = S.who() || S.profileId();
      const gistId0 = (cfg.gistId || "").trim();
      const local = {};
      S.PROFILE_IDS.forEach((id) => { local[id] = readLocalProfile(id); });

      // 1) 还没有 Gist：新建一个私有 Gist，本机已有档案（至少自己的）一起放进去
      if (!gistId0) {
        const files = {}, seeded = [];
        S.PROFILE_IDS.forEach((id) => {
          const p = local[id] || (id === me ? (local[me] = blankProfile()) : null);
          if (p) { files[gistFileName(id)] = { content: JSON.stringify(p, null, 1) }; seeded.push(id); }
        });
        const data = await ghFetch("https://api.github.com/gists", "POST", token, {
          description: "计组学习 · 双人学习档案（小猫 / 兔子各一份，一起云同步）",
          public: false,
          files: files,
        });
        cfg.gistId = data.id;
        cfg.lastSync = Date.now();
        cfg.info = {};
        S.PROFILE_IDS.forEach((id) => { cfg.info[id] = local[id] ? (local[id].updatedAt || 0) : 0; });
        S.saveGistCfg(cfg);
        return { gistId: data.id, created: true, pulled: [], pushed: seeded };
      }

      // 2) 读取云端两份档案，逐个比较 updatedAt
      const remote = await gistReadFiles(gistId0, token);
      const pulled = [], pushed = [], patch = {};
      S.PROFILE_IDS.forEach((id) => {
        const r = remote[id], l = local[id];
        const rt = r ? (r.updatedAt || 0) : -1;
        const lt = l ? (l.updatedAt || 0) : -1;
        if (r && rt > lt) { writeLocalProfile(id, r); pulled.push(id); return; }
        if (l && (lt > rt || (!r && (id === me || lt > 0 || profileHasData(l))))) {
          patch[gistFileName(id)] = { content: JSON.stringify(l, null, 1) };
          pushed.push(id);
        }
      });
      if (pushed.length) {
        await ghFetch("https://api.github.com/gists/" + encodeURIComponent(gistId0), "PATCH", token, { files: patch });
      }
      cfg.gistId = gistId0;
      cfg.lastSync = Date.now();
      const info = {};
      S.PROFILE_IDS.forEach((id) => {
        const r = remote[id], l = local[id];
        info[id] = Math.max(r ? (r.updatedAt || 0) : 0, l ? (l.updatedAt || 0) : 0);
      });
      cfg.info = info;
      S.saveGistCfg(cfg);
      return { gistId: gistId0, created: false, pulled: pulled, pushed: pushed };
    })();
    return _gistSyncing.finally(function () { _gistSyncing = null; });
  };

  /** 强制上传：只覆盖云端「我的档案」文件 */
  S.gistPush = async function () {
    const cfg = S.gistCfg();
    const token = (cfg.token || "").trim();
    if (!token) throw new Error("请先填写 GitHub Token");
    const id = S.who() || S.profileId();
    const fname = gistFileName(id);
    const content = JSON.stringify(readLocalProfile(id) || blankProfile(), null, 1);
    let gistId = (cfg.gistId || "").trim();
    if (!gistId) {
      const data = await ghFetch("https://api.github.com/gists", "POST", token, {
        description: "计组学习 · 双人学习档案（小猫 / 兔子各一份，一起云同步）",
        public: false,
        files: { [fname]: { content: content } },
      });
      gistId = data.id;
    } else {
      await ghFetch("https://api.github.com/gists/" + encodeURIComponent(gistId), "PATCH", token, {
        files: { [fname]: { content: content } },
      });
    }
    cfg.gistId = gistId;
    cfg.lastSync = Date.now();
    S.saveGistCfg(cfg);
    return { gistId: gistId, file: fname };
  };

  /** 强制拉取：只用云端「我的档案」文件覆盖本机自己的档案 */
  S.gistPull = async function () {
    const cfg = S.gistCfg();
    const token = (cfg.token || "").trim();
    if (!token) throw new Error("请先填写 GitHub Token");
    const gistId = (cfg.gistId || "").trim();
    if (!gistId) throw new Error("请先填写 Gist ID（或先同步一次以自动创建）");
    const id = S.who() || S.profileId();
    const fname = gistFileName(id);
    const data = await ghFetch("https://api.github.com/gists/" + encodeURIComponent(gistId), "GET", token);
    const f = data && data.files ? data.files[fname] : null;
    if (!f) throw new Error("云端 Gist 中没有" + pname(id) + "档案的备份文件（" + fname + "）");
    let content = f.content;
    if (f.truncated && f.raw_url) {
      const r = await fetch(f.raw_url);
      content = await r.text();
    }
    const obj = JSON.parse(content);
    if (!obj || typeof obj !== "object") throw new Error("云端文件内容无效");
    const p = normalizeProfile(obj);
    cfg.lastSync = Date.now();
    S.saveGistCfg(cfg);
    return p;
  };
  S.gistFetchRaw = S.gistPull;
})();
