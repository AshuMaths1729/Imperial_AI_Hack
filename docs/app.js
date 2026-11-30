/*
 * Athena Showcase — Interactive Logic
 *  1. Meadow Glass procedural landscape painter (ported from frontend/src/components/nature/paint.ts)
 *  2. Light / Dark / High Contrast theme switcher
 *  3. Module tab switcher (shifts landscape between meadow / hills / lake)
 *  4. Live Paper Simulator interactive SVG chart (Scaled vs Unscaled Dot-Product Attention)
 *  5. Interactive Evidence Map edge inspector
 *  6. Copy-to-clipboard for Quick Start
 */

(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Meadow Glass Painted Landscape
  // ---------------------------------------------------------------------------
  const PALETTES = {
    meadow: {
      day: {
        sky: ["#d3ddbb", "#a9bb86", "#62743f"],
        hills: ["#8ea36a", "#6b7f45", "#4c5e2c"],
        bokeh: ["#ffffff", "#f6f1d6", "#fff7c2"],
        grass: "#3d4f22",
        sun: "rgba(255,250,224,.75)",
      },
      dusk: {
        sky: ["#2a3324", "#1d2618", "#11170c"],
        hills: ["#2f3b22", "#26311b", "#1a2312"],
        bokeh: ["#f3e6b8", "#e8d79a", "#ffffff"],
        grass: "#0f160a",
        sun: "rgba(240,200,140,.35)",
      },
    },
    hills: {
      day: {
        sky: ["#dfe5cf", "#c4cfa7", "#a6b57f"],
        hills: ["#b2c08d", "#8b9d5d", "#6c7f3e"],
        bokeh: ["#ffffff", "#eef3d8", "#ffffff"],
        grass: "#55682c",
        sun: "rgba(255,255,236,.8)",
      },
      dusk: {
        sky: ["#2b3226", "#20271b", "#151a10"],
        hills: ["#343f26", "#29331d", "#1d2614"],
        bokeh: ["#d9cfa6", "#f0e6c2", "#c7d3a0"],
        grass: "#11180b",
        sun: "rgba(230,190,130,.3)",
      },
    },
    lake: {
      day: {
        sky: ["#d3ded4", "#b4c6b7", "#8fa695"],
        hills: ["#7f9a7f", "#5f7b62", "#4a6450"],
        bokeh: ["#ffffff", "#e8f2ec", "#fff6d8"],
        grass: "#3b4d2a",
        sun: "rgba(255,252,230,.8)",
        water: ["#9fb7ad", "#6f8d86"],
      },
      dusk: {
        sky: ["#232c2a", "#192120", "#0f1514"],
        hills: ["#28362f", "#1f2b25", "#16201b"],
        bokeh: ["#e9dcae", "#c9d8cf", "#ffffff"],
        grass: "#0d140c",
        sun: "rgba(220,190,140,.3)",
        water: ["#2a3a37", "#18231f"],
      },
    },
  };

  const SEEDS = { meadow: 7, hills: 11, lake: 23 };
  let currentScene = "meadow";

  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function prepCanvas(canvas, w, h, dpr) {
    if (!canvas) return null;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return ctx;
  }

  function paintScene(kind, dark) {
    const far = document.getElementById("scene-far");
    const bokeh = document.getElementById("scene-bokeh");
    const front = document.getElementById("scene-front");
    if (!far || !bokeh || !front) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const p = PALETTES[kind][dark ? "dusk" : "day"];
    const R = rng(SEEDS[kind]);

    // Far layer: sky, sun, hills, optional water
    let ctx = prepCanvas(far, w, h, dpr);
    if (!ctx) return;

    let grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, p.sky[0]);
    grad.addColorStop(0.55, p.sky[1]);
    grad.addColorStop(1, p.sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    grad = ctx.createRadialGradient(w * 0.72, h * 0.18, 0, w * 0.72, h * 0.18, Math.max(w, h) * 0.55);
    grad.addColorStop(0, p.sun);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const horizon = kind === "lake" ? 0.46 : kind === "hills" ? 0.5 : 0.56;
    p.hills.forEach((col, i) => {
      const base = h * (horizon + i * 0.09);
      const amp = h * (kind === "hills" ? 0.11 : 0.05) * (1 - i * 0.15);
      const ph = R() * 6;
      const f = (kind === "hills" ? 1.4 : 2.4) + i * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let X = 0; X <= w; X += 8) {
        const y =
          base -
          Math.sin((X / w) * f * Math.PI + ph) * amp -
          Math.sin((X / w) * f * 2.7 + ph * 2) * amp * 0.35;
        ctx.lineTo(X, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    if (p.water) {
      const top = h * (horizon + 0.12);
      grad = ctx.createLinearGradient(0, top, 0, h);
      grad.addColorStop(0, p.water[0]);
      grad.addColorStop(1, p.water[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, top, w, h - top);
      ctx.strokeStyle = dark ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.45)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 65; i++) {
        const yy = top + Math.pow(R(), 1.6) * (h - top);
        const xx = R() * w;
        const len = 20 + R() * 120;
        ctx.globalAlpha = 0.3 + R() * 0.5;
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + len, yy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Bokeh layer
    ctx = prepCanvas(bokeh, w, h, dpr);
    if (!ctx) return;
    const count = kind === "meadow" ? 42 : 24;
    for (let i = 0; i < count; i++) {
      const bx = R() * w;
      const by = h * (0.28 + R() * 0.7);
      const r = 10 + R() * 44;
      const g2 = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      g2.addColorStop(0, p.bokeh[i % p.bokeh.length]);
      g2.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = dark ? 0.16 + R() * 0.2 : 0.25 + R() * 0.35;
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Foreground grass strokes
    ctx = prepCanvas(front, w, h, dpr);
    if (!ctx) return;
    ctx.strokeStyle = p.grass;
    for (let i = 0; i < 95; i++) {
      const gx = R() * w;
      const gh = 60 + R() * 190;
      const sway = (R() - 0.5) * 44;
      ctx.lineWidth = 1.5 + R() * 3.5;
      ctx.globalAlpha = 0.22 + R() * 0.35;
      ctx.beginPath();
      ctx.moveTo(gx, h + 6);
      ctx.quadraticCurveTo(gx + sway * 0.5, h - gh * 0.55, gx + sway, h - gh);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Subtle drifting pollen
  function initPollen() {
    const canvas = document.getElementById("scene-pollen");
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const particles = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.2 + (i % 3) * 0.7,
      vx: 0.00004 + (i % 5) * 0.000015,
      vy: -0.00003 - (i % 4) * 0.00001,
      phase: i * 1.1,
    }));

    function frame(t) {
      const theme = document.documentElement.getAttribute("data-theme");
      if (theme === "contrast") {
        requestAnimationFrame(frame);
        return;
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = theme === "dark" ? "rgba(243, 230, 184, 0.38)" : "rgba(255, 253, 236, 0.58)";
        for (const p of particles) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
          const px = p.x * w + Math.sin(t * 0.0006 + p.phase) * 14;
          const py = p.y * h;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function redrawScene() {
    const theme = document.documentElement.getAttribute("data-theme") || "light";
    if (theme === "contrast") return;
    paintScene(currentScene, theme === "dark");
  }

  // ---------------------------------------------------------------------------
  // 2. Theme Switcher (Light / Dark / High Contrast)
  // ---------------------------------------------------------------------------
  const themeButtons = document.querySelectorAll("[data-set-theme]");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-set-theme") === theme));
    });
    try {
      localStorage.setItem("athena.showcase.theme", theme);
    } catch (_) {}
    redrawScene();
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.getAttribute("data-set-theme")));
  });

  // Sync initial aria-pressed with bootstrap theme
  const initialTheme = document.documentElement.getAttribute("data-theme") || "light";
  themeButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.getAttribute("data-set-theme") === initialTheme));
  });

  // ---------------------------------------------------------------------------
  // 3. Module Tabs + Landscape Switching
  // ---------------------------------------------------------------------------
  const MODULE_SCENES = {
    lecture: "meadow",
    paper2sim: "hills",
    hypothesis: "lake",
  };

  const moduleTabs = document.querySelectorAll("[data-module]");
  const panels = {
    lecture: document.getElementById("panel-lecture"),
    paper2sim: document.getElementById("panel-paper2sim"),
    hypothesis: document.getElementById("panel-hypothesis"),
  };

  moduleTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-module");
      moduleTabs.forEach((t) => {
        const active = t.getAttribute("data-module") === target;
        t.setAttribute("data-active", String(active));
        t.setAttribute("aria-selected", String(active));
      });
      Object.entries(panels).forEach(([key, el]) => {
        if (el) el.setAttribute("data-active", String(key === target));
      });
      currentScene = MODULE_SCENES[target] || "meadow";
      redrawScene();
    });
  });

  // ---------------------------------------------------------------------------
  // 4. Interactive Paper Simulator Chart (Scaled vs Unscaled Softmax)
  // ---------------------------------------------------------------------------
  const simSvg = document.getElementById("sim-chart");
  const dkSlider = document.getElementById("slider-dk");
  const sigmaSlider = document.getElementById("slider-sigma");
  const dkVal = document.getElementById("val-dk");
  const sigmaVal = document.getElementById("val-sigma");

  function renderSimChart() {
    if (!simSvg || !dkSlider || !sigmaSlider) return;
    const dk = Number(dkSlider.value);
    const sigma = Number(sigmaSlider.value);
    if (dkVal) dkVal.textContent = String(dk);
    if (sigmaVal) sigmaVal.textContent = sigma.toFixed(2);

    // 10 token positions with decreasing similarity scores
    const n = 10;
    const baseScores = Array.from({ length: n }, (_, i) => (1.8 - i * 0.36) * sigma * Math.sqrt(dk));

    function softmax(arr) {
      const m = Math.max(...arr);
      const exps = arr.map((v) => Math.exp(Math.min(50, Math.max(-50, v - m))));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => e / sum);
    }

    const scaled = softmax(baseScores.map((s) => s / Math.sqrt(dk)));
    const unscaled = softmax(baseScores);

    const padL = 38;
    const padR = 16;
    const padT = 16;
    const padB = 28;
    const W = 420;
    const H = 200;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const toX = (i) => padL + (i / (n - 1)) * plotW;
    const toY = (v) => padT + (1 - v) * plotH;

    const scaledPts = scaled.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
    const unscaledPts = unscaled.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");

    const areaPts = `${padL},${padT + plotH} ${scaledPts} ${toX(n - 1).toFixed(1)},${padT + plotH}`;

    simSvg.innerHTML = `
      <g stroke="var(--border-subtle)" stroke-width="1">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" />
        <line x1="${padL}" y1="${padT + plotH * 0.5}" x2="${W - padR}" y2="${padT + plotH * 0.5}" stroke-dasharray="3 3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" />
      </g>
      <g fill="var(--text-muted)" font-size="10" font-family="Geist Mono, monospace">
        <text x="${padL - 8}" y="${padT + 4}" text-anchor="end">1.0</text>
        <text x="${padL - 8}" y="${padT + plotH * 0.5 + 4}" text-anchor="end">0.5</text>
        <text x="${padL - 8}" y="${padT + plotH + 4}" text-anchor="end">0.0</text>
        <text x="${padL}" y="${H - 6}" text-anchor="start">Token 1</text>
        <text x="${W - padR}" y="${H - 6}" text-anchor="end">Token 10</text>
      </g>
      <polygon points="${areaPts}" fill="var(--status-support-soft)" />
      <polyline points="${unscaledPts}" fill="none" stroke="var(--status-contradict)" stroke-width="2.2" stroke-dasharray="6 4" stroke-linejoin="round" />
      <polyline points="${scaledPts}" fill="none" stroke="var(--status-support)" stroke-width="2.6" stroke-linejoin="round" />
      ${scaled
        .map(
          (v, i) =>
            `<circle cx="${toX(i).toFixed(1)}" cy="${toY(v).toFixed(1)}" r="3.2" fill="var(--status-support)" />`
        )
        .join("")}
    `;
  }

  if (dkSlider && sigmaSlider) {
    dkSlider.addEventListener("input", renderSimChart);
    sigmaSlider.addEventListener("input", renderSimChart);
    renderSimChart();
  }

  // ---------------------------------------------------------------------------
  // 5. Evidence Map Interactive Edge Inspector
  // ---------------------------------------------------------------------------
  const EDGE_INFO = {
    support: {
      label: "Supports",
      bg: "var(--status-support-soft)",
      color: "var(--status-support)",
      html: "<strong>Graphormer (Ying et al., NeurIPS 2021)</strong> demonstrates that centrality and spatial encodings allow full self-attention to capture multi-hop structural relationships across molecular benchmarks.",
    },
    contradict: {
      label: "Contradicts",
      bg: "var(--status-contradict-soft)",
      color: "var(--status-contradict)",
      html: "<strong>Sparse-GAT (2023)</strong> reports quadratic memory bottlenecks and over-smoothing on large sparse graphs (>100k nodes), where local message passing outperforms global self-attention.",
    },
    gap: {
      label: "Open Gap",
      bg: "var(--status-gap-soft)",
      color: "var(--status-gap)",
      html: "<strong>Untested Regime:</strong> No controlled benchmark directly compares hybrid sparse-global attention against higher-order hypergraph transformers under dynamic temporal drift.",
    },
  };

  const edgeBadge = document.getElementById("edge-badge");
  const edgeText = document.getElementById("edge-text");
  document.querySelectorAll("[data-edge]").forEach((el) => {
    el.addEventListener("click", () => {
      const key = el.getAttribute("data-edge");
      const info = EDGE_INFO[key];
      if (!info || !edgeBadge || !edgeText) return;
      edgeBadge.textContent = info.label;
      edgeBadge.style.background = info.bg;
      edgeBadge.style.color = info.color;
      edgeText.innerHTML = info.html;
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Copy-to-Clipboard
  // ---------------------------------------------------------------------------
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.getAttribute("data-copy"));
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = prev;
        }, 1600);
      } catch (_) {}
    });
  });

  // Paint initial scene & handle resize
  redrawScene();
  initPollen();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(redrawScene, 120);
  });
})();
