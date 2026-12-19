/* md.js — small markdown renderer for knowledge cards */
(function () {
  const U = window.U;

  function inline(s) {
    s = U.esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    return s;
  }
  const RE_FIG = /^!\[(.*?)\]\((.+?)\)\s*$/;

  function renderTable(rows) {
    const cells = rows.map((r) => r.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
    if (cells.length > 1 && cells[1].every((c) => /^:?-{2,}:?$/.test(c))) cells.splice(1, 1);
    if (!cells.length) return "";
    let html = "<table>";
    cells.forEach((r, ri) => {
      const tag = ri === 0 ? "th" : "td";
      html += "<tr>" + r.map((c) => "<" + tag + ">" + inline(c) + "</" + tag + ">").join("") + "</tr>";
    });
    return html + "</table>";
  }

  function isBlockStart(t) {
    return !t || t.startsWith("### ") || t.startsWith(":::") || t.startsWith("|") ||
      /^[-*] /.test(t) || /^\d+[.、] /.test(t) || t.startsWith("> ") || RE_FIG.test(t);
  }

  function renderBlocks(lines) {
    const out = [];
    let i = 0, n = lines.length;
    while (i < n) {
      const t = lines[i].trim();
      if (!t) { i++; continue; }
      let m = /^:::(example|tip|pre)\s*(.*)$/.exec(t);
      if (m) {
        const kind = m[1], title = m[2] || "";
        let j = i + 1, inner = [];
        while (j < n && lines[j].trim() !== ":::") { inner.push(lines[j]); j++; }
        const head = kind === "example" ? "📘 例题" + (title ? "：" + title : "") :
          kind === "tip" ? "⚠️ 易错点" + (title ? "：" + title : "") : "📄 " + title;
        if (kind === "pre") {
          out.push('<div class="box pre"><div class="box-t">' + U.esc(head) + "</div>" + U.esc(inner.join("\n")) + "</div>");
        } else {
          out.push('<div class="box ' + kind + '"><div class="box-t">' + U.esc(head) + "</div>" + renderBlocks(inner) + "</div>");
        }
        i = j + 1; continue;
      }
      if (t.startsWith("### ")) { out.push("<h4>" + inline(t.slice(4)) + "</h4>"); i++; continue; }
      const fm = RE_FIG.exec(t);
      if (fm) {
        out.push('<figure><img loading="lazy" src="' + U.esc(fm[2]) + '" alt="' + U.esc(fm[1]) + '"><figcaption>' + inline(fm[1]) + "</figcaption></figure>");
        i++; continue;
      }
      if (t.startsWith("|")) {
        const rows = [];
        while (i < n && lines[i].trim().startsWith("|")) { rows.push(lines[i].trim()); i++; }
        out.push(renderTable(rows)); continue;
      }
      if (/^[-*] /.test(t)) {
        const items = [];
        while (i < n && /^\s*[-*] /.test(lines[i])) { items.push("<li>" + inline(lines[i].replace(/^\s*[-*] /, "")) + "</li>"); i++; }
        out.push("<ul>" + items.join("") + "</ul>"); continue;
      }
      if (/^\d+[.、] /.test(t)) {
        const oitems = [];
        while (i < n && /^\s*\d+[.、] /.test(lines[i])) { oitems.push("<li>" + inline(lines[i].replace(/^\s*\d+[.、] /, "")) + "</li>"); i++; }
        out.push("<ol>" + oitems.join("") + "</ol>"); continue;
      }
      if (t.startsWith("> ")) {
        const q = [];
        while (i < n && lines[i].trim().startsWith("> ")) { q.push(lines[i].trim().slice(2)); i++; }
        out.push("<blockquote>" + q.map(inline).join("<br>") + "</blockquote>"); continue;
      }
      const para = [t]; i++;
      while (i < n && !isBlockStart(lines[i].trim())) { para.push(lines[i].trim()); i++; }
      out.push("<p>" + para.map(inline).join("<br>") + "</p>");
    }
    return out.join("");
  }

  U.md = function (text) {
    if (!text) return "";
    return renderBlocks(String(text).replace(/\r\n?/g, "\n").split("\n"));
  };
})();