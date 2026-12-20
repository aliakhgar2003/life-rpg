// Evolving SVG avatar. Tier 0..11 changes palette, frame, aura and ornaments.
export const TIER_COLORS = [
  ['#7f1d1d', '#280808'], // 0 abyss
  ['#6b6358', '#2b2722'], // 1 trash
  ['#22c55e', '#14b8a6'], // 2 rookie
  ['#22d3ee', '#3b82f6'], // 3 disciplined
  ['#fb923c', '#ef4444'], // 4 warrior
  ['#60a5fa', '#c0d4ff'], // 5 machine
  ['#a855f7', '#6366f1'], // 6 elite
  ['#fbbf24', '#b45309'], // 7 titan
  ['#fde047', '#f97316'], // 8 legend
  ['#f0abfc', '#22d3ee'], // 9 mythic
  ['#ffffff', '#a5f3fc'], // 10 ascended
  ['#f43f5e', '#8b5cf6'], // 11 immortal
];
let seq = 0;
const hex = (r, cx = 100, cy = 100, rot = -90) => Array.from({ length: 6 }, (_, i) => { const a = (rot + i * 60) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ');
const star = (n, r1, r2, cx = 100, cy = 100) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1; const a = (-90 + i * 180 / n) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ');

export function avatarSVG({ tier = 1, photo = null, badge = '', size = 120, cls = '' }) {
  const id = 'av' + (++seq);
  const [c1, c2] = TIER_COLORS[Math.max(0, Math.min(11, tier))];
  const low = tier <= 1;
  const fig = low ? ['#5c5c66', '#2d2d35'] : [c1, c2];
  let s = '<svg class="avatar t' + tier + ' ' + cls + '" viewBox="0 0 200 200" width="' + size + '" height="' + size + '" role="img" aria-label="avatar">';
  s += '<defs>' +
    '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<radialGradient id="' + id + 'a"><stop offset="0.45" stop-color="' + c1 + '" stop-opacity="' + (low ? 0 : 0.55) + '"/><stop offset="1" stop-color="' + c2 + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + id + 'bg" cx="0.5" cy="0.35"><stop offset="0" stop-color="' + (low ? '#24222a' : '#1d1b3a') + '"/><stop offset="1" stop-color="#07060f"/></radialGradient>' +
    '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + fig[0] + '"/><stop offset="1" stop-color="' + fig[1] + '"/></linearGradient>' +
    '<clipPath id="' + id + 'c"><circle cx="100" cy="100" r="60"/></clipPath>' +
    '</defs>';
  // aura
  if (tier >= 2) s += '<circle class="aura" cx="100" cy="100" r="98" fill="url(#' + id + 'a)"/>';
  if (tier >= 8) {
    s += '<g class="rays" opacity=".55">';
    for (let i = 0; i < 12; i++) s += '<path d="M100 100 L' + (100 + 98 * Math.cos(i * Math.PI / 6 - .08)).toFixed(1) + ' ' + (100 + 98 * Math.sin(i * Math.PI / 6 - .08)).toFixed(1) + ' L' + (100 + 98 * Math.cos(i * Math.PI / 6 + .08)).toFixed(1) + ' ' + (100 + 98 * Math.sin(i * Math.PI / 6 + .08)).toFixed(1) + 'Z" fill="url(#' + id + 'g)"/>';
    s += '</g>';
  }
  // outer frame
  if (tier >= 8) s += '<polygon points="' + star(tier >= 10 ? 12 : 8, 92, 78) + '" fill="none" stroke="url(#' + id + 'g)" stroke-width="3" stroke-linejoin="round"/>';
  if (tier >= 4) {
    s += '<polygon points="' + hex(80) + '" fill="#0b0a18" stroke="url(#' + id + 'g)" stroke-width="5" stroke-linejoin="round"/>';
    if (tier >= 6) s += '<polygon points="' + hex(87) + '" fill="none" stroke="url(#' + id + 'g)" stroke-width="1.5" opacity=".6"/>';
  } else {
    s += '<circle cx="100" cy="100" r="72" fill="#0b0a18" stroke="url(#' + id + 'g)" stroke-width="' + (low ? 4 : 5) + '"/>';
    if (tier >= 2) s += '<circle cx="100" cy="100" r="80" fill="none" stroke="url(#' + id + 'g)" stroke-width="1.5" stroke-dasharray="' + (tier >= 3 ? '10 6' : '3 7') + '" class="spin-slow"/>';
  }
  // portrait
  s += '<g clip-path="url(#' + id + 'c)"><rect x="40" y="40" width="120" height="120" fill="url(#' + id + 'bg)"/>';
  if (photo) {
    s += '<image href="' + photo + '" x="40" y="40" width="120" height="120" preserveAspectRatio="xMidYMid slice"' + (low ? ' style="filter:grayscale(.85) brightness(.8)"' : '') + '/>';
  } else {
    const tilt = low ? ' transform="rotate(' + (tier === 0 ? 14 : 8) + ' 100 150)"' : '';
    s += '<g' + tilt + '>';
    s += '<path d="M46 170 C50 134 76 124 100 124 C124 124 150 134 154 170 Z" fill="url(#' + id + 'f)" opacity=".95"/>';
    s += '<rect x="91" y="108" width="18" height="20" rx="6" fill="url(#' + id + 'f)"/>';
    s += '<circle cx="100" cy="90" r="25" fill="url(#' + id + 'f)"/>';
    s += '<path d="M75 88 C74 66 90 60 101 61 C116 61 127 70 125 88 C120 78 112 74 100 74 C88 74 80 79 75 88Z" fill="#0b0a18" opacity=".55"/>';
    if (low) { // tired, half-closed eyes
      s += '<path d="M88 93 h8 M104 93 h8" stroke="#0b0a18" stroke-width="2.6" stroke-linecap="round"/><path d="M92 104 q8 -4 16 0" stroke="#0b0a18" stroke-width="2" fill="none" stroke-linecap="round"/>';
    } else if (tier >= 4) { // glowing visor
      s += '<rect x="84" y="88" width="32" height="7" rx="3.5" fill="#fff" opacity=".95" class="visor"/><rect x="84" y="88" width="32" height="7" rx="3.5" fill="' + c1 + '" opacity=".6"/>';
    } else {
      s += '<circle cx="92" cy="92" r="2.6" fill="#0b0a18"/><circle cx="108" cy="92" r="2.6" fill="#0b0a18"/><path d="M93 102 q7 4 14 0" stroke="#0b0a18" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    if (tier >= 5) s += '<path d="M60 160 L100 140 L140 160" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>';
    s += '</g>';
  }
  s += '</g>';
  // inner ring
  s += '<circle cx="100" cy="100" r="60" fill="none" stroke="url(#' + id + 'g)" stroke-width="2.5" opacity=".9"/>';
  // cracks for the shameful tiers
  if (low) s += '<path d="M52 70 l12 8 -4 9 10 6 M150 120 l-10 -4 -3 10 -9 2 M118 44 l-4 12 7 5" stroke="' + (tier === 0 ? '#ef4444' : '#8a8178') + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/>';
  // crown / wings
  if (tier >= 7) s += '<path d="M78 34 L86 18 L94 30 L100 12 L106 30 L114 18 L122 34 Z" fill="url(#' + id + 'g)" stroke="#0b0a18" stroke-width="2" stroke-linejoin="round"/>';
  if (tier >= 9) {
    s += '<g class="orbit">';
    for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += '<circle cx="' + (100 + 90 * Math.cos(a)).toFixed(1) + '" cy="' + (100 + 90 * Math.sin(a)).toFixed(1) + '" r="' + (3 + (i % 2) * 1.5) + '" fill="' + (i % 2 ? c1 : c2) + '"/>'; }
    s += '</g>';
  }
  if (tier >= 6 && tier < 9) for (const [x, y] of [[100, 20], [31, 140], [169, 140]]) s += '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="url(#' + id + 'g)" stroke="#0b0a18" stroke-width="1.5"/>';
  // level badge
  if (badge) {
    s += '<rect x="62" y="164" width="76" height="28" rx="14" fill="#0b0a18" stroke="url(#' + id + 'g)" stroke-width="3"/>' +
      '<text x="100" y="183.5" text-anchor="middle" class="av-badge" fill="' + (low ? '#bdb5aa' : '#fff') + '">' + badge + '</text>';
  }
  s += '</svg>';
  return s;
}
