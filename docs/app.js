/*
 * Athena Investor Showcase — Interactive Logic
 *  1. Light / Dark / High Contrast theme switcher
 *  2. Product pillar tab switcher
 *  3. Live Paper Simulator interactive SVG chart (Scaled vs Unscaled Dot-Product Attention)
 *  4. Interactive Evidence Map edge inspector
 */

(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. Theme Switcher (Light / Dark / High Contrast)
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
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.getAttribute("data-set-theme")));
  });

  const initialTheme = document.documentElement.getAttribute("data-theme") || "light";
  themeButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.getAttribute("data-set-theme") === initialTheme));
  });

  // ---------------------------------------------------------------------------
  // 2. Product Pillar Tabs
  // ---------------------------------------------------------------------------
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
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Interactive Paper Simulator Chart (Scaled vs Unscaled Softmax)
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
  // 4. Evidence Map Interactive Edge Inspector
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
})();
