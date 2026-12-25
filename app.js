/* 热点轮动雷达 · 本地版 · 前端渲染（无依赖） */
(function () {
  "use strict";
  let D = window.__RADAR__ || null;
  const $ = (id) => document.getElementById(id);
  const RED = "#D93F3F", GREEN = "#1A9C6B", TEAL = "#0E9384", MUT = "#98A2B3";

  const n1 = (v) => (v == null || isNaN(v) ? "—" : Number(v).toFixed(1));
  const n2 = (v) => (v == null || isNaN(v) ? "—" : Number(v).toFixed(2));
  const sgn = (v, d = 2) => (v == null || isNaN(v) ? "—" : (v > 0 ? "+" : "") + Number(v).toFixed(d));
  const cls = (v) => (v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("on"), 1800);
  }

  /* ---------------------------------------------------------- 图表工具 */
  function lineChart(values, opts) {
    const o = opts || {};
    const w = 220, h = o.h || 70, pad = 6;
    const vals = values.map((v) => (v == null ? null : v));
    const nums = vals.filter((v) => v != null);
    if (!nums.length) return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%"></svg>`;
    let min = Math.min.apply(null, nums), max = Math.max.apply(null, nums);
    if (o.invert) { const t = min; min = -max; max = -t; }
    if (max - min < 1e-9) { max += 1; min -= 1; }
    const x = (i) => pad + (i / Math.max(vals.length - 1, 1)) * (w - pad * 2);
    const y = (v) => h - pad - ((o.invert ? -v : v) - min) / (max - min) * (h - pad * 2);
    let d = "", started = false;
    vals.forEach((v, i) => {
      if (v == null) { started = false; return; }
      d += (started ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1) + " ";
      started = true;
    });
    const col = o.color || TEAL;
    const area = d + `L${x(vals.length - 1).toFixed(1)} ${h - pad} L${x(0).toFixed(1)} ${h - pad} Z`;
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:100%">
      <path d="${area}" fill="${col}" opacity=".10"></path>
      <path d="${d}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></path>
      ${o.dots === false ? "" : vals.map((v, i) => v == null ? "" :
        `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="1.9" fill="${col}"></circle>`).join("")}
    </svg>`;
  }

  function klineChart(closes, w, h) {
    const pad = { l: 6, r: 6, t: 8, b: 16 };
    const min = Math.min.apply(null, closes), max = Math.max.apply(null, closes);
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const x = (i) => pad.l + (i / Math.max(closes.length - 1, 1)) * iw;
    const y = (v) => pad.t + (1 - (v - min) / Math.max(max - min, 1e-9)) * ih;
    let d = closes.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
    const up = closes[closes.length - 1] >= closes[0];
    const col = up ? RED : GREEN;
    const area = `${d} L${x(closes.length - 1).toFixed(1)} ${pad.t + ih} L${pad.l} ${pad.t + ih} Z`;
    const grid = [0, 0.5, 1].map((p) =>
      `<line x1="${pad.l}" x2="${w - pad.r}" y1="${(pad.t + ih * p).toFixed(1)}" y2="${(pad.t + ih * p).toFixed(1)}" stroke="#F0F2F5"></line>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%">${grid}
      <path d="${area}" fill="${col}" opacity=".08"></path>
      <path d="${d}" fill="none" stroke="${col}" stroke-width="1.9"></path>
      <text x="${w - pad.r}" y="${h - 3}" font-size="10" fill="${MUT}" text-anchor="end">${closes.length} 日</text>
    </svg>`;
  }

  function barChart(rows, opts) {
    const o = opts || {}, w = 700, h = 180, pad = { l: 8, r: 8, t: 10, b: 20 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b, mid = pad.t + ih / 2;
    const maxUp = Math.max.apply(null, rows.map((r) => r.zt).concat([1]));
    const maxDn = Math.max.apply(null, rows.map((r) => r.dt).concat([1]));
    const bw = Math.max(4, iw / rows.length * 0.55);
    let bars = "";
    rows.forEach((r, i) => {
      const cx = pad.l + (i + 0.5) * (iw / rows.length);
      const hz = (r.zt / maxUp) * (ih / 2 - 4);
      const hd = (r.dt / maxDn) * (ih / 2 - 4);
      bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(mid - hz).toFixed(1)}" width="${bw.toFixed(1)}" height="${hz.toFixed(1)}" rx="2" fill="${RED}" opacity=".85"></rect>`;
      bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${mid.toFixed(1)}" width="${bw.toFixed(1)}" height="${hd.toFixed(1)}" rx="2" fill="${GREEN}" opacity=".75"></rect>`;
      bars += `<text x="${cx.toFixed(1)}" y="${(h - 5).toFixed(1)}" font-size="9" fill="${MUT}" text-anchor="middle">${r.date.slice(0, 5)}</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:100%">
      ${bars}<line x1="${pad.l}" x2="${w - pad.r}" y1="${mid}" y2="${mid}" stroke="#E4E7EC"></line></svg>`;
  }

  function icChart(series) {
    const w = 480, h = 170, pad = { l: 26, r: 8, t: 10, b: 18 };
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    const vals = series.map((s) => s.ic);
    const amax = Math.max.apply(null, vals.map(Math.abs).concat([0.2]));
    const zero = pad.t + ih / 2;
    const x = (i) => pad.l + (i / Math.max(vals.length - 1, 1)) * iw;
    const y = (v) => zero - (v / amax) * (ih / 2 - 4);
    let bars = "";
    series.forEach((s, i) => {
      const y1 = y(s.ic), hz = Math.abs(zero - y1);
      bars += `<rect x="${(x(i) - 2.4).toFixed(1)}" y="${Math.min(y1, zero).toFixed(1)}" width="4.8" height="${Math.max(hz, 0.6).toFixed(1)}" rx="1.2" fill="${s.ic >= 0 ? RED : GREEN}" opacity=".8"></rect>`;
    });
    const line = series.map((s, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(s.ic).toFixed(1)).join(" ");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%">
      <line x1="${pad.l}" x2="${w - pad.r}" y1="${zero}" y2="${zero}" stroke="#E4E7EC"></line>
      ${bars}
      <path d="${line}" fill="none" stroke="#475467" stroke-width="1.1" opacity=".55"></path>
      <text x="2" y="${pad.t + 4}" font-size="9" fill="${MUT}">+${amax.toFixed(2)}</text>
      <text x="2" y="${h - 4}" font-size="9" fill="${MUT}">-${amax.toFixed(2)}</text>
      <text x="${w - pad.r}" y="${h - 4}" font-size="9" fill="${MUT}" text-anchor="end">${series.length} 个交易日</text>
    </svg>`;
  }

  /* ---------------------------------------------------------- 今日热点 */
  var nextAt = 0;

  function renderMeta() {
    nextAt = Date.now() + (Number((D.meta || {}).refresh_interval_sec) || 180) * 1000;
    { const iv = Number((D.meta || {}).refresh_interval_sec) || 180;
      const ch = $("meta-refresh");
      if (ch) ch.textContent = `${Math.floor(iv / 60)}:${String(iv % 60).padStart(2, "0")} 后刷新`; }
    const m = D.meta, i = m.index;
    $("meta-date").textContent = "数据日 " + m.date + " · 样本 " + m.universe + " 个概念板块";
    $("meta-gen").textContent = "生成 " + m.generated_at.slice(5);
    $("idx-chip").innerHTML = `<span>${i.name}</span><span class="mono ${cls(i.pct)}">${n2(i.close)} · ${sgn(i.pct)}%</span>`;
  }

  function renderStats() {
    const o = D.overview;
    const items = [
      { k: "涨停家数", v: o.limit_up, s: `昨日 ${o.limit_up_prev} · 5 日均 ${n1(o.limit_up_ma5)}`, c: "" },
      { k: "最高连板", v: o.max_lbc + " 板", s: "连板高度", c: "" },
      { k: "炸板率", v: n1(o.broken_rate) + "%", s: `炸板 ${o.zb_count} 家`, c: o.broken_rate > 40 ? "up" : "" },
      { k: "涨停/跌停", v: o.limit_up + "/" + o.dt_count, s: "情绪对比", c: "" },
      { k: "市场宽度", v: n1(o.breadth) + "%", s: "上涨个股占比", c: o.breadth > 50 ? "up" : "down" },
      { k: "中位涨幅", v: sgn(o.median_pct) + "%", s: "全市场个股中位数", c: cls(o.median_pct) },
      { k: "封单龙头", v: n2(o.zt_fund_max) + " 亿", s: o.zt_fund_leader || "—", c: "" },
    ];
    $("stat-strip").innerHTML = items.map((x) =>
      `<div class="stat"><div class="k">${x.k}</div><div class="v ${x.c}">${x.v}</div><div class="s">${x.s}</div></div>`).join("");

    const v = $("verdict");
    v.hidden = false;
    v.innerHTML = `<b>${esc(D.meta.date)} 盘面：</b>涨停 ${o.limit_up} 家（5 日均 ${n1(o.limit_up_ma5)}），最高 ${o.max_lbc} 连板，炸板率 ${n1(o.broken_rate)}%，
      市场宽度 ${n1(o.breadth)}%，中位涨幅 ${sgn(o.median_pct)}%。板块层面「活跃」${o.active} 个、「退潮」${o.fading} 个；
      近 40 日动量 IC 均值 ${n2(o.mom_ic)}，<b>${esc(o.regime)}</b>${o.mom_ic < 0 ? "，追高胜率偏低，优先低吸强势题材回踩" : o.mom_ic > 0 ? "，强者恒强，优先跟随主线" : "，主线不清晰，控制仓位"}。
      综合分最高：<b>${esc((D.themes[0] || {}).name || "—")}</b>（${n2(o.top_score)}）。`;
  }

  function renderThemes() {
    $("theme-grid").innerHTML = D.themes.map((t) => {
      const badge = [];
      if (t.hot_rank) badge.push(`<span class="badge hot">热度 #${t.hot_rank}</span>`);
      if (t.hot_tag) badge.push(`<span class="badge amber">${esc(t.hot_tag)}</span>`);
      if (t.tag && t.tag !== `${t.zt_count} 家涨停`) badge.push(`<span class="badge teal">${esc(t.tag)}</span>`);
      if (t.zt_count) badge.push(`<span class="badge">${t.zt_count} 家涨停</span>`);
      return `<div class="theme">
        <div class="t1"><span class="nm">${esc(t.name)}</span>
          <span class="pc mono ${cls(t.pct)}">${sgn(t.pct)}%</span></div>
        <div class="row3">${badge.join("")}</div>
        <div class="lead">${(t.top3 || []).map((s) =>
          `<span><span>${esc(s.name)}</span><b class="mono ${cls(s.pct)}">${sgn(s.pct)}%</b></span>`).join("")}
          <span style="color:#98A2B3">成交 ${n1(t.amount_yi)} 亿 · 形态 ${esc(t.form)}</span>
        </div></div>`;
    }).join("");
  }

  let sortKey = "score", sortAsc = false;
  function renderTable() {
    const cols = [
      ["rank", "#"], ["name", "板块"], ["score", "综合分"], ["pct", "涨幅"],
      ["pct5", "5日"], ["amount_yi", "成交额(亿)"], ["flow_yi", "主力净流入(亿)"],
      ["turn", "换手%"], ["hot_rank", "热榜#"], ["streak", "上榜"], ["pos20", "位置"],
      ["vol_ratio", "量比"], ["zt_count", "涨停"], ["form", "形态"], ["status", "状态"],
    ];
    $("board-head").innerHTML = cols.map(([k, t]) =>
      `<th data-k="${k}">${t}${sortKey === k ? (sortAsc ? " ↑" : " ↓") : ""}</th>`).join("");
    const rows = D.table.slice().sort((a, b) => {
      let x = a[sortKey], y = b[sortKey];
      if (typeof x === "string" || typeof y === "string") return sortAsc ? String(x).localeCompare(String(y)) : String(y).localeCompare(String(x));
      x = x == null ? -999 : x; y = y == null ? -999 : y;
      return sortAsc ? x - y : y - x;
    });
    $("board-body").innerHTML = rows.map((r) => `<tr>
      <td class="mono" style="color:#98A2B3">${r.rank}</td>
      <td><b>${esc(r.name)}</b></td>
      <td class="mono">${n2(r.score)}</td>
      <td class="mono ${cls(r.pct)}">${sgn(r.pct)}%</td>
      <td class="mono ${cls(r.pct5)}">${sgn(r.pct5)}%</td>
      <td class="mono">${n1(r.amount_yi)}</td>
      <td class="mono ${cls(r.flow_yi)}">${sgn(r.flow_yi)}</td>
      <td class="mono">${n2(r.turn)}</td>
      <td class="mono">${r.hot_rank || "—"}</td>
      <td class="mono">${r.streak ? r.streak + "次" : "—"}</td>
      <td class="mono">${r.pos20 != null ? Math.round(r.pos20 * 100) + "%" : "—"}</td>
      <td class="mono">${r.vol_ratio != null ? n2(r.vol_ratio) + "x" : "—"}</td>
      <td class="mono">${r.zt_count || "—"}</td>
      <td style="color:#475467">${esc(r.form)}</td>
      <td><span class="tag t-${esc(r.status)}">${esc(r.status)}</span></td>
    </tr>`).join("");
    $("board-head").querySelectorAll("th").forEach((th) => {
      th.onclick = () => {
        const k = th.dataset.k;
        if (k === "name" || k === "form" || k === "status") { sortKey = k; sortAsc = !sortAsc; }
        else { if (sortKey === k) sortAsc = !sortAsc; else { sortKey = k; sortAsc = false; } }
        renderTable();
      };
    });
  }

  function renderHot() {
    $("hot-list").innerHTML = D.hot.stocks.map((s) => `<div class="hot-row">
      <span class="rk">${s.rank}</span>
      <span class="nm">${esc(s.name)} <span style="color:#98A2B3;font-size:11px">${esc(s.code)}</span></span>
      <span class="mono ${cls(s.pct)}">${sgn(s.pct)}%</span>
      <span class="badge">${esc(s.pop || (s.concepts[0] || "热股"))}</span>
      ${s.why ? `<span class="why">${esc(s.why)}</span>` : ""}
    </div>`).join("");
  }

  /* ---------------------------------------------------------- 轮动追踪 */
  function renderPred() {
    const p = D.prediction;
    if (!p) { $("pred").innerHTML = `<div class="hint">今日无可用预判数据</div>`; return; }
    $("pred").innerHTML = `
      <div class="pred-main">
        <div class="hint" style="color:#0B7C70">主线方向</div>
        <div class="big">${esc(p.theme)}</div>
        <div style="margin-top:6px;font-size:13px;color:#344054">综合分 <b class="mono">${n2(p.score)}</b> · 今日 <b class="mono ${cls(p.pct)}">${sgn(p.pct)}%</b>
          ${p.hot_tag ? " · " + esc(p.hot_tag) : ""}</div>
        <div style="margin-top:10px;font-size:12.5px;color:#475467;line-height:1.6">${esc(p.reason)}</div>
      </div>
      <div class="pred-stocks">
        <div class="hint">板块内动量前三（按当日涨幅）</div>
        ${p.stocks.map((s, i) => `<div class="pred-stock"><span><b>${i + 1}. ${esc(s.name)}</b>
          <span style="color:#98A2B3;font-size:11.5px"> ${esc(s.code)}</span></span>
          <b class="mono ${cls(s.pct)}">${sgn(s.pct)}%</b></div>`).join("")}
      </div>`;
  }

  let trendMode = "rank";
  function renderTrend() {
    const ht = D.rotation.hot_trend;
    $("trend-cards").innerHTML = ht.boards.map((b) => {
      const series = trendMode === "rank" ? b.ranks : b.scores;
      const last = series[series.length - 1];
      return `<div class="tcard">
        <div class="tt"><span>${esc(b.name)}</span><span class="mono" style="color:#98A2B3">${
          trendMode === "rank" ? (last ? "#" + last : "—") : n2(last)}</span></div>
        <div style="height:64px">${lineChart(series, { invert: trendMode === "rank", color: trendMode === "rank" ? "#5B8FF9" : TEAL, h: 64 })}</div>
      </div>`;
    }).join("");
  }

  function renderHeatmap() {
    const hm = D.rotation.heatmap;
    const total = hm.total || 1;
    const cols = `minmax(96px,1.4fr) repeat(${hm.dates.length}, minmax(24px,1fr))`;
    let html = `<div class="hm-row" style="grid-template-columns:${cols}">
      <div class="hm-name"></div>${hm.dates.map((d, i) =>
        `<div style="text-align:center;color:#98A2B3;font-size:10px">${i % 2 === 0 || i === hm.dates.length - 1 ? d.slice(3) : ""}</div>`).join("")}</div>`;
    hm.rows.forEach((r) => {
      html += `<div class="hm-row" style="grid-template-columns:${cols}">
        <div class="hm-name">${esc(r.name)}</div>
        ${r.cells.map((c) => {
          if (c == null) return `<div class="hm-cell" style="background:#F5F6F8"></div>`;
          const k = 1 - (c - 1) / total;
          const alpha = 0.12 + 0.85 * Math.pow(k, 0.7);
          const color = alpha > 0.55 ? "#fff" : "#0B4A44";
          return `<div class="hm-cell" style="background:rgba(14,147,132,${alpha.toFixed(2)});color:${color}">${c}</div>`;
        }).join("")}
      </div>`;
    });
    $("heatmap").innerHTML = html;
    $("heatmap").style.gridTemplateColumns = "1fr";
    $("hm-legend").innerHTML = [0.15, 0.35, 0.55, 0.75, 0.95].map((a) =>
      `<i style="background:rgba(14,147,132,${a})"></i>`).join("") + `<span style="margin-left:6px">排名越靠前颜色越深（共 ${total} 个板块）</span>`;
  }

  let curForm = null;
  function renderForms() {
    const fm = D.rotation;
    const dist = fm.form_dist, total = Object.values(dist).reduce((a, b) => a + b, 0) || 1;
    $("form-dist").innerHTML = fm.form_order.filter((f) => dist[f]).map((f) =>
      `<span class="badge ${f === "上升趋势" ? "hot" : f === "下跌趋势" ? "teal" : ""}">${f} ${dist[f]}</span>`).join("");
    if (!curForm && fm.forms.length) curForm = fm.forms[0].code;
    $("form-list").innerHTML = fm.forms.map((f) => `<div class="form-row ${f.code === curForm ? "on" : ""}" data-code="${f.code}">
      <div class="l"><b>${esc(f.name)}</b><span class="badge">${esc(f.form)}</span></div>
      <div class="mono ${cls(f.pct)}">${sgn(f.pct)}%</div></div>`).join("");
    $("form-list").querySelectorAll(".form-row").forEach((el) => {
      el.onclick = () => { curForm = el.dataset.code; renderForms(); };
    });
    const cur = fm.forms.find((f) => f.code === curForm) || fm.forms[0];
    if (cur) {
      $("kline-title").textContent = cur.name + " · 近 30 日";
      $("kline-meta").textContent = `${cur.form} · 今日 ${sgn(cur.pct)}% · 5 日 ${sgn(cur.pct5)}% · 综合分 ${n2(cur.score)}`;
      $("kline-chart").innerHTML = klineChart(cur.closes, 520, 190);
    }
  }

  function renderMovers() {
    const mv = D.rotation.movers;
    const box = (title, arr, colorCls) => `<div><div class="hint" style="margin-bottom:4px">${title}</div>
      ${arr.map((x) => `<div class="mv-item"><span>${esc(x.name)} <span style="color:#98A2B3;font-size:11.5px">综合分 ${n2(x.score)}</span></span>
      <span class="mono ${colorCls}">${sgn(x.delta)}</span></div>`).join("")}</div>`;
    $("movers").innerHTML = box("升温（综合分上升）", mv.up, "up") + box("降温（综合分回落）", mv.down, "down");
    $("movers").style.gridTemplateColumns = "1fr 1fr";
  }

  /* ---------------------------------------------------------- 连板梯队 */
  function renderZt() {
    const z = D.zt, o = D.overview;
    const lvl2 = z.levels.filter((l) => l.level >= 2).reduce((a, l) => a + l.stocks.length, 0);
    const items = [
      { k: "涨停家数", v: o.limit_up, s: "含首板" },
      { k: "连板家数", v: lvl2, s: "2 板及以上" },
      { k: "最高板", v: o.max_lbc + " 板", s: "空间高度" },
      { k: "炸板率", v: n1(o.broken_rate) + "%", s: `炸板 ${o.zb_count} 家` },
    ];
    $("zt-stats").innerHTML = items.map((x) =>
      `<div class="stat"><div class="k">${x.k}</div><div class="v">${x.v}</div><div class="s">${x.s}</div></div>`).join("");
    $("zt-date-hint").textContent = z.date + " 收盘";
    $("zt-levels").innerHTML = z.levels.map((l) => `<div class="lvl">
      <div class="lvl-h"><span>${l.level} 板</span><span class="n">${l.stocks.length} 家</span></div>
      <div class="lvl-b">${l.stocks.map((s) => `<span class="zt-chip">
        <b>${esc(s.name)}</b><span class="m mono">${esc(s.code)}</span>
        <span class="m">封单 ${n2(s.fund_yi)} 亿</span>
        ${s.zbc ? `<span class="m">炸 ${s.zbc}</span>` : ""}
        <span class="m">${esc(s.stat)}</span></span>`).join("")}</div></div>`).join("");

    $("zt-concepts").innerHTML = z.concepts.map((c) => `<div class="zc">
      <div class="h"><span>${esc(c.name)}</span><span class="mono" style="color:#D93F3F">${c.count} 家</span></div>
      <div class="s">${esc(c.stocks.slice(0, 6).join(" · "))}</div></div>`).join("") ||
      `<div class="hint">今日无 ≥2 家涨停的概念</div>`;

    $("zt-bars").innerHTML = barChart(z.bars);

    const ab = z.anomaly || [];
    const severe = ab.filter((a) => a.status === "严重异动");
    const warn = $("anom-warn");
    if (severe.length) { warn.hidden = false; warn.textContent = `⚠ ${severe.map((a) => a.name).join("、")} 已触及或接近严重异动口径（10 日涨幅 ≥100%），注意监管风险`; }
    else warn.hidden = true;
    $("anom-sum").innerHTML = ["严重异动", "监管关注", "接近异动", "正常"].map((s) => {
      const n = ab.filter((a) => a.status === s).length;
      return `<span class="badge ${s === "严重异动" ? "hot" : s === "监管关注" ? "amber" : s === "接近异动" ? "blue" : ""}">${s} ${n}</span>`;
    }).join("");
    $("anom-list").innerHTML = ab.map((a) => `<div class="anom">
      <div class="h"><span>${esc(a.name)} <span style="color:#98A2B3;font-size:11px">${esc(a.code)}</span></span>
        <span class="mono ${cls(a.pct)}">${sgn(a.pct)}%</span></div>
      <div class="d"><span>10 日 <b class="${cls(a.r10)}">${sgn(a.r10, 1)}%</b></span>
        <span>30 日 <b class="${cls(a.r30)}">${sgn(a.r30, 1)}%</b></span>
        <span>距 100% 阈值 ${n1(a.gap100)} pt</span>
        ${a.lbc ? `<span>${a.lbc} 连板</span>` : ""}
        <span class="badge ${a.status === "严重异动" ? "hot" : a.status === "监管关注" ? "amber" : ""}">${esc(a.status)}</span></div>
    </div>`).join("");
  }

  /* ---------------------------------------------------------- 题材热榜 */
  function renderNews() {
    const th = D.news.themes;
    $("today-grid").innerHTML = th.map((t, i) => `<div class="news-card">
      <div class="h"><span class="nm">${i + 1}. ${esc(t.name)}</span>
        <span class="mono ${cls(t.pct)}">${sgn(t.pct)}%</span></div>
      <div class="meta2">
        <span class="badge hot">热度 ${(t.heat / 1000).toFixed(1)}k</span>
        ${t.tag ? `<span class="badge teal">${esc(t.tag)}</span>` : ""}
        ${t.hot_tag ? `<span class="badge amber">${esc(t.hot_tag)}</span>` : ""}
      </div></div>`).join("");

    $("news-list").innerHTML = D.news.items.map((n) => `<div class="news-item">
      <span class="tm">${esc(n.time || "")}</span><span>${esc(n.title)}</span></div>`).join("");

    $("plat").innerHTML = `
      <div class="plat"><div class="ph"><span>同花顺 · 小时热股</span><span class="hint">热度</span></div>
        ${D.hot.stocks.slice(0, 12).map((s) => `<div class="plat-row"><span style="color:#98A2B3">${s.rank}</span>
          <span>${esc(s.name)}</span><span class="mono ${cls(s.pct)}">${sgn(s.pct)}%</span></div>`).join("")}</div>
      <div class="plat"><div class="ph"><span>东方财富 · 人气榜</span><span class="hint">排名</span></div>
        ${D.hot.em.slice(0, 12).map((s) => `<div class="plat-row"><span style="color:#98A2B3">${s.rank}</span>
          <span>${esc(s.name)}</span><span class="mono ${cls(s.pct)}">${sgn(s.pct)}%</span></div>`).join("")}</div>`;
  }

  /* ---------------------------------------------------------- 因子透视 */

  function renderSurge() {
    const list = D.surge || [];
    const el = $("surge-list");
    if (!el) return;
    el.innerHTML = list.length ? list.map((s) => `<div class="surge-row">
      <span class="tm">${esc(s.time)}</span>
      <b>${esc(s.name)}</b><span class="mono" style="color:#98A2B3">${esc(s.code)}</span>
      <span class="mono ${cls(s.pct)}">${sgn(s.pct)}%</span>
      <span class="sp">+${n2(s.speed)}%</span></div>`).join("")
      : `<div class="hint">涨速榜暂不可用（非交易时段或接口降级）</div>`;
  }

  function renderDaily() {
    const st = (D.news && D.news.stats) || {};
    const hours = st.hours || [];
    const max = Math.max(1, ...hours.map((h) => h.n));
    const el = $("hour-chart");
    if (el) el.innerHTML = hours.map((h) => `<div class="hour-bar" title="${h.h}时 ${h.n}条">
      <span>${h.n || ""}</span><i style="height:${Math.round((h.n / max) * 110) + 2}px;opacity:${h.n ? 1 : 0.25}"></i>
      <span>${h.h}</span></div>`).join("");
    const hint = $("daily-hint");
    if (hint) hint.textContent = `同花顺 7×24 · 共 ${st.total || 0} 条 · 峰值 ${st.peak || "—"} 时`;
    const kw = $("kw-cloud");
    if (kw) kw.innerHTML = (st.keywords || []).length
      ? st.keywords.map((k) => `<span class="kw-chip">${esc(k.w)}<em>${k.n}</em></span>`).join("")
      : `<div class="hint">今日标题未命中预设关键词</div>`;
    const body = $("health-body");
    if (body) body.innerHTML = (D.health || []).map((h) => `<tr>
      <td><b>${esc(h.name)}</b></td>
      <td><span class="tag t-${h.status === "在线" ? "活跃" : "退潮"}">${esc(h.status)}</span></td>
      <td class="mono">${h.rows}</td>
      <td style="color:#475467">${esc(h.note)}</td></tr>`).join("");
    const hh = $("health-hint");
    if (hh) {
      const ok = (D.health || []).filter((h) => h.status === "在线").length;
      hh.textContent = `全链路状态透明披露 · ${ok}/${(D.health || []).length} 在线`;
    }
  }

  function renderFactors() {
    const f = D.factors;
    $("weight-bars").innerHTML = f.weights.map((w) => `<div class="wb" title="${esc(w.desc)}">
      <span>${esc(w.name)}</span><div class="bar"><i style="width:${w.w * 2.4}%"></i></div>
      <b class="mono">${w.w}%</b></div>`).join("");

    const colors = ["#0E9384", "#5B8FF9", "#D99A00", "#8B5CF6", "#98A2B3"];
    const total = f.library_total;
    $("lib-total").textContent = `共 ${total} 个候选因子`;
    $("lib-stack").innerHTML = f.families.map((x, i) =>
      `<i style="width:${(x.count / total * 100).toFixed(1)}%;background:${colors[i % colors.length]};opacity:${x.usable ? 1 : .45}"></i>`).join("");
    $("lib-legend").innerHTML = f.families.map((x, i) =>
      `<span><b style="background:${colors[i % colors.length]};opacity:${x.usable ? 1 : .45}"></b>${esc(x.name)} ${x.count}${x.usable ? "" : "（需外部数据）"}</span>`).join("");

    $("regime-lbl").textContent = f.regime;
    $("regime-lbl").style.color = f.regime === "动量占优" ? "#D93F3F" : f.regime === "反转占优" ? "#1A9C6B" : "#475467";
    $("regime-ic").textContent = `40 日 IC 均值 ${n2(f.mom_ic)}`;
    $("ic-chart").innerHTML = icChart(f.ic);
    $("regime-note").textContent = f.mom_ic < -0.05
      ? "IC 显著为负：过去 5 日涨得多的板块次日更可能回落，动量因子阶段性失效，反转（低吸超跌 + 热点回踩）占优。"
      : f.mom_ic > 0.05
        ? "IC 显著为正：强势板块次日延续概率高，动量因子有效，可顺势跟随主线。"
        : "IC 接近 0：动量与反转均无稳定优势，题材轮动快，宜降低换手、等主线明确。";

    $("family-list").innerHTML = f.families.map((x) => `<div class="fam">
      <span class="n"><b>${esc(x.name)}</b><span class="hint">${esc(x.note)}</span></span>
      <span class="c mono">${x.count}<span class="badge ${x.usable ? "teal" : ""}" style="margin-left:6px">${x.usable ? "可用" : "缺数据"}</span></span>
    </div>`).join("");
  }

  /* ---------------------------------------------------------- 交互 & 刷新 */
  function renderAll() {
    if (!D) {
      document.querySelector("main").innerHTML = `<div class="panel">数据尚未生成，请先运行 <code>radar/build.py</code>。</div>`;
      return;
    }
    renderMeta(); renderStats(); renderThemes(); renderTable(); renderHot();
    renderPred(); renderTrend(); renderHeatmap(); renderForms(); renderMovers();
    renderZt(); renderNews(); renderFactors(); renderSurge(); renderDaily();
  }

  function bindTabs() {
    const btns = Array.from(document.querySelectorAll(".tab-btn"));
    btns.forEach((b) => {
      b.onclick = () => {
        btns.forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
        document.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = p.id !== "tab-" + b.dataset.tab; });
        location.hash = b.dataset.tab;
      };
    });
    const h = (location.hash || "").replace("#", "");
    const cur = btns.find((b) => b.dataset.tab === h);
    if (cur) cur.click();
  }

  function bindTrend() {
    document.querySelectorAll(".ts-btn").forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll(".ts-btn").forEach((x) => x.classList.toggle("on", x === b));
        trendMode = b.dataset.mode;
        renderTrend();
      };
    });
  }

  async function reload() {
    try {
      const r = await fetch("data.js?t=" + Date.now(), { cache: "no-store" });
      const txt = await r.text();
      const json = JSON.parse(txt.replace(/^window\.__RADAR__=/, "").replace(/;\s*$/, ""));
      if (!D || json.meta.generated_at !== D.meta.generated_at) {
        D = json;
        renderAll();
        toast("数据已更新 " + json.meta.generated_at.slice(5));
      }
    } catch (e) { /* 静默：本地文件打开或离线时不打扰 */ }
  }

  renderAll();
  bindTabs();
  bindTrend();
  function tickCountdown() {
    const chip = $("meta-refresh");
    if (!chip) return;
    if (!nextAt) { nextAt = Date.now() + (Number((D.meta || {}).refresh_interval_sec) || 180) * 1000; return; }
    const left = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
    chip.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} 后刷新`;
    if (left <= 0) {
      nextAt = Date.now() + (Number((D.meta || {}).refresh_interval_sec) || 180) * 1000;
    { const iv = Number((D.meta || {}).refresh_interval_sec) || 180;
      const ch = $("meta-refresh");
      if (ch) ch.textContent = `${Math.floor(iv / 60)}:${String(iv % 60).padStart(2, "0")} 后刷新`; }
      reload();
    }
  }
  setInterval(tickCountdown, 1000);
})();
