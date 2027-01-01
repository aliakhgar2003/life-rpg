// Life RPG — UI
import { SKILLS, ACHIEVEMENTS, UNIT_CHIPS, PRESTIGE_STEP, suggestedXp, defaultQty } from './content.js';
import { t, nf, sn, xpt, ltr, L, setLang, getLang, dateFmt } from './i18n.js';
import * as E from './engine.js';
import { avatarSVG, TIER_COLORS } from './avatar.js';
import { icon } from './icons.js';
import { sfx, haptic, floatText, burst, confetti, setFx } from './fx.js';
import { barChart, radar } from './charts.js';
import * as Sync from './sync.js';
import { qrSvg } from './qr.js';

const app = document.getElementById('app');
let tab = 'home', logTab = 'good', histDays = 14;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hasRtl = s => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(s);
const hasLtr = s => /[A-Za-z]/.test(s);
function chTitleHtml(text, tag = 'span') {
  const s = String(text ?? '');
  if (hasRtl(s) && hasLtr(s)) return '<' + tag + ' class="ch-mixed" dir="' + (getLang() === 'fa' ? 'rtl' : 'ltr') + '">' + esc(s) + '</' + tag + '>';
  return '<' + tag + ' dir="auto">' + esc(s) + '</' + tag + '>';
}
const tl = r => getLang() === 'fa' ? r.tfa : r.ten;
const S = () => E.S;
const rateText = it => {
  const unit = getLang() === 'fa'
    ? ({ min: 'در دقیقه', reps: 'در تکرار', times: 'هر بار', hours: 'در ساعت', once: '' }[it.unit] || '')
    : ({ min: t('perMin'), reps: t('perRep'), times: t('perTime'), hours: t('perHour'), once: '' }[it.unit] || '');
  return ltr((it.xp > 0 ? '+' : '−') + nf(Math.abs(it.xp)) + ' XP' + (unit ? ' ' + unit : ''));
};
const locDigits = s => getLang() === 'fa' ? String(s ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(s ?? '');
const unitLabel = (u, q) => u === 'once' ? '' : nf(q) + ' ' + t('unit_' + u);
const skillGrad = s => '--c1:' + s.c1 + ';--c2:' + s.c2;
const tierStyle = tier => { const [a, b] = TIER_COLORS[tier]; return '--t1:' + a + ';--t2:' + b; };
function dayLabel(k) {
  const tk = E.todayKey();
  if (k === tk) return t('today');
  if (k === E.addDays(tk, -1)) return t('yesterday');
  return dateFmt(E.keyToDate(k), { weekday: 'short', month: 'short', day: 'numeric' });
}
function evName(e) {
  if (e.k === 'pen') return t('aimlessPenalty');
  if (e.k === 'lv') { const l = S().goals.levers.find(l => l.id === e.a); return l ? l.label : e.n || t('L_levers'); }
  if (e.k === 'ch') { const c = E.getChallenge(e.c); const it = c && c.items.find(i => i.id === e.a); return (it ? it.label : e.n || '') + ' · ' + (c ? c.title : e.cn || t('chHistoryItem')); }
  if (e.k === 'chb') { const c = E.getChallenge(e.c); return '🏆 ' + t('chBonusLog') + ': ' + (c ? c.title : e.n || ''); }
  if (e.k === 'boss') return '👹 ' + t('bossDefeated') + ': ' + (e.n || '');
  if (e.k === 'q') { if (e.a === 'sweep') return t('sweep'); const q = E.questPool().find(q => q.id === e.a) || E.questsFor(E.dayKey(e.t)).find(q => q.id === e.a); return q ? L(q) : t('quest'); }
  const it = E.item(e.a); return it ? L(it) : (e.n || '?');
}
function evEmoji(e) { if (e.k === 'ch') return '🗓️'; if (e.k === 'chb') return '🏆'; if (e.k === 'pen') return '🧭'; if (e.k === 'lv') return '🕹️'; if (e.k === 'boss') return '👹'; if (e.k === 'q') return e.a === 'sweep' ? '🧹' : '📜'; const it = E.item(e.a); return it ? it.emoji : (e.em || '⭐'); }

// ---------------- Shell ----------------
function shell() {
  app.innerHTML = `
    <div class="bg-fx" aria-hidden="true"><i></i><i></i><i></i></div>
    <main id="view"></main>
    <nav id="nav">
      <div class="nav-brand"><img src="icons/icon-192.png" alt="" width="40" height="40"><div><b>Life RPG</b><small id="nav-rank"></small></div></div>
      <button data-tab="home">${icon('home')}<span data-t="tabHome"></span></button>
      <button data-tab="goals">${icon('goals')}<span data-t="tabGoals"></span></button>
      <button data-tab="stats">${icon('stats')}<span data-t="tabStats"></span></button>
      <button data-tab="log" class="nav-log"><b>${icon('plus')}</b><span class="nav-log-label" data-t="tabLog"></span></button>
      <button data-tab="history">${icon('history')}<span data-t="tabHistory"></span></button>
      <button data-tab="settings">${icon('settings')}<span data-t="tabSettings"></span></button>
    </nav>
    <div id="toasts"></div><div id="sheet-root"></div><div id="overlay-root"></div>`;
}
function applyLang() {
  setLang(S().lang);
  const fa = getLang() === 'fa';
  document.documentElement.lang = fa ? 'fa' : 'en';
  document.documentElement.dir = fa ? 'rtl' : 'ltr';
  document.body.classList.toggle('fa', fa);
  app.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
}
function render() {
  const v = document.getElementById('view');
  const views = { home: renderHome, goals: renderGoals, log: renderLog, stats: renderStats, history: renderHistory, settings: renderSettings };
  v.innerHTML = views[tab]();
  v.dataset.tab = tab;
  if (tab === 'goals') regroupGoals();
  revealChallengeDays();
  app.querySelectorAll('#nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const nr = document.getElementById('nav-rank'); if (nr) { const st = E.stats(); nr.textContent = t('lv') + ' ' + nf(st.level) + ' · ' + L(st.rank); }
}
function go(t2) { if (t2 === tab) return; tab = t2; render(); window.scrollTo(0, 0); }

// ---------------- Home ----------------
function levelBar(st, big = true) {
  const li = st.lvl;
  const pct = li.debt ? 0 : Math.max(2, li.pct * 100);
  const label = ltr(li.debt ? sn(st.total) + ' XP' : nf(li.into) + ' / ' + nf(li.need) + ' XP');
  return `<div class="lvbar ${big ? 'big' : ''} ${li.debt ? 'debt' : ''}"><div class="lvbar-fill" style="width:${pct}%"><div class="lvbar-shine"></div></div></div>
    <div class="lvbar-meta"><span>${t('level')} <b class="num">${nf(st.level)}</b></span><span class="num">${label}</span></div>`;
}
function renderHome() {
  const st = E.stats(), r = st.rank, nr = st.next, s = S();
  const toNext = E.cumXp(nr.min) - st.total;
  const td = st.today;
  const formCls = { Fire: 'fire', Rising: 'up', Steady: 'mid', Slipping: 'down', Collapse: 'bad' }[st.form];
  let h = `<section class="hero" style="${tierStyle(r.tier)}">
    <div class="hero-glow"></div>
    <button class="hero-av" data-act="ladder" aria-label="rank ladder">${avatarSVG({ tier: r.tier, photo: s.photo, badge: t('lv') + ' ' + nf(st.level), size: 150 })}</button>
    <div class="hero-name">${esc(s.name || t('playerFallback'))}</div>
    <button class="rank-name tier${r.tier}" data-act="ladder">${esc(L(r))}</button>
    <div class="tagline">“${esc(tl(r))}”</div>
    <div class="hero-bar">${levelBar(st)}</div>
    <button class="next-rank" data-act="ladder">${icon('target')}<span>${t('nextRank')}: <b>${esc(L(nr))}</b> · ${t('atLevel', { n: nf(nr.min) })} · ${t('xpToGo', { n: nf(Math.max(0, toNext)) })}</span></button>
    <div class="chips-row">
      <div class="chip streak ${st.streak ? 'lit' : ''}">${icon('flame')}<b class="num">${nf(st.streak)}</b><span>${t('days')}</span><em class="num">×${nf(st.mult, { maximumFractionDigits: 2 })}</em></div>
      <div class="chip form ${formCls}">${icon('bolt')}<span>${t('form' + st.form)}</span></div>
      <div class="chip today ${td.pos + td.neg < 0 ? 'neg' : ''}">${icon('clock')}<span>${t('today')}</span><b class="num">${sn(td.pos + td.neg)}</b></div>
    </div>
  </section>`;
  if (!E.catalog().length) h += emptyBoard();
  h += pinnedMission();
  if (s.events.length > 15 && Date.now() - (s.lastBackup || s.created) > 14 * E.DAY)
    h += `<button class="nudge" data-act="go-settings">${icon('download')}<span>${t('backupNudge')}</span></button>`;
  if (E.catalog().length) h += questsCard(E.todayKey());
  // skills
  h += `<section class="card h-skills"><div class="card-h"><h2>${t('skills')}</h2></div><div class="skills">`;
  for (const sk of SKILLS) {
    const x = st.skills[sk.id];
    h += `<div class="skill" style="${skillGrad(sk)}">
      <div class="sk-ic">${icon(sk.icon)}</div>
      <div class="sk-main"><div class="sk-top"><span class="sk-name">${L(sk)}</span><span class="sk-lv">${t('lv')} <b class="num">${nf(x.level)}</b></span></div>
      <div class="sk-bar">${'<i></i>'.repeat(10)}<div class="sk-fill" style="width:${Math.max(1.5, x.pct * 100)}%"></div></div>
      <div class="sk-meta num">${nf(x.into)} / ${nf(x.need)}</div></div></div>`;
  }
  h += `</div></section>`;
  // clean streaks
  const tracked = s.tracked.map(id => E.item(id)).filter(Boolean);
  if (tracked.length) {
    h += `<section class="card h-clean"><div class="card-h"><h2>${t('cleanStreaks')}</h2></div><div class="clean-row">`;
    for (const it of tracked) {
      const cs = E.cleanStreak(it.id);
      const pct = Math.min(100, cs.best ? cs.cur / cs.best * 100 : 100);
      h += `<div class="clean"><div class="clean-ring" style="--p:${pct}"><span>${it.emoji}</span></div>
        <div class="clean-n num">${nf(cs.cur)}</div><div class="clean-l">${t('daysClean')}</div><div class="clean-name">${esc(L(it))}</div><div class="clean-b">${t('best')} ${nf(cs.best)}</div></div>`;
    }
    h += `</div></section>`;
  }
  // quick log
  const used = Object.entries(st.uses).filter(([id]) => { const it = E.item(id); return it && !it.bad && E.catalog().some(c => c.id === id); }).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const rest = E.goodItems().map(it => it.id);
  const quick = [...new Set([...used, ...rest])].slice(0, 6).map(id => E.item(id)).filter(Boolean);
  if (quick.length) h += `<section class="card h-quick"><div class="card-h"><h2>${t('quickLog')}</h2><button class="link" data-tab="log">${t('seeAll')}</button></div><div class="act-list">${quick.map(tile).join('')}</div></section>`;
  return h;
}
function emptyBoard() {
  return `<section class="card empty-board"><div class="empty-orb" aria-hidden="true"></div>
    <h2>${esc(t('emptyBoardTitle'))}</h2><p>${esc(t('emptyBoardBody'))}</p>
    <div class="btns"><button class="btn-primary sm" data-act="custom" data-skill="mind">${icon('plus')} ${esc(t('addFirstGood'))}</button>
    <button class="btn-ghost" data-act="custom" data-bad="1">${esc(t('addFirstBad'))}</button></div></section>`;
}
function questsCard(k) {
  const qs = E.questsFor(k), d = E.dayData(k);
  const done = qs.filter(q => d.quests[q.id]).length;
  if (!qs.length) return `<section class="card quests"><div class="card-h"><h2>${icon('star')} ${t('quests')}</h2></div><p class="muted">${esc(t('questsLocked'))}</p></section>`;
  let h = `<section class="card quests"><div class="card-h"><h2>${icon('star')} ${t('quests')}</h2><span class="muted num">${t('questsDone', { a: nf(done), b: nf(qs.length) })}</span></div>`;
  for (const q of qs) {
    const p = E.questProgress(q, d, k), ok = !!d.quests[q.id];
    const pct = q.kind === 'clean' ? (ok ? 100 : 0) : Math.min(100, p / q.target * 100);
    const claim = q.kind === 'clean' && !ok && E.cleanClaimable(k);
    h += `<div class="quest ${ok ? 'done' : ''}"><div class="q-check">${ok ? icon('check') : ''}</div>
      <div class="q-main"><div class="q-t">${esc(locDigits(L(q)))}</div>
      ${q.kind === 'clean' ? '' : `<div class="q-bar"><div style="width:${pct}%"></div></div><div class="q-p num">${nf(Math.min(p, q.target))} / ${nf(q.target)}</div>`}</div>
      ${claim ? `<button class="btn-claim" data-act="claim-clean">${t('claim')}</button>` : `<div class="q-r num">${sn(q.reward)}</div>`}</div>`;
  }
  h += `<div class="sweep ${d.quests.sweep ? 'done' : ''}">${icon('trophy')} ${t('sweepBonus', { n: nf(30) })}</div></section>`;
  return h;
}
function tile(it) {
  const sk = E.skill(it.skill);
  return `<button class="tile act-row ${it.bad ? 'bad' : ''}" data-log="${it.id}" style="${skillGrad(sk || { c1: '#94a3b8', c2: '#64748b' })}"><span class="t-emo">${esc(it.emoji)}</span><span class="t-copy"><span class="t-name">${esc(L(it))}</span><span class="t-xp num" dir="ltr">${rateText(it)}</span></span><span class="t-go">${icon('chevron')}</span></button>`;
}

// ---------------- Log ----------------
function renderLog() {
  const st = E.stats(), s = S();
  let h = `<header class="page-h"><h1>${t('tabLog')}</h1>${miniLevel(st)}</header>
    <div class="seg big"><button class="${logTab === 'good' ? 'on' : ''}" data-act="logtab" data-v="good">${icon('bolt')} ${t('good')}</button><button class="${logTab === 'bad' ? 'on bad' : ''}" data-act="logtab" data-v="bad">${icon('skull')} ${t('bad')}</button></div>`;
  if (!E.catalog().length) return h + emptyBoard();
  if (logTab === 'good') {
    for (const sk of SKILLS) {
      const items = E.goodItems().filter(a => a.skill === sk.id);
      h += `<section class="log-sec" style="${skillGrad(sk)}"><div class="log-sec-h"><span class="sk-ic sm">${icon(sk.icon)}</span><h2>${L(sk)}</h2><span class="sk-lv">${t('lv')} <b class="num">${nf(st.skills[sk.id].level)}</b></span></div>
        <div class="act-list">${items.map(tile).join('')}<button class="tile add act-row" data-act="custom" data-skill="${sk.id}">${icon('plus')}<span class="t-name">${t('addCustom')}</span></button></div></section>`;
    }
  } else {
    const items = E.badItems();
    h += `<p class="warn">${icon('skull')} ${t('badWarn')}</p><div class="act-list">`;
    for (const it of items) {
      const cs = E.cleanStreak(it.id);
      h += `<button class="tile act-row bad" data-log="${it.id}"><span class="t-emo">${esc(it.emoji)}</span><span class="t-copy"><span class="t-name">${esc(L(it))}</span><span class="t-xp num" dir="ltr">${rateText(it)}</span><span class="t-clean num">${nf(cs.cur)} ${t('daysClean')}</span></span><span class="t-go">${icon('chevron')}</span></button>`;
    }
    h += `<button class="tile add act-row" data-act="custom" data-bad="1">${icon('plus')}<span class="t-name">${t('addCustom')}</span></button></div>`;
  }
  return h;
}
function miniLevel(st) {
  return `<button class="mini-lv" data-act="ladder" style="${tierStyle(st.rank.tier)}"><span class="num">${t('lv')} ${nf(st.level)}</span><i><b style="width:${st.lvl.debt ? 0 : st.lvl.pct * 100}%"></b></i></button>`;
}

// ---------------- Log sheet ----------------
let sheetState = null;
function openSheet(html, cls = '') {
  const root = document.getElementById('sheet-root');
  root.innerHTML = `<div class="sheet-backdrop" data-act="close-sheet"></div><div class="sheet ${cls}" role="dialog"><div class="grab"></div>${html}</div>`;
  requestAnimationFrame(() => root.classList.add('open'));
}
function closeSheet() { const root = document.getElementById('sheet-root'); root.classList.remove('open'); sheetState = null; setTimeout(() => { if (!root.classList.contains('open')) root.innerHTML = ''; }, 260); }
function openLogSheet(id) {
  const it = E.item(id); if (!it) return;
  const sk = E.skill(it.skill);
  sheetState = { id, q: it.def || defaultQty(it.unit) || UNIT_CHIPS[it.unit][0] || 1, back: 0 };
  const chips = UNIT_CHIPS[it.unit];
  const tracked = S().tracked.includes(id);
  openSheet(`
    <div class="sh-head" style="${skillGrad(sk)}"><div class="sh-emo">${it.emoji}</div><div><div class="sh-name">${esc(L(it))}</div>
      <div class="sh-sub"><span class="pill">${icon(sk.icon)} ${L(sk)}</span><span class="num" dir="ltr">${rateText(it)}</span></div></div></div>
    ${it.unit === 'once' ? '' : `<div class="qty"><button class="qbtn" data-act="q-step" data-d="-1">−</button><div class="qval"><input id="qv" type="number" inputmode="numeric" min="1" value="${sheetState.q}"><span>${t('unit_' + it.unit)}</span></div><button class="qbtn" data-act="q-step" data-d="1">+</button></div>
    <div class="qchips">${chips.map(c => `<button class="qchip" data-act="q-set" data-v="${c}">${nf(c)}</button>`).join('')}</div>`}
    <div class="seg"><button class="on" data-act="back" data-v="0">${t('today')}</button><button data-act="back" data-v="1">${t('yesterday')}</button></div>
    <div class="sh-prev ${it.bad ? 'neg' : ''}"><div class="sh-prev-l">${it.bad ? t('youWillLose') : t('youWillGain')}</div><div class="sh-prev-x num" id="pv"></div><div class="sh-prev-m" id="pm"></div></div>
    ${!it.bad && (it.unit === 'min' || it.unit === 'hours') ? `<p class="hint" id="fade-hint">${esc(t('fadeHint'))}</p>` : ''}
    ${it.bad ? `<p class="warn small">${t('badWarn')}</p><label class="tog"><input type="checkbox" data-act="track" ${tracked ? 'checked' : ''}><span></span>${t('trackStreak')}</label>` : ''}
    <button class="btn-primary ${it.bad ? 'danger' : ''}" data-act="do-log">${it.bad ? t('confess') : t('logIt')}</button>`, it.bad ? 'bad' : '');
  updatePreview();
  const inp = document.getElementById('qv');
  if (inp) inp.addEventListener('input', () => { sheetState.q = Math.max(1, Math.min(10000, parseInt(inp.value) || 1)); updatePreview(false); });
}
function updatePreview(syncInput = true) {
  if (!sheetState) return;
  const it = E.item(sheetState.id), p = E.preview(it, sheetState.q, sheetState.back);
  document.getElementById('pv').textContent = xpt(p.x);
  document.getElementById('pm').textContent = p.blocked ? t('alreadyLogged') : (!it.bad && p.faded ? t('fadeHint') : (p.m > 1 ? '×' + nf(p.m, { maximumFractionDigits: 2 }) + ' ' + t('streakBonus') : ''));
  const logBtn = document.querySelector('[data-act="do-log"]'); if (logBtn) logBtn.disabled = !!p.blocked;
  const inp = document.getElementById('qv'); if (inp && syncInput) inp.value = sheetState.q;
  document.querySelectorAll('.qchip').forEach(c => c.classList.toggle('on', +c.dataset.v === sheetState.q));
  document.querySelectorAll('.sheet [data-act="back"]').forEach(c => c.classList.toggle('on', +c.dataset.v === sheetState.back));
}

// ---------------- Logging + feedback ----------------
async function doLog(btn) {
  const { id, q, back } = sheetState; const it = E.item(id);
  const r = btn.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top;
  const before = E.snapshot();
  const e = E.logActivity(id, q, back);
  if (!e) { toast(`<span class="t-ic">⏳</span><div><b>${esc(t('alreadyLogged'))}</b></div>`, ''); return; }
  const k = E.dayKey(e.t);
  const quests = E.reconcile(k);
  const after = E.snapshot();
  E.trackLevelFlags(before, after);
  const ach = E.checkAchievements();
  E.save();
  closeSheet(); render();
  if (e.x >= 0) { sfx.log(); haptic(25); floatText(cx, cy, xpt(e.x), 'pos'); burst(cx, cy); }
  else { sfx.bad(); haptic([60, 40, 120]); floatText(cx, cy, xpt(e.x), 'neg'); burst(cx, cy, ['#ef4444', '#7f1d1d', '#f97316'], 18, 90); document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 500); }
  xpToast(e, before, after);
  for (const q of quests) setTimeout(() => { sfx.coin(); toast(`<span class="t-ic">📜</span><div><b>${q.id === 'sweep' ? t('sweep') : t('quest')}</b><span>${q.id === 'sweep' ? '' : esc(locDigits(L(q)))}</span></div><b class="num pos">${xpt(q.reward)}</b>`, 'quest'); }, 1200);
  for (const sk of SKILLS) {
    const a = before.skills[sk.id], b = after.skills[sk.id];
    if (a !== b) setTimeout(() => toast(`<span class="t-ic sk" style="${skillGrad(sk)}">${icon(sk.icon)}</span><div><b>${t(b > a ? 'skillUp' : 'skillDown', { s: L(sk), n: nf(b) })}</b></div>`, b > a ? 'up' : 'down'), 1800);
  }
  if (after.level !== before.level) await new Promise(res => setTimeout(res, 650)), await levelOverlay(before, after);
  ach.forEach((a, i) => setTimeout(() => { sfx.coin(); toast(`<span class="t-ic">${a.icon}</span><div><b>${t('achUnlocked')}</b><span>${esc(a[getLang()][0])}</span></div>`, 'ach', 4200); }, 2400 + i * 800));
}
function undoEvent(e) {
  if (e.k === 'chb') { const c = E.getChallenge(e.c); if (c) { c.status = 'active'; delete c.completedAt; delete c.completedDay; } }
  if (e.k === 'boss') S().goals.victories = S().goals.victories.filter(v => !(v.name === e.n && Math.abs(v.t - e.t) < 2000));
  E.removeEvent(e.id); E.reconcile(E.dayKey(e.t));
  const st = E.stats(); if (S().flags.dropFrom && st.level >= S().flags.dropFrom) S().flags.dropFrom = 0;
  E.save(); render(); toast(`<span class="t-ic">↩️</span><div><b>${t('undone')}</b><span>${esc(evName(e))}</span></div>`, '');
}
function xpToast(e, before, after) {
  const st = E.stats();
  const id = 'xt' + e.id;
  const from = before.level === after.level ? before.pct : (after.level > before.level ? 0 : 1);
  const el = toast(`<span class="t-ic">${evEmoji(e)}</span><div class="xt-main"><b>${esc(evName(e))}</b><span class="num">${unitLabel(e.u, e.q)}</span><i class="xt-bar"><b id="${id}" style="width:${from * 100}%"></b></i></div>
    <b class="num ${e.x < 0 ? 'neg' : 'pos'}">${sn(e.x)}</b><button class="t-undo" data-undo>${icon('undo')}<span>${t('undo')}</span></button>`, e.x < 0 ? 'down' : 'up', 4500);
  el.querySelector('[data-undo]').onclick = () => { el.remove(); undoEvent(e); };
  requestAnimationFrame(() => requestAnimationFrame(() => { const b = document.getElementById(id); if (b) b.style.width = (st.lvl.debt ? 0 : st.lvl.pct * 100) + '%'; }));
}
function toast(html, cls = '', ms = 3200) {
  const root = document.getElementById('toasts');
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = html;
  root.appendChild(el);
  while (root.children.length > 2) root.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, ms);
  return el;
}

// ---------------- Overlays ----------------
function overlay(html, cls) {
  return new Promise(res => {
    const root = document.getElementById('overlay-root');
    const el = document.createElement('div'); el.className = 'ov ' + cls; el.innerHTML = html;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const close = () => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.remove(); res(); }, 300); };
    el.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    el._close = close;
  });
}
function levelOverlay(before, after) {
  const up = after.level > before.level;
  const r = E.rankFor(after.level), rankChanged = after.rankIdx !== before.rankIdx;
  const msgs = t(up ? 'upMsg' : 'downMsg'); const msg = msgs[Math.floor(Math.random() * msgs.length)];
  const [c1, c2] = TIER_COLORS[r.tier];
  if (up) { sfx.up(); haptic([40, 60, 40, 60, 120]); setTimeout(() => confetti([c1, c2, '#fff', '#facc15']), 200); }
  else { sfx.down(); haptic([200, 80, 300]); }
  return overlay(`<div class="ov-bg"></div><div class="ov-rays"></div>
    <div class="ov-box" style="${tierStyle(r.tier)}">
      <div class="ov-kick">${up ? t('levelUp') : t('levelDown')}</div>
      <div class="ov-av">${avatarSVG({ tier: r.tier, photo: S().photo, size: 170 })}</div>
      <div class="ov-lv num"><span class="old">${nf(before.level)}</span><span class="arrow">${up ? '▲' : '▼'}</span><span class="new">${nf(after.level)}</span></div>
      ${rankChanged ? `<div class="ov-rk">${up ? t('newRank') : t('rankLost')}</div><div class="ov-rank tier${r.tier}">${esc(L(r))}</div><div class="ov-tag">“${esc(tl(r))}”</div>` : ''}
      <div class="ov-msg">${esc(msg)}</div>
      <button class="btn-primary ${up ? '' : 'danger'}" data-close>${t('continue')}</button>
    </div>`, up ? 'up' : 'down');
}
function ladder() {
  const st = E.stats(); const list = E.rankLadder().reverse();
  const html = `<div class="ov-bg" data-close></div><div class="ov-panel"><div class="panel-h"><h2>${t('rankLadder')}</h2><button class="icon-btn" data-close>${icon('x')}</button></div>
    <div class="ladder">
    <div class="rung prestige-note">♾️ ${t('prestige')}: ${getLang() === 'fa' ? 'هر ' + nf(PRESTIGE_STEP) + ' لول یک طبقهٔ جاودانه، تا بی‌نهایت' : 'a new Immortal tier every ' + PRESTIGE_STEP + ' levels, forever'}</div>
    ${list.map(r => { const cur = r.idx === st.rank.idx, locked = r.min > st.level && !cur;
      return `<div class="rung ${cur ? 'cur' : ''} ${locked ? 'locked' : ''}" style="${tierStyle(r.tier)}">
        <div class="rung-av">${avatarSVG({ tier: r.tier, size: 48, photo: cur ? S().photo : null })}</div>
        <div class="rung-main"><div class="rung-name tier${r.tier}">${esc(L(r))}</div><div class="rung-tag">${esc(tl(r))}</div></div>
        <div class="rung-lv num">${r.min < 0 ? '< 0 XP' : t('lv') + ' ' + nf(r.min)}${cur ? `<em>${t('you')}</em>` : ''}</div></div>`; }).join('')}
    </div></div>`;
  overlay(html, 'panel');
  setTimeout(() => document.querySelector('.rung.cur')?.scrollIntoView({ block: 'center' }), 50);
}

// ---------------- Stats ----------------
function weekData(startK) {
  const days = []; for (let i = 0; i < 7; i++) days.push(E.addDays(startK, i));
  let pos = 0, neg = 0, active = 0, bad = 0, best = null; const skills = {};
  for (const k of days) { const d = E.dayData(k); pos += d.pos; neg += d.neg; bad += d.bad; if (d.core >= 30) active++;
    for (const s in d.skills) skills[s] = (skills[s] || 0) + d.skills[s];
    if (d.pos + d.neg > 0 && (!best || d.pos + d.neg > best.v)) best = { k, v: d.pos + d.neg }; }
  return { pos, neg, net: pos + neg, active, bad, best, skills };
}
function weekCard(w, prev, title) {
  const diff = prev.net ? Math.round((w.net - prev.net) / Math.abs(prev.net) * 100) : null;
  return `<div class="week"><div class="week-top"><div><div class="muted">${title}</div><div class="week-net num ${w.net < 0 ? 'neg' : ''}">${sn(w.net)} <small>XP</small></div></div>
    ${diff !== null ? `<div class="delta ${diff >= 0 ? 'up' : 'down'} num">${diff >= 0 ? '▲' : '▼'} ${nf(Math.abs(diff))}%<small>${t('vsLast')}</small></div>` : ''}</div>
    <div class="kv4"><div><b class="num pos">${sn(w.pos)}</b><span>${t('gained')}</span></div><div><b class="num neg">${sn(w.neg)}</b><span>${t('lost')}</span></div>
    <div><b class="num">${nf(w.active)}/${nf(7)}</b><span>${t('activeDays')}</span></div><div><b class="num ${w.bad ? 'neg' : ''}">${nf(w.bad)}</b><span>${t('badCount')}</span></div></div>
    ${w.best ? `<div class="muted small">${t('bestDay')}: <b>${dayLabel(w.best.k)}</b> (${xpt(w.best.v)})</div>` : ''}</div>`;
}
function renderStats() {
  const st = E.stats(), tk = E.todayKey(), ws = E.weekStartKey(tk);
  const w = weekData(ws), pw = weekData(E.addDays(ws, -7));
  let h = `<header class="page-h"><h1>${t('tabStats')}</h1>${miniLevel(st)}</header>`;
  h += `<section class="card">${weekCard(w, pw, t('weekly'))}</section>`;
  const days = []; for (let i = 13; i >= 0; i--) { const k = E.addDays(tk, -i); const d = E.dayData(k); days.push({ k, pos: d.pos, neg: d.neg, skills: d.skills, today: i === 0 }); }
  h += `<section class="card"><div class="card-h"><h2>${t('xp14')}</h2></div>${barChart(days, { skills: SKILLS, fmtLabel: d => nf(E.keyToDate(d.k).getDate()) })}
    <div class="legend">${SKILLS.map(s => `<span style="${skillGrad(s)}"><i></i>${L(s)}</span>`).join('')}<span class="lg-neg"><i></i>${t('bad')}</span></div></section>`;
  const lv = SKILLS.map(s => st.skills[s.id].level + st.skills[s.id].pct);
  const mx = Math.max(10, ...lv) * 1.1;
  h += `<section class="card"><div class="card-h"><h2>${t('skillMap')}</h2></div><div class="radar-wrap">${radar(lv.map(v => v / mx), SKILLS.map(s => L(s) + ' ' + nf(st.skills[s.id].level)), SKILLS.map(s => s.c1))}</div></section>`;
  const s30 = {}; let m30 = 1;
  for (let i = 0; i < 30; i++) { const d = E.dayData(E.addDays(tk, -i)); for (const s in d.skills) s30[s] = (s30[s] || 0) + d.skills[s]; }
  SKILLS.forEach(s => m30 = Math.max(m30, Math.abs(s30[s.id] || 0)));
  h += `<section class="card"><div class="card-h"><h2>${t('last30')}</h2></div>${SKILLS.map(s => { const v = s30[s.id] || 0;
    return `<div class="hbar" style="${skillGrad(s)}"><span class="hb-l">${icon(s.icon)} ${L(s)}</span><div class="hb-t"><i class="${v < 0 ? 'neg' : ''}" style="width:${Math.abs(v) / m30 * 100}%"></i></div><b class="num">${sn(v)}</b></div>`; }).join('')}</section>`;
  h += `<section class="card"><div class="card-h"><h2>${t('lifetime')}</h2></div><div class="kv4 life">
    <div><b class="num">${nf(Math.round(st.min.know / 6) / 10)}</b><span>${t('hoursLearn')}</span></div><div><b class="num">${nf(Math.round(st.min.body / 6) / 10)}</b><span>${t('hoursBody')}</span></div>
    <div><b class="num">${nf(Math.round(st.min.work / 6) / 10)}</b><span>${t('hoursWork')}</span></div><div><b class="num">${nf(st.bestStreak)}</b><span>${t('best')} ${t('streak')}</span></div>
    <div><b class="num pos">${nf(st.gained)}</b><span>${t('totalXp')}</span></div><div><b class="num neg">${nf(-st.lost)}</b><span>${t('totalLost')}</span></div>
    <div><b class="num">${nf(st.goodCount)}</b><span>${t('logs')}</span></div><div><b class="num">${nf(st.questCount)}</b><span>${t('quests')}</span></div></div></section>`;
  const got = ACHIEVEMENTS.filter(a => S().ach[a.id]).length;
  h += `<section class="card"><div class="card-h"><h2>${icon('trophy')} ${t('achievements')}</h2><span class="muted num">${nf(got)}/${nf(ACHIEVEMENTS.length)}</span></div><div class="ach-grid">
    ${ACHIEVEMENTS.map(a => { const on = !!S().ach[a.id]; const [n, d] = a[getLang()];
      return `<div class="ach ${on ? 'on' : ''}"><div class="ach-ic">${on ? a.icon : icon('lock')}</div><div class="ach-n">${esc(n)}</div><div class="ach-d">${esc(d)}</div></div>`; }).join('')}</div></section>`;
  return h;
}

// ---------------- History ----------------
function renderHistory() {
  const st = E.stats();
  const keys = [...st.byDay.keys()].sort().reverse();
  let h = `<header class="page-h"><h1>${t('tabHistory')}</h1>${miniLevel(st)}</header>`;
  if (!keys.length) return h + `<div class="empty">${icon('history')}<p>${t('noHistory')}</p></div>`;
  for (const k of keys.slice(0, histDays)) {
    const d = st.byDay.get(k);
    h += `<section class="card day"><div class="day-h"><h3>${dayLabel(k)}</h3><b class="num ${d.pos + d.neg < 0 ? 'neg' : 'pos'}">${xpt(d.pos + d.neg)}</b></div>`;
    for (const e of [...d.list].reverse()) {
      h += `<div class="row ${e.x < 0 ? 'bad' : ''} ${e.k === 'q' ? 'q' : ''} ${e.k === 'pen' ? 'pen' : ''}"><span class="r-emo">${evEmoji(e)}</span><div class="r-main"><div class="r-n">${esc(evName(e))}</div>
        <div class="r-s num">${dateFmt(new Date(e.t), { hour: '2-digit', minute: '2-digit', hour12: false })}${e.u !== 'once' ? ' · ' + unitLabel(e.u, e.q) : ''}${e.m > 1 ? ' · ×' + nf(e.m, { maximumFractionDigits: 2 }) : ''}</div></div>
        <b class="num r-x ${e.x < 0 ? 'neg' : 'pos'}">${sn(e.x)}</b>${(e.k === 'q' && e.a !== 'q_clean') || e.k === 'pen' ? '<span class="r-del ph"></span>' : `<button class="r-del" data-act="del" data-id="${e.id}" aria-label="delete">${icon('x')}</button>`}</div>`;
    }
    h += `</section>`;
  }
  if (keys.length > histDays) h += `<button class="btn-ghost wide" data-act="more">${t('loadMore')}</button>`;
  return h;
}

// ---------------- Settings ----------------
function renderSettings() {
  const s = S(), st = E.stats();
  const lb = s.lastBackup ? dateFmt(new Date(s.lastBackup), { year: 'numeric', month: 'short', day: 'numeric' }) : t('never');
  let h = `<header class="page-h"><h1>${t('settings')}</h1>${miniLevel(st)}</header>
  <section class="card"><div class="card-h"><h2>${t('profile')}</h2></div>
    <div class="prof"><div class="prof-av">${avatarSVG({ tier: st.rank.tier, photo: s.photo, size: 96 })}</div>
    <div class="prof-f"><label class="fld"><span>${t('name')}</span><input id="nm" value="${esc(s.name)}" maxlength="24" placeholder="${esc(t('namePh'))}"></label>
    <div class="btns"><label class="btn-ghost">${icon('camera')} ${t('uploadPhoto')}<input type="file" accept="image/*" id="photo" hidden></label>
    ${s.photo ? `<button class="btn-ghost" data-act="rm-photo">${icon('trash')}</button>` : ''}</div></div></div></section>
  <section class="card set">
    <div class="set-row"><span>${icon('globe')} ${t('language')}</span><div class="seg sm"><button class="${s.lang === 'en' ? 'on' : ''}" data-act="lang" data-v="en">English</button><button class="${s.lang === 'fa' ? 'on' : ''}" data-act="lang" data-v="fa">فارسی</button></div></div>
    <div class="set-row"><span>${icon('sound')} ${t('sound')}</span><label class="tog"><input type="checkbox" data-act="opt" data-k="sound" ${s.sound ? 'checked' : ''}><span></span></label></div>
    <div class="set-row"><span>${icon('phone')} ${t('haptics')}</span><label class="tog"><input type="checkbox" data-act="opt" data-k="haptics" ${s.haptics ? 'checked' : ''}><span></span></label></div>
    <div class="set-row"><span>${icon('clock')} ${t('dayStart')}</span><select id="ds">${[0, 1, 2, 3, 4, 5, 6].map(x => `<option value="${x}" ${s.dayStart === x ? 'selected' : ''}>${nf(x).padStart(2, nf(0))}:${nf(0)}${nf(0)}</option>`).join('')}</select></div>
    <p class="hint">${t('dayStartHint')}</p>
    <div class="set-row"><span>${icon('goals')} ${t('aimlessSettings')}</span><div class="pen-mini"><button class="qbtn" data-act="pen-step" data-d="-5">−</button><b class="num">${s.goals.aimlessPenaltyXp > 0 ? ltr('−' + nf(s.goals.aimlessPenaltyXp)) : nf(0)}</b><button class="qbtn" data-act="pen-step" data-d="5">+</button></div></div>
    <p class="hint">${t('aimlessHint')}</p>
  </section>
  ${syncCard()}
  <section class="card"><div class="card-h"><h2>${t('xpGuide')}</h2></div><p class="hint" style="margin-top:0">${esc(t('xpGuideBody'))}</p></section>
  <section class="card"><div class="card-h"><h2>${t('cleanStreaks')}</h2></div>${E.badItems().length ? `<div class="chk-grid">
    ${E.badItems().map(it => `<label class="chk"><input type="checkbox" data-act="trackset" data-id="${it.id}" ${s.tracked.includes(it.id) ? 'checked' : ''}><span>${esc(it.emoji)} ${esc(L(it))}</span></label>`).join('')}</div>` : `<p class="muted">${t('noCatalog')}</p>`}</section>
  <section class="card"><div class="card-h"><h2>${t('catalog')}</h2><button class="link" data-act="custom">${icon('plus')} ${t('addCustom')}</button></div>
    ${s.custom.length ? s.custom.map(c => `<div class="row"><span class="r-emo">${esc(c.emoji)}</span><div class="r-main"><div class="r-n">${esc(L(c))}</div><div class="r-s">${L(E.skill(c.skill))} · <span dir="ltr">${rateText(c)}</span></div></div><button class="r-del" data-act="edit-custom" data-id="${c.id}">${icon('edit')}</button><button class="r-del" data-act="del-custom" data-id="${c.id}">${icon('trash')}</button></div>`).join('') : `<p class="muted">${t('noCatalog')}</p>`}</section>
  <section class="card"><div class="card-h"><h2>${t('backup')}</h2><span class="muted small">${t('lastBackup', { d: lb })}</span></div>
    <div class="btns"><button class="btn-primary sm" data-act="export">${icon('download')} ${t('exportData')}</button><label class="btn-ghost">${icon('upload')} ${t('importData')}<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
    <div class="btns" style="margin-top:8px"><button class="btn-ghost" data-act="copy-backup">📋 ${s.lang === 'fa' ? 'کپی متن بکاپ' : 'Copy Backup Text'}</button><button class="btn-ghost" data-act="paste-backup">📥 ${s.lang === 'fa' ? 'بازیابی از متن' : 'Paste Backup'}</button></div>
    <p class="hint">${t('about')}<br>${t('installHint')}</p></section>
  <section class="card danger-zone"><div class="card-h"><h2>${t('danger')}</h2></div><button class="btn-ghost danger" data-act="reset">${icon('trash')} ${t('reset')}</button></section>
  <p class="ver num">Life RPG v${E.APP_VERSION}</p>`;
  return h;
}
function syncStatusText(short = false) {
  const st = Sync.getStatus();
  if (!st.enabled) return t(short ? 'syncOffShort' : 'syncOff');
  if (st.state === 'syncing') return t(short ? 'syncingShort' : 'syncing');
  if (st.state === 'offline' || !st.online) return t(short ? 'syncOfflineShort' : 'syncOffline');
  if (st.state === 'error') return short ? t('syncErrorShort') : (t('syncError') + (st.error ? ': ' + st.error : ''));
  if (st.state === 'needs-store') return t(short ? 'syncNeedsStoreShort' : 'syncNeedsStore');
  if (st.state === 'ok') return t(short ? 'syncOkShort' : 'syncOk');
  return t(short ? 'syncOnShort' : 'syncOn');
}
function syncCard() {
  const cfg = Sync.getConfig();
  const last = cfg.lastSync ? dateFmt(new Date(cfg.lastSync), { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : t('syncNever');
  let h = `<section class="card sync-card"><div class="card-h"><h2>${icon('phone')} ${t('syncTitle')}</h2><span class="muted small" id="sync-status">${esc(syncStatusText(true))}</span></div>
    <p class="hint" style="margin-top:0">${t('syncSub')}</p>
    <p class="hint" id="sync-status-long">${esc(syncStatusText())}</p>`;
  if (!cfg.enabled) {
    h += `<p class="hint">${t('syncCreateHelp')}</p>
      <p class="hint">${t('syncStorage')}</p>
      <div class="btns"><button class="btn-primary sm" data-act="sync-create">${t('syncCreate')}</button><button class="btn-ghost" data-act="sync-join-open">${t('syncJoin')}</button></div>`;
  } else {
    h += `<div class="sync-linked"><div class="sync-code num" dir="ltr">${esc(cfg.code)}</div>
      <div class="muted small">${t('syncLast', { d: last })}</div>
      ${cfg.pairing ? `<div class="sync-qr-wrap">${qrSvg(cfg.pairing, 188)}</div>
      <label class="fld"><span>${t('syncCode')}</span><input id="sync-pairing" readonly dir="ltr" value="${esc(cfg.pairing)}"></label>` : ''}
      <p class="hint">${t('syncStorage')}</p>
      <div class="btns"><button class="btn-primary sm" data-act="sync-now">${t('syncNow')}</button><button class="btn-ghost" data-act="sync-copy">${t('syncCopy')}</button><button class="btn-ghost danger" data-act="sync-unlink">${t('syncUnlink')}</button></div></div>`;
  }
  return h + `</section>`;
}
function openJoinSheet() {
  openSheet(`<h2 class="sh-title">${t('syncJoin')}</h2>
    <p class="hint">${t('syncJoinHelp')}</p>
    <label class="fld"><span>${t('syncPaste')}</span><textarea id="sync-pairing-in" rows="3" dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></textarea></label>
    <div class="btns"><button class="btn-ghost" data-act="sync-scan">${icon('camera')} ${t('syncScan')}</button></div>
    <div id="sync-scan-box"></div>
    <button class="btn-primary" data-act="sync-join">${t('syncJoin')}</button>`);
}
async function startQrScan() {
  const box = document.getElementById('sync-scan-box');
  if (!box) return;
  if (!navigator.mediaDevices || !window.BarcodeDetector) { box.innerHTML = `<p class="hint">${t('syncNeedCamera')}</p>`; return; }
  box.innerHTML = `<p class="hint">${t('syncScanHint')}</p><video id="sync-video" playsinline muted autoplay></video>`;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const video = document.getElementById('sync-video');
    video.srcObject = stream;
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    const tick = async () => {
      if (!document.getElementById('sync-video')) { stream.getTracks().forEach(tr => tr.stop()); return; }
      try {
        const codes = await det.detect(video);
        const hit = codes.find(c => Sync.parsePairing(c.rawValue || ''));
        if (hit) {
          const inp = document.getElementById('sync-pairing-in');
          if (inp) inp.value = hit.rawValue;
          stream.getTracks().forEach(tr => tr.stop());
          box.innerHTML = '';
          return;
        }
      } catch (e) {}
      requestAnimationFrame(tick);
    };
    video.onloadedmetadata = () => tick();
  } catch (e) { box.innerHTML = `<p class="hint">${t('syncNeedCamera')}</p>`; }
}
async function createSyncFromUi() {
  try {
    await Sync.createSync();
    render();
    const st = Sync.getStatus();
    toast(`<span class="t-ic">🔗</span><div><b>${t('syncLinked')}</b><span>${st.state === 'ok' ? t('syncOk') : t('syncNeedsStore')}</span></div>`, 'up');
  } catch (e) { alert((e && e.message) || t('syncError')); }
}
async function joinSyncFromUi() {
  const pairing = document.getElementById('sync-pairing-in')?.value.trim();
  const parsed = Sync.parsePairing(pairing);
  if (!parsed) { alert(t('syncBadCode')); return; }
  try {
    await Sync.joinSync({ pairing });
    closeSheet(); applyLang(); render();
    const st = Sync.getStatus();
    toast(`<span class="t-ic">🔗</span><div><b>${t('syncLinked')}</b><span>${st.state === 'ok' ? t('syncOk') : t('syncNeedsStore')}</span></div>`, 'up');
  } catch (e) { alert((e && e.message) || t('syncError')); }
}
function openCustomSheet(skillId = 'mind', bad = false, editId = '') {
  const cur = editId ? E.item(editId) : null;
  const unit = cur?.unit || 'once';
  const xp = cur ? Math.abs(cur.xp) : Math.abs(suggestedXp(unit, bad));
  openSheet(`<h2 class="sh-title">${cur ? t('editCustom') : t('addCustom')}</h2>
    <p class="hint" style="margin-top:0">${esc(t('xpGuideBody'))}</p>
    <label class="fld"><span>${t('customName')}</span><input id="cn" maxlength="40" value="${esc(cur ? L(cur) : '')}"></label>
    <div class="fld-row"><label class="fld"><span>${t('emoji')}</span><input id="ce" value="${esc(cur?.emoji || (bad ? '⚠️' : '⭐'))}" maxlength="4"></label>
    <label class="fld"><span>${t('xpPerUnit')}</span><input id="cx" type="number" inputmode="numeric" value="${xp}" min="1"></label></div>
    <div class="emoji-pick">${['⭐','💪','📚','💻','🧘','🏃','🥗','😴','📝','🎯','💧','🧹','⚠️','📱','🍔','🎮'].map(e => `<button type="button" class="qchip" data-act="pick-emoji" data-v="${e}">${e}</button>`).join('')}</div>
    <div class="fld-row"><label class="fld"><span>${t('skill')}</span><select id="cs">${SKILLS.map(s => `<option value="${s.id}" ${s.id === (cur?.skill || skillId) ? 'selected' : ''}>${L(s)}</option>`).join('')}</select></label>
    <label class="fld"><span>${t('unit')}</span><select id="cu">${['min', 'reps', 'times', 'hours', 'once'].map(u => `<option value="${u}" ${u === unit ? 'selected' : ''}>${u === 'once' ? t('once') : t('unit_' + u)}</option>`).join('')}</select></label></div>
    <label class="tog"><input type="checkbox" id="cb" ${ (cur ? cur.bad : bad) ? 'checked' : ''}><span></span>${t('isBad')}</label>
    <input type="hidden" id="cid" value="${esc(editId)}">
    <button class="btn-primary" data-act="save-custom">${t('save')}</button>`);
  const syncRate = () => {
    const u = document.getElementById('cu')?.value || 'once';
    const isBad = !!document.getElementById('cb')?.checked;
    const inp = document.getElementById('cx');
    if (inp && !cur) inp.value = Math.abs(suggestedXp(u, isBad));
  };
  document.getElementById('cu')?.addEventListener('change', syncRate);
  document.getElementById('cb')?.addEventListener('change', syncRate);
}

// ---------------- Modals: welcome + weekly report ----------------
function welcome() {
  return overlay(`<div class="ov-bg"></div><div class="ov-box welcome" style="${tierStyle(1)}">
    <div class="ov-av">${avatarSVG({ tier: 1, size: 150, badge: t('lv') + ' ' + nf(1) })}</div>
    <h1 class="wl-title">${t('welcomeTitle')}</h1><p class="wl-body">${t('welcomeBody')}</p>
    <label class="fld"><span>${t('name')}</span><input id="wn" maxlength="24" placeholder="${esc(t('namePh'))}"></label>
    <div class="seg sm"><button class="${S().lang === 'en' ? 'on' : ''}" data-wl="en">English</button><button class="${S().lang === 'fa' ? 'on' : ''}" data-wl="fa">فارسی</button></div>
    <button class="btn-primary" data-close id="wstart">${t('start')}</button></div>`, 'welcome-ov');
}
function weeklyReport() {
  const ws = E.weekStartKey(E.todayKey()); if (S().lastWeekShown === ws) return;
  const lws = E.addDays(ws, -7); const w = weekData(lws);
  const had = w.pos || w.neg; S().lastWeekShown = ws; E.save();
  if (!had) return;
  overlay(`<div class="ov-bg" data-close></div><div class="ov-panel"><div class="panel-h"><h2>📊 ${t('weekReport')}</h2><button class="icon-btn" data-close>${icon('x')}</button></div>
    ${weekCard(w, weekData(E.addDays(lws, -7)), t('lastWeek'))}<button class="btn-primary" data-close>${t('continue')}</button></div>`, 'panel');
}

// ---------------- Events ----------------
app.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-tab],[data-log],[data-act],[data-wl],[data-layer]'); if (!el) return;
  if (el.dataset.tab) { sfx.tap(); return go(el.dataset.tab); }
  if (el.dataset.log) { sfx.tap(); haptic(8); return openLogSheet(el.dataset.log); }
  if (el.dataset.wl) { S().lang = el.dataset.wl; E.save(); applyLang(); render();
    const box = el.closest('.ov'); box.querySelector('.wl-title').textContent = t('welcomeTitle'); box.querySelector('.wl-body').textContent = t('welcomeBody');
    box.querySelector('#wstart').textContent = t('start'); box.querySelector('.fld span').textContent = t('name');
    const wn = box.querySelector('#wn'); if (wn) wn.placeholder = t('namePh');
    box.querySelectorAll('[data-wl]').forEach(b => b.classList.toggle('on', b === el)); return; }
  const a = el.dataset.act, s = S();
  if (el.dataset.layer) { sfx.tap(); return focusLayerCard(el.dataset.layer); }
  if (a === 'export') return doExport();
  if (a === 'copy-backup') return doCopyBackup();
  if (a === 'paste-backup') return openPasteBackup();
  if (a === 'apply-paste-backup') return applyPasteBackup();
  if (a === 'sync-create') return createSyncFromUi();
  if (a === 'sync-join-open') return openJoinSheet();
  if (a === 'sync-join') return joinSyncFromUi();
  if (a === 'sync-scan') return startQrScan();
  if (a === 'sync-now') { await Sync.syncNow(); render(); return; }
  if (a === 'sync-copy') {
    const text = Sync.getConfig().pairing;
    const done = () => toast(`<span class="t-ic">📋</span><div><b>${t('syncCopied')}</b></div>`, 'up');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => { const el = document.getElementById('sync-pairing'); if (el) { el.focus(); el.select(); } });
    else { const el = document.getElementById('sync-pairing'); if (el) { el.focus(); el.select(); } }
    return;
  }
  if (a === 'sync-unlink') { if (!confirm(t('syncUnlinkConfirm'))) return; Sync.unlinkSync(); return render(); }
  if (await handleChallengeAction(a, el)) return;
  if (await handleGoalAction(a, el)) return;
  switch (a) {
    case 'close-sheet': return closeSheet();
    case 'q-step': { const it = E.item(sheetState.id); const step = it.unit === 'min' || it.unit === 'reps' ? 5 : 1; sheetState.q = Math.max(1, sheetState.q + step * +el.dataset.d); haptic(5); return updatePreview(); }
    case 'q-set': sheetState.q = +el.dataset.v; haptic(5); return updatePreview();
    case 'back': sheetState.back = +el.dataset.v; return updatePreview();
    case 'track': { const id = sheetState.id; s.tracked = el.checked ? [...new Set([...s.tracked, id])] : s.tracked.filter(x => x !== id); E.save(); return; }
    case 'do-log': return doLog(el);
    case 'logtab': logTab = el.dataset.v; return render();
    case 'ladder': return ladder();
    case 'go-settings': return go('settings');
    case 'claim-clean': { const before = E.snapshot(); const got = E.claimClean(E.todayKey()); E.save(); render(); if (got.length) { sfx.coin(); haptic(30); const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top); }
      const after = E.snapshot(); if (after.level > before.level) levelOverlay(before, after); return; }
    case 'del': { if (!confirm(t('confirmDelete'))) return; const e = s.events.find(x => x.id === el.dataset.id); if (e) undoEvent(e); return; }
    case 'more': histDays += 14; return render();
    case 'lang': s.lang = el.dataset.v; E.save(); applyLang(); return render();
    case 'opt': s[el.dataset.k] = el.checked; E.save(); setFx({ sound: s.sound, haptics: s.haptics }); return;
    case 'trackset': { const id = el.dataset.id; s.tracked = el.checked ? [...new Set([...s.tracked, id])] : s.tracked.filter(x => x !== id); E.save(); return; }
    case 'rm-photo': s.photo = null; E.save(); return render();
    case 'pick-emoji': { const inp = document.getElementById('ce'); if (inp) inp.value = el.dataset.v; return; }
    case 'custom': return openCustomSheet(el.dataset.skill || 'mind', !!el.dataset.bad);
    case 'edit-custom': return openCustomSheet('mind', false, el.dataset.id);
    case 'save-custom': {
      const name = document.getElementById('cn').value.trim(); if (!name) return document.getElementById('cn').focus();
      const saved = E.saveCustom({
        name, emoji: document.getElementById('ce').value.trim() || '⭐', skill: document.getElementById('cs').value,
        unit: document.getElementById('cu').value, xp: document.getElementById('cx').value, bad: document.getElementById('cb').checked,
      }, document.getElementById('cid')?.value || '');
      if (!saved) return;
      E.save(); closeSheet(); return render(); }
    case 'del-custom': if (!confirm(t('del') + '?')) return; E.deleteCustom(el.dataset.id); E.save(); return render();
    case 'export': return doExport();
    case 'reset': { const v = prompt(t('resetConfirm')); if (v === 'RESET') { E.resetAll(); applyLang(); render(); } return; }
  }
});
app.addEventListener('change', ev => {
  const el = ev.target, s = S();
  if (el.id === 'nm') { s.name = el.value.trim(); E.save(); }
  if (el.id === 'ds') { s.dayStart = +el.value; E.save(); render(); }
  if (el.id === 'photo' && el.files[0]) loadPhoto(el.files[0]);
  if (el.id === 'imp' && el.files[0]) doImport(el.files[0]);
});
function loadPhoto(file) {
  const img = new Image(); const url = URL.createObjectURL(file);
  img.onload = () => { const c = document.createElement('canvas'); const n = 320; c.width = c.height = n; const g = c.getContext('2d');
    const m = Math.min(img.width, img.height); g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
    S().photo = c.toDataURL('image/jpeg', .85); URL.revokeObjectURL(url); E.save(); render(); };
  img.src = url;
}
function doExport() {
  const json = E.exportJSON();
  const blob = new Blob([json], { type: 'application/json' });
  const name = 'life-rpg-backup-' + E.todayKey() + '.json';
  const finish = () => {
    S().lastBackup = Date.now(); E.save(); render();
    const msg = S().lang === 'fa' ? 'بکاپ ذخیره شد' : 'Backup exported';
    toast(`<span class="t-ic">💾</span><div><b>${msg}</b><span>${name}</span></div>`, 'up');
  };
  const downloadFallback = () => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 15000);
    finish();
  };
  try {
    const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: name }).then(finish).catch(err => {
        if (err && err.name === 'AbortError') return;
        downloadFallback();
      });
      return;
    }
  } catch (e) {}
  downloadFallback();
}
function doImport(file) {
  const fr = new FileReader();
  fr.onload = () => {
    let st; try { st = E.parseBackup(fr.result); } catch (e) { alert(t('importBad')); return; }
    if (!confirm(t('importConfirm'))) return;
    E.replaceState(st); setFx({ sound: S().sound, haptics: S().haptics }); applyLang(); render();
    toast(`<span class="t-ic">✅</span><div><b>${t('importOk')}</b><span class="num">${nf(S().events.length)} ${t('logs')}</span></div>`, 'up');
  };
  fr.readAsText(file);
}
function doCopyBackup() {
  const json = E.exportJSON();
  const fa = S().lang === 'fa';
  const showManual = () => {
    openSheet(`<h2 class="sh-title">📋 ${fa ? 'متن بکاپ' : 'Backup JSON'}</h2>
      <p class="hint" style="margin:0 0 8px">${fa ? 'این متن رو کپی کن و توی Saved Messages تلگرام یا یه فایل نگه دار.' : 'Copy this text and save it anywhere (e.g. Telegram Saved Messages).'}</p>
      <textarea id="bk-txt" rows="7" readonly style="width:100%;font-family:monospace;font-size:11px;direction:ltr;padding:10px;border-radius:12px;background:rgba(0,0,0,.4);border:1px solid var(--line);color:var(--tx)">${esc(json)}</textarea>
      <button class="btn-primary" style="margin-top:10px" onclick="(function(){const t=document.getElementById('bk-txt');t.focus();t.select();try{document.execCommand('copy');}catch(e){}})()">${fa ? 'انتخاب و کپی' : 'Select & Copy'}</button>`);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).then(() => {
      S().lastBackup = Date.now(); E.save(); render();
      toast(`<span class="t-ic">📋</span><div><b>${fa ? 'بکاپ کپی شد' : 'Backup copied'}</b><span>${fa ? 'می‌تونی مستقیم Paste کنی' : 'Ready to paste'}</span></div>`, 'up');
    }).catch(showManual);
  } else showManual();
}
function openPasteBackup() {
  const fa = S().lang === 'fa';
  openSheet(`<h2 class="sh-title">📥 ${fa ? 'بازیابی از متن بکاپ' : 'Restore from Backup Text'}</h2>
    <p class="hint" style="margin:0 0 8px">${fa ? 'متن JSON بکاپ رو اینجا Paste کن و دکمهٔ بازیابی رو بزن.' : 'Paste your backup JSON below and tap Restore.'}</p>
    <textarea id="bk-in" rows="7" placeholder='{"app":"life-rpg",...}' style="width:100%;font-family:monospace;font-size:11px;direction:ltr;padding:10px;border-radius:12px;background:rgba(0,0,0,.4);border:1px solid var(--line);color:var(--tx)"></textarea>
    <button class="btn-primary" data-act="apply-paste-backup" style="margin-top:10px">${fa ? 'بازیابی اطلاعات' : 'Restore Backup'}</button>`);
}
function applyPasteBackup() {
  const raw = (document.getElementById('bk-in')?.value || '').trim();
  if (!raw) return;
  let st; try { st = E.parseBackup(raw); } catch (e) { alert(t('importBad')); return; }
  if (!confirm(t('importConfirm'))) return;
  E.replaceState(st); setFx({ sound: S().sound, haptics: S().haptics }); closeSheet(); applyLang(); render();
  toast(`<span class="t-ic">✅</span><div><b>${t('importOk')}</b><span class="num">${nf(S().events.length)} ${t('logs')}</span></div>`, 'up');
}


// ---------------- Goals / Forcefield ----------------
const LAYER_EMOJI = { vision: '🔭', anti: '⛓️', mission: '🎯', boss: '👹', levers: '🕹️', rules: '📏' };
const layerColor = id => E.LAYER_COLORS[id];
const lstyle = id => { const [a, b] = layerColor(id); return '--lc:' + a + ';--lc2:' + b; };
const xpDay = n => ltr('−' + nf(n) + '\u00a0XP') + t('perDay').replace(/ /g, '\u00a0');
let focusLayer = null;

// Concentric forcefield: ring 0 (outer) = Vision ... ring 5 (inner) = Constraints
function forcefieldSVG(size = 320, opts = {}) {
  const n = E.forcefieldCount(), uid2 = 'ff' + Math.random().toString(36).slice(2, 7);
  const cx = 160, cy = 160;
  let s = '<svg class="ff ' + (n ? 'on' : 'off') + ' ' + (opts.cls || '') + '" viewBox="0 0 320 320" width="' + size + '" height="' + size + '" role="img" aria-label="forcefield">';
  s += '<defs><radialGradient id="' + uid2 + 'bg"><stop offset="0" stop-color="' + (n ? '#2a1b5e' : '#2a0d18') + '" stop-opacity=".9"/><stop offset="1" stop-color="#07060f" stop-opacity="0"/></radialGradient>' +
    E.LAYERS.map(id => { const [a, b] = layerColor(id); return '<linearGradient id="' + uid2 + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }).join('') +
    '<filter id="' + uid2 + 'glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  s += '<circle cx="160" cy="160" r="158" fill="url(#' + uid2 + 'bg)"/>';
  // energy field behind filled rings
  E.LAYERS.forEach((id, i) => {
    const r = 146 - i * 20, on = E.layerFilled(id), [c1] = layerColor(id);
    const sel = focusLayer === id ? ' sel' : '';
    if (on) {
      s += '<circle class="ff-halo" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c1 + '" stroke-width="16" opacity=".28" filter="url(#' + uid2 + 'glow)"/>';
      s += '<circle class="ff-ring on' + sel + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="url(#' + uid2 + id + ')" stroke-width="11"/>';
      s += '<circle class="ff-flow" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="3 26" style="animation-duration:' + (14 + i * 4) + 's;animation-direction:' + (i % 2 ? 'reverse' : 'normal') + '"/>';
    } else {
      s += '<circle class="ff-ring' + sel + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="7" stroke-dasharray="2 7" stroke-linecap="round"/>';
    }
    if (sel) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 9) + '" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"/>';
    // number badge at the top of each ring
    s += '<g class="ff-num ' + (on ? 'on' : '') + '"><circle cx="' + cx + '" cy="' + (cy - r) + '" r="8.5" fill="' + (on ? c1 : '#15132a') + '" stroke="' + (on ? '#fff' : 'rgba(255,255,255,.25)') + '" stroke-width="1.2"/>' +
      '<text x="' + cx + '" y="' + (cy - r + 3.6) + '" text-anchor="middle" fill="' + (on ? '#0a0716' : '#8b8db0') + '">' + nf(i + 1) + '</text></g>';
    if (!opts.mini) s += '<circle class="ff-hit" data-layer="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="transparent" stroke-width="19"/>';
  });
  // core
  s += '<circle cx="160" cy="160" r="36" fill="#0b0a18" stroke="' + (n === 6 ? '#fde047' : n ? 'rgba(255,255,255,.25)' : 'rgba(244,63,94,.5)') + '" stroke-width="2"/>';
  if (!opts.mini) {
    s += '<text class="ff-core num" x="160" y="166" text-anchor="middle" fill="' + (n ? '#fff' : '#fb7185') + '">' + nf(n) + '<tspan class="ff-core-s" fill="#8b8db0">/' + nf(6) + '</tspan></text>';
    s += '<text class="ff-core-l" x="160" y="182" text-anchor="middle" fill="#8b8db0">' + esc(t('gStrength').toUpperCase()) + '</text>';
  } else {
    s += '<text class="ff-core mini num" x="160" y="172" text-anchor="middle" fill="' + (n ? '#fff' : '#fb7185') + '">' + nf(n) + '/' + nf(6) + '</text>';
  }
  s += '</svg>';
  return s;
}
function aimlessBanner(compact = false) {
  const amt = S().goals.aimlessPenaltyXp;
  if (amt <= 0) {
    return '<section class="card aimless-soft" data-aimless>' +
      '<div><b>' + esc(t('aimlessSoftTitle')) + '</b><p>' + esc(t('aimlessSoftBody')) + '</p></div>' +
      '<button class="btn-ghost sm" data-act="go-goals">' + esc(t('setGoals')) + '</button></section>';
  }
  return '<section class="aimless ' + (compact ? 'compact' : '') + '" data-aimless>' +
    '<div class="aimless-ic">' + icon('warn') + '</div>' +
    '<div class="aimless-main"><div class="aimless-t"><span>' + esc(t('aimlessTitle')) + '</span>' + (amt > 0 ? '<b class="num">' + xpDay(amt) + '</b>' : '') + '</div>' +
    '<div class="aimless-s">' + esc(amt > 0 ? t('aimlessSub', { x: xpDay(amt) }) : t('gSub')) + '</div></div>' +
    '<button class="aimless-btn" data-act="go-goals">' + esc(t('setGoals')) + '</button></section>';
}
function bossDaysLeft() {
  const d = S().goals.boss.date; if (!d) return null;
  return E.daysBetween(E.todayKey(), d);
}
function bossDueText() {
  const n = bossDaysLeft(); if (n === null) return '';
  if (n > 0) return t('daysLeft', { n: nf(n) });
  if (n === 0) return t('dueToday');
  return t('overdue', { n: nf(-n) });
}
// Home HUD pinned card
function pinnedMission() {
  const g = S().goals, n = E.forcefieldCount();
  const act = E.activeChallenges();
  if (n === 0 && !act.length) return aimlessBanner();
  if (n === 0) return homeChallenges();
  const m = (g.mission.text || '').trim(), b = (g.boss.name || '').trim();
  const levers = g.levers.length, done = E.leversDoneToday();
  const due = bossDueText();
  let h = '<section class="card pinned" data-pinned><div class="pin-top"><button class="pin-ff" data-act="go-goals" aria-label="forcefield">' + forcefieldSVG(92, { mini: true }) + '</button>' +
    '<div class="pin-main"><div class="pin-k">' + icon('target') + ' ' + esc(t('pinnedTitle')) + '<span class="pin-str num">' + nf(n) + '/' + nf(6) + '</span></div>';
  h += '<button class="pin-mission" data-act="go-goals" data-focus="mission"><small>' + esc(t('R_mission')) + '</small><b class="' + (m ? '' : 'empty') + '">' + esc(m || t('noMission')) + '</b></button>';
  h += '</div></div>';
  h += '<button class="pin-boss" data-act="go-goals" data-focus="boss"><span class="pin-boss-ic">👹</span><span class="pin-boss-m"><small>' + esc(t('R_boss')) + '</small><b class="' + (b ? '' : 'empty') + '">' + esc(b || t('noBoss')) + '</b></span>' +
    (b && due ? '<em class="num ' + (E.daysBetween(E.todayKey(), g.boss.date) < 0 ? 'neg' : '') + '">' + esc(due) + '</em>' : '') + '</button>';
  h += '<div class="pin-rings">' + E.LAYERS.map((id, i) => '<button class="pin-dot ' + (E.layerFilled(id) ? 'on' : '') + '" style="' + lstyle(id) + '" data-act="go-goals" data-focus="' + id + '" title="' + esc(t('L_' + id)) + '"><i>' + nf(i + 1) + '</i><span>' + esc(t('L_' + id)) + '</span></button>').join('') + '</div>';
  if (levers) {
    h += '<div class="pin-levers"><div class="pin-lv-h"><span>🕹️ ' + esc(t('L_levers')) + '</span><b class="num">' + esc(t('leverDoneToday', { a: nf(done), b: nf(levers) })) + '</b></div>' +
      g.levers.map(l => { const ok = !!E.leverEvent(l.id); return '<button class="lv-chip ' + (ok ? 'done' : '') + '" data-act="toggle-lever" data-id="' + l.id + '"><i>' + (ok ? icon('check') : '') + '</i><span>' + esc(l.label) + '</span><em class="num">' + xpt(l.xp) + '</em></button>'; }).join('') + '</div>';
  }
  return h + '</section>' + homeChallenges();
}

function layerHead(id, i) {
  const on = E.layerFilled(id);
  return '<div class="ly-h"><span class="ly-n num ' + (on ? 'on' : '') + '">' + nf(i + 1) + '</span><div class="ly-t"><h2>' + esc(t('L_' + id)) + '</h2><small>' + esc(t('R_' + id)) + '</small></div>' +
    '<span class="ly-emo">' + LAYER_EMOJI[id] + '</span></div><p class="ly-q">“' + esc(t('Q_' + id)) + '”</p>';
}
function layerActions(id) {
  const on = E.layerFilled(id);
  if (id === 'levers' || id === 'rules') return '';
  return '<div class="ly-acts"><button class="btn-ghost sm" data-act="edit-layer" data-id="' + id + '">' + icon(on ? 'edit' : 'plus') + ' ' + esc(on ? t('edit') : t('setIt')) + '</button>' +
    (on ? '<button class="btn-ghost sm danger" data-act="clear-layer" data-id="' + id + '">' + esc(t('clear')) + '</button>' : '') + '</div>';
}
// Desktop Goals: stack [Forcefield + Vision..Boss] and [Challenges + Levers + Constraints] as two independent columns.
function regroupGoals() {
  const lay = document.querySelector('.g-layout'); if (!lay) return;
  const left = document.createElement('div'), right = document.createElement('div');
  left.className = 'g-left'; right.className = 'g-right';
  const pick = sel => [...lay.querySelectorAll(sel)];
  ['.gl-ff', '.gl-warn', '.gl-vision', '.gl-anti', '.gl-mission', '.gl-boss'].forEach(q => pick(q).forEach(n => left.appendChild(n)));
  ['.gl-ch', '.gl-levers', '.gl-rules', '.gl-pen'].forEach(q => pick(q).forEach(n => right.appendChild(n)));
  lay.replaceChildren(left, right);
}
function renderGoals() {
  const g = S().goals, st = E.stats(), n = E.forcefieldCount();
  let h = '<header class="page-h"><h1>' + esc(t('tabGoals')) + '</h1>' + miniLevel(st) + '</header>';
  h += '<div class="g-layout"><div class="g-left"><div class="gl gl-ff"><section class="ff-hero ' + (n ? 'on' : 'off') + '"><div class="ff-wrap">' + forcefieldSVG(Math.min(330, 360)) + '</div>' +
    '<div class="ff-legend">' + E.LAYERS.map((id, i) => '<button class="ff-lg ' + (E.layerFilled(id) ? 'on' : '') + ' ' + (focusLayer === id ? 'sel' : '') + '" style="' + lstyle(id) + '" data-act="focus-layer" data-id="' + id + '"><i class="num">' + nf(i + 1) + '</i><span>' + esc(t('L_' + id)) + '</span></button>').join('') + '</div>' +
    '<p class="ff-hint">' + esc(t('gTapHint')) + '</p></section></div>';
  if (!E.hasAnyGoal()) h += '<div class="gl gl-warn">' + aimlessBanner(true) + '</div>';
  h += '</div><div class="g-right"><div class="gl gl-ch">' + challengesSection() + '</div>';
  E.LAYERS.forEach((id, i) => {
    const on = E.layerFilled(id);
    if (id === 'levers') h += '</div><div class="g-right">';
    h += '<div class="gl gl-' + id + '"><section class="card layer ' + (on ? 'on' : 'off') + ' ' + (focusLayer === id ? 'focus' : '') + '" id="layer-' + id + '" style="' + lstyle(id) + '" data-layer-card="' + id + '">' + layerHead(id, i);
    if (id === 'vision' || id === 'anti' || id === 'mission') {
      const o = g[id];
      h += on ? '<div class="ly-text" dir="auto">' + esc(o.text) + '</div>' + ((o.notes || '').trim() ? '<div class="ly-notes" dir="auto">' + esc(o.notes).replace(/\n/g, '<br>') + '</div>' : '')
        : '<div class="ly-empty">' + esc(t('E_' + id)) + '</div>';
      h += layerActions(id);
    } else if (id === 'boss') {
      const b = g.boss;
      if (on) {
        const due = bossDueText();
        h += '<div class="boss-card"><div class="boss-name" dir="auto">' + esc(b.name) + '</div><div class="boss-meta">' +
          (b.date ? '<span class="num ' + (bossDaysLeft() < 0 ? 'neg' : '') + '">📅 ' + esc(dateFmt(E.keyToDate(b.date), { month: 'short', day: 'numeric', year: 'numeric' })) + ' · ' + esc(due) + '</span>' : '') +
          '<span class="num pos">🏆 ' + xpt(b.reward ?? 250) + '</span></div>' +
          ((b.notes || '').trim() ? '<div class="ly-notes" dir="auto">' + esc(b.notes).replace(/\n/g, '<br>') + '</div>' : '') + '</div>' +
          '<button class="btn-primary boss-btn" data-act="defeat-boss">' + icon('swords') + ' ' + esc(t('defeatBoss')) + '</button>';
      } else h += '<div class="ly-empty">' + esc(t('E_boss')) + '</div>';
      h += layerActions('boss');
      if (g.victories.length) {
        h += '<div class="vict"><div class="vict-h">🏆 ' + esc(t('bossesDefeated')) + ': <b class="num">' + nf(g.victories.length) + '</b></div>' +
          g.victories.slice(-5).reverse().map(v => '<div class="vict-row"><span dir="auto">' + esc(v.name) + '</span><small class="num">' + esc(dateFmt(new Date(v.t), { month: 'short', day: 'numeric' })) + '</small><b class="num pos">' + xpt(v.xp) + '</b></div>').join('') + '</div>';
      }
    } else if (id === 'levers') {
      if (!g.levers.length) h += '<div class="ly-empty">' + esc(t('E_levers')) + '</div>';
      else {
        h += '<div class="muted small lv-count num">' + esc(t('leverDoneToday', { a: nf(E.leversDoneToday()), b: nf(g.levers.length) })) + '</div>';
        h += g.levers.map(l => { const ok = !!E.leverEvent(l.id);
          return '<div class="lv-row ' + (ok ? 'done' : '') + '"><button class="lv-check" data-act="toggle-lever" data-id="' + l.id + '" aria-label="toggle">' + (ok ? icon('check') : '') + '</button>' +
            '<button class="lv-label" data-act="toggle-lever" data-id="' + l.id + '" dir="auto">' + esc(l.label) + '</button><b class="num pos">' + xpt(l.xp) + '</b>' +
            '<button class="r-del" data-act="edit-lever" data-id="' + l.id + '">' + icon('edit') + '</button><button class="r-del" data-act="del-lever" data-id="' + l.id + '">' + icon('trash') + '</button></div>'; }).join('');
      }
      h += '<div class="ly-acts"><button class="btn-ghost sm" data-act="edit-lever">' + icon('plus') + ' ' + esc(t('addLever')) + '</button></div>';
    } else if (id === 'rules') {
      if (!g.rules.length) h += '<div class="ly-empty">' + esc(t('E_rules')) + '</div>';
      else h += '<ol class="rules">' + g.rules.map((r, j) => '<li><i class="num">' + nf(j + 1) + '</i><span dir="auto">' + esc(r.text) + '</span>' +
        '<button class="r-del" data-act="edit-rule" data-id="' + r.id + '">' + icon('edit') + '</button><button class="r-del" data-act="del-rule" data-id="' + r.id + '">' + icon('trash') + '</button></li>').join('') + '</ol>';
      h += '<div class="ly-acts"><button class="btn-ghost sm" data-act="edit-rule">' + icon('plus') + ' ' + esc(t('addRule')) + '</button></div>';
    }
    h += '</section></div>';
  });
  h += '<div class="gl gl-pen"><section class="card set"><div class="card-h"><h2>' + icon('warn') + ' ' + esc(t('aimlessSettings')) + '</h2></div>' +
    '<div class="pen-row"><button class="qbtn" data-act="pen-step" data-d="-5">−</button><div class="pen-val num">' + (g.aimlessPenaltyXp > 0 ? ltr('−' + nf(g.aimlessPenaltyXp)) : nf(0)) + ' <small>XP' + esc(t('perDay')) + '</small></div><button class="qbtn" data-act="pen-step" data-d="5">+</button></div>' +
    '<p class="hint">' + esc(t('aimlessHint')) + '</p></section></div></div></div>';
  return h;
}
function focusLayerCard(id) {
  focusLayer = id; render();
  const el = document.getElementById('layer-' + id);
  if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  setTimeout(() => { focusLayer = null; document.querySelectorAll('.focus,.sel').forEach(x => x.classList.remove('focus', 'sel')); }, 2200);
}
function openLayerSheet(id) {
  const g = S().goals;
  let body = '<h2 class="sh-title" style="' + lstyle(id) + '"><span class="ly-emo">' + LAYER_EMOJI[id] + '</span> ' + esc(t('L_' + id)) + ' <small>· ' + esc(t('R_' + id)) + '</small></h2><p class="ly-q">“' + esc(t('Q_' + id)) + '”</p>';
  if (id === 'boss') {
    const b = g.boss;
    body += '<label class="fld"><span>' + esc(t('bossName')) + '</span><input id="g-name" maxlength="120" value="' + esc(b.name) + '"></label>' +
      '<div class="fld-row"><label class="fld"><span>' + esc(t('targetDate')) + '</span><input id="g-date" type="date" value="' + esc(b.date || '') + '"></label>' +
      '<label class="fld"><span>' + esc(t('rewardOnDefeat')) + '</span><input id="g-reward" type="number" inputmode="numeric" min="0" max="10000" value="' + (b.reward ?? 250) + '"></label></div>' +
      '<label class="fld"><span>' + esc(t('notesOpt')) + '</span><textarea id="g-notes" rows="3" maxlength="1000">' + esc(b.notes || '') + '</textarea></label>';
  } else {
    const o = g[id];
    body += '<label class="fld"><span>' + esc(t('statement')) + '</span><textarea id="g-text" rows="4" maxlength="600" placeholder="' + esc(t('E_' + id)) + '">' + esc(o.text) + '</textarea></label>' +
      '<label class="fld"><span>' + esc(t('notesOpt')) + '</span><textarea id="g-notes" rows="3" maxlength="1500">' + esc(o.notes || '') + '</textarea></label>';
  }
  body += '<button class="btn-primary" data-act="save-layer" data-id="' + id + '">' + esc(t('save')) + '</button>';
  openSheet(body, 'goal-sheet');
  setTimeout(() => document.querySelector('.goal-sheet textarea, .goal-sheet input')?.focus(), 350);
}
function openLeverSheet(id) {
  const l = id ? S().goals.levers.find(x => x.id === id) : null;
  const xp = l ? l.xp : 25;
  openSheet('<h2 class="sh-title">🕹️ ' + esc(l ? t('edit') + ' · ' + t('leverLabel') : t('addLever')) + '</h2>' +
    '<label class="fld"><span>' + esc(t('leverLabel')) + '</span><input id="lv-label" maxlength="80" value="' + esc(l ? l.label : '') + '"></label>' +
    '<label class="fld"><span>' + esc(t('reward')) + '</span><input id="lv-xp" type="number" inputmode="numeric" min="0" max="1000" value="' + xp + '"></label>' +
    '<div class="qchips">' + [10, 15, 25, 40, 50, 75, 100].map(c => '<button class="qchip ' + (c === xp ? 'on' : '') + '" data-act="lv-xp" data-v="' + c + '">' + xpt(c) + '</button>').join('') + '</div>' +
    '<button class="btn-primary" data-act="save-lever" data-id="' + (id || '') + '">' + esc(t('save')) + '</button>', 'goal-sheet');
}
function openRuleSheet(id) {
  const r = id ? S().goals.rules.find(x => x.id === id) : null;
  openSheet('<h2 class="sh-title">📏 ' + esc(r ? t('edit') + ' · ' + t('L_rules') : t('addRule')) + '</h2>' +
    '<label class="fld"><span>' + esc(t('ruleText')) + '</span><textarea id="rl-text" rows="3" maxlength="300">' + esc(r ? r.text : '') + '</textarea></label>' +
    '<button class="btn-primary" data-act="save-rule" data-id="' + (id || '') + '">' + esc(t('save')) + '</button>', 'goal-sheet');
}
// shared XP feedback for goal actions; returns true if a level changed
async function goalFeedback(e, btn, before) {
  const after = E.snapshot();
  E.trackLevelFlags(before, after);
  const ach = E.checkAchievements();
  E.save(); render();
  if (e && btn) {
    const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (e.x >= 0) { sfx.log(); haptic(25); floatText(cx, cy, xpt(e.x), 'pos'); burst(cx, cy); }
  }
  if (e) xpToast(e, before, after);
  if (after.level !== before.level) { await new Promise(res => setTimeout(res, 650)); await levelOverlay(before, after); }
  ach.forEach((a, i) => setTimeout(() => { sfx.coin(); toast('<span class="t-ic">' + a.icon + '</span><div><b>' + esc(t('achUnlocked')) + '</b><span>' + esc(a[getLang()][0]) + '</span></div>', 'ach', 4200); }, 400 + i * 600));
}
function bossVictoryOverlay(name, xp) {
  sfx.up(); haptic([40, 60, 40, 60, 160]); setTimeout(() => confetti(['#fb923c', '#facc15', '#f472b6', '#fff']), 200);
  return overlay('<div class="ov-bg"></div><div class="ov-rays"></div><div class="ov-box" style="--t1:#fb923c;--t2:#facc15">' +
    '<div class="ov-kick">' + esc(t('bossDefeated')) + '</div><div class="boss-skull">👹</div>' +
    '<div class="ov-rank" dir="auto">' + esc(name) + '</div>' +
    '<div class="ov-lv num"><span class="new">' + xpt(xp) + '</span></div>' +
    '<div class="ov-msg">🏆 ' + esc(t('bossesDefeated')) + ': ' + nf(S().goals.victories.length) + '</div>' +
    '<button class="btn-primary" data-close>' + esc(t('continue')) + '</button></div>', 'up boss-ov');
}
function penaltyNotice(p) {
  if (!p) return;
  setTimeout(() => toast('<span class="t-ic">🧭</span><div><b>' + esc(t('penaltyApplied')) + '</b><span>' + esc(t('penaltyDays', { n: nf(p.days) })) + '</span></div><b class="num neg">' + xpt(-p.xp) + '</b>', 'down', 6000), 800);
}
// returns true if handled
async function handleGoalAction(a, el) {
  const g = S().goals;
  switch (a) {
    case 'go-goals': {
      const f = el.dataset.focus; go('goals');
      if (f) setTimeout(() => focusLayerCard(f), 60);
      return true; }
    case 'focus-layer': focusLayerCard(el.dataset.id); return true;
    case 'edit-layer': openLayerSheet(el.dataset.id); return true;
    case 'save-layer': {
      const id = el.dataset.id, beforeN = E.forcefieldCount();
      if (id === 'boss') {
        g.boss.name = document.getElementById('g-name').value.trim();
        g.boss.date = document.getElementById('g-date').value || '';
        g.boss.reward = Math.max(0, Math.min(10000, Math.round(+document.getElementById('g-reward').value || 0)));
        g.boss.notes = document.getElementById('g-notes').value.trim();
      } else {
        g[id].text = document.getElementById('g-text').value.trim();
        g[id].notes = document.getElementById('g-notes').value.trim();
      }
      E.migrateGoals(); E.save(); closeSheet(); render();
      sfx.coin(); haptic(20);
      if (E.forcefieldCount() > beforeN) toast('<span class="t-ic">🛡️</span><div><b>' + esc(t('layerOn')) + '</b><span>' + esc(t('L_' + id)) + ' · ' + nf(E.forcefieldCount()) + '/' + nf(6) + '</span></div>', 'up');
      return true; }
    case 'clear-layer': {
      const id = el.dataset.id; if (!confirm(t('clearConfirm'))) return true;
      if (id === 'boss') g.boss = { name: '', date: '', reward: g.boss.reward ?? 250, notes: '' }; else g[id] = { text: '', notes: '' };
      E.migrateGoals(); E.save(); render(); return true; }
    case 'defeat-boss': {
      if (!(g.boss.name || '').trim() || !confirm(t('defeatConfirm'))) return true;
      const name = g.boss.name, before = E.snapshot();
      const e = E.defeatBoss(); E.save();
      await bossVictoryOverlay(name, e.x);
      await goalFeedback(e, null, before);
      return true; }
    case 'toggle-lever': {
      const before = E.snapshot();
      const res = E.toggleLever(el.dataset.id); if (!res) return true;
      if (res.undone) { E.save(); render(); toast('<span class="t-ic">↩️</span><div><b>' + esc(t('undone')) + '</b><span dir="auto">' + esc(res.e.n) + '</span></div>', ''); return true; }
      E.reconcile(E.todayKey());
      await goalFeedback(res.e, el, before); return true; }
    case 'edit-lever': openLeverSheet(el.dataset.id); return true;
    case 'lv-xp': { const inp = document.getElementById('lv-xp'); if (inp) inp.value = el.dataset.v; document.querySelectorAll('.goal-sheet .qchip').forEach(c => c.classList.toggle('on', c === el)); return true; }
    case 'save-lever': {
      const label = document.getElementById('lv-label').value.trim(); if (!label) return document.getElementById('lv-label').focus(), true;
      const xp = Math.max(0, Math.min(1000, Math.round(+document.getElementById('lv-xp').value || 0)));
      const id = el.dataset.id;
      if (id) { const l = g.levers.find(x => x.id === id); if (l) { l.label = label; l.xp = xp; } } else E.addLever(label, xp);
      E.migrateGoals(); E.save(); closeSheet(); render(); sfx.coin(); return true; }
    case 'del-lever': if (!confirm(t('deleteConfirm'))) return true; E.deleteLever(el.dataset.id); E.save(); render(); return true;
    case 'edit-rule': openRuleSheet(el.dataset.id); return true;
    case 'save-rule': {
      const text = document.getElementById('rl-text').value.trim(); if (!text) return document.getElementById('rl-text').focus(), true;
      const id = el.dataset.id;
      if (id) { const r = g.rules.find(x => x.id === id); if (r) r.text = text; } else E.addRule(text);
      E.migrateGoals(); E.save(); closeSheet(); render(); sfx.coin(); return true; }
    case 'del-rule': if (!confirm(t('deleteConfirm'))) return true; E.deleteRule(el.dataset.id); E.save(); render(); return true;
    case 'pen-step': g.aimlessPenaltyXp = Math.max(0, Math.min(500, (g.aimlessPenaltyXp || 0) + +el.dataset.d)); E.save(); render(); return true;
  }
  return false;
}


// ---------------- Challenges / Mini-Goals ----------------
const openProto = new Set();
let chDraft = null;
const chDayEdit = {}; // challengeId -> selected day key while day-edit mode is on
const chList = () => E.S.challenges || [];
function chEditDay(c) {
  const k = chDayEdit[c.id];
  return k && E.chDayOpen(c, k) ? k : null;
}
function startChDayEdit(c) {
  const last = E.chLastEditableDay(c);
  if (!last) return false;
  const y = E.addDays(E.todayKey(), -1);
  chDayEdit[c.id] = E.chDayOpen(c, y) ? y : last;
  return true;
}
function chDayLabel(c) {
  const cs = E.chStats(c);
  if (cs.upcoming) return cs.idx === 0 ? t('startsToday') : t('startsIn', { n: nf(1 - cs.idx) });
  if (cs.finished && c.status === 'active') return t('chEnded') + ' · ' + t('dayN', { x: nf(c.days), n: nf(c.days) });
  return t('dayN', { x: nf(cs.dayNum), n: nf(c.days) });
}
function revealChallengeDays() {
  document.querySelectorAll('.ch-grid.long').forEach(grid => {
    const mark = grid.querySelector('.ch-day.sel') || grid.querySelector('.ch-day.today');
    if (!mark) return;
    const gridBox = grid.getBoundingClientRect();
    const markBox = mark.getBoundingClientRect();
    grid.scrollTop += (markBox.top - gridBox.top) - (grid.clientHeight - markBox.height) / 2;
  });
}
function chGrid(c, editDay) {
  const today = E.todayKey();
  let h = '<div class="ch-grid' + (editDay ? ' editing' : '') + (c.days > 35 ? ' long' : '') + '" data-grid="' + c.id + '">';
  for (let i = 0; i < c.days; i++) {
    const k = E.addDays(c.start, i);
    const s = E.chDayScore(c, k);
    let cls = 'future';
    const endDay = c.status === 'done' && c.completedDay && c.completedDay < k;
    if (k < c.start) cls = 'future';
    else if (endDay) cls = 'future';
    else if (k > today) cls = 'future';
    else if (!s.total) cls = 'none';
    else if (s.done >= s.total) cls = 'full';
    else if (s.done > 0) cls = 'part';
    else cls = k === today ? 'none today-zero' : 'miss';
    if (k === today && c.status === 'active') cls += ' today';
    const pick = !!editDay && E.chDayOpen(c, k);
    if (pick) cls += ' pickable';
    if (editDay && k === editDay) cls += ' sel';
    const title = esc(t('dayN', { x: nf(i + 1), n: nf(c.days) })) + ' · ' + nf(s.done) + '/' + nf(s.total);
    if (pick) h += '<button type="button" class="ch-day ' + cls + '" data-act="ch-pick-day" data-id="' + c.id + '" data-day="' + k + '" title="' + title + '" aria-label="' + title + '"><span class="num">' + nf(i + 1) + '</span></button>';
    else h += '<div class="ch-day ' + cls + '" title="' + title + '"><span class="num">' + nf(i + 1) + '</span></div>';
  }
  return h + '</div>';
}
function chChecklist(c, compact = false, day) {
  const k = day || E.todayKey();
  const locked = day ? !E.chDayOpen(c, k) : k < c.start;
  if (!c.items.length) return '<div class="ly-empty">' + esc(t('chNothingToday')) + '</div>';
  return '<div class="ch-list ' + (compact ? 'compact' : '') + '">' + c.items.map(it => {
    const ok = !!E.chItemEvent(it.id, k, c.id);
    return '<div class="lv-row ch-item ' + (ok ? 'done' : '') + ' ' + (locked ? 'locked' : '') + '"><button class="lv-check" data-act="ch-toggle" data-id="' + c.id + '" data-item="' + it.id + '" data-day="' + k + '" aria-label="toggle" ' + (locked ? 'disabled' : '') + '>' + (ok ? icon('check') : '') + '</button>' +
      '<button class="lv-label" data-act="ch-toggle" data-id="' + c.id + '" data-item="' + it.id + '" data-day="' + k + '" dir="auto" ' + (locked ? 'disabled' : '') + '>' + esc(it.label) + '</button>' +
      (it.xp ? '<b class="num pos">' + xpt(it.xp) + '</b>' : '') + '</div>';
  }).join('') + '</div>';
}
function chEditBar(c, editDay) {
  if (!editDay) return '';
  const idx = E.chDayIndex(c, editDay);
  const score = E.chDayScore(c, editDay);
  return '<div class="ch-editbar"><div><b>' + esc(t('chEditingDay', { x: nf(idx), n: nf(c.days) })) + '</b>' +
    '<span class="num">' + esc(t('chDayScore', { a: nf(score.done), b: nf(score.total) })) + ' · ' + esc(dayLabel(editDay)) + '</span></div>' +
    '<p>' + esc(t('chEditDaysHint')) + '</p></div>';
}
function challengeCard(c) {
  const cs = E.chStats(c), done = c.status === 'done';
  const pct = Math.round(cs.rate * 100);
  const editDay = chEditDay(c);
  const canEditDays = !!E.chLastEditableDay(c) && E.todayKey() >= c.start;
  let h = '<section class="card ch ' + (done ? 'done' : '') + (editDay ? ' editing' : '') + '" data-ch="' + c.id + '" id="ch-' + c.id + '">';
  h += '<div class="ch-head"><div class="ch-badge">' + (done ? '🏆' : '🗓️') + '<small class="num">' + esc(t('daysUnit', { n: nf(c.days) })) + '</small></div>' +
    '<div class="ch-title">' + chTitleHtml(c.title, 'h3') + (c.desc ? '<p dir="auto">' + esc(c.desc) + '</p>' : '') + '</div>' +
    '<button class="r-del" data-act="ch-edit" data-id="' + c.id + '" aria-label="edit">' + icon('edit') + '</button></div>';
  if (c.motto) h += '<blockquote class="ch-motto" dir="auto"><span>“</span>' + esc(c.motto) + '<span>”</span></blockquote>';
  h += '<div class="ch-stats"><div class="ch-dayn num">' + esc(done ? t('chCompletedOn', { d: dateFmt(new Date(c.completedAt || Date.now()), { month: 'short', day: 'numeric' }) }) : chDayLabel(c)) + '</div>' +
    (!done && !cs.upcoming ? '<div class="ch-today num">' + esc(t('todayScore', { a: nf(cs.today.done), b: nf(cs.today.total) })) + '</div>' : '') +
    '<div class="ch-rate num">' + esc(t('chRate', { p: nf(pct) })) + '</div></div>';
  h += '<div class="ch-prog"><i style="width:' + Math.max(2, Math.min(100, (done ? 1 : cs.dayNum / c.days) * 100)) + '%"></i></div>';
  h += chEditBar(c, editDay);
  h += chGrid(c, editDay);
  if (editDay) h += chChecklist(c, false, editDay);
  else if (!done) {
    h += chChecklist(c);
    if (cs.upcoming) h += '<p class="hint">' + esc(t('chUpcomingNote', { d: dateFmt(E.keyToDate(c.start), { month: 'short', day: 'numeric' }) })) + '</p>';
  }
  if (c.protocol) {
    const open = openProto.has(c.id);
    h += '<button class="ch-proto-btn ' + (open ? 'open' : '') + '" data-act="ch-proto" data-id="' + c.id + '"><span>📜 ' + esc(t('chProtocolTitle')) + '</span>' + icon('chevron') + '</button>' +
      (open ? '<div class="ch-proto" dir="auto">' + esc(c.protocol).replace(/\n/g, '<br>') + '</div>' : '');
  }
  h += '<div class="ch-foot"><span class="muted small">💡 ' + esc(t('chSlipNote')) + '</span></div>';
  const editBtn = canEditDays
    ? '<button class="btn-ghost sm ch-edit-days' + (editDay ? ' on' : '') + '" data-act="ch-edit-days" data-id="' + c.id + '">' + icon('edit') + ' ' + esc(editDay ? t('chEditDaysDone') : t('chEditDays')) + '</button>'
    : '';
  h += '<div class="ly-acts">' + (done
    ? editBtn + '<button class="btn-ghost sm" data-act="ch-reopen" data-id="' + c.id + '">' + esc(t('chReopen')) + '</button><button class="btn-ghost sm danger" data-act="ch-delete" data-id="' + c.id + '">' + icon('trash') + ' ' + esc(t('del')) + '</button>'
    : '<button class="btn-ghost sm danger" data-act="ch-delete" data-id="' + c.id + '">' + icon('trash') + '</button>' + editBtn + '<button class="btn-primary sm ch-complete ' + (cs.finished ? 'ready' : '') + '" data-act="ch-complete" data-id="' + c.id + '">🏁 ' + esc(t('chComplete')) + ' · ' + xpt(c.bonus) + '</button>') + '</div>';
  return h + '</section>';
}
function challengesSection() {
  const act = E.activeChallenges(), comp = E.completedChallenges();
  let h = '<div class="ch-sec" id="challenges"><div class="ch-sec-h"><div><h2>🗓️ ' + esc(t('chTitle')) + (act.length ? ' <em class="num">' + esc(t('chActiveN', { n: nf(act.length) })) + '</em>' : '') + '</h2><p>' + esc(t('chSub')) + '</p></div>' +
    '<button class="btn-primary sm ch-new" data-act="ch-new">' + icon('plus') + ' ' + esc(t('chNew')) + '</button></div>';
  if (!act.length) h += '<section class="card ch-empty"><div class="ch-empty-ic">🗓️</div><p>' + esc(t('chEmpty')) + '</p><button class="btn-ghost sm" data-act="ch-new">' + icon('plus') + ' ' + esc(t('chNew')) + '</button></section>';
  else h += act.map(challengeCard).join('');
  if (comp.length) {
    const open = openProto.has('__completed');
    h += '<button class="ch-proto-btn done-list ' + (open ? 'open' : '') + '" data-act="ch-proto" data-id="__completed"><span>🏆 ' + esc(t('chCompletedList')) + ' <b class="num">' + nf(comp.length) + '</b></span>' + icon('chevron') + '</button>';
    if (open) h += comp.slice().reverse().map(challengeCard).join('');
  }
  return h + '</div>';
}
// Home HUD: active challenges with tickable checklist
function homeChallenges() {
  const act = E.activeChallenges();
  if (!act.length) return '';
  return act.map(c => {
    const cs = E.chStats(c);
    return '<section class="card pinned ch-home" data-ch-home="' + c.id + '"><div class="chh-top"><span class="chh-ic">🗓️</span><button class="chh-title" data-act="ch-goto" data-id="' + c.id + '"><small>' + esc(t('chHistoryItem')) + '</small>' + chTitleHtml(c.title, 'b') + '</button>' +
      '<span class="chh-day num">' + esc(chDayLabel(c)) + '</span></div>' +
      '<div class="ch-stats"><div class="ch-today num">' + esc(t('todayScore', { a: nf(cs.today.done), b: nf(cs.today.total) })) + '</div><div class="ch-rate num">' + esc(t('chRate', { p: nf(Math.round(cs.rate * 100)) })) + '</div></div>' +
      chGrid(c) + chChecklist(c, true) +
      (E.chLastEditableDay(c) && E.addDays(E.todayKey(), -1) >= c.start ? '<button class="btn-ghost sm ch-home-edit" data-act="ch-edit-days-go" data-id="' + c.id + '">' + icon('edit') + ' ' + esc(t('chEditDaysHome')) + '</button>' : '') +
      '</section>';
  }).join('');
}
function draftItemsHtml() {
  return chDraft.items.map((it, i) => '<div class="ch-d-item"><span dir="auto">' + esc(it.label) + '</span><b class="num pos">' + xpt(it.xp) + '</b>' +
    '<button class="r-del" data-act="ch-item-del" data-i="' + i + '">' + icon('x') + '</button></div>').join('') || '<p class="muted small">' + esc(t('chNothingToday')) + '</p>';
}
function openChallengeSheet(id) {
  const c = id ? E.getChallenge(id) : null;
  chDraft = c ? { id, items: c.items.map(i => ({ ...i })) } : { id: '', items: [] };
  const v = (x, d = '') => esc(c ? (x ?? d) : d);
  openSheet('<h2 class="sh-title">🗓️ ' + esc(c ? t('chEdit') : t('chNew')) + '</h2>' +
    '<label class="fld"><span>' + esc(t('chName')) + '</span><input id="ch-title" maxlength="80" value="' + v(c && c.title) + '" placeholder="' + esc(t('chNamePh')) + '"></label>' +
    '<label class="fld"><span>' + esc(t('chDesc')) + '</span><textarea id="ch-desc" rows="2" maxlength="400">' + v(c && c.desc) + '</textarea></label>' +
    '<label class="fld"><span>' + esc(t('chMotto')) + '</span><input id="ch-motto" maxlength="200" value="' + v(c && c.motto) + '" placeholder="' + esc(t('chMottoPh')) + '"></label>' +
    '<div class="fld-row"><label class="fld"><span>' + esc(t('chDays')) + '</span><input id="ch-days" type="number" inputmode="numeric" min="1" max="365" value="' + (c ? c.days : 14) + '"></label>' +
    '<label class="fld"><span>' + esc(t('chStart')) + '</span><input id="ch-start" type="date" value="' + (c ? c.start : E.todayKey()) + '"></label></div>' +
    '<div class="qchips ch-daychips">' + [7, 14, 21, 30].map(d => '<button class="qchip ' + ((c ? c.days : 14) === d ? 'on' : '') + '" data-act="ch-days" data-v="' + d + '">' + esc(t('daysUnit', { n: nf(d) })) + '</button>').join('') + '</div>' +
    '<label class="fld"><span>' + esc(t('chBonus')) + '</span><input id="ch-bonus" type="number" inputmode="numeric" min="0" max="10000" value="' + (c ? c.bonus : 300) + '"></label>' +
    '<div class="fld"><span>' + esc(t('chItems')) + '</span><div class="ch-d-list" id="ch-d-list">' + draftItemsHtml() + '</div>' +
    '<div class="ch-add"><input id="ch-item-label" maxlength="100" placeholder="' + esc(t('chItemPh')) + '"><input id="ch-item-xp" type="number" inputmode="numeric" min="0" max="1000" value="10" aria-label="XP"><button class="btn-ghost sm" data-act="ch-item-add">' + icon('plus') + ' ' + esc(t('add')) + '</button></div></div>' +
    '<label class="fld"><span>' + esc(t('chProtocol')) + '</span><textarea id="ch-proto" rows="4" maxlength="3000" placeholder="' + esc(t('chProtocolPh')) + '">' + v(c && c.protocol) + '</textarea></label>' +
    '<button class="btn-primary" data-act="ch-save">' + esc(c ? t('save') : t('chCreate')) + '</button>', 'goal-sheet ch-sheet');
}
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target && ev.target.id === 'ch-item-label') { ev.preventDefault(); draftAddItem(); } });
function draftAddItem() {
  const inp = document.getElementById('ch-item-label'); if (!inp) return;
  const label = inp.value.trim(); if (!label) return inp.focus();
  const xp = Math.max(0, Math.min(1000, Math.round(+document.getElementById('ch-item-xp').value || 0)));
  chDraft.items.push({ label, xp });
  document.getElementById('ch-d-list').innerHTML = draftItemsHtml();
  inp.value = ''; inp.focus();
}
function challengeVictoryOverlay(c, xp) {
  sfx.up(); haptic([40, 60, 40, 60, 160]); setTimeout(() => confetti(['#34d399', '#facc15', '#22d3ee', '#fff']), 200);
  return overlay('<div class="ov-bg"></div><div class="ov-rays"></div><div class="ov-box" style="--t1:#34d399;--t2:#facc15">' +
    '<div class="ov-kick">' + esc(t('chCompleted')) + '</div><div class="boss-skull">🏆</div>' +
    '<div class="ov-rank">' + chTitleHtml(c.title, 'span') + '</div>' +
    '<div class="ov-lv num"><span class="new">' + xpt(xp) + '</span></div>' +
    '<div class="ov-msg">' + esc(t('chRate', { p: nf(Math.round(E.chStats(c).rate * 100)) })) + ' · ' + esc(t('daysUnit', { n: nf(c.days) })) + '</div>' +
    '<button class="btn-primary" data-close>' + esc(t('continue')) + '</button></div>', 'up ch-ov');
}
async function handleChallengeAction(a, el) {
  switch (a) {
    case 'ch-new': openChallengeSheet(''); return true;
    case 'ch-edit': openChallengeSheet(el.dataset.id); return true;
    case 'ch-days': { const inp = document.getElementById('ch-days'); if (inp) inp.value = el.dataset.v; document.querySelectorAll('.ch-daychips .qchip').forEach(c => c.classList.toggle('on', c === el)); return true; }
    case 'ch-item-add': draftAddItem(); return true;
    case 'ch-item-del': chDraft.items.splice(+el.dataset.i, 1); document.getElementById('ch-d-list').innerHTML = draftItemsHtml(); return true;
    case 'ch-save': {
      const title = document.getElementById('ch-title').value.trim(); if (!title) return document.getElementById('ch-title').focus(), true;
      const pending = document.getElementById('ch-item-label').value.trim();
      if (pending) { chDraft.items.push({ label: pending, xp: Math.max(0, Math.round(+document.getElementById('ch-item-xp').value || 0)) }); }
      const had = E.hasAnyGoal();
      E.saveChallenge({ title, desc: document.getElementById('ch-desc').value.trim(), motto: document.getElementById('ch-motto').value.trim(),
        protocol: document.getElementById('ch-proto').value.trim(), days: +document.getElementById('ch-days').value || 14,
        start: document.getElementById('ch-start').value || E.todayKey(), bonus: +document.getElementById('ch-bonus').value || 0, items: chDraft.items }, chDraft.id || null);
      E.migrateGoals(); E.save(); closeSheet(); render(); sfx.coin(); haptic(20);
      if (!had && E.hasAnyGoal()) toast('<span class="t-ic">🛡️</span><div><b>' + esc(t('chSaved')) + '</b><span dir="auto">' + esc(title) + '</span></div>', 'up');
      return true; }
    case 'ch-edit-days': {
      const c = E.getChallenge(el.dataset.id); if (!c) return true;
      if (chDayEdit[c.id]) delete chDayEdit[c.id];
      else startChDayEdit(c);
      sfx.tap(); render(); return true; }
    case 'ch-edit-days-go': {
      const c = E.getChallenge(el.dataset.id); if (!c) return true;
      startChDayEdit(c); go('goals');
      setTimeout(() => document.getElementById('ch-' + c.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
      return true; }
    case 'ch-pick-day': {
      const c = E.getChallenge(el.dataset.id); if (!c || !chDayEdit[c.id]) return true;
      if (!E.chDayOpen(c, el.dataset.day)) return true;
      chDayEdit[c.id] = el.dataset.day; sfx.tap(); haptic(8); render(); return true; }
    case 'ch-toggle': {
      const before = E.snapshot();
      const day = el.dataset.day || E.todayKey();
      const res = E.toggleChItem(el.dataset.id, el.dataset.item, day); if (!res) return true;
      if (res.undone) { E.reconcile(day); E.save(); render(); toast('<span class="t-ic">↩️</span><div><b>' + esc(t('undone')) + '</b><span dir="auto">' + esc(res.e.n) + '</span></div>', ''); return true; }
      E.reconcile(day);
      if (res.e.x > 0) await goalFeedback(res.e, el, before);
      else { E.save(); render(); sfx.tap(); haptic(15); }
      return true; }
    case 'ch-proto': { const id = el.dataset.id; if (openProto.has(id)) openProto.delete(id); else openProto.add(id); sfx.tap(); render(); return true; }
    case 'ch-complete': {
      const c = E.getChallenge(el.dataset.id); if (!c || !confirm(t('chCompleteConfirm'))) return true;
      const before = E.snapshot();
      const e = E.completeChallenge(c.id); E.save();
      await challengeVictoryOverlay(c, e.x);
      await goalFeedback(e.x > 0 ? e : null, null, before);
      if (!(e.x > 0)) render();
      return true; }
    case 'ch-reopen': E.reopenChallenge(el.dataset.id); E.save(); render(); return true;
    case 'ch-delete': if (!confirm(t('chDeleteConfirm'))) return true; E.deleteChallenge(el.dataset.id); E.migrateGoals(); E.save(); render(); return true;
    case 'ch-goto': { const id = el.dataset.id; go('goals'); setTimeout(() => document.getElementById('ch-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); return true; }
  }
  return false;
}

// ---------------- Boot ----------------
async function boot() {
  E.load();
  if (!S().welcomed) {
    const nav = String(navigator.language || '').toLowerCase();
    if (nav.startsWith('fa')) S().lang = 'fa';
  }
  setFx({ sound: S().sound, haptics: S().haptics });
  Sync.setStatusListener(st => {
    const el = document.getElementById('sync-status');
    if (el) el.textContent = syncStatusText(true);
    const long = document.getElementById('sync-status-long');
    if (long) long.textContent = syncStatusText();
    if (st && st.state === 'ok' && document.getElementById('view')) {
      const ae = document.activeElement;
      if (!ae || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) render();
    }
  });
  Sync.bootSync();
  shell(); applyLang();
  E.reconcile(E.todayKey()); E.save();
  let pen = E.applyAimlessPenalty();
  render();
  if (!S().welcomed) {
    await welcome();
    const n = document.getElementById('wn'); // removed already; name captured below
    void n;
  } else weeklyReport();
  penaltyNotice(pen);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { E.load(); E.reconcile(E.todayKey()); E.save(); const p = E.applyAimlessPenalty(); render(); penaltyNotice(p); Sync.syncNow().then(() => render()); } });
  // catch day rollover (04:00) while the app stays open
  setInterval(() => { const p = E.applyAimlessPenalty(); if (p) { render(); penaltyNotice(p); } else if (tab === 'home' || tab === 'goals') render(); }, 60000);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
// capture welcome name before overlay closes
document.addEventListener('click', ev => {
  if (ev.target.id === 'wstart') { const v = document.getElementById('wn')?.value.trim(); S().name = v || S().name || t('playerFallback'); S().welcomed = true; S().created = Date.now(); E.save(); render(); sfx.up(); }
}, true);
window.__lifeRPG = { E, render, go };
boot();
