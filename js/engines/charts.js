// High-DPI Theme-Aware Canvas Chart Renderers
import { addDays, cssVar, today } from '../core/utils.js';
import { totalHoursForDate } from '../core/state.js';

function prepCanvas(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.parentElement) return null;
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(260, rect.width || 420);
  const h = Math.max(160, rect.height || 220);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

export function drawSubjectMasteryChart(canvasId, subStats) {
  const prep = prepCanvas(canvasId);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const textCol = cssVar('--text');
  const mutedCol = cssVar('--muted');
  const trackCol = cssVar('--ring-track');

  const padL = 88;
  const padR = 46;
  const barH = 20;
  const stepY = (h - 24) / Math.max(1, subStats.length);

  subStats.forEach((s, i) => {
    const y = 14 + i * stepY + (stepY - barH) / 2;
    const availW = w - padL - padR;
    const fillW = Math.max(4, (availW * s.avgMastery) / 100);
    const col = cssVar(s.colorVar);

    ctx.fillStyle = textCol;
    ctx.font = '700 12.5px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.label, 8, y + barH / 2);

    ctx.fillStyle = trackCol;
    ctx.beginPath();
    ctx.roundRect(padL, y, availW, barH, 8);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(padL, y, fillW, barH, 8);
    ctx.fill();

    ctx.fillStyle = mutedCol;
    ctx.textAlign = 'right';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText(`${s.avgMastery}%`, w - 6, y + barH / 2);
  });
}

export function drawMockTrajectoryChart(canvasId, mocks, targetScore) {
  const prep = prepCanvas(canvasId);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const mutedCol = cssVar('--muted');
  const textCol = cssVar('--text');
  const primary = cssVar('--primary');
  const okCol = cssVar('--ok');
  const lineCol = cssVar('--line');

  if (!mocks.length) {
    ctx.fillStyle = mutedCol;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Log your first mock test to plot score vs. target trajectory', w / 2, h / 2);
    return;
  }

  const padL = 42;
  const padR = 26;
  const padT = 24;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const totals = mocks.map(m => (Number(m.phy) || 0) + (Number(m.chem) || 0) + (Number(m.bot) || 0) + (Number(m.zoo) || 0));
  const minY = Math.max(0, Math.min(...totals, targetScore) - 60);
  const maxY = 720;

  const yFor = val => padT + plotH - ((val - minY) / Math.max(1, maxY - minY)) * plotH;

  // Grid lines
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1;
  [minY, Math.round((minY + maxY) / 2), maxY].forEach(v => {
    const y = yFor(v);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = mutedCol;
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(v), padL - 6, y + 3);
  });

  // Target dashed line
  const ty = yFor(targetScore);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = okCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(padL, ty);
  ctx.lineTo(w - padR, ty);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = okCol;
  ctx.font = '700 10.5px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Target ${targetScore}`, padL + 6, ty - 7);

  const pts = totals.map((val, i) => ({
    x: mocks.length === 1 ? padL + plotW / 2 : padL + (i / (mocks.length - 1)) * plotW,
    y: yFor(val),
    val,
    label: mocks[i].date.slice(5)
  }));

  // Gradient fill
  if (pts.length > 1) {
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, primary + '44');
    grad.addColorStop(1, primary + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, padT + plotH);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
    ctx.closePath();
    ctx.fill();
  }

  // Line
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Points & labels
  pts.forEach(p => {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = textCol;
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(p.val), p.x, p.y - 10);

    ctx.fillStyle = mutedCol;
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText(p.label, p.x, h - 10);
  });
}

export function drawStudyHoursChart(canvasId, goalHours = 8) {
  const prep = prepCanvas(canvasId);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const primary = cssVar('--primary');
  const muted = cssVar('--muted');
  const ok = cssVar('--ok');
  const t = today();

  const days = [];
  for (let i = 13; i >= 0; i--) {
    const ds = addDays(t, -i);
    days.push({ label: ds.slice(8), hrs: totalHoursForDate(ds) });
  }
  const maxVal = Math.max(goalHours, ...days.map(d => d.hrs), 4);
  const padL = 28;
  const padR = 10;
  const padB = 24;
  const padT = 14;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / days.length;
  const barW = Math.max(10, step - 7);

  // Goal line
  const gy = padT + plotH - (goalHours / maxVal) * plotH;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = ok;
  ctx.beginPath();
  ctx.moveTo(padL, gy);
  ctx.lineTo(w - padR, gy);
  ctx.stroke();
  ctx.restore();

  days.forEach((d, i) => {
    const bh = Math.max(2, (d.hrs / maxVal) * plotH);
    const x = padL + i * step + (step - barW) / 2;
    const y = padT + plotH - bh;
    ctx.fillStyle = d.hrs >= goalHours ? ok : primary;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, bh, 5);
    ctx.fill();

    ctx.fillStyle = muted;
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(d.label, x + barW / 2, h - 8);
  });
}

export function drawSubjectDistributionPie(canvasId, classes, subjects) {
  const prep = prepCanvas(canvasId);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const textCol = cssVar('--text');
  const vals = subjects.map(s => (classes || []).filter(c => c.subject === s.id).length);
  const total = vals.reduce((a, b) => a + b, 0) || 1;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.36;
  const inner = r * 0.6;
  let angle = -Math.PI / 2;

  vals.forEach((v, i) => {
    const end = angle + (v / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, angle, end);
    ctx.arc(cx, cy, inner, end, angle, true);
    ctx.closePath();
    ctx.fillStyle = cssVar(subjects[i].colorVar);
    ctx.fill();
    angle = end;
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textCol;
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText(String((classes || []).length), cx, cy);
}
