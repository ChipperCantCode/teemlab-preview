/* The question map.
   A living node map in the spirit of inani.art, dressed in Dr. Tamsin's
   TEEMLab look. Center -> branches -> questions -> replies (tendrils).
   Data comes from questions.js; replies are saved through store.js. */
(function () {
  "use strict";
  var Q = window.QMAP, store = window.QStore;
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STANCE = {
    agree: { label: "Agree", color: "#6f9b2f" },
    disagree: { label: "Disagree", color: "#b8573a" },
    depends: { label: "It depends", color: "#c98a12" }
  };

  var host = document.getElementById("qmap");
  var svg = document.getElementById("qsvg");
  var panel = document.getElementById("qpanel");
  var inner = document.getElementById("qinner");
  var list = document.getElementById("qlist");
  var world = el("g"), gEdges = el("g"), gBeads = el("g"), gNodes = el("g");
  world.appendChild(gEdges); world.appendChild(gBeads); world.appendChild(gNodes);
  svg.appendChild(defs()); svg.appendChild(world);

  var nodes = [], byId = {}, edges = [], replies = {}, selected = null, highlightReply = null;
  var W = 0, H = 0, cam = { x: 0, y: 0, k: 1 }, goal = { x: 0, y: 0, k: 1 }, home = { x: 0, y: 0, k: 1 };

  /* ---------- helpers ---------- */
  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    return e;
  }
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function defs() {
    var d = el("defs"), f = el("filter", { id: "soft", x: "-100%", y: "-100%", width: "300%", height: "300%" });
    f.appendChild(el("feGaussianBlur", { stdDeviation: "9" }));
    d.appendChild(f);
    return d;
  }
  function rad(deg) { return deg * Math.PI / 180; }
  function wrap(text, max) {
    var words = text.split(" "), lines = [], cur = "";
    words.forEach(function (w) {
      if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; }
      else cur = (cur + " " + w).trim();
    });
    if (cur) lines.push(cur);
    if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].replace(/\W*\s*\S*$/, "") + "\u2026"; }
    return lines;
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " hr ago";
    var d = Math.floor(s / 86400); return d === 1 ? "yesterday" : d + " days ago";
  }

  /* ---------- build the graph ---------- */
  function addNode(n) {
    n.x = n.x0; n.y = n.y0; n.phase = Math.random() * 6.28; n.grow = n.kind === "reply" && n.fresh ? 0 : 1;
    n.amp = reduce ? 0 : (n.kind === "center" ? 2 : n.kind === "reply" ? 3 : 6);
    nodes.push(n); byId[n.id] = n;
    var g = el("g", { "class": n.kind === "reply" ? "reply" : "node" });
    if (n.kind !== "reply") {
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", n.label);
      g.appendChild(el("circle", { "class": "halo", r: n.r * 2.3, fill: n.color, filter: "url(#soft)" }));
      g.appendChild(el("circle", { "class": "ring", r: n.r + 7, stroke: n.color }));
      g.appendChild(el("circle", { "class": "core", r: n.r, fill: n.color }));
      if (n.kind === "center") g.appendChild(el("circle", { r: n.r * 0.42, fill: "#fff", opacity: ".9" }));
      var t = el("text", { "class": "lbl " + (n.kind === "q" ? "q" : n.kind), "text-anchor": "middle" });
      var lines = n.kind === "q" ? wrap(n.label, 22) : [n.label];
      var y0 = n.r + (n.kind === "center" ? 32 : 22);
      lines.forEach(function (ln, i) {
        var s = el("tspan", { x: 0, y: y0 + i * (n.kind === "q" ? 19 : 22) });
        s.textContent = ln; t.appendChild(s);
      });
      g.appendChild(t);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n); } });
    } else {
      var c = el("circle", { r: n.r, fill: n.color });
      var tt = el("title"); tt.textContent = n.label; c.appendChild(tt);
      g.appendChild(c);
    }
    g.__node = n; n.g = g;
    gNodes.appendChild(g);
    return n;
  }
  function addEdge(a, b, w, color) {
    var p = el("path", { fill: "none", stroke: color, "stroke-width": w, "stroke-linecap": "round", opacity: b.kind === "reply" ? ".55" : ".5" });
    gEdges.appendChild(p);
    var e = { a: a, b: b, p: p, bend: (Math.random() - .5) * .5, beads: [] };
    if (b.kind !== "reply") {
      for (var i = 0; i < 2; i++) {
        var c = el("circle", { "class": "bead", r: b.kind === "branch" ? 3.4 : 2.4, fill: color, opacity: ".8" });
        gBeads.appendChild(c); e.beads.push({ c: c, off: i / 2 + Math.random() * .2 });
      }
    }
    edges.push(e);
    return e;
  }

  var center = addNode({ id: "center", kind: "center", x0: 0, y0: 0, r: 22, color: "#1d4e5c", label: Q.center.title });
  var angles = [-112, -22, 62, 158];
  Q.branches.forEach(function (b, bi) {
    var a = rad(angles[bi % angles.length]);
    var bn = addNode({ id: "b:" + b.id, kind: "branch", x0: Math.cos(a) * 250, y0: Math.sin(a) * 210, r: 14, color: b.color, label: b.title, data: b });
    addEdge(center, bn, 9, b.color);
    var n = b.questions.length, spread = 46;
    b.questions.forEach(function (q, qi) {
      var qa = a + rad((qi - (n - 1) / 2) * spread);
      var dist = 190 + (qi % 2) * 22;
      var qn = addNode({ id: "q:" + q.id, kind: "q", x0: bn.x0 + Math.cos(qa) * dist, y0: bn.y0 + Math.sin(qa) * dist * .9,
        r: 9, color: b.color, label: q.text, data: q, branch: b, parent: bn });
      addEdge(bn, qn, 3.2, b.color);
    });
  });

  function replyPos(qn, i) {
    // replies fan out above the question, so they never cover its label below
    var ring = Math.floor(i / 7), slot = i % 7;
    var ang = rad(-90 + (slot % 2 ? 1 : -1) * Math.ceil(slot / 2) * 24 + ring * 12);
    var rr = 38 + ring * 16;
    return { x: qn.x0 + Math.cos(ang) * rr, y: qn.y0 + Math.sin(ang) * rr };
  }
  function addReplyNode(r, fresh) {
    var qn = byId["q:" + r.question_id]; if (!qn) return;
    var i = (replies[r.question_id] || []).indexOf(r);
    var pos = replyPos(qn, i);
    var n = addNode({ id: "r:" + r.id, kind: "reply", x0: pos.x, y0: pos.y, r: 5.2, fresh: fresh,
      color: r.stance && STANCE[r.stance] ? STANCE[r.stance].color : qn.color,
      label: r.name + (r.stance ? " \u00b7 " + STANCE[r.stance].label : "") + (r.body ? ": " + r.body.slice(0, 80) : ""),
      data: r, parent: qn });
    addEdge(qn, n, 1.2, n.color);
  }
  function ingest(rows, fresh) {
    rows.forEach(function (r) {
      if (byId["r:" + r.id] || !byId["q:" + r.question_id]) return;
      (replies[r.question_id] = replies[r.question_id] || []).push(r);
      addReplyNode(r, fresh);
    });
  }

  /* ---------- camera ---------- */
  function size() {
    var top = host.getBoundingClientRect().top + window.scrollY;
    host.style.height = Math.max(480, window.innerHeight - top) + "px";
    W = host.clientWidth; H = host.clientHeight;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    fit();
  }
  function fit() {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    nodes.forEach(function (n) { if (n.kind === "reply") return; minX = Math.min(minX, n.x0); maxX = Math.max(maxX, n.x0); minY = Math.min(minY, n.y0); maxY = Math.max(maxY, n.y0); });
    var bw = maxX - minX + 230, bh = maxY - minY + 170;
    var k = Math.max(.42, Math.min(1.15, Math.min(W / bw, (H - (W < 700 ? 60 : 90)) / bh)));
    home = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 + 20 / k - (W < 700 ? 10 : 30) / k, k: k };
    if (!selected) { goal = Object.assign({}, home); if (!cam.set) { cam = Object.assign({}, home); cam.set = true; } }
  }
  function focusOn(n) {
    var k = Math.max(goal.k, n.kind === "q" ? .95 : .8);
    var gx = n.x0, gy = n.y0;
    if (panel.classList.contains("open")) {
      if (W < 700) gy += (H * .74) / 2 / k * .9;
      else gx += panel.offsetWidth / 2 / k;
    }
    goal = { x: gx, y: gy, k: k };
  }
  function toScreen(px, py) { return { x: (px - cam.x) * cam.k + W / 2, y: (py - cam.y) * cam.k + H / 2 }; }

  /* ---------- animation ---------- */
  function quad(a, b, bend) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
    return { cx: mx - dy * bend, cy: my + dx * bend };
  }
  function frame(t) {
    var e = reduce ? 1 : .12;
    cam.x += (goal.x - cam.x) * e; cam.y += (goal.y - cam.y) * e; cam.k += (goal.k - cam.k) * e;
    world.setAttribute("transform", "translate(" + W / 2 + " " + H / 2 + ") scale(" + cam.k + ") translate(" + -cam.x + " " + -cam.y + ")");
    nodes.forEach(function (n) {
      if (n.grow < 1) n.grow = Math.min(1, n.grow + .035);
      var g = n.grow, ease = 1 - Math.pow(1 - g, 3);
      var px = n.parent ? n.parent.x : n.x0, py = n.parent ? n.parent.y : n.y0;
      var tx = n.x0 + Math.sin(t * .00045 + n.phase) * n.amp, ty = n.y0 + Math.cos(t * .00038 + n.phase * 1.3) * n.amp;
      n.x = px + (tx - px) * (n.kind === "reply" ? ease : 1) + (n.kind === "reply" ? 0 : 0);
      n.y = py + (ty - py) * (n.kind === "reply" ? ease : 1);
      if (n.kind === "reply" && n.parent) { n.x = n.parent.x + (tx - n.parent.x0) * ease; n.y = n.parent.y + (ty - n.parent.y0) * ease; }
      n.g.setAttribute("transform", "translate(" + n.x.toFixed(1) + " " + n.y.toFixed(1) + ")" + (n.kind === "reply" && highlightReply === n ? " scale(1.9)" : ""));
    });
    edges.forEach(function (ed) {
      var a = ed.a, b = ed.b, q = quad(a, b, ed.bend);
      ed.p.setAttribute("d", "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + "Q" + q.cx.toFixed(1) + " " + q.cy.toFixed(1) + " " + b.x.toFixed(1) + " " + b.y.toFixed(1));
      ed.beads.forEach(function (bd) {
        var s = reduce ? bd.off : (t * .00009 + bd.off) % 1, u = 1 - s;
        bd.c.setAttribute("cx", (u * u * a.x + 2 * u * s * q.cx + s * s * b.x).toFixed(1));
        bd.c.setAttribute("cy", (u * u * a.y + 2 * u * s * q.cy + s * s * b.y).toFixed(1));
      });
    });
    requestAnimationFrame(frame);
  }

  /* ---------- pan, zoom, tap ---------- */
  var pts = {}, drag = null, pinch = null;
  svg.addEventListener("pointerdown", function (e) {
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var A = pts[ids[0]], B = pts[ids[1]];
      pinch = { d: Math.hypot(A.x - B.x, A.y - B.y), k: goal.k }; drag = null;
    } else {
      drag = { x: e.clientX, y: e.clientY, cx: goal.x, cy: goal.y, moved: false, target: e.target };
    }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener("pointermove", function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pts);
    if (pinch && ids.length === 2) {
      var A = pts[ids[0]], B = pts[ids[1]];
      goal.k = Math.max(.3, Math.min(2.6, pinch.k * Math.hypot(A.x - B.x, A.y - B.y) / pinch.d));
      cam.k = goal.k;
      return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; svg.classList.add("dragging"); }
    if (drag.moved) { goal.x = drag.cx - dx / cam.k; goal.y = drag.cy - dy / cam.k; cam.x = goal.x; cam.y = goal.y; }
  });
  function up(e) {
    delete pts[e.pointerId];
    if (Object.keys(pts).length < 2) pinch = null;
    if (drag && !drag.moved && e.type === "pointerup") {
      var t = drag.target;
      while (t && t !== svg && !t.__node) t = t.parentNode;
      if (t && t.__node) select(t.__node);
    }
    drag = null; svg.classList.remove("dragging");
  }
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", function (e) {
    e.preventDefault();
    var r = svg.getBoundingClientRect(), mx = e.clientX - r.left - W / 2, my = e.clientY - r.top - H / 2;
    var wx = goal.x + mx / goal.k, wy = goal.y + my / goal.k;
    var k = Math.max(.3, Math.min(2.6, goal.k * Math.exp(-e.deltaY * .0016)));
    goal = { x: wx - mx / k, y: wy - my / k, k: k };
  }, { passive: false });

  /* ---------- panel ---------- */
  function openPanel() { panel.classList.add("open"); host.classList.add("panel-open"); }
  function closePanel() {
    panel.classList.remove("open"); host.classList.remove("panel-open");
    if (selected) selected.g.classList.remove("sel");
    selected = null; highlightReply = null;
    goal = Object.assign({}, home);
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }
  document.getElementById("qclose").addEventListener("click", closePanel);
  document.getElementById("btnHome").addEventListener("click", closePanel);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (list.classList.contains("open")) toggleList(false); else closePanel(); } });

  function select(n) {
    if (n.kind === "reply") { highlightReply = n; n = n.parent; } else highlightReply = null;
    if (selected) selected.g.classList.remove("sel");
    selected = n; n.g.classList.add("sel");
    inner.textContent = "";
    if (n.kind === "center") renderCenter();
    else if (n.kind === "branch") renderBranch(n);
    else renderQuestion(n);
    openPanel(); focusOn(n);
    var hash = n.kind === "q" ? "#q=" + n.data.id : n.kind === "branch" ? "#b=" + n.data.id : "";
    history.replaceState(null, "", location.pathname + location.search + hash);
    inner.scrollTop = 0;
  }
  function tendrils(items) {
    var ul = h("ul", "tendrils");
    items.forEach(function (it) {
      var li = h("li"), b = h("button", null, it.label);
      if (it.count) b.appendChild(h("small", null, it.count + (it.count === 1 ? " reply" : " replies")));
      b.addEventListener("click", function () { select(it.node); });
      li.appendChild(b); ul.appendChild(li);
    });
    return ul;
  }
  function count(qid) { return (replies[qid] || []).length; }
  function renderCenter() {
    inner.appendChild(h("span", "eyebrow", "Dr. Tamsin \u00b7 Teeming call"));
    inner.appendChild(h("h2", null, Q.center.title));
    inner.appendChild(h("p", "note", Q.center.intro));
    inner.appendChild(h("span", "sub-eyebrow", "Tendrils"));
    inner.appendChild(tendrils(Q.branches.map(function (b) {
      var c = b.questions.reduce(function (s, q) { return s + count(q.id); }, 0);
      return { label: b.title, node: byId["b:" + b.id], count: c };
    })));
  }
  function renderBranch(n) {
    var b = n.data;
    inner.appendChild(h("span", "eyebrow", "The Assumption Game"));
    inner.appendChild(h("h2", null, b.title));
    inner.appendChild(h("p", "note", b.blurb));
    inner.appendChild(h("span", "sub-eyebrow", "Tendrils"));
    inner.appendChild(tendrils(b.questions.map(function (q) { return { label: q.text, node: byId["q:" + q.id], count: count(q.id) }; })));
  }
  function renderQuestion(n) {
    var q = n.data, b = n.branch;
    var eb = h("span", "eyebrow", b.title); eb.style.color = b.color;
    inner.appendChild(eb);
    inner.appendChild(h("h2", null, q.text));
    if (q.note) inner.appendChild(h("p", "note", q.note));
    if (q.guess) inner.appendChild(h("p", "guess", "This statement wasn\u2019t read aloud on the call, so the wording is reconstructed from the conversation."));

    var chosen = null, stanceBtns = [];
    var tallyWrap = h("div");
    if (q.stance) {
      var st = h("div", "stances");
      Object.keys(STANCE).forEach(function (k) {
        var bt = h("button", null, STANCE[k].label);
        bt.type = "button"; bt.dataset.s = k; bt.setAttribute("aria-pressed", "false");
        bt.addEventListener("click", function () {
          chosen = chosen === k ? null : k;
          stanceBtns.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.s === chosen)); });
          text.placeholder = chosen ? "Why do you " + (chosen === "depends" ? "say it depends" : chosen) + "? (optional)" : "Say why\u2026";
        });
        stanceBtns.push(bt); st.appendChild(bt);
      });
      inner.appendChild(st);
      inner.appendChild(tallyWrap);
    }

    var form = h("form", "qform");
    var name = h("input"); name.placeholder = "Your first name"; name.maxLength = 40; name.autocomplete = "given-name";
    name.value = localStorage.getItem("qmap:name") || "";
    var text = h("textarea"); text.placeholder = q.stance ? "Say why\u2026" : "Your answer\u2026"; text.maxLength = 2000;
    var btn = h("button", "btn", "Add your reply"); btn.type = "submit";
    var msg = h("p", "msg", store.shared ? "" : "Preview mode: replies are saved in this browser only for now.");
    form.appendChild(name); form.appendChild(text); form.appendChild(btn); form.appendChild(msg);
    inner.appendChild(form);

    inner.appendChild(h("span", "sub-eyebrow", "Replies"));
    var ul = h("ul", "replies");
    inner.appendChild(ul);

    function paint(newId) {
      var rs = replies[q.id] || [];
      if (q.stance) {
        tallyWrap.textContent = "";
        var c = { agree: 0, disagree: 0, depends: 0 }, tot = 0;
        rs.forEach(function (r) { if (c[r.stance] != null) { c[r.stance]++; tot++; } });
        if (tot) {
          var bar = h("div", "tally"), key = h("div", "tally-key");
          Object.keys(STANCE).forEach(function (k) {
            var s = h("span"); s.style.width = (100 * c[k] / tot) + "%"; s.style.background = STANCE[k].color; bar.appendChild(s);
            var kk = h("span"), dot = h("i"); dot.style.background = STANCE[k].color;
            kk.appendChild(dot); kk.appendChild(document.createTextNode(STANCE[k].label + " " + c[k])); key.appendChild(kk);
          });
          tallyWrap.appendChild(bar); tallyWrap.appendChild(key);
        }
      }
      ul.textContent = "";
      if (!rs.length) { ul.appendChild(h("li", "empty", "No replies yet. Be the first tendril.")); return; }
      rs.slice().reverse().forEach(function (r) {
        var li = h("li"), who = h("p", "who"), b = h("b", null, r.name);
        who.appendChild(b);
        if (r.stance && STANCE[r.stance]) who.appendChild(h("span", "chip " + r.stance, STANCE[r.stance].label));
        who.appendChild(h("span", null, ago(r.created_at)));
        li.appendChild(who);
        if (r.body) li.appendChild(h("p", null, r.body));
        if (r.id === newId || (highlightReply && highlightReply.data === r)) li.classList.add("new");
        ul.appendChild(li);
      });
    }
    paint();
    n.repaint = paint;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!name.value.trim()) { msg.className = "msg err"; msg.textContent = "Please add your first name."; name.focus(); return; }
      if (!chosen && !text.value.trim()) { msg.className = "msg err"; msg.textContent = q.stance ? "Pick agree, disagree or it depends, or write a few words." : "Write a few words first."; text.focus(); return; }
      btn.disabled = true; msg.className = "msg"; msg.textContent = "Saving\u2026";
      localStorage.setItem("qmap:name", name.value.trim());
      store.add({ question_id: q.id, name: name.value, stance: chosen, body: text.value }).then(function (row) {
        ingest([row], true);
        text.value = ""; chosen = null;
        stanceBtns.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        msg.textContent = store.shared ? "Thanks! Your reply is on the map." : "Saved in this browser (preview mode).";
        paint(row.id);
      }).catch(function (err) {
        msg.className = "msg err"; msg.textContent = err.message + ". Please try again.";
      }).then(function () { btn.disabled = false; });
    });
  }

  /* ---------- list view ---------- */
  var listInner = document.getElementById("qlistInner");
  function buildList() {
    listInner.textContent = "";
    listInner.appendChild(h("span", "eyebrow", "From the Teeming call \u00b7 Dec 20"));
    listInner.appendChild(h("h2", null, Q.center.title));
    listInner.appendChild(h("p", null, Q.center.intro));
    Q.branches.forEach(function (b) {
      listInner.appendChild(h("h3", null, b.title));
      b.questions.forEach(function (q) {
        var c = h("button", "card", q.text); c.type = "button"; c.style.setProperty("--c", b.color);
        c.appendChild(h("small", null, count(q.id) ? count(q.id) + (count(q.id) === 1 ? " reply" : " replies") : "No replies yet"));
        c.addEventListener("click", function () { toggleList(false); select(byId["q:" + q.id]); });
        listInner.appendChild(c);
      });
    });
  }
  var btnList = document.getElementById("btnList");
  function toggleList(on) {
    if (on) { closePanel(); buildList(); }
    list.classList.toggle("open", on);
    btnList.textContent = on ? "Map view" : "List view";
  }
  btnList.addEventListener("click", function () { toggleList(!list.classList.contains("open")); });

  /* ---------- start ---------- */
  document.getElementById("qmode").innerHTML = store.shared ? "Replies are <b>shared</b> with the class" : "Preview: replies stay in <b>this browser</b>";
  addEventListener("resize", size);
  size();
  requestAnimationFrame(frame);
  function openFromHash() {
    var m = location.hash.match(/^#(q|b)=([\w-]+)/);
    if (m && byId[m[1] + ":" + m[2]]) select(byId[m[1] + ":" + m[2]]);
  }
  store.list().then(function (rows) { ingest(rows, false); if (selected && selected.repaint) selected.repaint(); })
    .catch(function () { document.getElementById("qmode").textContent = "Couldn\u2019t load replies right now"; })
    .then(openFromHash);
  if (store.shared) setInterval(function () {
    if (document.hidden) return;
    store.list().then(function (rows) {
      var before = nodes.length; ingest(rows, true);
      if (nodes.length !== before && selected && selected.repaint) selected.repaint();
    }).catch(function () {});
  }, 20000);
})();
