// Canvas charts for NationStat, drawn with plain canvas 2D — no library.
// drawLineChart renders a time series with axes, gridlines and a hover
// tooltip; drawBarChart renders one value per country for comparisons.
// Both scale for the device pixel ratio so lines stay crisp on phones.

const INK = "#17233b";
const MUTED = "#5b6b7f";
const GRID = "#e3e8ef";
const TEAL = "#0f766e";
const TEAL_SOFT = "#ccfbf1";
const AMBER = "#b45309";

function setupCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}

function niceTicks(min, max, count) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  const stepRaw = span / count;
  const power = Math.pow(10, Math.floor(Math.log10(stepRaw)));
  const step = [1, 2, 5, 10].reduce((best, m) => {
    return Math.abs(m * power - stepRaw) < Math.abs(best - stepRaw) ? m * power : best;
  }, 10 * power);
  const start = Math.ceil(min / step) * step;
  const ticks = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(v);
  return { ticks, step };
}

function shortNumber(value) {
  if (value >= 1e12) return (value / 1e12).toFixed(1) + "tn";
  if (value >= 1e9) return (value / 1e9).toFixed(1) + "bn";
  if (value >= 1e6) return (value / 1e6).toFixed(1) + "m";
  if (value >= 1e3) return (value / 1e3).toFixed(1) + "k";
  return String(Math.round(value));
}

export function drawLineChart(canvas, years, values, options) {
  const { ctx, width, height } = setupCanvas(canvas);
  const label = options.label || "";
  const formatValue = options.formatValue || shortNumber;
  const color = options.color || TEAL;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;

  const points = years
    .map((year, i) => ({ year, value: values[i] }))
    .filter((p) => p.value !== null && p.value !== undefined);
  if (points.length < 2) {
    ctx.fillStyle = MUTED;
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText("Not enough data to draw this series.", 8, padTop + 20);
    return;
  }
  const all = points.map((p) => p.value);
  let min = Math.min(...all);
  let max = Math.max(...all);
  const pad = (max - min) * 0.12 || 1;
  min -= pad;
  max += pad;

  const { ticks } = niceTicks(min, max, 4);
  // The left margin grows to fit the widest axis label, so a long label
  // like "$30,000.0bn" is never cut off at the canvas edge.
  ctx.font = "11px system-ui, sans-serif";
  const padLeft = 16 + Math.ceil(Math.max(...ticks.map((t) => ctx.measureText(formatValue(t)).width)));
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (i) => padLeft + (i / (years.length - 1)) * plotW;
  const yFor = (v) => padTop + (1 - (v - min) / (max - min)) * plotH;

  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  for (const t of ticks) {
    const y = yFor(t);
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - padRight, y);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.textAlign = "right";
    ctx.fillText(formatValue(t), padLeft - 8, y);
  }

  ctx.fillStyle = MUTED;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let i = 0; i < years.length; i += 2) {
    ctx.fillText(String(years[i]), xFor(i), height - padBottom + 8);
  }

  // Area fill under the line.
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < years.length; i++) {
    const v = values[i];
    if (v === null || v === undefined) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(xFor(i), yFor(v));
      started = true;
    } else {
      ctx.lineTo(xFor(i), yFor(v));
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.lineTo(xFor(years.length - 1), padTop + plotH);
  ctx.lineTo(xFor(0), padTop + plotH);
  ctx.closePath();
  ctx.fillStyle = TEAL_SOFT;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Points and the latest value label.
  for (const p of points) {
    const i = years.indexOf(p.year);
    ctx.beginPath();
    ctx.arc(xFor(i), yFor(p.value), 3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const last = points[points.length - 1];
  const lastX = xFor(years.indexOf(last.year));
  ctx.fillStyle = INK;
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.textAlign = lastX > width - 110 ? "right" : "left";
  ctx.fillText(label + " " + formatValue(last.value), lastX + (lastX > width - 110 ? -8 : 8), yFor(last.value) - 12);

  // Hover tooltip: nearest year, shown in the chart's tip element.
  const tip = canvas.parentElement && canvas.parentElement.querySelector(".chart-tip");
  if (tip) {
    canvas.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < years.length; i++) {
        const d = Math.abs(xFor(i) - x);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      const v = values[best];
      if (v === null || v === undefined) {
        tip.style.display = "none";
        return;
      }
      tip.style.display = "block";
      tip.style.left = Math.min(Math.max(xFor(best) - 30, 0), width - 120) + "px";
      tip.style.top = "0px";
      tip.textContent = years[best] + ": " + formatValue(v);
    });
    canvas.addEventListener("mouseleave", () => {
      tip.style.display = "none";
    });
  }
}

export function drawBarChart(canvas, items, options) {
  const { ctx, width, height } = setupCanvas(canvas);
  const formatValue = options.formatValue || shortNumber;
  const colors = options.colors || [TEAL, "#2563eb", AMBER];
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;

  const rows = items.filter((it) => it.value !== null && it.value !== undefined);
  if (rows.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText("No values to compare for this indicator.", 8, padTop + 20);
    return;
  }
  const max = Math.max(...rows.map((r) => r.value)) * 1.08;
  const min = Math.min(0, ...rows.map((r) => r.value)) * 1.08;

  const { ticks } = niceTicks(min, max, 4);
  // The left margin grows to fit the widest axis label, so a long label
  // like "$30,000.0bn" is never cut off at the canvas edge.
  ctx.font = "11px system-ui, sans-serif";
  const padLeft = 16 + Math.ceil(Math.max(...ticks.map((t) => ctx.measureText(formatValue(t)).width)));
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const yFor = (v) => padTop + (1 - (v - min) / (max - min)) * plotH;

  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  for (const t of ticks) {
    const y = yFor(t);
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - padRight, y);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.textAlign = "right";
    ctx.fillText(formatValue(t), padLeft - 8, y);
  }

  const gap = 18;
  const barW = Math.min(64, (plotW - gap * (rows.length + 1)) / rows.length);
  rows.forEach((row, i) => {
    const x = padLeft + gap + i * (barW + gap);
    const y = yFor(Math.max(row.value, 0));
    const base = yFor(Math.min(row.value, 0));
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, barW, Math.max(1, base - y));
    ctx.fillStyle = INK;
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(formatValue(row.value), x + barW / 2, y - 6);
    ctx.fillStyle = MUTED;
    ctx.font = "12px system-ui, sans-serif";
    ctx.textBaseline = "top";
    const name = row.name.length > 14 ? row.name.slice(0, 13) + "…" : row.name;
    ctx.fillText(name, x + barW / 2, height - padBottom + 8);
  });
}
