/* Health page renderer: fetches the public health JSON and draws Carbon-styled SVG charts. */
(function () {
  "use strict";

  var root = document.getElementById("health-app");
  if (!root) return;

  var ENDPOINT = root.getAttribute("data-endpoint");
  var LOCALE = document.documentElement.lang || "en";
  var TZ = "UTC";
  var DAY = 864e5;

  /* ---------------------------------------------------------------- utils */
  function $(name) { return root.querySelector('[data-hx="' + name + '"]'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function mean(a) { return a.length ? sum(a) / a.length : null; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isNum(v) { return typeof v === "number" && isFinite(v); }

  // Date keys are "YYYY-MM-DD" and are handled as UTC midnights.
  function toUTC(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); }
  function toKey(t) { return new Date(t).toISOString().slice(0, 10); }
  function addDays(s, n) { return toKey(toUTC(s) + n * DAY); }
  function diffDays(a, b) { return Math.round((toUTC(b) - toUTC(a)) / DAY); }
  function dow(s) { return (new Date(toUTC(s)).getUTCDay() + 6) % 7; } // Mon = 0
  function range(start, end) {
    var out = [];
    for (var d = start; d <= end; d = addDays(d, 1)) out.push(d);
    return out;
  }
  function todayKey() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }

  var nf = new Intl.NumberFormat(LOCALE);
  var nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
  function num(n) { return nf.format(Math.round(n)); }
  function df(opts) { return new Intl.DateTimeFormat(LOCALE, Object.assign({ timeZone: "UTC" }, opts)); }
  var dfFull = df({ day: "numeric", month: "short", year: "numeric" });
  var dfShort = df({ day: "numeric", month: "short" });
  var dfMonth = df({ month: "short" });
  var dfWeekday = df({ weekday: "long" });
  function fmtDate(s) { return dfFull.format(toUTC(s)); }
  function fmtShort(s) { return dfShort.format(toUTC(s)); }
  function fmtTime(iso) {
    return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ }).format(new Date(iso));
  }
  function fmtDateTime(iso) {
    return new Intl.DateTimeFormat(LOCALE, {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ
    }).format(new Date(iso));
  }
  function fmtDur(min) {
    var m = Math.round(min);
    return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
  }
  function fmtMinutes(min) {
    return min >= 60 ? nf1.format(min / 60) + " hr" : Math.round(min) + " min";
  }
  function fmtK(v) { return v >= 1000 ? nf1.format(v / 1000) + "k" : String(v); }
  function tzOffset() {
    try {
      var p = new Intl.DateTimeFormat("en", { timeZone: TZ, timeZoneName: "shortOffset" }).formatToParts(new Date());
      return p.filter(function (x) { return x.type === "timeZoneName"; })[0].value;
    } catch (e) { return TZ; }
  }

  // Clock times ("HH:MM") mapped onto a continuous evening→morning axis (18:00 → 42:00).
  function clockVal(hhmm) {
    if (!hhmm) return null;
    var v = +hhmm.slice(0, 2) + +hhmm.slice(3, 5) / 60;
    return v < 18 ? v + 24 : v;
  }
  function fmtClock(v) {
    var m = Math.round(v * 60) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }

  function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    var raw = (max - min) / Math.max(1, count - 1);
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var e = raw / p;
    var step = (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * p;
    var lo = Math.floor(min / step) * step;
    var hi = Math.ceil(max / step) * step;
    if (hi === lo) hi += step;
    var ticks = [];
    for (var t = lo; t <= hi + step / 2; t += step) ticks.push(+t.toFixed(6));
    return ticks;
  }

  function typeLabel(t) {
    var s = String(t || "workout").replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  var ICONS = {
    walking: '<circle cx="13" cy="4" r="1.6"/><path d="M10 21l2.2-6.5L15 17v4M12.2 14.5l1-5.5-3.2 1.2L8 14M13.2 9l2.3 3 3 1"/>',
    hiking: '<circle cx="12" cy="4" r="1.6"/><path d="M9 21l2.2-6.5L14 17v4M11.2 14.5l1-5.5-3.2 1.2L7 14M12.2 9l2.3 3 3 1M18 10v11"/>',
    running: '<circle cx="15" cy="4" r="1.6"/><path d="M6 20l3.5-1 2-3.5M11.5 15.5L14 12l-3-2.5 3-2.5 2.5 3.5 3 .5M14 12l2.5 3-1 5M11 9.5l-4 1-1 3"/>',
    cycling: '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17l4-7h6l2 7M10 10L8.5 6.5H6.5M16 10l-3.5 7H6"/>',
    swimming: '<circle cx="16" cy="6" r="1.6"/><path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M6 14l4-4 3 3-3 3M10 10l3-2 3 1"/>',
    other: '<path d="M3 12h4l3-7 4 14 3-7h4"/>'
  };
  function icon(type) {
    var t = String(type || "").toLowerCase();
    var k = t.indexOf("walk") > -1 ? "walking" : t.indexOf("hik") > -1 ? "hiking" : t.indexOf("run") > -1 ? "running"
      : (t.indexOf("cycl") > -1 || t.indexOf("bik") > -1) ? "cycling" : t.indexOf("swim") > -1 ? "swimming" : "other";
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + "</svg>";
  }

  /* --------------------------------------------------------------- markup */
  function card(o) {
    return '<div class="card hx-card' + (o.cls ? " " + o.cls : "") + '"><div class="card-body">' +
      (o.title ? '<h3 class="hx-card-title">' + o.title + "</h3>" : "") +
      (o.sub ? '<p class="hx-card-sub">' + o.sub + "</p>" : "") +
      o.body + "</div></div>";
  }
  function stat(label, value, o) {
    o = o || {};
    return '<div class="hx-stat">' +
      (label ? '<div class="hx-stat-label">' + label + "</div>" : "") +
      '<div class="hx-stat-value' + (o.size ? " hx-stat-value--" + o.size : "") + (o.color ? " hx-c-" + o.color : "") + '">' +
      value + (o.unit ? '<span class="hx-unit">' + o.unit + "</span>" : "") + (o.extra || "") + "</div>" +
      (o.note ? '<div class="hx-stat-note">' + o.note + "</div>" : "") + "</div>";
  }
  function chartBox(id, extraCls) {
    return '<div class="hx-chart' + (extraCls ? " " + extraCls : "") + '" data-chart="' + id + '"></div>';
  }
  function empty(msg) { return card({ body: '<p class="hx-muted mb-0">' + msg + "</p>" }); }

  /* ------------------------------------------------- responsive mounting */
  var charts = {};
  var observer = "ResizeObserver" in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var el = en.target, w = Math.round(el.clientWidth);
      if (w && w !== el._hxW) { el._hxW = w; el._hxDraw(w); }
    });
  }) : null;
  function mount(id, draw) { charts[id] = draw; }
  function flushCharts(container) {
    container.querySelectorAll("[data-chart]").forEach(function (el) {
      var draw = charts[el.getAttribute("data-chart")];
      if (!draw) return;
      el._hxDraw = function (w) {
        el.innerHTML = draw(w);
        // Wide heatmaps scroll horizontally on small screens: start at the most recent day.
        var sc = el.querySelector(".hx-scroll");
        if (sc) sc.scrollLeft = sc.scrollWidth;
      };
      el._hxW = Math.round(el.clientWidth);
      el._hxDraw(el._hxW || 600);
      if (observer) observer.observe(el);
    });
  }
  if (!observer) {
    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        root.querySelectorAll("[data-chart]").forEach(function (el) {
          if (el._hxDraw) el._hxDraw(Math.round(el.clientWidth));
        });
      }, 150);
    });
  }

  /* ---------------------------------------------------------- tooltip */
  var tip = document.createElement("div");
  tip.className = "hx-tip";
  tip.hidden = true;
  document.body.appendChild(tip);
  function moveTip(e) {
    var t = e.target.closest && e.target.closest("[data-tip]");
    if (!t || !root.contains(t)) { tip.hidden = true; return; }
    tip.textContent = t.getAttribute("data-tip");
    tip.hidden = false;
    var r = tip.getBoundingClientRect();
    var x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > window.innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = Math.max(8, x) + "px";
    tip.style.top = Math.max(8, y) + "px";
  }
  root.addEventListener("pointermove", moveTip);
  root.addEventListener("pointerdown", moveTip);
  root.addEventListener("pointerleave", function () { tip.hidden = true; });
  window.addEventListener("scroll", function () { tip.hidden = true; }, { passive: true });

  /* ---------------------------------------------------------- charts */
  // Generic x/y chart with category slots: bars, lines and reference lines.
  function xyChart(w, o) {
    var H = o.height || 180, ml = o.ml || 36, mr = 6, mt = 8, mb = 22;
    var pw = Math.max(10, w - ml - mr), ph = H - mt - mb;
    var n = o.n, slot = pw / n;
    var lo = o.yTicks[0], hi = o.yTicks[o.yTicks.length - 1];
    function y(v) {
      var f = (v - lo) / (hi - lo);
      return o.invert ? mt + f * ph : mt + ph - f * ph;
    }
    function cx(i) { return ml + slot * (i + 0.5); }
    var s = '<svg width="' + w + '" height="' + H + '" role="img" aria-label="' + esc(o.label || "") + '">';

    o.yTicks.forEach(function (t) {
      var yy = Math.round(y(t)) + 0.5;
      s += '<line class="hx-gridline" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + yy + '" y2="' + yy + '"/>';
      s += '<text class="hx-axis" x="' + (ml - 8) + '" y="' + yy + '" dy="0.32em" text-anchor="end">' + esc(o.yFmt(t)) + "</text>";
    });

    // Thin labels from the right so the most recent slot is always labelled.
    var minGap = o.minLabelGap || 44, lastX = Infinity;
    for (var i = n - 1; i >= 0; i--) {
      var lab = o.xLabel(i);
      if (lab == null) continue;
      var x = cx(i);
      if (lastX - x < minGap) continue;
      lastX = x;
      s += '<text class="hx-axis" x="' + x.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + esc(lab) + "</text>";
    }

    if (o.bars) {
      var bw = Math.max(2, Math.min(28, slot * 0.72)), base = y(lo);
      o.bars.values.forEach(function (v, i) {
        if (!isNum(v)) return;
        var x = (cx(i) - bw / 2).toFixed(1);
        if (v === 0) {
          s += '<rect class="hx-s-' + o.bars.cls + '" x="' + x + '" y="' + (base - 2) + '" width="' + bw.toFixed(1) + '" height="2"/>';
        } else {
          var top = y(Math.min(v, hi));
          s += '<rect class="hx-s-' + o.bars.cls + '" x="' + x + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, base - top).toFixed(1) + '"/>';
        }
      });
    }

    (o.refs || []).forEach(function (r) {
      if (!isNum(r.y)) return;
      var yy = y(r.y).toFixed(1);
      s += '<line class="hx-ref ' + (r.cls ? "hx-s-" + r.cls : "hx-ref--muted") + '" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + yy + '" y2="' + yy + '"/>';
    });

    (o.lines || []).forEach(function (ln) {
      var d = "", pen = false, dots = "";
      ln.values.forEach(function (v, i) {
        if (!isNum(v)) { pen = false; return; }
        var px = cx(i).toFixed(1), py = y(v).toFixed(1);
        d += (pen ? "L" : "M") + px + " " + py;
        pen = true;
        dots += '<circle class="hx-dot hx-s-' + ln.cls + '" cx="' + px + '" cy="' + py + '" r="' + (ln.r || 3) + '"/>';
      });
      s += '<path class="hx-line hx-s-' + ln.cls + (ln.dashed ? " hx-line--dashed" : "") + '" d="' + d + '"/>' + dots;
    });

    if (o.tips) {
      for (var j = 0; j < n; j++) {
        if (!o.tips[j]) continue;
        s += '<rect class="hx-hit" x="' + (ml + slot * j).toFixed(1) + '" y="' + mt + '" width="' + slot.toFixed(1) + '" height="' + ph + '" data-tip="' + esc(o.tips[j]) + '"/>';
      }
    }
    return s + "</svg>";
  }

  // Calendar heatmap: one column per week, Monday on top.
  function heatmap(w, o) {
    var start = o.start, end = o.end, labelW = 30, top = 16;
    var first = addDays(start, -dow(start));
    var cols = Math.ceil((diffDays(first, end) + 1) / 7);
    var step = clamp(Math.floor((w - labelW) / cols), 11, 18), cell = step - 3;
    var W = labelW + cols * step, H = top + 7 * step;
    var s = '<div class="hx-scroll"><svg class="' + o.cls + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.label) + '">';
    [["Mon", 0], ["Wed", 2], ["Fri", 4]].forEach(function (r) {
      s += '<text class="hx-axis" x="0" y="' + (top + r[1] * step + cell / 2) + '" dy="0.32em">' + r[0] + "</text>";
    });
    var lastMonth = null, lastLabelCol = -9;
    for (var c = 0; c < cols; c++) {
      var monday = addDays(first, c * 7), m = monday.slice(0, 7);
      if (m !== lastMonth) {
        if (c - lastLabelCol >= 3 && (c > 0 || dow(start) === 0 || cols < 6)) {
          s += '<text class="hx-axis" x="' + (labelW + c * step) + '" y="10">' + esc(dfMonth.format(toUTC(monday))) + "</text>";
          lastLabelCol = c;
        }
        lastMonth = m;
      }
      for (var r2 = 0; r2 < 7; r2++) {
        var d = addDays(monday, r2);
        if (d < start || d > end) continue;
        var cls = "hx-cell " + o.level(d);
        if (d === end) cls += " hx-cell--today";
        s += '<rect class="' + cls + '" x="' + (labelW + c * step) + '" y="' + (top + r2 * step) + '" width="' + cell + '" height="' + cell + '" data-tip="' + esc(o.tip(d)) + '"/>';
      }
    }
    return s + "</svg></div>";
  }
  function scaleLegend(cls, levels, before, after) {
    var sw = function (c) {
      return '<svg width="11" height="11" class="' + cls + '"><rect class="hx-cell ' + c + '" x="' + (c === "hx-cell--zero" ? .5 : 0) + '" y="' + (c === "hx-cell--zero" ? .5 : 0) + '" width="' + (c === "hx-cell--zero" ? 10 : 11) + '" height="' + (c === "hx-cell--zero" ? 10 : 11) + '"/></svg>';
    };
    return (before || "") + '<span class="hx-legend-item">' + esc(levels.lo) + ' <span class="hx-scale">' +
      ["", "hx-l1", "hx-l2", "hx-l3", "hx-l4"].map(sw).join("") + "</span> " + esc(levels.hi) + "</span>" + (after || "");
  }
  function swatchLegend(cls, label) {
    return '<span class="hx-legend-item"><svg width="11" height="11" class="' + cls + '"><rect class="hx-cell ' + label[0] + '" x=".5" y=".5" width="10" height="10"/></svg>' + esc(label[1]) + "</span>";
  }

  // Slot labels spaced every `every` slots, always including the last one.
  function spacedLabels(keys, every, fmt) {
    return function (i) { return (keys.length - 1 - i) % every === 0 ? fmt(keys[i]) : null; };
  }

  /* ---------------------------------------------------------- sections */
  function renderSleep(data) {
    var el = $("sleep");
    var sleep = (data.sleep || []).filter(function (s) { return s && s.date; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var ln = data.lastNight;
    if (!sleep.length && !(ln && ln.stages && ln.stages.length)) { el.innerHTML = empty("No sleep data yet."); return; }

    var byDate = {};
    sleep.forEach(function (s) { byDate[s.date] = s; });

    // --- last night
    var stages = (ln && ln.stages || []).filter(function (st) { return st && st.start && st.end; }).map(function (st) {
      return { start: st.start, end: st.end, stage: String(st.stage || "unknown").toLowerCase().replace(/[^a-z0-9_-]/g, "") || "unknown" };
    }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var lnDate = (ln && ln.date) || sleep[sleep.length - 1].date;
    var lnEntry = byDate[lnDate];
    var stageMin = {};
    stages.forEach(function (st) {
      stageMin[st.stage] = (stageMin[st.stage] || 0) + (new Date(st.end) - new Date(st.start)) / 6e4;
    });
    var asleep = lnEntry && isNum(lnEntry.asleepMinutes) ? lnEntry.asleepMinutes
      : sum(Object.keys(stageMin).filter(function (k) { return k !== "awake"; }).map(function (k) { return stageMin[k]; }));
    var bed = lnEntry && lnEntry.bedtime ? lnEntry.bedtime : (stages[0] ? fmtTime(stages[0].start) : "—");
    var wake = lnEntry && lnEntry.wake ? lnEntry.wake : (stages.length ? fmtTime(stages[stages.length - 1].end) : "—");

    var lastNightCard = card({
      title: "Last night", sub: fmtDate(lnDate),
      body: '<div class="mt-3">' + stat("", asleep ? fmtDur(asleep) : "—", { size: "hero", color: "sleep", note: "Time asleep" }) + "</div>" +
        '<div class="hx-divider"></div><div class="hx-stats mt-0">' + stat("Bedtime", esc(bed)) + stat("Wake-up", esc(wake)) + "</div>"
    });

    var STAGES = [["awake", "Awake"], ["rem", "REM"], ["light", "Light"], ["deep", "Deep"]];
    var known = STAGES.map(function (s) { return s[0]; });
    Object.keys(stageMin).forEach(function (k) { if (known.indexOf(k) < 0) { STAGES.push([k, esc(typeLabel(k))]); known.push(k); } });

    var stagesCard = stages.length ? card({
      title: "Sleep stages", sub: fmtDate(lnDate),
      body: chartBox("stages") + '<div class="hx-legend">' + STAGES.filter(function (s) { return stageMin[s[0]]; }).map(function (s) {
        return '<span class="hx-legend-item"><svg width="10" height="10"><rect class="hx-s-' + s[0] + '" width="10" height="10"/></svg>' + s[1] + " <b>" + fmtDur(stageMin[s[0]]) + "</b></span>";
      }).join("") + "</div>"
    }) : card({ title: "Sleep stages", body: '<p class="hx-muted mt-3 mb-0">No stage data for last night.</p>' });

    mount("stages", function (w) {
      var t0 = new Date(stages[0].start).getTime(), t1 = new Date(stages[stages.length - 1].end).getTime();
      var labelW = 46, rowH = 14, gap = 9, top = 4, H = top + STAGES.length * (rowH + gap) + 16;
      var pw = Math.max(10, w - labelW), span = Math.max(1, t1 - t0);
      function x(t) { return labelW + (t - t0) / span * pw; }
      var s = '<svg width="' + w + '" height="' + H + '" role="img" aria-label="Sleep stages timeline">';
      STAGES.forEach(function (st, r) {
        var yy = top + r * (rowH + gap);
        s += '<text class="hx-axis" x="0" y="' + (yy + rowH / 2) + '" dy="0.32em">' + st[1] + "</text>";
        s += '<rect class="hx-track" x="' + labelW + '" y="' + yy + '" width="' + pw + '" height="' + rowH + '"/>';
        stages.forEach(function (seg) {
          if (seg.stage !== st[0]) return;
          var a = new Date(seg.start).getTime(), b = new Date(seg.end).getTime();
          var x0 = x(a), sw = Math.max(1.5, x(b) - x0);
          s += '<rect class="hx-s-' + st[0] + '" x="' + x0.toFixed(1) + '" y="' + yy + '" width="' + sw.toFixed(1) + '" height="' + rowH + '" data-tip="' +
            esc(st[1] + " · " + fmtTime(seg.start) + "–" + fmtTime(seg.end) + " · " + Math.round((b - a) / 6e4) + " min") + '"/>';
        });
      });
      var ay = H - 3;
      s += '<text class="hx-axis" x="' + labelW + '" y="' + ay + '">' + fmtTime(t0) + "</text>";
      if (pw > 220) s += '<text class="hx-axis" x="' + (labelW + pw / 2) + '" y="' + ay + '" text-anchor="middle">' + fmtTime(t0 + span / 2) + "</text>";
      s += '<text class="hx-axis" x="' + w + '" y="' + ay + '" text-anchor="end">' + fmtTime(t1) + "</text>";
      return s + "</svg>";
    });

    // --- last 30 nights
    var end = sleep.length ? sleep[sleep.length - 1].date : lnDate;
    var keys = range(addDays(end, -29), end);
    var rows = keys.map(function (k) { return byDate[k] || null; });
    var recorded = rows.filter(Boolean);
    var durations = rows.map(function (r) { return r && isNum(r.asleepMinutes) ? r.asleepMinutes / 60 : null; });
    var bedVals = rows.map(function (r) { return r ? clockVal(r.bedtime) : null; });
    var wakeVals = rows.map(function (r) { return r ? clockVal(r.wake) : null; });
    var avgDur = mean(durations.filter(isNum));
    var avgBed = mean(bedVals.filter(isNum)), avgWake = mean(wakeVals.filter(isNum));
    var tips = rows.map(function (r, i) {
      return r ? fmtDate(keys[i]) + "\nAsleep " + fmtDur(r.asleepMinutes || 0) + "\nBedtime " + (r.bedtime || "—") + " · Wake-up " + (r.wake || "—") : null;
    });
    var xLab = spacedLabels(keys, 6, fmtShort);

    mount("sleep-duration", function (w) {
      var maxH = Math.max(9, Math.ceil(Math.max.apply(null, durations.filter(isNum).concat([0])) / 3) * 3);
      var ticks = []; for (var t = 0; t <= maxH; t += 3) ticks.push(t);
      return xyChart(w, {
        n: keys.length, yTicks: ticks, yFmt: function (v) { return v + "h"; }, xLabel: xLab, label: "Sleep duration, last 30 nights",
        bars: { values: durations, cls: "sleep" }, refs: [{ y: avgDur }], tips: tips
      });
    });
    mount("sleep-clock", function (w) {
      var all = bedVals.concat(wakeVals).filter(isNum);
      var lo = Math.floor((Math.min.apply(null, all) - 0.5) / 2) * 2, hi = Math.ceil((Math.max.apply(null, all) + 0.5) / 2) * 2;
      var stepH = hi - lo > 12 ? 3 : 2, ticks = [];
      lo = Math.floor(lo / stepH) * stepH; hi = Math.ceil(hi / stepH) * stepH;
      for (var t = lo; t <= hi; t += stepH) ticks.push(t);
      return xyChart(w, {
        n: keys.length, yTicks: ticks, invert: true, ml: 42, yFmt: fmtClock, xLabel: xLab, label: "Bedtime and wake-up, last 30 nights",
        refs: [{ y: avgBed, cls: "sleep" }, { y: avgWake, cls: "wake" }],
        lines: [{ values: bedVals, cls: "sleep" }, { values: wakeVals, cls: "wake", dashed: true }], tips: tips
      });
    });

    $("sleep-meta").textContent = recorded.length ? "Last night " + fmtShort(lnDate) : "";
    el.innerHTML =
      '<div class="row g-3 g-lg-4">' +
      '<div class="col-12 col-lg-5">' + lastNightCard + "</div>" +
      '<div class="col-12 col-lg-7">' + stagesCard + "</div></div>" +
      (recorded.length ?
        '<div class="hx-sub-head"><h3>Last 30 nights</h3><p class="hx-meta">' + fmtShort(keys[0]) + " – " + fmtShort(end) + " · " + recorded.length + " of 30 nights recorded</p></div>" +
        '<div class="row g-3 g-lg-4">' +
        '<div class="col-12 col-lg-6">' + card({
          title: "Sleep duration",
          body: '<div class="hx-stats">' + stat("Average duration", avgDur ? fmtDur(avgDur * 60) : "—") + "</div>" + chartBox("sleep-duration") +
            '<div class="hx-legend"><span class="hx-legend-item"><span class="hx-swatch hx-c-sleep"></span>Asleep</span><span class="hx-legend-item"><span class="hx-swatch-line hx-swatch-line--dashed"></span>Average</span></div>'
        }) + "</div>" +
        '<div class="col-12 col-lg-6">' + card({
          title: "Bedtime and wake-up",
          body: '<div class="hx-stats">' + stat("Average bedtime", avgBed != null ? fmtClock(avgBed) : "—") + stat("Average wake-up", avgWake != null ? fmtClock(avgWake) : "—") + "</div>" + chartBox("sleep-clock") +
            '<div class="hx-legend"><span class="hx-legend-item hx-c-sleep"><span class="hx-swatch-line"></span><span class="text-body-secondary">Bedtime</span></span><span class="hx-legend-item hx-c-wake" style="color:var(--hx-wake)"><span class="hx-swatch-line hx-swatch-line--dashed"></span><span class="text-body-secondary">Wake-up</span></span></div>'
        }) + "</div></div>" : "");
    flushCharts(el);
  }

  function renderHeart(data, today) {
    var el = $("heart");
    var weeks = (data.heart || []).filter(function (h) { return h && h.week; }).sort(function (a, b) { return a.week < b.week ? -1 : 1; });
    // Same order as the reference: resting, walking, cardio fitness; then the extra series we have.
    var METRICS = [
      { key: "resting", title: "Resting heart rate", unit: "bpm", lowerIsBetter: true },
      { key: "walking", title: "Walking heart rate average", unit: "bpm", lowerIsBetter: true },
      { key: "vo2Max", title: "Cardio fitness (VO₂ max)", unit: "mL/kg/min", lowerIsBetter: false },
      { key: "sleeping", title: "Sleeping heart rate", unit: "bpm", lowerIsBetter: true },
      { key: "average", title: "Average heart rate", unit: "bpm", lowerIsBetter: true }
    ].filter(function (m) { return weeks.some(function (w) { return isNum(w[m.key]); }); });

    if (!METRICS.length) { el.innerHTML = empty("No heart data yet."); return; }

    var weekEnd = addDays(weeks[weeks.length - 1].week, 6);
    $("heart-meta").textContent = fmtShort(weeks[0].week) + " – " + fmtDate(weekEnd > today ? today : weekEnd) + " · Weekly averages";
    var n = METRICS.length;
    var col = n === 1 ? "col-12" : n === 2 ? "col-12 col-lg-6" : n === 4 ? "col-12 col-md-6 col-xl-3" : "col-12 col-md-6 col-lg-4";
    var keys = weeks.map(function (w) { return w.week; });
    // Few weeks: label individual weeks. A longer history: label the first week of each month.
    var weekLabel = keys.length > 10
      ? function (i) { return i === 0 || keys[i].slice(0, 7) !== keys[i - 1].slice(0, 7) ? dfMonth.format(toUTC(keys[i])) : null; }
      : null;

    el.innerHTML = '<div class="row g-3 g-lg-4">' + METRICS.map(function (m) {
      var vals = weeks.map(function (w) { return isNum(w[m.key]) ? w[m.key] : null; });
      var idx = []; vals.forEach(function (v, i) { if (isNum(v)) idx.push(i); });
      var li = idx[idx.length - 1], pi = idx[idx.length - 2];
      var latest = vals[li], prev = pi != null ? vals[pi] : null;
      var trend = "";
      if (prev != null) {
        var d = latest - prev, dir = Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down";
        var good = dir === "flat" ? "flat" : (dir === "down") === m.lowerIsBetter ? "down" : "up";
        trend = '<span class="hx-trend hx-trend--' + good + '" title="Change vs previous week">' + (dir === "up" ? "▲" : dir === "down" ? "▼" : "■") + " " + (d > 0 ? "+" : "") + nf1.format(d) + "</span>";
      }
      var avg = mean(vals.filter(isNum));
      mount("heart-" + m.key, function (w) {
        var nums = vals.filter(isNum);
        var ticks = niceTicks(Math.min.apply(null, nums) - 1, Math.max.apply(null, nums) + 1, 4);
        var every = Math.max(1, Math.ceil(keys.length / Math.max(2, Math.floor(w / 70))));
        return xyChart(w, {
          n: keys.length, yTicks: ticks, yFmt: function (v) { return nf1.format(v); }, label: m.title + " by week",
          xLabel: weekLabel || spacedLabels(keys, every, fmtShort), minLabelGap: weekLabel ? 34 : 44,
          lines: [{ values: vals, cls: "heart" }], refs: [{ y: avg }],
          tips: vals.map(function (v, i) { return isNum(v) ? "Week of " + fmtDate(keys[i]) + "\n" + nf1.format(v) + " " + m.unit : null; })
        });
      });
      return '<div class="' + col + '">' + card({
        title: m.title,
        body: '<div class="hx-stats hx-stats--split">' +
          stat("Latest measurement", nf1.format(latest), { size: "lg", color: "heart", unit: m.unit, extra: trend, note: "Week of " + fmtDate(keys[li]) }) +
          stat("Period average", nf1.format(avg), { unit: m.unit }) + "</div>" + chartBox("heart-" + m.key)
      }) + "</div>";
    }).join("") + "</div>";
    flushCharts(el);
  }

  function renderTraining(data, today) {
    var el = $("training");
    var all = (data.workouts || []).filter(function (w) { return w && w.date; });
    var start = addDays(today, -364);
    var yearW = all.filter(function (w) { return w.date >= start && w.date <= today; });
    if (!all.length) { el.innerHTML = empty("No workouts recorded yet."); return; }

    var totalMin = sum(yearW.map(function (w) { return w.minutes || 0; }));
    $("training-meta").textContent = yearW.length + " workout" + (yearW.length === 1 ? "" : "s") + ", " + nf1.format(totalMin / 60) + " hours in 12 months";

    var byDay = {};
    yearW.forEach(function (w) {
      var d = byDay[w.date] || (byDay[w.date] = { n: 0, min: 0, types: [] });
      d.n++; d.min += w.minutes || 0;
      if (d.types.indexOf(typeLabel(w.type)) < 0) d.types.push(typeLabel(w.type));
    });
    mount("train-heat", function (w) {
      return heatmap(w, {
        start: start, end: today, cls: "hx-heat-train", label: "Workouts per day, last 12 months",
        level: function (d) {
          var v = byDay[d]; if (!v) return "";
          return v.min >= 60 ? "hx-l4" : v.min >= 40 ? "hx-l3" : v.min >= 20 ? "hx-l2" : "hx-l1";
        },
        tip: function (d) {
          var v = byDay[d];
          return fmtDate(d) + "\n" + (v ? v.types.join(", ") + " · " + Math.round(v.min) + " min" : "Rest day");
        }
      });
    });

    // Recent activities
    var recent = all.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 8);
    var maxMin = Math.max.apply(null, recent.map(function (w) { return w.minutes || 0; }).concat([1]));
    function rel(d) {
      var n = diffDays(d, today);
      if (n === 0) return "Today";
      if (n === 1) return "Yesterday";
      if (n > 1 && n < 7) return dfWeekday.format(toUTC(d));
      return d.slice(0, 4) === today.slice(0, 4) ? fmtShort(d) : fmtDate(d);
    }
    var lastDay = null, list = "";
    recent.forEach(function (w) {
      if (w.date !== lastDay) { list += '<li class="hx-timeline-day">' + esc(rel(w.date)) + "</li>"; lastDay = w.date; }
      var meta = [isNum(w.minutes) ? Math.round(w.minutes) + " min" : null, isNum(w.distanceKm) ? nf.format(+w.distanceKm.toFixed(2)) + " km" : null,
        isNum(w.averageHeartRate) ? Math.round(w.averageHeartRate) + " bpm" : null].filter(Boolean).join(" · ");
      list += '<li class="hx-activity"><span class="hx-activity-icon">' + icon(w.type) + "</span>" +
        '<span class="d-block text-truncate"><span class="hx-activity-name d-block">' + esc(typeLabel(w.type)) + '</span><span class="hx-activity-meta">' + esc(meta) + "</span></span>" +
        '<span class="hx-activity-bar" title="Duration relative to the longest recent session"><span class="hx-meter"><span style="width:' + Math.round((w.minutes || 0) / maxMin * 100) + '%"></span></span></span></li>';
    });

    // By sport
    var sports = {};
    yearW.forEach(function (w) {
      var k = typeLabel(w.type), s = sports[k] || (sports[k] = { n: 0, min: 0, km: 0, type: w.type });
      s.n++; s.min += w.minutes || 0; s.km += w.distanceKm || 0;
    });
    var sportList = Object.keys(sports).map(function (k) { return Object.assign({ name: k }, sports[k]); }).sort(function (a, b) { return b.min - a.min; });
    var maxSport = Math.max.apply(null, sportList.map(function (s) { return s.min; }).concat([1]));
    var sportHtml = sportList.map(function (s) {
      return '<div class="hx-sport"><div class="hx-sport-head">' + icon(s.type) + '<span class="hx-sport-name">' + esc(s.name) + '</span><span class="hx-tag">' + s.n + " session" + (s.n === 1 ? "" : "s") + "</span>" +
        '<span class="hx-sport-total">' + fmtMinutes(s.min) + "</span></div>" +
        '<div class="hx-meter"><span style="width:' + Math.max(1, Math.round(s.min / maxSport * 100)) + '%"></span></div>' +
        (s.km ? '<div class="hx-activity-meta mt-1">' + nf1.format(s.km) + " km total</div>" : "") + "</div>";
    }).join("");

    el.innerHTML =
      card({
        title: "Every day",
        body: chartBox("train-heat") + '<div class="hx-legend hx-legend--end">' + scaleLegend("hx-heat-train", { lo: "Rest", hi: "60+ min" }) + "</div>"
      }) +
      '<div class="row g-3 g-lg-4 mt-0">' +
      '<div class="col-12 col-lg-7">' + card({ title: "Recent activities", body: '<ul class="hx-timeline">' + list + "</ul>" }) + "</div>" +
      '<div class="col-12 col-lg-5">' + card({ title: "By sport", sub: "Last 12 months", body: '<div class="mt-3">' + (sportHtml || '<p class="hx-muted mb-0">No workouts in the last 12 months.</p>') + "</div>", cls: "h-auto" }) + "</div>" +
      "</div>";
    flushCharts(el);
  }

  function renderSteps(data, today) {
    var el = $("steps");
    var steps = (data.steps || []).filter(function (s) { return s && s.date && isNum(s.steps); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (!steps.length) { el.innerHTML = empty("No step data yet."); return; }
    var byDate = {};
    steps.forEach(function (s) { byDate[s.date] = s.steps; });
    function val(d) { return byDate.hasOwnProperty(d) ? byDate[d] : null; }
    function statsFor(keys) {
      var v = keys.map(val).filter(isNum);
      var best = null;
      keys.forEach(function (k) { var x = val(k); if (isNum(x) && (!best || x > best.v)) best = { d: k, v: x }; });
      return { avg: mean(v), total: sum(v), n: v.length, best: best };
    }

    // Today / latest
    var latest = steps[steps.length - 1];
    var isToday = latest.date === today;
    var todayCard = card({
      title: isToday ? "Today’s steps" : "Latest day", sub: fmtDate(latest.date),
      body: '<div class="mt-3">' + stat("", num(latest.steps), { size: "hero", color: "steps" }) + "</div>" +
        (isToday ? '<p class="hx-card-note mt-2">Partial total · may increase after the next sync</p>' : "")
    });

    // Last 30 completed days
    var dEnd = addDays(today, -1), dKeys = range(addDays(dEnd, -29), dEnd);
    var cur = statsFor(dKeys), prev = statsFor(range(addDays(dEnd, -59), addDays(dEnd, -30)));
    var vs = cur.avg != null && prev.avg ? Math.round((cur.avg - prev.avg) / prev.avg * 100) : null;
    mount("steps-daily", function (w) {
      var vals = dKeys.map(val);
      var ticks = niceTicks(0, Math.max.apply(null, vals.filter(isNum).concat([1000])), 5);
      return xyChart(w, {
        n: dKeys.length, yTicks: ticks, yFmt: fmtK, height: 200, label: "Daily steps, last 30 completed days",
        xLabel: spacedLabels(dKeys, 5, fmtShort), bars: { values: vals, cls: "steps" }, refs: [{ y: cur.avg }],
        tips: dKeys.map(function (k) { var v = val(k); return fmtDate(k) + "\n" + (isNum(v) ? num(v) + " steps" : "No data"); })
      });
    });
    var dailyCard = card({
      title: "Daily steps", sub: "Last 30 completed days · " + fmtShort(dKeys[0]) + " – " + fmtDate(dEnd),
      body: '<div class="hx-stats">' +
        stat("Average daily steps", cur.avg != null ? num(cur.avg) : "—", { size: "lg", color: "steps" }) +
        stat("vs. previous 30 days", vs != null ? (vs > 0 ? "+" : "") + vs + "%" : "—", { note: vs == null ? "Not enough history" : "" }) +
        stat("Total steps", num(cur.total)) +
        stat("Highest day", cur.best ? num(cur.best.v) : "—", { note: cur.best ? fmtDate(cur.best.d) : "" }) + "</div>" +
        chartBox("steps-daily") + '<p class="hx-card-note">A dash marks a recorded zero. Gaps indicate missing data.</p>'
    });

    // Monthly averages, last 12 months (completed days only)
    var months = [], y = +today.slice(0, 4), mo = +today.slice(5, 7);
    for (var i = 11; i >= 0; i--) {
      var mm = mo - i, yy = y;
      while (mm < 1) { mm += 12; yy--; }
      months.push(yy + "-" + String(mm).padStart(2, "0"));
    }
    var monthAvg = months.map(function (m) {
      var v = steps.filter(function (s) { return s.date.slice(0, 7) === m && s.date < today; }).map(function (s) { return s.steps; });
      return v.length ? { avg: mean(v), n: v.length } : null;
    });
    mount("steps-monthly", function (w) {
      var vals = monthAvg.map(function (m) { return m ? m.avg : null; });
      var ticks = niceTicks(0, Math.max.apply(null, vals.filter(isNum).concat([1000])), 5);
      return xyChart(w, {
        n: months.length, yTicks: ticks, yFmt: fmtK, label: "Monthly average steps, last 12 months", minLabelGap: 30,
        xLabel: function (i) { return dfMonth.format(toUTC(months[i] + "-01")); }, bars: { values: vals, cls: "steps" },
        tips: months.map(function (m, i) {
          var label = df({ month: "long", year: "numeric" }).format(toUTC(m + "-01"));
          return label + "\n" + (monthAvg[i] ? num(monthAvg[i].avg) + " steps/day · " + monthAvg[i].n + " day" + (monthAvg[i].n === 1 ? "" : "s") : "No data");
        })
      });
    });
    var monthlyCard = card({
      title: "Monthly average steps", sub: "Last 12 months · completed days only",
      body: chartBox("steps-monthly") + '<p class="hx-card-note">Gaps indicate missing data.</p>'
    });

    // Heatmap, last 365 days
    var hStart = addDays(today, -364), year = statsFor(range(hStart, today));
    mount("steps-heat", function (w) {
      return heatmap(w, {
        start: hStart, end: today, cls: "hx-heat-steps", label: "Daily steps, last 365 days",
        level: function (d) {
          var v = val(d);
          if (!isNum(v)) return "hx-cell--none";
          if (v === 0) return "hx-cell--zero";
          return v >= 10000 ? "hx-l4" : v >= 7000 ? "hx-l3" : v >= 4000 ? "hx-l2" : "hx-l1";
        },
        tip: function (d) { var v = val(d); return fmtDate(d) + "\n" + (isNum(v) ? num(v) + " steps" : "No data"); }
      });
    });
    var heatCard = card({
      title: "Daily step heatmap", sub: "Last 365 days",
      body: '<div class="hx-stats">' +
        stat("Average daily steps", year.avg != null ? num(year.avg) : "—", { size: "lg", color: "steps" }) +
        stat("Total steps", num(year.total)) +
        stat("Highest day", year.best ? num(year.best.v) : "—", { note: year.best ? fmtDate(year.best.d) : "" }) +
        stat("Days recorded", num(year.n)) + "</div>" +
        chartBox("steps-heat") +
        '<div class="hx-legend hx-legend--end">' + swatchLegend("hx-heat-steps", ["hx-cell--none", "No data"]) + swatchLegend("hx-heat-steps", ["hx-cell--zero", "0 steps"]) +
        scaleLegend("hx-heat-steps", { lo: "Less", hi: "10k+" }) + "</div>"
    });

    $("steps-meta").textContent = "Since " + fmtDate(steps[0].date);
    el.innerHTML =
      '<div class="row g-3 g-lg-4">' +
      '<div class="col-12 col-lg-5 d-flex flex-column gap-3 gap-lg-4"><div>' + todayCard + "</div><div class=\"flex-grow-1\">" + monthlyCard + "</div></div>" +
      '<div class="col-12 col-lg-7">' + dailyCard + "</div>" +
      '<div class="col-12">' + heatCard + "</div></div>";
    flushCharts(el);
  }

  /* ---------------------------------------------------------- boot */
  function fail(msg) {
    ["sleep", "heart", "training", "steps"].forEach(function (k) { $(k).innerHTML = empty(msg); });
  }

  if (!ENDPOINT) { fail("Health data source is not configured."); return; }

  fetch(ENDPOINT, { headers: { Accept: "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (data) {
      if (data.timezone) {
        try { new Intl.DateTimeFormat("en", { timeZone: data.timezone }); TZ = data.timezone; } catch (e) { /* keep UTC */ }
      }
      var today = todayKey();
      if (data.updatedAt) $("sync").textContent = "Last sync " + fmtDateTime(data.updatedAt);
      $("footnote").textContent = "Times shown in " + TZ.replace(/_/g, " ") + " time (currently " + tzOffset() + ").";
      [["sleep", renderSleep], ["heart", renderHeart], ["training", renderTraining], ["steps", renderSteps]].forEach(function (s) {
        try { s[1](data, today); } catch (e) {
          console.error("health: failed to render " + s[0], e);
          $(s[0]).innerHTML = empty("Could not display " + s[0] + " data.");
        }
      });
    })
    .catch(function (e) {
      console.error("health: failed to load data", e);
      fail("Health data is unavailable right now. Please try again later.");
    });
})();
