// Tiny SVG charts
export function barChart(days, { skills, h = 150, fmtLabel = x => x } = {}) {
  const W = 340, pad = 18, top = 12, bottom = 22;
  const maxP = Math.max(50, ...days.map(d => d.pos)), maxN = Math.max(0, ...days.map(d => -d.neg));
  const span = maxP + maxN, ih = h - top - bottom, zero = top + ih * (maxP / span);
  const bw = (W - pad * 2) / days.length;
  let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + h + '" preserveAspectRatio="none" role="img">';
  s += '<defs>' + skills.map(k => '<linearGradient id="cg_' + k.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + k.c1 + '"/><stop offset="1" stop-color="' + k.c2 + '"/></linearGradient>').join('') + '</defs>';
  for (let g = 1; g <= 3; g++) { const y = top + (zero - top) * (1 - g / 3); s += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + y + '" y2="' + y + '" class="grid"/>'; }
  days.forEach((d, i) => {
    const x = pad + i * bw + bw * .18, w = bw * .64;
    let y = zero;
    for (const k of skills) {
      const v = Math.max(0, d.skills[k.id] || 0); if (!v) continue;
      const hh = ih * v / span; y -= hh;
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="url(#cg_' + k.id + ')" rx="2"/>';
    }
    const bonus = Math.max(0, d.pos - skills.reduce((a, k) => a + Math.max(0, d.skills[k.id] || 0), 0));
    if (bonus > 0) { const hh = ih * bonus / span; y -= hh; s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="#e2e8f0" opacity=".55" rx="2"/>'; }
    if (d.neg < 0) s += '<rect x="' + x + '" y="' + zero + '" width="' + w + '" height="' + (ih * -d.neg / span) + '" fill="#ef4444" opacity=".85" rx="2"/>';
    if (d.today) s += '<rect x="' + (pad + i * bw) + '" y="' + top + '" width="' + bw + '" height="' + ih + '" fill="#fff" opacity=".04"/>';
    if (i % 2 === (days.length - 1) % 2) s += '<text x="' + (pad + i * bw + bw / 2) + '" y="' + (h - 6) + '" class="lbl" text-anchor="middle">' + fmtLabel(d) + '</text>';
  });
  s += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + zero + '" y2="' + zero + '" class="axis"/></svg>';
  return s;
}
export function radar(vals, labels, colors) { // vals 0..1 for 4 axes (top,right,bottom,left)
  const cx = 160, cy = 100, R = 70; const pts = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  let s = '<svg class="radar" viewBox="0 0 320 200"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>';
  for (const f of [1, .66, .33]) s += '<polygon points="' + pts.map(([x, y]) => (cx + x * R * f) + ',' + (cy + y * R * f)).join(' ') + '" class="rgrid"/>';
  pts.forEach(([x, y]) => { s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + x * R) + '" y2="' + (cy + y * R) + '" class="rgrid"/>'; });
  s += '<polygon points="' + pts.map(([x, y], i) => (cx + x * R * Math.max(.06, vals[i])) + ',' + (cy + y * R * Math.max(.06, vals[i]))).join(' ') + '" fill="url(#rg)" fill-opacity=".35" stroke="url(#rg)" stroke-width="2.5" stroke-linejoin="round"/>';
  pts.forEach(([x, y], i) => { s += '<circle cx="' + (cx + x * R * Math.max(.06, vals[i])) + '" cy="' + (cy + y * R * Math.max(.06, vals[i])) + '" r="4" fill="' + colors[i] + '"/>'; });
  const lp = [[cx, cy - R - 10, 'middle'], [cx + R + 6, cy + 4, 'start'], [cx, cy + R + 18, 'middle'], [cx - R - 6, cy + 4, 'end']];
  lp.forEach(([x, y, a], i) => { s += '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" class="rlbl" fill="' + colors[i] + '">' + labels[i] + '</text>'; });
  return s + '</svg>';
}
