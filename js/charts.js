// ============================================================
// EcoTrace — Canvas-based Chart Library
// Zero dependencies, animated, eco-themed
// ============================================================

class EcoCharts {
  constructor() {
    this.animationFrames = {};
  }

  /**
   * Draw an animated donut chart
   * @param {string} canvasId
   * @param {Object} data - { label: value, ... }
   * @param {Object} colors - { label: color, ... }
   * @param {Object} opts
   */
  donut(canvasId, data, colors = {}, opts = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const parentWidth = canvas.parentElement?.offsetWidth || 300;
    const size = opts.size || Math.min(parentWidth, 280);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.38;
    const innerRadius = radius * 0.6;
    const total = Object.values(data).reduce((s, v) => s + v, 0);

    if (total === 0) {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#ccc";
      ctx.font = "14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No data yet", cx, cy);
      return;
    }

    const defaultColors = ["#2D6A4F", "#52B788", "#74C69D", "#95D5B2", "#B7E4C7", "#D8F3DC"];
    const entries = Object.entries(data).filter(([, v]) => v > 0);

    let elapsed = 0;
    const duration = opts.animate !== false ? 800 : 0;
    const startTime = performance.now();

    const draw = (now) => {
      elapsed = Math.min(now - startTime, duration);
      const progress = duration > 0 ? this.easeOutCubic(elapsed / duration) : 1;

      ctx.clearRect(0, 0, size, size);

      let startAngle = -Math.PI / 2;
      entries.forEach(([key, value], i) => {
        const sliceAngle = (value / total) * 2 * Math.PI * progress;
        const color = colors[key] || CATEGORY_COLORS[key]?.main || defaultColors[i % defaultColors.length];

        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.arc(cx, cy, innerRadius, startAngle + sliceAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Hover line between slices
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();

        startAngle += sliceAngle;
      });

      // Center text
      ctx.fillStyle = opts.centerColor || "#212529";
      ctx.font = `bold ${size * 0.1}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${(total * progress).toFixed(1)}`, cx, cy - size * 0.02);
      ctx.font = `${size * 0.05}px Inter, sans-serif`;
      ctx.fillStyle = "#6c757d";
      ctx.fillText("kg CO₂e", cx, cy + size * 0.06);

      if (elapsed < duration) {
        this.animationFrames[canvasId] = requestAnimationFrame(draw);
      } else {
        // Draw legend
        this.drawLegend(ctx, entries, colors, total, size);
      }
    };

    if (this.animationFrames[canvasId]) {
      cancelAnimationFrame(this.animationFrames[canvasId]);
    }

    if (duration > 0) {
      this.animationFrames[canvasId] = requestAnimationFrame(draw);
    } else {
      draw(startTime + duration);
    }
  }

  drawLegend(ctx, entries, colors, total, size) {
    const defaultColors = ["#2D6A4F", "#52B788", "#74C69D", "#95D5B2"];
    const legendY = size * 0.82;
    const legendW = size * 0.9;
    const startX = (size - legendW) / 2;
    const itemW = legendW / Math.min(entries.length, 4);

    ctx.font = `${size * 0.038}px Inter, sans-serif`;
    ctx.textAlign = "center";

    entries.forEach(([key, value], i) => {
      const x = startX + i * itemW + itemW / 2;
      const pct = Math.round((value / total) * 100);
      const color = colors[key] || CATEGORY_COLORS[key]?.main || defaultColors[i % defaultColors.length];
      const label = EMISSION_FACTORS[key]?.label || key;

      // Color dot
      ctx.beginPath();
      ctx.arc(x - size * 0.05, legendY, size * 0.015, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();

      // Label
      ctx.fillStyle = "#495057";
      ctx.fillText(`${label.substring(0, 6)} ${pct}%`, x + size * 0.02, legendY + size * 0.005);
    });
  }

  /**
   * Draw an animated bar chart
   * @param {string} canvasId
   * @param {Array} labels
   * @param {Array} values
   * @param {Object} opts
   */
  bar(canvasId, labels, values, opts = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const parentWidth = canvas.parentElement?.offsetWidth || 350;
    const width = opts.width || Math.min(parentWidth - 16, 400);
    const height = opts.height || 200;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.scale(dpr, dpr);

    const padding = { top: 20, right: 15, bottom: 35, left: 40 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const max = Math.max(...values, 1) * 1.15;
    const barWidth = Math.min((chartW / labels.length) * 0.6, 40);
    const barGap = chartW / labels.length;

    const duration = opts.animate !== false ? 600 : 0;
    const startTime = performance.now();

    const draw = (now) => {
      const elapsed = Math.min(now - startTime, duration);
      const progress = duration > 0 ? this.easeOutCubic(elapsed / duration) : 1;

      ctx.clearRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = "#e9ecef";
      ctx.lineWidth = 1;
      const gridLines = 4;
      for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartH / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        // Y-axis labels
        const val = ((gridLines - i) / gridLines * max).toFixed(1);
        ctx.fillStyle = "#adb5bd";
        ctx.font = "10px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(val, padding.left - 5, y + 3);
      }

      // Bars
      values.forEach((val, i) => {
        const x = padding.left + i * barGap + (barGap - barWidth) / 2;
        const barH = (val / max) * chartH * progress;
        const y = padding.top + chartH - barH;

        // Gradient
        const grad = ctx.createLinearGradient(x, y, x, padding.top + chartH);
        grad.addColorStop(0, opts.color || "#52B788");
        grad.addColorStop(1, opts.colorEnd || "#2D6A4F");
        ctx.fillStyle = grad;

        // Rounded top
        const r = Math.min(barWidth / 4, 6);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + barWidth - r, y);
        ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + r);
        ctx.lineTo(x + barWidth, padding.top + chartH);
        ctx.lineTo(x, padding.top + chartH);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.fill();

        // Value label on top
        if (progress > 0.8) {
          ctx.fillStyle = "#495057";
          ctx.font = "bold 10px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(val.toFixed(1), x + barWidth / 2, y - 5);
        }

        // X-axis label
        ctx.fillStyle = "#6c757d";
        ctx.font = "10px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labels[i], x + barWidth / 2, height - padding.bottom + 15);
      });

      if (elapsed < duration) {
        this.animationFrames[canvasId] = requestAnimationFrame(draw);
      }
    };

    if (this.animationFrames[canvasId]) {
      cancelAnimationFrame(this.animationFrames[canvasId]);
    }

    if (duration > 0) {
      this.animationFrames[canvasId] = requestAnimationFrame(draw);
    } else {
      draw(startTime + duration);
    }
  }

  /**
   * Draw a stacked bar chart (categories per week)
   */
  stackedBar(canvasId, weeklyData, opts = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const parentWidth = canvas.parentElement?.offsetWidth || 350;
    const width = opts.width || Math.min(parentWidth - 16, 400);
    const height = opts.height || 200;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.scale(dpr, dpr);

    const padding = { top: 20, right: 15, bottom: 35, left: 40 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    const maxTotal = Math.max(...weeklyData.map(w => w.total), 1) * 1.15;
    const barWidth = Math.min((chartW / weeklyData.length) * 0.6, 45);
    const barGap = chartW / weeklyData.length;
    const categories = ["transportation", "food", "energy", "goods"];

    const duration = opts.animate !== false ? 700 : 0;
    const startTime = performance.now();

    const draw = (now) => {
      const elapsed = Math.min(now - startTime, duration);
      const progress = duration > 0 ? this.easeOutCubic(elapsed / duration) : 1;

      ctx.clearRect(0, 0, width, height);

      // Grid
      ctx.strokeStyle = "#e9ecef";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padding.top + (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        const val = ((4 - i) / 4 * maxTotal).toFixed(0);
        ctx.fillStyle = "#adb5bd";
        ctx.font = "10px Inter, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(val, padding.left - 5, y + 3);
      }

      weeklyData.forEach((week, wi) => {
        const x = padding.left + wi * barGap + (barGap - barWidth) / 2;
        let cumY = padding.top + chartH;

        categories.forEach((cat) => {
          const val = (week.byCategory[cat] || 0) * progress;
          const barH = (val / maxTotal) * chartH;
          cumY -= barH;

          ctx.fillStyle = CATEGORY_COLORS[cat]?.main || "#aaa";
          ctx.fillRect(x, cumY, barWidth, barH);
        });

        // Label
        ctx.fillStyle = "#6c757d";
        ctx.font = "10px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(week.week, x + barWidth / 2, height - padding.bottom + 15);

        // Total on top
        if (progress > 0.8) {
          ctx.fillStyle = "#495057";
          ctx.font = "bold 10px Inter, sans-serif";
          ctx.fillText(week.total.toFixed(0), x + barWidth / 2, cumY - 5);
        }
      });

      if (elapsed < duration) {
        this.animationFrames[canvasId] = requestAnimationFrame(draw);
      }
    };

    if (this.animationFrames[canvasId]) cancelAnimationFrame(this.animationFrames[canvasId]);
    if (duration > 0) this.animationFrames[canvasId] = requestAnimationFrame(draw);
    else draw(startTime + duration);
  }

  /**
   * Draw a progress ring
   */
  progressRing(canvasId, value, max, opts = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const size = opts.size || 80;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.38;
    const lineWidth = opts.lineWidth || 6;
    const progress = Math.min(value / max, 1);

    const duration = opts.animate !== false ? 600 : 0;
    const startTime = performance.now();

    const draw = (now) => {
      const elapsed = Math.min(now - startTime, duration);
      const p = duration > 0 ? this.easeOutCubic(elapsed / duration) : 1;

      ctx.clearRect(0, 0, size, size);

      // Background ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = opts.bgColor || "#e9ecef";
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();

      // Progress arc
      const endAngle = -Math.PI / 2 + 2 * Math.PI * progress * p;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
      ctx.strokeStyle = opts.color || "#52B788";
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();

      // Center text
      ctx.fillStyle = opts.textColor || "#212529";
      ctx.font = `bold ${size * 0.18}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(progress * 100 * p)}%`, cx, cy);

      if (elapsed < duration) {
        this.animationFrames[canvasId] = requestAnimationFrame(draw);
      }
    };

    if (this.animationFrames[canvasId]) cancelAnimationFrame(this.animationFrames[canvasId]);
    if (duration > 0) this.animationFrames[canvasId] = requestAnimationFrame(draw);
    else draw(startTime + duration);
  }

  /**
   * Mini sparkline for dashboard
   */
  sparkline(canvasId, values, opts = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;

    const width = opts.width || 120;
    const height = opts.height || 40;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.scale(dpr, dpr);

    if (values.length < 2) return;

    const padding = 4;
    const max = Math.max(...values, 1) * 1.1;
    const min = Math.min(...values) * 0.9;
    const range = max - min || 1;
    const stepX = (width - padding * 2) / (values.length - 1);

    const duration = opts.animate !== false ? 500 : 0;
    const startTime = performance.now();

    const draw = (now) => {
      const elapsed = Math.min(now - startTime, duration);
      const progress = duration > 0 ? this.easeOutCubic(elapsed / duration) : 1;
      const pointCount = Math.ceil(values.length * progress);

      ctx.clearRect(0, 0, width, height);

      // Fill gradient
      ctx.beginPath();
      ctx.moveTo(padding, height - padding);
      for (let i = 0; i < pointCount; i++) {
        const x = padding + i * stepX;
        const y = height - padding - ((values[i] - min) / range) * (height - padding * 2);
        if (i === 0) ctx.lineTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(padding + (pointCount - 1) * stepX, height - padding);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, (opts.color || "#52B788") + "40");
      grad.addColorStop(1, (opts.color || "#52B788") + "05");
      ctx.fillStyle = grad;
      ctx.fill();

      // Line
      ctx.beginPath();
      for (let i = 0; i < pointCount; i++) {
        const x = padding + i * stepX;
        const y = height - padding - ((values[i] - min) / range) * (height - padding * 2);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = opts.color || "#52B788";
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.stroke();

      // End dot
      if (pointCount > 0) {
        const lastX = padding + (pointCount - 1) * stepX;
        const lastY = height - padding - ((values[pointCount - 1] - min) / range) * (height - padding * 2);
        ctx.beginPath();
        ctx.arc(lastX, lastY, 3, 0, 2 * Math.PI);
        ctx.fillStyle = opts.color || "#52B788";
        ctx.fill();
      }

      if (elapsed < duration) {
        this.animationFrames[canvasId] = requestAnimationFrame(draw);
      }
    };

    if (this.animationFrames[canvasId]) cancelAnimationFrame(this.animationFrames[canvasId]);
    if (duration > 0) this.animationFrames[canvasId] = requestAnimationFrame(draw);
    else draw(startTime + duration);
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
}

const charts = new EcoCharts();
