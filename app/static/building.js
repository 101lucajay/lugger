/* Lugger Firmenzentrale – the agent station as a modern office building seen from the front and
 * slightly above (dashboard home). Every floor is a department level, every department a glass
 * office with its agent at the desk. Videos are small cards that travel from office to office; when
 * they are published they fly up to the antenna on the roof. Day / night / automatic look. */
"use strict";
(function () {
  const TAU = Math.PI * 2, D = 0.42;                       // D: how much of the depth we see from above
  const ICONS = {
    trend_scout: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 12l6-6",
    producer: "M4 10h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M4 10l1-4.5 15 3-.6 1.5 M9.5 5.6l1.2 3.4 M14.5 6.6l1.2 3.4",
    script_writer: "M16.5 3.5l4 4L8 20l-5 1 1-5z M14 6l4 4",
    voice: "M9 5.5a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21",
    visuals: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8.5 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M21 15l-5-5L5 20",
    editor: "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.2 7.8L20 19.5 M8.2 16.2L20 4.5",
    publisher: "M21 3L10.5 13.5 M21 3l-6.5 18-4-7.5L3 9.5z",
    automator: "M7 8h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z M12 8V4 M9 13.5h.01 M15 13.5h.01 M9.5 17h5",
    approve: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z M9 12l2 2 4-4",
    cloud: "M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5z",
    bolt: "M13 2.5L4.5 13.5h6.5l-1 8 8.5-11h-6.5z",
  };
  const AGENT_COLOR = { trend_scout: "#38bdf8", producer: "#818cf8", script_writer: "#fbbf24", voice: "#fb7185",
    visuals: "#34d399", editor: "#fb923c", publisher: "#c084fc", automator: "#2dd4bf" };
  const STATUS_STEP = { queued: 1, scripting: 2, scripted: 2, voicing: 3, voiced: 3, sourcing: 4, visuals_ready: 4, rendering: 5, rendered: 5,
    awaiting_approval: 6, rejected: 6, approved: 7, publishing: 7, publish_failed: 7, published: 8, ready: 8 };
  const ERROR_STEP = { "Skript-Autor": 2, "Sprecher": 3, "Bild-Redakteur": 4, "Cutter": 5, "Publisher": 7 };
  const STATUS_COL = { working: "#38bdf8", idle: "#34d399", paused: "#64748b", error: "#f43f5e", waiting: "#f59e0b" };
  // floors from the ground up; `step` = position in the video pipeline
  const FLOORS = [
    { n: "EG", name: "Lobby & Technik", zones: [
      { key: "lobby", name: "Lobby", short: "Lobby", col: "#94a3b8", role: "Empfang" },
      { key: "auto", agent: "automator", name: "Automations-Werk", short: "Automation", col: "#2dd4bf", role: "Deine Automatisierungen", w: 1.5 }] },
    { n: "1. OG", name: "Produktion", zones: [
      { key: "cut", agent: "editor", name: "Schnitt & Render", short: "Schnitt", step: 5, role: "Video rendern" },
      { key: "approve", name: "Freigabe", short: "Freigabe", col: "#f59e0b", step: 6, role: "Deine Freigabe" },
      { key: "send", agent: "publisher", name: "Versand", short: "Versand", step: 7, role: "Hochladen" }] },
    { n: "2. OG", name: "Kreativ", zones: [
      { key: "script", agent: "script_writer", name: "Skript", short: "Skript", step: 2, role: "Skript schreiben" },
      { key: "audio", agent: "voice", name: "Tonstudio", short: "Ton", step: 3, role: "Einsprechen" },
      { key: "archive", agent: "visuals", name: "Bildarchiv", short: "Bilder", step: 4, role: "Material suchen" }] },
    { n: "3. OG", name: "Strategie", zones: [
      { key: "radar", agent: "trend_scout", name: "Trend-Radar", short: "Trends", step: 0, role: "Ideen finden" },
      { key: "leit", agent: "producer", name: "Leitstand", short: "Leitstand", step: 1, role: "Produktion planen" }] },
  ];
  FLOORS.forEach((f) => f.zones.forEach((z) => { z.col ||= AGENT_COLOR[z.agent]; }));
  const THEMES = {
    day: { night: false, bg1: "#c9d6bf", bg2: "#aebf98", lawn: "#7fb450", lawnDot: "rgba(30,80,20,.22)", road: "#9aa1a8", curb: "#e5e7eb", mark: "rgba(255,255,255,.7)",
      plaza: "#d9d5cd", shadow: "rgba(25,45,15,.25)", slab: [250, 250, 248], slabDark: [190, 196, 204], glass: [96, 160, 232], glassDark: [34, 86, 168], glassA: 0.5,
      mullion: "rgba(235,242,252,.55)", roof: "#e8ebef", roofEdge: "#cfd4db", unit: "#f4f5f7", interiorA: 0.42, deskCol: "rgba(40,55,75,.55)", label: "rgba(13,18,26,.85)", sign: "#1e293b" },
    night: { night: true, bg1: "#0b1210", bg2: "#060908", lawn: "#10201a", lawnDot: "rgba(120,200,140,.07)", road: "#171c23", curb: "#2a313b", mark: "rgba(253,230,138,.25)",
      plaza: "#1d2229", shadow: "rgba(0,0,0,.35)", slab: [206, 213, 223], slabDark: [104, 112, 125], glass: [36, 58, 104], glassDark: [12, 20, 42], glassA: 0.42,
      mullion: "rgba(148,163,184,.3)", roof: "#2b313b", roofEdge: "#3a414c", unit: "#3a414c", interiorA: 0.6, deskCol: "rgba(8,12,20,.75)", label: "rgba(8,11,17,.88)", sign: "#e6edf7" },
  };
  const PATHS = {};
  const icon = (d) => (PATHS[d] ||= new Path2D(d));
  const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (a, al = 1) => `rgba(${a[0]},${a[1]},${a[2]},${al})`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  let wrap, canvas, ctx, opts, tip, G = null, now = 0, t0 = performance.now(), running = false, selected = null, hits = [];
  let themeMode = "auto";
  try { themeMode = localStorage.getItem("lugger.hqTheme") || "auto"; } catch (e) { /* optional */ }
  const packets = new Map(), fx = [];
  const srv = (k) => (opts.getAgents()[k] || {});
  const autos = () => (opts.getAutos?.() || []);
  const theme = () => { if (themeMode !== "auto") return THEMES[themeMode]; const h = new Date().getHours(); return THEMES[h >= 19 || h < 7 ? "night" : "day"]; };

  // ---------------- geometry ----------------
  function rounded(x0, y0, w, h, r, n = 9) {
    const pts = [], arc = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    arc(x0 + w - r, y0 + r, -Math.PI / 2); arc(x0 + w - r, y0 + h - r, 0); arc(x0 + r, y0 + h - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI);
    return pts;
  }
  function circle(cx, cy, r, n = 36) { const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
  function frontFaces(fp) {          // faces whose outward normal points at the viewer (+y)
    const cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cy = fp.reduce((s, p) => s + p[1], 0) / fp.length, out = [];
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], b = fp[(i + 1) % fp.length];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cy) * ny < 0) { nx = -nx; ny = -ny; }
      if (ny > 0.01) out.push({ a, b, nx, ny });
    }
    return out;
  }
  const shade = (f) => clamp(0.45 + 0.55 * f.ny - 0.25 * f.nx, 0, 1);
  const P = (x, y, z = 0) => [G.ox + x * G.S, G.oy + y * G.S * D - z];
  function poly(c, pts, fill) { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath(); c.fillStyle = fill; c.fill(); }

  const FP = rounded(0, 0, 26, 10, 4), BAND = rounded(-0.3, -0.3, 26.6, 10.6, 4.3), TOWER = [-1.7, 7.4, 2.6];
  const IN_Y = 8.8, IN_X0 = 1.9, IN_X1 = 24.1;     // interior plane behind the front glass

  function layout() {
    const W = wrap.clientWidth, narrow = W < 640, side = W >= 980 ? 318 : 0;
    const region = W - side - 12;
    const S = clamp(region / 33, 9, 30), fh = Math.round(clamp(S * 3.5, 58, 100)), SL = Math.max(8, Math.round(fh * 0.15));
    const Ztop = 4 * fh, top = 44 + fh * 0.45;
    const g = { W, narrow, side, S, fh, SL, Ztop, oy: top + Ztop, ox: 6 + region / 2 - 11 * S };
    g.H = Math.round(g.oy + 16.6 * S * D + 18);
    G = g;
    g.zones = []; g.byStep = {};
    FLOORS.forEach((f, fi) => {
      const tot = f.zones.reduce((s, z) => s + (z.w || 1), 0); let x = IN_X0;
      f.zones.forEach((z) => {
        const w = ((IN_X1 - IN_X0) * (z.w || 1)) / tot;
        const zo = { ...z, floor: fi, xa: x, xb: x + w, z0: fi * fh, z1: (fi + 1) * fh - SL };
        const [x0, yb] = P(zo.xa, IN_Y, zo.z0), [x1, yt] = P(zo.xb, IN_Y, zo.z1);
        Object.assign(zo, { x0, x1, yt, yb, cx: (x0 + x1) / 2 });
        g.zones.push(zo); if (z.step != null) g.byStep[z.step] = zo;
        x += w;
      });
    });
    const [ax, ay] = P(20.5, 3.5, Ztop); g.antenna = { x: ax, y: ay };
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.dots = Array.from({ length: 160 }, () => [-8 + rnd() * 42, -4 + rnd() * 22]);
    return g;
  }
  function resize() {
    layout();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(G.W * dpr); canvas.height = Math.round(G.H * dpr);
    canvas.style.width = G.W + "px"; canvas.style.height = G.H + "px";
  }

  // ---------------- videos ----------------
  function stepFor(v) {
    if (v.status === "failed") { const m = /^\[([^\]]+)\]/.exec(v.error || ""); return m && ERROR_STEP[m[1]] != null ? ERROR_STEP[m[1]] : null; }
    return STATUS_STEP[v.status] ?? null;
  }
  function onVideo(v, prev) {
    let p = packets.get(v.id);
    const st = stepFor(v);
    if (!p) {
      if (v.status === "published" || v.status === "ready") return;
      const start = !prev && v.status === "queued" ? 0 : (st ?? 1);
      p = { id: v.id, title: v.title || v.topic, status: v.status, at: start, route: [], seg: 0 };
      packets.set(v.id, p); fx.push({ kind: "ring", step: start, t: now });
    }
    p.title = v.title || v.topic; p.status = v.status;
    if (st != null) {
      const last = p.route.length ? p.route[p.route.length - 1] : p.at;
      if (st > last) for (let k = last + 1; k <= st; k++) p.route.push(k);
      else if (st < last && !p.route.length) p.at = st;
    }
  }
  function step(dt) {
    for (const p of [...packets.values()]) {
      if (!p.route.length) continue;
      p.seg += dt * (0.9 + p.route.length * 0.5);
      if (p.seg >= 1) {
        p.seg = 0; p.at = p.route.shift(); fx.push({ kind: "ring", step: p.at, t: now });
        if (p.at >= 8) { fx.push({ kind: "online", t: now, life: 1.8 }); packets.delete(p.id); }
      }
    }
    for (let i = fx.length - 1; i >= 0; i--) if (now - fx[i].t > (fx[i].life || 1.1)) fx.splice(i, 1);
  }
  function slotXY(stepIdx, k) {
    if (stepIdx >= 8) return { x: G.antenna.x, y: G.antenna.y - G.fh * 0.35 };
    const z = G.byStep[clamp(stepIdx, 0, 7)], s = G.fh / 80;
    const base = z.cx + 16 * s, cw = 30 * s, per = Math.max(1, Math.floor((z.x1 - base - 6) / (cw + 3)));
    return { x: base + (k % per) * (cw + 3) + cw / 2, y: z.yb - 22 * s - Math.floor(k / per) * 17 * s };
  }

  // ---------------- state helpers ----------------
  function zoneState(z) {
    if (z.key === "approve") return [...packets.values()].some((p) => p.status === "awaiting_approval" && !p.route.length) ? "waiting" : "idle";
    if (z.key === "lobby") return "idle";
    if (z.key === "auto") return autos().some((a) => a.running) ? "working" : "idle";
    return srv(z.agent).status || "idle";
  }
  function zoneText(z) {
    const st = zoneState(z), s = z.agent ? srv(z.agent) : {};
    if (z.key === "approve") { const n = [...packets.values()].filter((p) => p.status === "awaiting_approval").length; return n ? `${n} ${n === 1 ? "Video wartet" : "Videos warten"} auf dich` : "Nichts offen"; }
    if (z.key === "lobby") return `${opts.getStats()?.ideas ?? 0} Ideen im Speicher`;
    if (z.key === "auto") { const r = autos().filter((a) => a.running).length; return r ? `${r} läuft gerade` : `${autos().filter((a) => a.enabled).length} aktiv`; }
    if (st === "working") return s.task || z.role;
    if (st === "error") return s.task || "Fehler";
    if (st === "paused") return "Pausiert";
    if (z.key === "leit" && s.next_slot) return `Nächstes Video ${new Date(s.next_slot).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
    return "Bereit";
  }
  function fit(c, text, max) { if (c.measureText(text).width <= max) return text; let t = text; while (t.length > 1 && c.measureText(t + "…").width > max) t = t.slice(0, -1); return t + "…"; }

  // ---------------- drawing: surroundings ----------------
  function tree(c, x, y, s, warm) {
    const cols = warm ? ["#fde68a", "#f59e0b", "#d97706"] : ["#fcd34d", "#ea580c", "#b45309"];
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 2, 20 * s, 6 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = "#5b4636"; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 26 * s); c.stroke();
    [[0, -40, 16], [-11, -32, 12], [11, -32, 12], [-5, -50, 11], [7, -47, 10], [0, -29, 10]].forEach(([dx, dy, r], i) => {
      const g = c.createRadialGradient(x + dx * s - 4, y + dy * s - 5, 1, x + dx * s, y + dy * s, r * s); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1 + (i % 2)]);
      c.fillStyle = g; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill();
    });
  }
  function ground(c, T) {
    const g0 = c.createLinearGradient(0, 0, 0, G.H); g0.addColorStop(0, T.bg1); g0.addColorStop(1, T.bg2);
    c.fillStyle = g0; c.fillRect(0, 0, G.W, G.H);
    const [lx, ly] = P(-7.5, -4), [lx2, ly2] = P(33.5, 18);
    c.fillStyle = T.lawn; rr(c, 0, ly, G.W, ly2 - ly, 0); c.fill(); void lx; void lx2;
    c.fillStyle = T.lawnDot; for (const [x, y] of G.dots) { const p = P(x, y); c.fillRect(p[0], p[1], 2, 1); }
    // road + plaza + flower bed
    const [rx, ry] = P(-9, 13.4), [, ry2] = P(0, 15.9);
    c.fillStyle = T.road; c.fillRect(0, ry, G.W, ry2 - ry);
    c.fillStyle = T.curb; c.fillRect(0, ry - 2, G.W, 2); c.fillRect(0, ry2, G.W, 2);
    c.strokeStyle = T.mark; c.lineWidth = 1.5; c.setLineDash([14, 12]); c.beginPath(); c.moveTo(0, (ry + ry2) / 2); c.lineTo(G.W, (ry + ry2) / 2); c.stroke(); c.setLineDash([]);
    void rx;
    poly(c, [P(-4.6, 9.6), P(1.2, 9.6), P(2.4, 13.4), P(-5.8, 13.4)], T.plaza);
    for (let x = 2.4; x < 26; x += 0.42) { const p = P(x, 10.9 + Math.sin(x * 2) * 0.08); c.fillStyle = ["#ef4444", "#f8fafc", "#f472b6", "#fde047"][Math.floor(x * 7) % 4]; c.beginPath(); c.arc(p[0], p[1], Math.max(1.4, G.S * 0.08), 0, TAU); c.fill(); }
    // shadow of the building
    poly(c, rounded(0, 0, 26, 10, 4).map(([x, y]) => P(x + 1.6, y + 1.6)), T.shadow);
    // trees behind the building
    const ts = G.S / 22;
    [[-5.8, 0.5, 1.05, 0], [29.5, 1.5, 1.15, 1], [31.5, 6, 0.95, 0]].forEach(([x, y, s, w]) => { const p = P(x, y); tree(c, p[0], p[1], s * ts, w); });
  }
  function frontDecor(c, T) {
    const ts = G.S / 22;
    for (let x = 3; x < 26; x += 3.3) {     // bollards
      const [bx, by] = P(x, 12.7), h = 13 * ts;
      c.fillStyle = T.night ? "#3a414c" : "#e5e7eb"; c.fillRect(bx - 2.5 * ts, by - h, 5 * ts, h);
      c.fillStyle = T.night ? "#fde68a" : "#cbd5e1"; c.fillRect(bx - 2.5 * ts, by - h, 5 * ts, 3 * ts);
      if (T.night) { const g = c.createRadialGradient(bx, by - h, 1, bx, by - h, 26 * ts); g.addColorStop(0, "rgba(255,214,150,.4)"); g.addColorStop(1, "rgba(255,214,150,0)"); c.fillStyle = g; c.beginPath(); c.arc(bx, by - h, 26 * ts, 0, TAU); c.fill(); }
    }
    [[-6.6, 12.2, 1.1, 1], [30, 12.4, 1.2, 0], [32.5, 9.5, 0.9, 1]].forEach(([x, y, s, w]) => { const p = P(x, y); tree(c, p[0], p[1], s * ts, w); });
  }

  // ---------------- drawing: building ----------------
  function glassBand(c, fp, z0, z1, T, alpha) {
    for (const f of frontFaces(fp)) {
      const base = mix(T.glassDark, T.glass, shade(f)), q = [P(...f.a, z0), P(...f.b, z0), P(...f.b, z1), P(...f.a, z1)];
      const g = c.createLinearGradient(0, q[3][1], 0, q[0][1]); g.addColorStop(0, rgb(mix(base, [255, 255, 255], T.night ? 0.06 : 0.3), alpha)); g.addColorStop(1, rgb(base, alpha));
      poly(c, q, g);
    }
  }
  function slabBand(c, fp, z0, z1, T) {
    for (const f of frontFaces(fp)) poly(c, [P(...f.a, z0), P(...f.b, z0), P(...f.b, z1), P(...f.a, z1)], rgb(mix(T.slabDark, T.slab, shade(f))));
  }
  function mullions(c, fp, z0, z1, T) {
    c.strokeStyle = T.mullion; c.lineWidth = 1;
    let acc = 0;
    for (const f of frontFaces(fp)) {
      acc += Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
      if (acc >= 1.6) { acc = 0; const p0 = P(...f.b, z0), p1 = P(...f.b, z1); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
    }
  }
  function interior(c, z, T) {
    const st = zoneState(z), lit = T.night || st === "working" || st === "waiting";
    const g = c.createLinearGradient(0, z.yt, 0, z.yb);
    g.addColorStop(0, hexA(z.col, T.interiorA * (lit ? 1 : 0.7) + (st === "working" ? 0.08 * Math.sin(now * 2.5) : 0)));
    g.addColorStop(1, hexA(z.col, T.interiorA * 0.55));
    c.fillStyle = g; c.fillRect(z.x0, z.yt, z.x1 - z.x0, z.yb - z.yt);
    if (T.night) { const lg = c.createRadialGradient(z.cx, z.yt, 2, z.cx, z.yt, (z.x1 - z.x0) * 0.6); lg.addColorStop(0, "rgba(255,244,220,.18)"); lg.addColorStop(1, "rgba(255,244,220,0)"); c.fillStyle = lg; c.fillRect(z.x0, z.yt, z.x1 - z.x0, z.yb - z.yt); }
    c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(z.x1 - 1.5, z.yt, 3, z.yb - z.yt);   // partition wall
    // back-wall shelves / screens for a bit of life
    const s = G.fh / 80;
    c.fillStyle = T.deskCol;
    for (let x = z.x0 + 10 * s; x < z.x1 - 22 * s; x += 46 * s) c.fillRect(x, z.yt + 24 * s, 26 * s, 11 * s);
  }
  function person(c, x, y, col, s, st) {
    const busy = st === "working", bob = busy ? Math.sin(now * 7 + x) * 0.8 * s : 0;
    const glow = c.createRadialGradient(x, y - 22 * s, 2, x, y - 22 * s, 30 * s);
    glow.addColorStop(0, hexA(col, busy ? 0.55 : 0.25)); glow.addColorStop(1, hexA(col, 0));
    c.fillStyle = glow; c.beginPath(); c.arc(x, y - 22 * s, 30 * s, 0, TAU); c.fill();
    const suit = st === "paused" ? "#475569" : "#1c2433";
    c.fillStyle = suit; c.beginPath(); c.roundRect(x - 7.5 * s, y - 27 * s + bob, 15 * s, 18 * s, 5 * s); c.fill();
    c.fillStyle = st === "paused" ? "#94a3b8" : col; c.fillRect(x - 1.6 * s, y - 25 * s + bob, 3.2 * s, 10 * s);
    c.fillStyle = "#e9c6a0"; c.beginPath(); c.arc(x, y - 32 * s + bob, 5.2 * s, 0, TAU); c.fill();
    c.fillStyle = "#111"; c.fillRect(x - 4.6 * s, y - 33.5 * s + bob, 9.2 * s, 2.6 * s);
    if (busy) { c.strokeStyle = suit; c.lineWidth = 3 * s; c.lineCap = "round"; const a = Math.sin(now * 14) * 2 * s;
      c.beginPath(); c.moveTo(x - 6 * s, y - 20 * s); c.lineTo(x - 9 * s, y - 11 * s + a); c.moveTo(x + 6 * s, y - 20 * s); c.lineTo(x + 9 * s, y - 11 * s - a); c.stroke(); c.lineCap = "butt"; }
    // desk + laptop
    c.fillStyle = "#2a3342"; c.fillRect(x - 16 * s, y - 10 * s, 32 * s, 4 * s);
    c.fillStyle = "#1a212c"; c.fillRect(x - 13 * s, y - 6 * s, 3 * s, 6 * s); c.fillRect(x + 10 * s, y - 6 * s, 3 * s, 6 * s);
    c.fillStyle = busy ? hexA(col, 0.9) : "#3b4656"; c.fillRect(x - 6 * s, y - 13 * s, 12 * s, 3 * s);
    if (st === "error") { c.strokeStyle = `rgba(244,63,94,${0.6 + 0.4 * Math.sin(now * 6)})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 22 * s, 20 * s, 0, TAU); c.stroke(); }
  }
  function zoneOverlay(c, z, T) {
    const st = zoneState(z), s = G.fh / 80, w = z.x1 - z.x0;
    const ax = z.key === "auto" ? z.x0 + 26 * s : z.cx - 8 * s;
    if (z.key === "approve") {
      const n = [...packets.values()].filter((p) => p.status === "awaiting_approval").length, r = 15 * s, y = z.yb - 30 * s;
      c.fillStyle = hexA("#f59e0b", n ? 0.3 + 0.2 * Math.sin(now * 4) : 0.12); c.beginPath(); c.arc(ax, y, r * 1.7, 0, TAU); c.fill();
      c.fillStyle = "#0d1219"; c.beginPath(); c.arc(ax, y, r, 0, TAU); c.fill(); c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.stroke();
      c.save(); c.translate(ax - r * 0.6, y - r * 0.6); c.scale((r * 1.2) / 24, (r * 1.2) / 24); c.strokeStyle = "#f59e0b"; c.lineWidth = 2.2; c.lineJoin = "round"; c.stroke(icon(ICONS.approve)); c.restore();
      c.font = `800 ${Math.round(10 * s + 2)}px 'JetBrains Mono', monospace`; c.fillStyle = "#fcd34d"; c.textAlign = "center"; c.fillText("DU", ax, y + r + 12 * s); c.textAlign = "left";
    } else if (z.key === "lobby") {
      const y = z.yb; c.fillStyle = T.night ? "#cfd6df" : "#f1f3f5"; rr(c, z.cx - 34 * s, y - 16 * s, 68 * s, 16 * s, 4 * s); c.fill();
      c.fillStyle = "rgba(0,0,0,.15)"; c.fillRect(z.cx - 34 * s, y - 4 * s, 68 * s, 4 * s);
      c.fillStyle = "#3f6b3a"; c.beginPath(); c.arc(z.x0 + 18 * s, y - 16 * s, 9 * s, 0, TAU); c.fill(); c.fillStyle = "#6b4f3a"; c.fillRect(z.x0 + 14 * s, y - 9 * s, 8 * s, 9 * s);
      person(c, z.cx, y - 8 * s, "#94a3b8", s * 0.9, "idle");
    } else if (z.key === "auto") {
      const busy = st === "working", y = z.yb - 26 * s, r = 14 * s;
      c.fillStyle = hexA("#2dd4bf", busy ? 0.3 + 0.15 * Math.sin(now * 5) : 0.12); c.beginPath(); c.arc(ax, y, r * 1.8, 0, TAU); c.fill();
      c.fillStyle = "#0e151f"; c.beginPath(); c.arc(ax, y, r, 0, TAU); c.fill(); c.strokeStyle = "#2dd4bf"; c.lineWidth = 2; c.stroke();
      if (busy) { c.lineWidth = 3; c.beginPath(); c.arc(ax, y, r + 3, now * 4, now * 4 + 1.3); c.stroke(); }
      c.save(); c.translate(ax - r * 0.65, y - r * 0.65); c.scale((r * 1.3) / 24, (r * 1.3) / 24); c.strokeStyle = "#2dd4bf"; c.lineWidth = 2; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(icon(ICONS.automator)); c.restore();
      // automation chips
      const list = autos(), x0 = ax + r + 14 * s, maxW = z.x1 - x0 - 8, rowH = 17 * s + 2;
      const rows = Math.max(1, Math.floor((z.yb - z.yt - 30 * s) / rowH));
      c.font = `600 ${Math.round(clamp(10.5 * s, 9.5, 12))}px Inter, -apple-system, sans-serif`;
      list.slice(0, rows).forEach((a, i) => {
        const y0 = z.yt + 28 * s + i * rowH, col = a.running ? "#2dd4bf" : !a.enabled ? "#64748b" : ({ success: "#34d399", error: "#f43f5e", skipped: "#64748b" }[a.last_status] || "#2dd4bf");
        const label = fit(c, a.name, maxW - 26), tw = c.measureText(label).width + 26;
        c.fillStyle = a.running ? hexA("#2dd4bf", 0.28 + 0.12 * Math.sin(now * 6)) : T.label; rr(c, x0, y0, tw, rowH - 3, (rowH - 3) / 2); c.fill();
        c.fillStyle = col; c.beginPath(); c.arc(x0 + 10, y0 + (rowH - 3) / 2, 3.5, 0, TAU); c.fill();
        c.fillStyle = a.enabled ? "#e6edf7" : "#8b9ab3"; c.fillText(label, x0 + 19, y0 + (rowH - 3) / 2 + 4);
        hits.push({ type: "auto", a, x: x0, y: y0, w: tw, h: rowH - 3 });
      });
      if (!list.length) { c.fillStyle = "#8b9ab3"; c.fillText("Noch keine Automatisierungen", x0, z.yt + 40 * s); }
      else if (list.length > rows) { c.fillStyle = "#8b9ab3"; c.fillText(`+${list.length - rows} weitere`, x0, z.yt + 28 * s + rows * rowH + 10 * s); }
    } else person(c, ax, z.yb - 2 * s, z.col, s, st);
    // name pill
    c.font = `700 ${G.narrow ? 10 : 11}px Inter, -apple-system, sans-serif`;
    const name = fit(c, G.narrow || c.measureText(z.name).width > w - 30 ? z.short : z.name, w - 28), tw = c.measureText(name).width;
    const px = z.x0 + 6, py = z.yt + 6;
    c.fillStyle = T.label; rr(c, px, py, tw + 22, 18, 9); c.fill();
    c.fillStyle = STATUS_COL[st] || "#64748b"; c.beginPath(); c.arc(px + 9, py + 9, 3.5, 0, TAU); c.fill();
    c.fillStyle = z.col; c.fillText(name, px + 16, py + 13);
    // progress bar while working
    if (st === "working" && z.agent && z.key !== "auto") {
      const s2 = srv(z.agent), bw = w - 12, by = z.yb - 3;
      c.fillStyle = "rgba(0,0,0,.3)"; c.fillRect(z.x0 + 6, by, bw, 3);
      c.fillStyle = z.col;
      if (s2.progress != null) c.fillRect(z.x0 + 6, by, bw * clamp(s2.progress / 100, 0, 1), 3);
      else { const k = (now * 0.5) % 1; c.fillRect(z.x0 + 6 + bw * Math.max(0, k - 0.25), by, bw * 0.25 - Math.max(0, k - 0.75) * bw, 3); }
    }
    if (selected && selected === z.agent) { c.strokeStyle = "#e6edf7"; c.setLineDash([4, 4]); c.lineWidth = 1.5; c.strokeRect(z.x0 + 2, z.yt + 2, w - 4, z.yb - z.yt - 4); c.setLineDash([]); }
    hits.push({ type: "zone", z, x: z.x0, y: z.yt, w, h: z.yb - z.yt });
  }
  function roof(c, T) {
    const Z = G.Ztop;
    poly(c, BAND.map((p) => P(p[0], p[1], Z)), T.roof);
    poly(c, rounded(0.6, 0.6, 24.8, 8.8, 3.4).map((p) => P(p[0], p[1], Z)), T.night ? "#252a33" : "#dde1e6");
    const s = G.fh / 80;
    for (const [x, y, w, d] of [[5, 2.2, 2.6, 1.8], [9, 2.2, 2.6, 1.8], [13.5, 3.2, 3.4, 2]]) {
      const h = 12 * s, [x0, y0] = P(x, y + d, Z), [x1] = P(x + w, y + d, Z), [, yb] = P(x, y, Z);
      c.fillStyle = T.unit; c.fillRect(x0, yb - h, x1 - x0, y0 - yb);                 // top
      c.fillStyle = rgb(T.slabDark); c.fillRect(x0, y0 - h, x1 - x0, h);               // front
      c.strokeStyle = "rgba(0,0,0,.15)"; c.strokeRect(x0, yb - h, x1 - x0, y0 - yb);
    }
    // antenna = "online"
    const { x, y } = G.antenna, h = 30 * s, pulse = fx.some((e) => e.kind === "online");
    c.strokeStyle = T.night ? "#94a3b8" : "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
    c.fillStyle = T.night ? "#cbd5e1" : "#f8fafc"; c.beginPath(); c.ellipse(x, y - h * 0.55, 13 * s, 6 * s, -0.5, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 1; c.stroke();
    const blink = 0.5 + 0.5 * Math.sin(now * 4);
    c.fillStyle = `rgba(192,132,252,${pulse ? 1 : blink})`; c.beginPath(); c.arc(x, y - h, 3.5, 0, TAU); c.fill();
    if (pulse) for (let k = 0; k < 3; k++) { const rr2 = ((now * 40 + k * 14) % 42); c.strokeStyle = `rgba(192,132,252,${1 - rr2 / 42})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y - h, rr2, -Math.PI * 0.85, -Math.PI * 0.15); c.stroke(); }
    // online pill
    const n = opts.getStats()?.published ?? 0, txt = `${n} online`;
    c.font = "700 11px 'JetBrains Mono', monospace"; const tw = c.measureText(txt).width + 58, by = y - h - 10, bx = x + 18 * s + tw > G.W - G.side - 4 ? x - 18 * s - tw : x + 18 * s;
    c.fillStyle = T.label; rr(c, bx, by, tw, 22, 11); c.fill(); c.strokeStyle = hexA("#c084fc", pulse ? 0.9 : 0.4); c.lineWidth = 1.2; rr(c, bx, by, tw, 22, 11); c.stroke();
    ["#ff3b30", "#25c2d6", "#e1306c"].forEach((pc, k) => { c.fillStyle = pc; c.beginPath(); c.arc(bx + 12 + k * 11, by + 11, 3.8, 0, TAU); c.fill(); });
    c.fillStyle = "#e6edf7"; c.fillText(txt, bx + 46, by + 15);
    hits.push({ type: "cloud", x: Math.min(bx, x - 16), y: y - h - 12, w: tw + 18 * s + 32, h: h + 14 });
  }
  function tower(c, T) {
    const [cx, cy, r] = TOWER, fp = circle(cx, cy, r), band = circle(cx, cy, r + 0.28), fh = G.fh, top = G.Ztop + fh * 0.45;
    for (let fi = 0; fi < 4; fi++) { const z0 = fi * fh, z1 = (fi + 1) * fh - G.SL; glassBand(c, fp, z0, z1, T, 0.9); mullions(c, fp, z0, z1, T); slabBand(c, band, z1, z1 + G.SL, T); }
    glassBand(c, fp, G.Ztop, top - G.SL, T, 0.9); slabBand(c, band, top - G.SL, top, T);
    poly(c, band.map((p) => P(p[0], p[1], top)), T.roof);
    // elevator cabin going up and down
    const k = (Math.sin(now * 0.45) + 1) / 2, [ex, ey] = P(cx, cy + r * 0.9, k * (G.Ztop - fh * 0.6) + 6), s = fh / 80;
    c.fillStyle = T.night ? "rgba(255,226,170,.85)" : "rgba(255,255,255,.7)"; rr(c, ex - 9 * s, ey - 30 * s, 18 * s, 30 * s, 3); c.fill();
    if (T.night) { const g = c.createRadialGradient(ex, ey - 15 * s, 2, ex, ey - 15 * s, 40 * s); g.addColorStop(0, "rgba(255,220,160,.35)"); g.addColorStop(1, "rgba(255,220,160,0)"); c.fillStyle = g; c.beginPath(); c.arc(ex, ey - 15 * s, 40 * s, 0, TAU); c.fill(); }
    const [sx, sy] = P(cx, cy + r, fh * 0.55);
    c.font = `800 ${Math.round(clamp(11 * s, 9, 14))}px Inter, -apple-system, sans-serif`; c.fillStyle = T.sign; c.textAlign = "center"; c.fillText("LUGGER", sx, sy); c.textAlign = "left";
  }
  function building(c, T) {
    const fh = G.fh, SL = G.SL;
    for (let fi = 0; fi < 4; fi++) {
      const z0 = fi * fh, z1 = (fi + 1) * fh - SL;
      for (const z of G.zones) if (z.floor === fi) interior(c, z, T);
      glassBand(c, FP, z0, z1, T, T.glassA);
      mullions(c, FP, z0, z1, T);
      if (fi === 0) for (let x = 3; x < 24; x += 4.2) { const [px, py] = P(x, 10.25, 0), [, pt] = P(x, 10.25, z1); c.fillStyle = rgb(T.slab); c.fillRect(px - G.S * 0.12, pt, G.S * 0.24, py - pt); }
      slabBand(c, BAND, z1, z1 + SL, T);
    }
    if (!T.night) { const a = P(15, 10, G.Ztop - SL - 6), b = P(19, 10, 10); c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = G.S * 0.5; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    roof(c, T);
  }
  function callouts(c, T) {
    if (!G.side) return;
    const bx = G.W - G.side + 14, bw = G.side - 22;
    FLOORS.forEach((f, fi) => {
      const zs = G.zones.filter((z) => z.floor === fi), zMid = fi * G.fh + (G.fh - G.SL) / 2;
      const rowH = 16, h = 26 + zs.length * rowH + 4, [ax, ay] = P(26.4, 7, zMid), by = clamp(ay - h / 2, 4, G.H - h - 4);
      c.strokeStyle = "rgba(148,163,184,.35)"; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by + h / 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = "rgba(11,15,22,.92)"; rr(c, bx, by, bw, h, 12); c.fill(); c.strokeStyle = "rgba(148,163,184,.2)"; rr(c, bx, by, bw, h, 12); c.stroke();
      c.font = "800 13px Inter, -apple-system, sans-serif"; c.fillStyle = "#e6edf7"; c.fillText(f.n, bx + 12, by + 19);
      const nw = c.measureText(f.n).width; c.font = "500 11.5px Inter, -apple-system, sans-serif"; c.fillStyle = "#8b9ab3"; c.fillText(f.name, bx + 20 + nw, by + 19);
      zs.forEach((z, i) => {
        const y = by + 26 + i * rowH + 10, st = zoneState(z);
        c.fillStyle = STATUS_COL[st] || "#64748b"; c.beginPath(); c.arc(bx + 16, y - 4, 3.5, 0, TAU); c.fill();
        c.font = "600 11.5px Inter, -apple-system, sans-serif"; c.fillStyle = z.col; c.fillText(z.name, bx + 26, y);
        const nw2 = c.measureText(z.name).width; c.font = "500 11px Inter, -apple-system, sans-serif"; c.fillStyle = st === "error" ? "#fb7185" : st === "waiting" ? "#fcd34d" : "#8b9ab3";
        c.fillText(fit(c, zoneText(z), bw - 46 - nw2), bx + 34 + nw2, y);
        hits.push({ type: "zone", z, x: bx, y: y - 12, w: bw, h: rowH });
      });
    });
  }
  function drawPackets(c) {
    const at = {};
    for (const p of [...packets.values()].sort((a, b) => a.id - b.id)) if (!p.route.length) (at[p.at] ||= []).push(p);
    const s = G.fh / 80, cw = 30 * s, ch = 14 * s;
    for (const p of packets.values()) {
      let q;
      if (p.route.length) {
        const a = slotXY(p.at, 0), b = slotXY(p.route[0], 0), k = p.seg * p.seg * (3 - 2 * p.seg);
        q = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 18, moving: true };
      } else {
        const list = at[p.at] || [p], idx = list.indexOf(p);
        if (idx >= 4) { p._x = null; continue; }
        q = slotXY(p.at, idx);
      }
      const col = p.status === "failed" || p.status === "publish_failed" ? "#f43f5e" : p.status === "awaiting_approval" ? "#f59e0b" : "#7dd3fc";
      p._x = q.x; p._y = q.y;
      c.save(); c.shadowColor = col; c.shadowBlur = q.moving ? 16 : 8;
      c.fillStyle = "#0b1018"; rr(c, q.x - cw / 2, q.y - ch / 2, cw, ch, 3); c.fill(); c.restore();
      c.strokeStyle = col; c.lineWidth = 1.4; rr(c, q.x - cw / 2, q.y - ch / 2, cw, ch, 3); c.stroke();
      c.fillStyle = col; c.font = `700 ${Math.round(clamp(9 * s, 8, 10.5))}px 'JetBrains Mono', monospace`; c.textAlign = "center"; c.fillText(`#${p.id}`, q.x, q.y + 3.2 * s); c.textAlign = "left";
    }
    for (const [stp, list] of Object.entries(at)) if (list.length > 4) { const q = slotXY(+stp, 4); c.font = "700 10px 'JetBrains Mono', monospace"; c.fillStyle = "#e6edf7"; c.fillText(`+${list.length - 4}`, q.x - 10, q.y + 4); }
  }
  function drawFx(c) {
    for (const e of fx) {
      const k = (now - e.t) / (e.life || 1.1);
      if (e.kind === "ring") { const q = slotXY(e.step, 0); c.strokeStyle = `rgba(125,211,252,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 10 + k * 26, 0, TAU); c.stroke(); }
      if (e.kind === "online") { const { x, y } = G.antenna; c.globalAlpha = 1 - k; c.fillStyle = "#34d399"; c.font = "700 12px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.fillText("ONLINE ✓", x, y - G.fh * 0.6 - k * 22); c.textAlign = "left"; c.globalAlpha = 1; }
    }
  }
  function frame() {
    if (!running) return;
    const tn = performance.now(), dt = Math.min(0.05, (tn - t0) / 1000); t0 = tn; now += dt;
    if (!G || wrap.clientWidth !== G.W) resize();
    step(dt);
    const T = theme(), dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hits = [];
    ground(ctx, T); building(ctx, T); tower(ctx, T); frontDecor(ctx, T);
    for (const z of G.zones) zoneOverlay(ctx, z, T);
    callouts(ctx, T); drawPackets(ctx); drawFx(ctx);
    requestAnimationFrame(frame);
  }

  // ---------------- input ----------------
  function hit(e) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (const p of packets.values()) if (p._x != null && Math.abs(x - p._x) < 18 && Math.abs(y - p._y) < 11) return { type: "packet", p };
    for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; }
    return null;
  }
  function bindInput() {
    canvas.addEventListener("mousemove", (e) => {
      const h = hit(e); canvas.style.cursor = h && !(h.type === "zone" && h.z.key === "lobby") ? "pointer" : "default";
      if (!h) { tip.hidden = true; return; }
      const r = wrap.getBoundingClientRect();
      tip.textContent = h.type === "packet" ? `#${h.p.id} · ${h.p.title}`
        : h.type === "zone" ? `${h.z.name}${h.z.agent && srv(h.z.agent).name ? " · " + srv(h.z.agent).name : ""} – ${zoneText(h.z)}`
        : h.type === "auto" ? `Automatisierung: ${h.a.name}` : "Veröffentlichte Videos ansehen";
      tip.hidden = false; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 260) + "px"; tip.style.top = e.clientY - r.top + 16 + "px";
    });
    canvas.addEventListener("mouseleave", () => (tip.hidden = true));
    canvas.addEventListener("click", (e) => {
      const h = hit(e); if (!h) return;
      if (h.type === "packet") return opts.openVideo(h.p.id);
      if (h.type === "auto") return opts.onAutomation?.(h.a.id);
      if (h.type === "cloud") return opts.onPublished?.();
      const z = h.z;
      if (z.key === "approve") { const w = [...packets.values()].filter((p) => p.status === "awaiting_approval").sort((a, b) => a.id - b.id)[0]; if (w) opts.openVideo(w.id); return; }
      if (z.key === "auto") return opts.onAutomations?.();
      if (z.agent) { selected = z.agent; opts.onAgent?.(z.agent); }
    });
    new ResizeObserver(() => { if (running) resize(); }).observe(wrap);
  }

  window.HQ = {
    ICONS, AGENT_COLOR, STATUS_STEP,
    init(container, options) {
      opts = options;
      container.innerHTML = `<div class="hq-wrap"><canvas class="hq-canvas" aria-label="Firmenzentrale: jede Etage eine Abteilung, Videos wandern von Büro zu Büro"></canvas><div class="pl-tip" hidden></div></div>`;
      wrap = container.querySelector(".hq-wrap"); canvas = container.querySelector("canvas"); ctx = canvas.getContext("2d"); tip = container.querySelector(".pl-tip");
      bindInput();
    },
    get theme() { return themeMode; },
    setTheme(m) { themeMode = m; try { localStorage.setItem("lugger.hqTheme", m); } catch (e) { /* optional */ } },
    loadVideos(list) { for (const v of [...list].sort((a, b) => a.id - b.id)) if (!["published", "ready"].includes(v.status)) onVideo(v, v); },
    video: onVideo, deleted(id) { packets.delete(id); },
    select(k) { selected = k; }, deselect() { selected = null; },
    start() { if (!running) { running = true; t0 = performance.now(); resize(); requestAnimationFrame(frame); } },
    stop() { running = false; },
  };
})();
