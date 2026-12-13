// Redesigned Home View: NEET Countdown + Swipeable Student Hero / Execution Donut + 8 Glossy Tiles + Today's Tasks
import { SUBJECTS } from '../data/syllabus.js';
import { mutateState, totalHoursForDate } from '../core/state.js';
import { daysBetween, esc, showToast, today } from '../core/utils.js';
import { getDailyActionQueue, getExecutionBreakdown } from '../engines/planner.js';

let heroSlide = 0;
let drawerOpen = false;

const STUDENT_SVG = `
<svg class="student-svg" width="100" height="100" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="bgAura" cx="64" cy="54" r="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="#8b5cf6" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#060c1a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lampBeam" x1="16" y1="24" x2="62" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fde047" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="#fbbf24" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="skinBase" x1="48" y1="26" x2="80" y2="70" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffe2c8"/>
      <stop offset="55%" stop-color="#f7be97"/>
      <stop offset="100%" stop-color="#df966d"/>
    </linearGradient>
    <linearGradient id="neckShade" x1="64" y1="60" x2="64" y2="76" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#d4835b"/>
      <stop offset="100%" stop-color="#f3b68e"/>
    </linearGradient>
    <linearGradient id="hairMain" x1="42" y1="12" x2="88" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2e265e"/>
      <stop offset="48%" stop-color="#181338"/>
      <stop offset="100%" stop-color="#0b0820"/>
    </linearGradient>
    <linearGradient id="labCoat" x1="30" y1="70" x2="98" y2="118" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="65%" stop-color="#e8f2ff"/>
      <stop offset="100%" stop-color="#bfd7f7"/>
    </linearGradient>
    <linearGradient id="scrubInner" x1="52" y1="70" x2="76" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0ea5e9"/>
      <stop offset="55%" stop-color="#0f766e"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="stethMetal" x1="46" y1="72" x2="82" y2="98" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2ee8b6"/>
      <stop offset="50%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="ncertCover" x1="22" y1="92" x2="106" y2="116" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10b981"/>
      <stop offset="50%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#6366f1"/>
    </linearGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#bgAura)"/>
  <polygon points="18,26 66,94 8,94" fill="url(#lampBeam)"/>
  <path d="M9 99H25" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M16 99L14 64L21 34" stroke="#cbd5e1" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="14" cy="64" r="2" fill="#38bdf8"/>
  <path d="M15 32L28 25L25 36L13 36Z" fill="#f59e0b"/>
  <ellipse cx="20.5" cy="36.2" rx="4.5" ry="1.6" fill="#fef08a"/>
  <g class="sci-float-1" opacity="0.95">
    <path d="M25 46C30 49 30 54 25 57C20 60 20 65 25 68C30 71 30 75 25 78" stroke="#2ee8b6" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M31 46C26 49 26 54 31 57C36 60 36 65 31 68C26 71 26 75 31 78" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="25" y1="49" x2="31" y2="49" stroke="#e0f2fe" stroke-width="1.1" stroke-linecap="round"/>
    <line x1="25" y1="57" x2="31" y2="57" stroke="#e0f2fe" stroke-width="1.1" stroke-linecap="round"/>
    <line x1="25" y1="68" x2="31" y2="68" stroke="#e0f2fe" stroke-width="1.1" stroke-linecap="round"/>
  </g>
  <g class="sci-float-2" transform="translate(101,34)" opacity="0.95">
    <circle cx="0" cy="0" r="2.2" fill="#ffca3a"/>
    <ellipse cx="0" cy="0" rx="9.5" ry="3.4" transform="rotate(30)" stroke="#38bdf8" stroke-width="1.3"/>
    <ellipse cx="0" cy="0" rx="9.5" ry="3.4" transform="rotate(-30)" stroke="#c084fc" stroke-width="1.3"/>
    <ellipse cx="0" cy="0" rx="9.5" ry="3.4" transform="rotate(90)" stroke="#2ee8b6" stroke-width="1.1" stroke-opacity="0.75"/>
  </g>
  <path d="M40 16L41.2 19.2L44.4 20.4L41.2 21.6L40 24.8L38.8 21.6L35.6 20.4L38.8 19.2Z" fill="#fde047" opacity="0.9"/>
  <path d="M45 43C44 26 51 17 64 17C77 17 84 26 83 43L79 50H49L45 43Z" fill="#100c29"/>
  <rect x="57" y="59" width="14" height="15" rx="5" fill="url(#neckShade)"/>
  <path d="M48.5 34C48.5 24.5 55.2 20.5 64 20.5C72.8 20.5 79.5 24.5 79.5 34V47.5C79.5 56.8 72.5 63.5 64 63.5C55.5 63.5 48.5 56.8 48.5 47.5V34Z" fill="url(#skinBase)"/>
  <path d="M64 43.5V49.2L62.4 50.4" stroke="#c97a53" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M59.2 54.6C61.8 56.7 66.2 56.7 68.8 54.6" stroke="#9a4633" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M47.5 40.5C46.5 24.5 52.5 14.5 65.5 14.5C74.5 14.5 81.5 19.5 81 38.5C79.8 31.5 77 27.5 71 25.5C68.5 27.5 65.5 28.5 62 28C57 27.2 51.5 30.2 48.8 36.2L47.5 40.5Z" fill="url(#hairMain)"/>
  <ellipse cx="55.8" cy="43.8" rx="2.3" ry="2.5" fill="#0f172a"/><circle cx="56.5" cy="43" r="0.85" fill="#fff"/>
  <ellipse cx="72.2" cy="43.8" rx="2.3" ry="2.5" fill="#0f172a"/><circle cx="72.9" cy="43" r="0.85" fill="#fff"/>
  <rect x="49.8" y="40.1" width="11.8" height="7.6" rx="2.4" fill="#38bdf8" fill-opacity="0.14" stroke="#0f172a" stroke-width="1.8"/>
  <rect x="66.4" y="40.1" width="11.8" height="7.6" rx="2.4" fill="#38bdf8" fill-opacity="0.14" stroke="#0f172a" stroke-width="1.8"/>
  <path d="M61.6 43.2H66.4" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M31 103C32 82 43 71 64 71C85 71 96 82 97 103H31Z" fill="url(#labCoat)"/>
  <path d="M53 71L64 89L75 71H53Z" fill="url(#scrubInner)"/>
  <path d="M50 72C47 83 51 94 64 94C77 94 81 83 78 72" stroke="url(#stethMetal)" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="64" cy="94" r="4.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
  <circle cx="64" cy="94" r="1.8" fill="#2ee8b6"/>
  <path d="M24 96L64 103L104 96L100 113L64 119L28 113L24 96Z" fill="url(#ncertCover)"/>
  <path d="M29 91L64 97L99 91L96 109L64 114L32 109L29 91Z" fill="#f1f5f9"/>
  <path d="M64 97V114" stroke="#94a3b8" stroke-width="1.5"/>
</svg>`;

const TILES = [
  {
    id: 'overview', label: 'Overview',
    grad: 'linear-gradient(145deg,#066fe3,#1bc7ff)', shadow: 'rgba(14,135,245,.34)',
    svg: '<rect x="4" y="4" width="8.5" height="8.5" rx="2.5" fill="#fff"/><rect x="15.5" y="4" width="8.5" height="6" rx="2.2" fill="rgba(255,255,255,0.68)"/><rect x="4" y="15.5" width="8.5" height="8.5" rx="2.5" fill="rgba(255,255,255,0.68)"/><rect x="15.5" y="13" width="8.5" height="11" rx="2.5" fill="#fff"/>'
  },
  {
    id: 'revision', label: 'Revision',
    grad: 'linear-gradient(145deg,#9333ea,#ec4899)', shadow: 'rgba(168,62,216,.34)',
    svg: '<path d="M21.5 11.5A8 8 0 0 0 7.6 8.2L5.5 10.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M5.5 5.8V10.5H10.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 16.5A8 8 0 0 0 20.4 19.8L22.5 17.5" stroke="rgba(255,255,255,0.75)" stroke-width="2.4" stroke-linecap="round"/><path d="M22.5 22.2V17.5H17.8" stroke="rgba(255,255,255,0.75)" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="14" r="2.2" fill="#fff"/>'
  },
  {
    id: 'classes', label: 'Classes',
    grad: 'linear-gradient(145deg,#059669,#10e0a8)', shadow: 'rgba(6,182,134,.34)',
    svg: '<path d="M14 5.5L3.5 10.8L14 16.1L24.5 10.8L14 5.5Z" fill="#fff"/><path d="M7.5 14.2V19.2C7.5 21.1 10.4 22.8 14 22.8C17.6 22.8 20.5 21.1 20.5 19.2V14.2L14 17.5L7.5 14.2Z" fill="rgba(255,255,255,0.72)"/><path d="M23.5 11.5V18" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/><circle cx="23.5" cy="19.2" r="1.4" fill="#fef08a"/>'
  },
  {
    id: 'calendar', label: 'Calendar & Schedule',
    grad: 'linear-gradient(145deg,#7c3aed,#d946ef)', shadow: 'rgba(145,62,238,.34)',
    svg: '<rect x="4.5" y="6.5" width="19" height="17" rx="3.5" fill="rgba(255,255,255,0.22)" stroke="#fff" stroke-width="2"/><path d="M4.5 11.5H23.5" stroke="#fff" stroke-width="2"/><path d="M9.5 4.2V7.8M18.5 4.2V7.8" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><rect x="8.2" y="14.5" width="3.2" height="3.2" rx="1" fill="#fff"/><rect x="12.6" y="14.5" width="3.2" height="3.2" rx="1" fill="rgba(255,255,255,0.75)"/><rect x="17" y="14.5" width="3.2" height="3.2" rx="1" fill="#fef08a"/>'
  },
  {
    id: 'syllabus', label: 'Tracker',
    grad: 'linear-gradient(145deg,#0284c7,#38bdf8)', shadow: 'rgba(14,154,233,.34)',
    svg: '<rect x="4.5" y="5" width="19" height="18" rx="3.5" fill="rgba(255,255,255,0.2)" stroke="#fff" stroke-width="2"/><path d="M9 11.5L11.2 13.7L15 9.8" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="17.2" y1="11.8" x2="20.5" y2="11.8" stroke="rgba(255,255,255,0.8)" stroke-width="2.1" stroke-linecap="round"/><path d="M9 17.5L11.2 19.7L15 15.8" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="17.2" y1="17.8" x2="20.5" y2="17.8" stroke="rgba(255,255,255,0.8)" stroke-width="2.1" stroke-linecap="round"/>'
  },
  {
    id: 'mocks', label: 'Mock Tests & Analytics',
    grad: 'linear-gradient(145deg,#d97706,#fbbf24)', shadow: 'rgba(235,152,18,.34)',
    svg: '<path d="M8.5 5.5H19.5V12.5C19.5 15.5 17 18 14 18C11 18 8.5 15.5 8.5 12.5V5.5Z" fill="#fff"/><path d="M8.5 7.5H5.8C5.2 7.5 4.8 8 4.8 8.6C4.8 11.2 6.4 13 8.5 13.3" stroke="rgba(255,255,255,0.82)" stroke-width="2" stroke-linecap="round"/><path d="M19.5 7.5H22.2C22.8 7.5 23.2 8 23.2 8.6C23.2 11.2 21.6 13 19.5 13.3" stroke="rgba(255,255,255,0.82)" stroke-width="2" stroke-linecap="round"/><path d="M14 18V21.5M10 22.5H18" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><circle cx="14" cy="11" r="2" fill="#f59e0b"/>'
  },
  {
    id: 'practice', label: 'Practice',
    grad: 'linear-gradient(145deg,#6d28d9,#a855f7)', shadow: 'rgba(132,58,235,.34)',
    svg: '<path d="M17.8 5.8L22.2 10.2L11.2 21.2L6.2 22L7 17L17.8 5.8Z" fill="#fff"/><path d="M15.6 8L20 12.4" stroke="#7c3aed" stroke-width="1.8"/><path d="M13.5 22.5H22.5" stroke="rgba(255,255,255,0.75)" stroke-width="2.2" stroke-linecap="round"/>'
  },
  {
    id: 'backlog', label: 'Backlog',
    grad: 'linear-gradient(145deg,#ea580c,#fb923c)', shadow: 'rgba(234,104,24,.34)',
    svg: '<path d="M14 5L4.5 9.8L14 14.6L23.5 9.8L14 5Z" fill="#fff"/><path d="M4.5 14.3L14 19.1L23.5 14.3" stroke="rgba(255,255,255,0.85)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 18.8L14 23.6L23.5 18.8" stroke="rgba(255,255,255,0.62)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
  }
];

export function renderHome(container, state, { navigate, openQuickClass, openQuickMock }) {
  const t = today();
  const daysLeft = Math.max(0, daysBetween(t, state.examDate || '2028-05-07'));
  const weeksLeft = (daysLeft / 7).toFixed(1);
  const hrsToday = totalHoursForDate(t);
  const goalHrs = Math.max(1, Number(state.dailyGoalHours) || 8);
  const hrsPct = Math.min(100, Math.round((hrsToday / goalHrs) * 100));

  const exec = getExecutionBreakdown(state);
  const C = 2 * Math.PI * 39;
  const denom = Math.max(1, exec.totalCount);
  const segLec = (exec.lecDone / denom) * C;
  const segRev = (exec.revDone / denom) * C;
  const segBkl = (exec.bklDone / denom) * C;

  const actions = getDailyActionQueue(state);
  const activeSubs = SUBJECTS.map(s => ({
    label: s.label,
    chapter: (state.currentChapters?.[s.id] || '').trim()
  })).filter(x => x.chapter);

  container.innerHTML = `
    <!-- COMPACT NEET COUNTDOWN -->
    <div class="home-countdown-card" title="NEET target examination date">
      <div class="countdown-heading">
        <span class="countdown-target" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.8" stroke="currentColor" stroke-width="1.9" stroke-opacity="0.85"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/></svg>
        </span>
        <span>NEET <b>COUNTDOWN</b></span>
      </div>
      <div class="home-countdown-values">
        <span><b class="mono">${daysLeft}</b><small>days</small></span>
        <i></i>
        <span><b class="mono">${weeksLeft}</b><small>weeks</small></span>
      </div>
      <label class="home-date-picker">
        <span>Exam date</span>
        <input type="date" id="homeExamDateInp" value="${state.examDate || '2028-05-07'}" aria-label="Change NEET Date">
      </label>
    </div>

    <!-- SWIPEABLE DAILY STUDY GOAL + EXECUTION DONUT -->
    <div class="home-daily-card">
      <div class="hero-carousel-viewport" id="heroCarouselViewport">
        <div class="hero-slide ${heroSlide === 0 ? 'active' : ''}">
          <div class="home-daily-top">
            <div class="home-daily-copy">
              <div class="eyebrow">TODAY'S STUDY GOAL</div>
              <div class="home-hours">
                <strong class="mono">${hrsToday.toFixed(1)}h</strong>
                <span>/ <b class="mono">${goalHrs}h</b></span>
              </div>
              <div class="bar" style="height:8px"><i style="width:${hrsPct}%"></i></div>
              <div class="home-progress-caption">
                <span>${hrsPct}% of study-hour goal</span>
                <button class="goal-edit" id="homeChangeGoalBtn">Change goal</button>
              </div>
            </div>
            <div class="study-illustration" aria-label="Focused Male NEET Medical Student Studying">
              <div class="study-orbit"></div>
              ${STUDENT_SVG}
            </div>
          </div>
        </div>

        <div class="hero-slide ${heroSlide === 1 ? 'active' : ''}">
          <div class="exec-pie-layout">
            <button class="exec-pie-btn" id="execPieBtn" title="Click to toggle Lecture, Revision & Backlog breakdown">
              <svg class="exec-pie-svg" viewBox="0 0 96 96" aria-hidden="true">
                <circle cx="48" cy="48" r="39" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="11"/>
                <circle cx="48" cy="48" r="39" fill="none" stroke="#38bdf8" stroke-width="11" stroke-dasharray="${segLec.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="0"/>
                <circle cx="48" cy="48" r="39" fill="none" stroke="#2ee8b6" stroke-width="11" stroke-dasharray="${segRev.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-segLec).toFixed(2)}"/>
                <circle cx="48" cy="48" r="39" fill="none" stroke="#ffb838" stroke-width="11" stroke-dasharray="${segBkl.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-(segLec + segRev)).toFixed(2)}"/>
              </svg>
              <div class="exec-pie-center">
                <strong class="mono">${exec.overallPct}%</strong>
                <small>TODAY</small>
              </div>
            </button>

            <div style="min-width:0">
              <div class="between" style="flex-wrap:nowrap">
                <span class="eyebrow">TODAY'S EXECUTION PROGRESS</span>
                <span class="small">${new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              </div>
              <div style="font-size:14px;font-weight:850;margin-top:2px">${exec.totalDone} / ${exec.totalCount} completed</div>
              <div class="exec-legend-pills">
                <span class="exec-pill"><i style="background:#38bdf8"></i>Lectures <b>${exec.lecPct}%</b></span>
                <span class="exec-pill"><i style="background:#2ee8b6"></i>Revision <b>${exec.revPct}%</b></span>
                <span class="exec-pill"><i style="background:#ffb838"></i>Backlog <b>${exec.bklPct}%</b></span>
              </div>
              <button class="goal-edit" id="execToggleBtn">${drawerOpen ? 'Hide breakdown ▴' : 'Click circle for individual progress ▾'}</button>
            </div>
          </div>

          <div class="exec-breakdown-drawer ${drawerOpen ? 'open' : ''}">
            <button class="home-progress-item" data-jump="classes">
              <span class="between" style="width:100%"><b>Due lectures</b><strong style="color:#38bdf8">${exec.lecPct}%</strong></span>
              <span class="bar" style="width:100%;height:6px"><i style="width:${exec.lecPct}%;background:#38bdf8"></i></span>
              <small class="small">${exec.lecDone} / ${exec.lecTotal} · Classes ↗</small>
            </button>
            <button class="home-progress-item" data-jump="revision">
              <span class="between" style="width:100%"><b>Revision tasks</b><strong style="color:#2ee8b6">${exec.revPct}%</strong></span>
              <span class="bar" style="width:100%;height:6px"><i style="width:${exec.revPct}%;background:#2ee8b6"></i></span>
              <small class="small">${exec.revDone} / ${exec.revTotal} · Revision ↗</small>
            </button>
            <button class="home-progress-item" data-jump="backlog">
              <span class="between" style="width:100%"><b>Backlog</b><strong style="color:#ffb838">${exec.bklPct}%</strong></span>
              <span class="bar" style="width:100%;height:6px"><i style="width:${exec.bklPct}%;background:#ffb838"></i></span>
              <small class="small">${exec.bklDone} / ${exec.bklTotal} · Backlog ↗</small>
            </button>
          </div>
        </div>
      </div>

      <div class="hero-carousel-controls">
        <div class="hero-dots">
          <button class="hero-dot ${heroSlide === 0 ? 'active' : ''}" data-slide="0" aria-label="Hours"></button>
          <button class="hero-dot ${heroSlide === 1 ? 'active' : ''}" data-slide="1" aria-label="Progress"></button>
        </div>
        <span class="hero-swipe-hint">${heroSlide === 0 ? 'Swipe for Progress →' : '← Swipe for Study Hours'}</span>
        <div class="row" style="gap:5px;flex-wrap:nowrap">
          <button class="hero-arrow-btn ${heroSlide === 0 ? 'active-pill' : ''}" data-slide="0">‹ Hours</button>
          <button class="hero-arrow-btn ${heroSlide === 1 ? 'active-pill' : ''}" data-slide="1">Progress ›</button>
        </div>
      </div>
    </div>

    <!-- 8 GLOSSY SQUIRCLE NAVIGATION TILES -->
    <div class="home-nav-grid" aria-label="Main navigation">
      ${TILES.map(tile => `
        <button class="home-nav-tile" data-tile="${tile.id}">
          <span class="home-nav-icon" style="background:${tile.grad};box-shadow:inset 0 1.5px 1px rgba(255,255,255,.45),0 10px 22px ${tile.shadow}">
            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">${tile.svg}</svg>
          </span>
          <span>${tile.label}</span>
        </button>
      `).join('')}
    </div>

    <!-- QUICK ACTIONS -->
    <div class="home-quick-actions">
      <button class="primary home-action" id="homeQuickClassBtn">+ Log Class</button>
      <button class="home-action secondary-action" id="homeQuickMockBtn">Log Mock Test</button>
    </div>

    <!-- TODAY'S TASKS -->
    <section class="card" style="margin-bottom:14px">
      <div class="between" style="margin-bottom:10px">
        <div>
          <h2>Today's Tasks</h2>
          <p class="small" style="margin:0">Due lectures, D+1/D+3/D+7 revisions &amp; smart backlog targets</p>
        </div>
        <button class="sm" id="homeFullOverviewBtn">Full Overview</button>
      </div>
      <div class="stack">
        ${actions.length ? actions.slice(0, 10).map(a => `
          <div class="between" style="padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)">
            <div style="min-width:0;flex:1">
              <div class="row" style="gap:6px;margin-bottom:2px">
                <span class="tag ${a.overdue ? 'danger' : a.type === 'backlog' ? 'warn' : ''}">${a.overdue ? 'Overdue' : 'Today'} · ${esc(a.type.toUpperCase())}</span>
                <span class="small"><b>${esc(a.subject)}</b></span>
              </div>
              <div style="font-weight:750;font-size:13px">${esc(a.title)}</div>
              <div class="small">${esc(a.subtitle)}</div>
            </div>
            ${a.type === 'backlog'
              ? `<button class="sm primary" data-act-type="backlog" data-act-id="${esc(a.id)}">Complete 1</button>`
              : `<input class="check" type="checkbox" data-act-type="${a.type}" data-act-id="${esc(a.id)}">`
            }
          </div>
        `).join('') : `<div class="empty-state">All due and overdue tasks for today are completed!</div>`}
      </div>
    </section>

    <!-- CURRENT CHAPTER & SUBJECT -->
    <section class="card">
      <div class="between">
        <h2>Current Chapter &amp; Subject</h2>
        <button class="sm" id="homeOpenRevBtn">Open Revision</button>
      </div>
      <div class="home-current-grid">
        ${activeSubs.length ? activeSubs.map(x => `
          <div class="home-current-item">
            <b>${esc(x.label)}</b>
            <span>${esc(x.chapter)}</span>
          </div>
        `).join('') : `<div class="empty-state" style="grid-column:1/-1">No active current chapters yet. Log a Manual class to set one.</div>`}
      </div>
    </section>
  `;

  container.querySelector('#homeExamDateInp')?.addEventListener('change', e => {
    if (!e.target.value) return;
    mutateState(s => { s.examDate = e.target.value; });
    showToast(`Target NEET date set to ${e.target.value}`);
  });

  container.querySelector('#homeChangeGoalBtn')?.addEventListener('click', () => navigate('settings'));
  container.querySelector('#homeFullOverviewBtn')?.addEventListener('click', () => navigate('overview'));
  container.querySelector('#homeOpenRevBtn')?.addEventListener('click', () => navigate('revision'));
  container.querySelector('#homeQuickClassBtn')?.addEventListener('click', openQuickClass);
  container.querySelector('#homeQuickMockBtn')?.addEventListener('click', openQuickMock);

  container.querySelectorAll('[data-slide]').forEach(btn => {
    btn.addEventListener('click', () => { heroSlide = Number(btn.dataset.slide); renderHome(container, state, { navigate, openQuickClass, openQuickMock }); });
  });

  const toggleDrawer = () => { drawerOpen = !drawerOpen; renderHome(container, state, { navigate, openQuickClass, openQuickMock }); };
  container.querySelector('#execPieBtn')?.addEventListener('click', toggleDrawer);
  container.querySelector('#execToggleBtn')?.addEventListener('click', toggleDrawer);

  container.querySelectorAll('[data-jump]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.jump)));
  container.querySelectorAll('[data-tile]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.tile)));

  // Swipe gestures on hero viewport
  const vp = container.querySelector('#heroCarouselViewport');
  let sx = 0;
  vp?.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  vp?.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx;
    if (dx < -40 && heroSlide !== 1) { heroSlide = 1; renderHome(container, state, { navigate, openQuickClass, openQuickMock }); }
    else if (dx > 40 && heroSlide !== 0) { heroSlide = 0; renderHome(container, state, { navigate, openQuickClass, openQuickMock }); }
  });

  container.querySelectorAll('[data-act-type]').forEach(el => {
    const evt = el.tagName === 'INPUT' ? 'change' : 'click';
    el.addEventListener(evt, () => {
      const { actType, actId } = el.dataset;
      mutateState(s => {
        if (actType === 'class') {
          const c = s.classes.find(x => x.id === actId);
          if (c) c.status = 'completed';
        } else if (actType === 'revision') {
          s.revisionChecks[actId] = true;
        } else if (actType === 'oneslot') {
          s.oneSlotDone[actId] = true;
        } else if (actType === 'backlog') {
          const b = s.backlogs.find(x => x.id === actId);
          if (b && b.pendingLectures > 0) {
            b.pendingLectures--;
            s.backlogDoneLog.push({ date: today(), chapter: b.chapter });
          }
          s.backlogs = s.backlogs.filter(x => x.pendingLectures > 0);
        }
      });
      showToast('Task completed!');
    });
  });
}
