/**
 * Groww Lakshya — Complete Interactive Mobile Prototype
 */

(function () {
  const DATA = window.GROWW_DATA;
  const ENGINE = window.LakshyaEngine;
  const CHARTS = window.LakshyaCharts;

  // =========================================================
  // APPLICATION STATE
  // =========================================================
  function createInitialState() {
    return {
      activeTab: 'lakshya',       // 'stocks' | 'mf' | 'pay' | 'lakshya'
      screen: 'home',             // 'home' | 'create-1' | 'create-2' | 'estimate' | 'levers' | 'compare' | 'approve-plan' | 'detail' | 'checkin' | 'approve-change' | 'lock'
      history: [],
      stocksSubTab: 'Explore',
      mfSubTab: 'Explore',
      stockSearch: '',

      goals: JSON.parse(JSON.stringify(DATA.initialGoals)),
      activeGoalId: 'bike',
      detailTimelineView: 'm6',   // 'm0' | 'm6' for showcasing M6 tracker cleanly

      // Goal Creation / Edit Draft
      draft: {
        editingGoalId: 'bike',
        nlpText: 'I want to buy a bike in two years.',
        category: 'bike',
        title: 'Bike purchase',
        todayPrice: 120000,
        savedAmount: 40000,
        monthlySip: 3000,
        totalMonths: 24,
        inflationPct: 5,
        hasEmergencyFund: true,
        flexibleDeadline: true,
        selectedLever: 'stepup',  // 'stepup' | 'lumpsum' | 'extend' | 'budget' | 'risk'
        selectedPlan: 'A',        // 'A' | 'B'
        consentChecked: false
      },

      // UI toggles
      estimateHowOpen: false,
      compareWhyOpen: false,

      // Moments That Matter Scenario State
      scenarioKey: 'dip',         // 'dip' | 'rally' | 'inflation' | 'repocut' | 'income'
      incomeSubMode: 'raise',     // 'raise' | 'pause'
      simPlanMode: 'B',           // 'A' | 'B' inside dip simulator
      scenarioOption: 'suggested',// 'suggested' | 'alternative'

      // Goal Lock Screen Tab
      lockTab: 'review',          // 'review' | 'completed'

      // Ask Lakshya AI Sheet
      aiOpen: false,
      aiLang: 'en',
      aiMessages: []
    };
  }

  let state = createInitialState();

  // DOM Elements
  const viewport = document.getElementById('appViewport');
  const bottomNav = document.getElementById('bottomNav');
  const railNav = document.getElementById('railNav');
  const aiSheetBackdrop = document.getElementById('aiSheetBackdrop');
  const aiMessagesEl = document.getElementById('aiMessages');
  const aiQuickPromptsEl = document.getElementById('aiQuickPrompts');
  const aiContextLabelEl = document.getElementById('aiContextLabel');
  const aiChatInput = document.getElementById('aiChatInput');
  const aiVoiceBtn = document.getElementById('aiVoiceBtn');
  const modalSheetBackdrop = document.getElementById('modalSheetBackdrop');
  const modalSheetContent = document.getElementById('modalSheetContent');
  const toastBanner = document.getElementById('toastBanner');
  let toastTimer = null;

  // =========================================================
  // HELPERS & ICONS
  // =========================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    toastBanner.textContent = msg;
    toastBanner.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.hidden = true;
    }, 3000);
  }

  function getActiveGoal() {
    return state.goals.find((g) => g.id === state.activeGoalId) || state.goals[0];
  }

  function syncDraftFromGoal(goal) {
    state.draft = {
      editingGoalId: goal.id,
      nlpText: `I want ${goal.title.toLowerCase()} in ${goal.totalMonths} months.`,
      category: goal.category || 'bike',
      title: goal.title,
      todayPrice: goal.todayPrice || 120000,
      savedAmount: goal.savedAmount || 40000,
      monthlySip: goal.monthlySip || 3000,
      totalMonths: goal.totalMonths || 24,
      inflationPct: goal.inflationPct ?? 5,
      hasEmergencyFund: goal.hasEmergencyFund !== false,
      flexibleDeadline: goal.flexibleDeadline !== false,
      selectedLever: 'stepup',
      selectedPlan: goal.selectedPlan || 'A',
      consentChecked: false
    };
  }

  function startNewGoalDraft() {
    state.draft = {
      editingGoalId: null,
      nlpText: 'I want to buy a bike in two years.',
      category: 'bike',
      title: 'Bike purchase',
      todayPrice: 120000,
      savedAmount: 40000,
      monthlySip: 3000,
      totalMonths: 24,
      inflationPct: 5,
      hasEmergencyFund: true,
      flexibleDeadline: true,
      selectedLever: 'stepup',
      selectedPlan: 'A',
      consentChecked: false
    };
  }

  function navigateTo(screen, opts = {}) {
    if (!opts.replace && state.screen !== screen) {
      state.history.push({ tab: state.activeTab, screen: state.screen });
    }
    if (opts.tab) {
      state.activeTab = opts.tab;
    }
    state.screen = screen;
    render();
    viewport.scrollTop = 0;
  }

  function goBack() {
    if (state.history.length > 0) {
      const prev = state.history.pop();
      state.activeTab = prev.tab;
      state.screen = prev.screen;
    } else {
      state.activeTab = 'lakshya';
      state.screen = 'home';
    }
    render();
    viewport.scrollTop = 0;
  }

  function iconSvg(name, size = 18) {
    const icons = {
      growwLogo: `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <defs>
            <linearGradient id="gwRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#5367FF"/>
              <stop offset="100%" stop-color="#00D09C"/>
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="16.5" fill="#121214" stroke="url(#gwRing)" stroke-width="2.1"/>
          <path d="M5 20.5 C10 14, 15 24, 21 17 C24.5 13, 28 15.5, 31 12.5 L31 24 A14 14 0 0 1 5 24 Z" fill="#00D09C"/>
          <path d="M5 20.5 C10 14, 15 24, 21 17 C24.5 13, 28 15.5, 31 12.5 A14 14 0 0 0 5 18 Z" fill="#5367FF" opacity="0.92"/>
        </svg>`,
      lakshyaLogo: `
        <svg viewBox="0 0 28 28" width="25" height="25" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#00D09C" stroke-width="2.4" stroke-dasharray="58 14" stroke-linecap="round"/>
          <circle cx="14" cy="14" r="7" stroke="#00D09C" stroke-width="2.2"/>
          <circle cx="14" cy="14" r="2.6" fill="#00D09C"/>
        </svg>`,
      spark: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z" fill="currentColor"/></svg>`,
      swirl: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="2.5"/><path d="M12 3a9 9 0 0 1 5 1.5M19.8 7.5A9 9 0 0 1 21 12M19.8 16.5A9 9 0 0 1 16 20M12 21a9 9 0 0 1-5-1.5M4.2 16.5A9 9 0 0 1 3 12M4.2 7.5A9 9 0 0 1 8 4"/></svg>`,
      search: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
      back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
      arrowRight: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
      chevronDown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>`,
      bulb: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2v.3h6v-.3c0-.8.3-1.5 1-2A7 7 0 0 0 12 2Z"/></svg>`,
      check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
      checkCircle: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><polyline points="9 12 11.2 14.2 15.5 9.8"/></svg>`,
      info: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
      lock: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
      bike: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h2l2.5 11.5M5.5 17.5 9.5 9h5l2 4.5-6.5 4"/><path d="M8 9h3"/></svg>`,
      car: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 11l2-5h10l2 5"/><rect x="3" y="11" width="18" height="6" rx="2"/><circle cx="7" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/></svg>`,
      laptop: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="4" y="5" width="16" height="11" rx="1.8"/><path d="M2 19h20"/></svg>`,
      travel: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2 16l20-8-8 10-3-4-4 2z"/></svg>`,
      education: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/></svg>`,
      other: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><polygon points="12 4 16 11 8 11 12 4"/><rect x="4" y="14" width="6" height="6" rx="1"/><circle cx="17" cy="17" r="3"/></svg>`,
      piggy: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M19 10c0-3-2.7-5-6.5-5S6 7 6 10c0 2.5 1.2 4.2 3 5v3h2.5v-1.5h3V18H17v-3.2c1.2-.8 2-2.2 2-4.8Z"/><path d="M19 10h2v3h-2"/><circle cx="9.5" cy="9" r="0.8" fill="currentColor"/></svg>`,
      wallet: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M15 12h6"/><circle cx="17" cy="12" r="1" fill="currentColor"/></svg>`,
      calendar: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
      sliders: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2" fill="#121214"/><circle cx="15" cy="12" r="2" fill="#121214"/><circle cx="10" cy="17" r="2" fill="#121214"/></svg>`,
      shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z"/></svg>`,
      doc: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
      edit: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      zap: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
      navStocks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 15l3.5-4 3 2.5L17 9"/></svg>`,
      navMF: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l7.5 4.5"/></svg>`,
      navPay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.2"/><path d="M7 9v6M17 9v6"/></svg>`,
      navLakshya: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" stroke-dasharray="44 10"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>`
    };
    return icons[name] || icons.other;
  }

  function categoryIcon(cat, size = 18) {
    const map = { bike: 'bike', car: 'car', laptop: 'laptop', travel: 'travel', education: 'education', other: 'other' };
    return iconSvg(map[cat] || 'other', size);
  }

  // =========================================================
  // RENDER BOTTOM NAVIGATION & RAIL SYNC
  // =========================================================
  function renderBottomNav() {
    const showNav = state.activeTab !== 'lakshya' || state.screen === 'home' || state.screen === 'detail';
    bottomNav.hidden = !showNav;
    if (!showNav) return;

    const tabs = [
      { id: 'stocks', label: 'Stocks', icon: 'navStocks', activeClass: 'active-indigo' },
      { id: 'mf', label: 'Mutual Funds', icon: 'navMF', activeClass: 'active-indigo' },
      { id: 'pay', label: 'Pay', icon: 'navPay', activeClass: 'active-indigo' },
      { id: 'lakshya', label: 'Lakshya', icon: 'navLakshya', activeClass: 'active-mint' }
    ];

    bottomNav.innerHTML = tabs.map((t) => {
      const isActive = state.activeTab === t.id;
      return `
        <button class="nav-item ${isActive ? t.activeClass : ''}" data-nav-tab="${t.id}" type="button">
          ${iconSvg(t.icon, 21)}
          <span>${t.label}</span>
        </button>
      `;
    }).join('');
  }

  function syncDesktopRail() {
    if (!railNav) return;
    const buttons = railNav.querySelectorAll('.rail-jump');
    buttons.forEach((btn) => {
      const target = btn.getAttribute('data-jump');
      const isActive = state.activeTab === 'lakshya' && state.screen === target;
      btn.classList.toggle('active', isActive);
    });
  }

  // =========================================================
  // SCREEN 1: LAKSHYA HOME DASHBOARD
  // =========================================================
  function renderLakshyaHome() {
    const totalSaved = state.goals.reduce((s, g) => s + (g.savedAmount || 0), 0);
    const activeCount = state.goals.length;
    const onTrackCount = state.goals.filter((g) => g.status === 'On track' || g.status === 'Funded' || g.status === 'Locked').length;
    const fundedCount = state.goals.filter((g) => g.status === 'Funded' || g.status === 'Locked').length;
    const bikeGoal = state.goals.find((g) => g.id === 'bike') || state.goals[0];
    const hasWatch = bikeGoal && bikeGoal.status === 'Watch';

    const checkinHtml = hasWatch ? `
      <div class="checkin-alert-card">
        <div class="bulb-circle">${iconSvg('bulb', 17)}</div>
        <div>
          <div class="checkin-title">Monthly check-in</div>
          <div class="checkin-desc">
            Your ${escapeHtml(bikeGoal.title)} goal is ₹9,622 short of its inflation-adjusted target at ${ENGINE.formatINR(bikeGoal.monthlySip)}/month. Raising savings by ₹450/month closes the gap without equity risk.
          </div>
          <button class="inline-action-link" data-action="inspect-gap" data-goal-id="${bikeGoal.id}" type="button">
            Inspect funding gap <span>›</span>
          </button>
        </div>
      </div>
    ` : `
      <div class="checkin-alert-card" style="border-color: var(--mint-border); background: var(--mint-bg);">
        <div class="bulb-circle">${iconSvg('checkCircle', 17)}</div>
        <div>
          <div class="checkin-title">Monthly check-in: All goals on course</div>
          <div class="checkin-desc">
            Your ${escapeHtml(bikeGoal.title)} SIP (${ENGINE.formatINR(bikeGoal.monthlySip)}/mo) is calibrated for ${ENGINE.formatINR(bikeGoal.targetAmount)}. Lakshya monitors inflation &amp; market shifts daily.
          </div>
          <button class="inline-action-link" data-action="open-simulator" type="button">
            Run market stress test <span>›</span>
          </button>
        </div>
      </div>
    `;

    const goalsHtml = state.goals.map((g) => {
      const pct = Math.min(100, Math.round(((g.savedAmount || 0) / Math.max(1, g.targetAmount)) * 100));
      let badgeCls = 'badge-mint';
      if (g.status === 'Watch') badgeCls = 'badge-amber';
      if (g.status === 'Locked') badgeCls = 'badge-mint';
      const sipSub = g.locked
        ? 'Goal locked in 100% Liquid'
        : g.status === 'Funded'
          ? '₹0/mo needed'
          : `${ENGINE.formatINR(g.monthlySip)}/mo`;

      return `
        <article class="goal-card" data-open-goal="${g.id}">
          <div class="goal-card-top">
            <div class="goal-title-wrap">
              <div class="goal-icon-box">${categoryIcon(g.category, 19)}</div>
              <div>
                <div class="goal-name">${escapeHtml(g.title)}</div>
                <div class="goal-meta">${g.monthsLeft} months left · ${sipSub}</div>
              </div>
            </div>
            <span class="badge ${badgeCls}">${escapeHtml(g.status)}</span>
          </div>
          <div class="goal-amounts-row">
            <div class="goal-saved"><strong class="num">${ENGINE.formatINR(g.savedAmount)}</strong> <span>saved</span></div>
            <div class="goal-target num">Target ${ENGINE.formatINR(g.targetAmount)}</div>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </article>
      `;
    }).join('');

    return `
      <div class="screen-animate">
        <header class="groww-topbar">
          <div class="groww-topbar-left">
            ${iconSvg('lakshyaLogo')}
            <div>
              <div class="groww-topbar-title">Lakshya</div>
              <div class="lakshya-topbar-sub">Your goals, managed intelligently.</div>
            </div>
          </div>
          <button class="ask-lakshya-pill" data-action="open-ai" type="button">
            ${iconSvg('spark', 13)}
            <span>Ask Lakshya</span>
          </button>
        </header>

        <div class="page-pad">
          <section class="hero-savings-card">
            <div class="hero-top-flex">
              <div>
                <div class="hero-label">Total goal savings</div>
                <div class="hero-amount num">${ENGINE.formatINR(totalSaved)}</div>
              </div>
              <button class="new-goal-btn" data-action="new-goal" type="button">
                <span>+</span> New goal
              </button>
            </div>
            <div class="hero-divider"></div>
            <div class="hero-stats-grid">
              <div>
                <div class="stat-k">Active goals</div>
                <div class="stat-v num">${activeCount} goals</div>
              </div>
              <div>
                <div class="stat-k">Goals on track</div>
                <div class="stat-v mint num">${onTrackCount} of ${activeCount} on track</div>
              </div>
            </div>
          </section>

          ${checkinHtml}

          <div class="section-header-row">
            <div class="section-title">Your goals</div>
            <span class="section-link" style="cursor:default;">${fundedCount} funded</span>
          </div>

          ${goalsHtml}

          <div class="resilience-card" data-action="open-simulator" role="button" tabindex="0">
            <div>
              <div class="resilience-title">Test market resilience</div>
              <div class="resilience-sub">See how a 15% equity dip or rally affects goals</div>
            </div>
            <span class="simulate-cta">Simulate →</span>
          </div>

          <div class="regulatory-note">
            Projections are illustrative. Debt funds are not risk-free and returns are not guaranteed.
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 2: CREATE GOAL STEP 1 (NLP + CATEGORY)
  // =========================================================
  function renderCreateStep1() {
    const parsed = ENGINE.parseGoalText(state.draft.nlpText);
    const catsHtml = DATA.categories.map((c) => {
      const sel = state.draft.category === c.id;
      return `
        <button class="cat-tile ${sel ? 'selected' : ''}" data-select-cat="${c.id}" type="button">
          <span class="cat-icon">${categoryIcon(c.id, 20)}</span>
          <span class="cat-name">${c.name}</span>
        </button>
      `;
    }).join('');

    const chipsHtml = DATA.nlpExamples.map((ex) => {
      const active = state.draft.nlpText.trim() === ex.text;
      return `<button class="example-chip ${active ? 'active' : ''}" data-nlp-chip="${escapeHtml(ex.text)}" type="button">${escapeHtml(ex.label)}</button>`;
    }).join('');

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Step 1 of 3</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">What are you saving for?</h1>
            <p class="sub-screen">Describe your goal in your own words or pick a category.</p>
          </div>

          <div>
            <label class="field-label" for="nlpGoalInput">Tell Lakshya in English, Hindi, or Hinglish</label>
            <div class="nlp-input-box">
              <span style="color:var(--groww-mint);display:inline-flex;">${iconSvg('spark', 16)}</span>
              <input id="nlpGoalInput" type="text" value="${escapeHtml(state.draft.nlpText)}" placeholder="e.g. 2 saal mein bike leni hai" />
              <button class="icon-btn-plain" data-action="voice-goal" type="button" title="Simulate voice input" style="color:var(--text-secondary);">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
              </button>
            </div>
            <div class="chip-row">${chipsHtml}</div>
          </div>

          <div class="understood-banner" id="nlpUnderstoodBox">
            <span style="color:var(--groww-mint);flex-shrink:0;margin-top:1px;">${iconSvg('checkCircle', 17)}</span>
            <div>
              Understood: <strong>${escapeHtml(state.draft.title || parsed.title)}</strong> · Timeline: <strong>${state.draft.totalMonths} months</strong> · Default estimate: <strong class="num">${ENGINE.formatINR(state.draft.todayPrice)}</strong>
            </div>
          </div>

          <div>
            <div class="field-label">Or choose a category</div>
            <div class="category-grid">${catsHtml}</div>
          </div>
        </div>

        <div class="sticky-cta-bar">
          <button class="btn-primary" data-action="goto-step-2" type="button">Continue</button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 3: CREATE GOAL STEP 2 (INPUTS & RISK CAPACITY)
  // =========================================================
  function renderCreateStep2() {
    const d = state.draft;
    const deadlineLabel = ENGINE.getDeadlineLabel(d.totalMonths);
    const horizonOptions = [6, 12, 18, 24, 30, 36].map((m) =>
      `<option value="${m}" ${Number(d.totalMonths) === m ? 'selected' : ''}>${m} months</option>`
    ).join('');
    const inflOptions = [3, 5, 7, 10].map((p) =>
      `<option value="${p}" ${Number(d.inflationPct) === p ? 'selected' : ''}>${p}% p.a.</option>`
    ).join('');

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Step 2 of 3 · ${escapeHtml(d.title)}</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">Let's build your goal plan.</h1>
            <p class="sub-screen">Adjust Aarav's starting numbers to match your budget.</p>
          </div>

          <div class="grid-2">
            <div>
              <label class="field-label" for="inputTodayPrice">${escapeHtml(d.category === 'bike' ? 'Bike' : 'Goal')} price today</label>
              <div class="rupee-input-wrap">
                <span class="rupee-prefix">₹</span>
                <input id="inputTodayPrice" class="num" type="number" min="5000" step="1000" value="${d.todayPrice}" />
              </div>
            </div>
            <div>
              <label class="field-label" for="inputSavedAmount">Existing savings</label>
              <div class="rupee-input-wrap">
                <span class="rupee-prefix">₹</span>
                <input id="inputSavedAmount" class="num" type="number" min="0" step="1000" value="${d.savedAmount}" />
              </div>
            </div>
          </div>

          <div class="card">
            <div class="slider-header">
              <span class="field-label" style="margin:0;">Monthly saving capacity</span>
              <span class="slider-val num" id="sipSliderVal">${ENGINE.formatINR(d.monthlySip)}/mo</span>
            </div>
            <input id="inputSipSlider" class="groww-range" type="range" min="1000" max="15000" step="250" value="${Math.min(15000, d.monthlySip)}" />
            <div class="range-scale num">
              <span>₹1,000</span>
              <span>₹8,000</span>
              <span>₹15,000</span>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <label class="field-label" for="selectHorizon" id="deadlineHintLabel">Deadline (${deadlineLabel})</label>
              <select id="selectHorizon" class="select-box">${horizonOptions}</select>
            </div>
            <div>
              <label class="field-label" for="selectInflation">Assumed inflation</label>
              <select id="selectInflation" class="select-box">${inflOptions}</select>
            </div>
          </div>

          <div class="card">
            <div class="toggle-row">
              <div>
                <div class="toggle-title">Emergency savings available?</div>
                <div class="toggle-desc">At least 3 months of expenses set aside</div>
              </div>
              <div class="seg-switch">
                <button class="seg-btn ${d.hasEmergencyFund ? 'active' : ''}" data-set-emerg="yes" type="button">Yes</button>
                <button class="seg-btn ${!d.hasEmergencyFund ? 'active' : ''}" data-set-emerg="no" type="button">No</button>
              </div>
            </div>
            <div class="toggle-row">
              <div>
                <div class="toggle-title">Deadline flexibility</div>
                <div class="toggle-desc">Can you extend by 3–6 months if needed?</div>
              </div>
              <div class="seg-switch">
                <button class="seg-btn ${d.flexibleDeadline ? 'active' : ''}" data-set-flex="yes" type="button">Flexible</button>
                <button class="seg-btn ${!d.flexibleDeadline ? 'active' : ''}" data-set-flex="no" type="button">Fixed</button>
              </div>
            </div>
          </div>
        </div>

        <div class="sticky-cta-bar">
          <button class="btn-primary" data-action="goto-estimate" type="button">Calculate my plan</button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 4: GOAL ESTIMATE / FUNDING GAP DIAGNOSIS
  // =========================================================
  function renderEstimate() {
    const d = state.draft;
    const plan = ENGINE.evaluateGoalPlan(d);
    const hasGap = plan.gap > 0;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Step 3 of 3 · ${escapeHtml(d.title)}</div>
          <button class="ask-lakshya-pill" data-action="open-ai" type="button">
            ${iconSvg('spark', 12)}
            <span>Ask Lakshya</span>
          </button>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">Your goal estimate</h1>
            <p class="sub-screen">Based on ${plan.inflationPct}% annual inflation and a debt-only benchmark (7.0% p.a.).</p>
          </div>

          ${hasGap ? `
            <div class="gap-banner-card">
              <div>
                <div class="gap-label">Projected funding gap</div>
                <div class="gap-value num">${ENGINE.formatINR(plan.gap)}</div>
                <div class="gap-sub">Shortfall at month ${plan.months} if savings stay at ${ENGINE.formatINR(plan.monthlySip)}/mo</div>
              </div>
              <button class="circle-arrow-btn" data-action="goto-levers" type="button" aria-label="Fix funding gap">
                ${iconSvg('arrowRight', 16)}
              </button>
            </div>
          ` : `
            <div class="gap-banner-card ontrack">
              <div>
                <div class="gap-label">Goal fully funded on debt-only plan!</div>
                <div class="gap-value num">+${ENGINE.formatINR(plan.debtBenchmark - plan.futureTarget)} cushion</div>
                <div class="gap-sub">Your ${ENGINE.formatINR(plan.monthlySip)}/mo covers the ${ENGINE.formatINR(plan.futureTarget)} target without equity risk.</div>
              </div>
              <button class="circle-arrow-btn" data-action="goto-compare" type="button" style="border-color:var(--mint-border);background:var(--mint-bg-strong);color:var(--groww-mint);">
                ${iconSvg('arrowRight', 16)}
              </button>
            </div>
          `}

          <div class="card">
            <div class="chart-card-head">
              <div class="chart-title">${plan.months}-month trajectory</div>
              <div class="chart-legend">
                <span class="legend-item"><span class="legend-line-solid"></span> Corpus</span>
                <span class="legend-item"><span class="legend-line-dash"></span> Target</span>
              </div>
            </div>
            ${CHARTS.renderTrajectoryChart(plan.debtSeries, plan.targetSeries, plan.months)}
          </div>

          <div class="card">
            <div class="kv-grid-2">
              <div>
                <div class="kv-k">Today's price</div>
                <div class="kv-v num">${ENGINE.formatINR(plan.todayPrice)}</div>
              </div>
              <div>
                <div class="kv-k">Estimated future price</div>
                <div class="kv-v num">${ENGINE.formatINR(plan.futureTarget)}</div>
              </div>
              <div>
                <div class="kv-k">Current savings</div>
                <div class="kv-v num">${ENGINE.formatINR(plan.saved)}</div>
              </div>
              <div>
                <div class="kv-k">Monthly contribution</div>
                <div class="kv-v num">${ENGINE.formatINR(plan.monthlySip)}</div>
              </div>
            </div>
            <div class="kv-footer-line">
              <span style="color:var(--text-secondary);">Debt-only benchmark projection</span>
              <strong class="num" style="color:var(--groww-mint);">${ENGINE.formatINR(plan.debtBenchmark)}</strong>
            </div>
          </div>

          <div class="accordion-card">
            <button class="accordion-trigger" data-action="toggle-how-calc" type="button">
              <span>How is this calculated?</span>
              ${iconSvg('chevronDown', 16)}
            </button>
            ${state.estimateHowOpen ? `
              <div class="accordion-body">
                1. <strong>Inflation-adjusted target:</strong> ${ENGINE.formatINR(plan.todayPrice)} × (1 + ${plan.inflationPct}%)<sup>${(plan.months / 12).toFixed(1).replace('.0', '')}</sup> = <strong>${ENGINE.formatINR(plan.futureTarget)}</strong>.<br/>
                2. <strong>Debt benchmark (7% p.a.):</strong> Existing ${ENGINE.formatINR(plan.saved)} + ${ENGINE.formatINR(plan.monthlySip)}/mo compounded monthly reaches <strong>${ENGINE.formatINR(plan.debtBenchmark)}</strong>.<br/>
                3. <strong>Safety rule:</strong> Savings (3%) &amp; Debt (7%) are projected before ever considering market-linked equity.
              </div>
            ` : ''}
          </div>
        </div>

        <div class="sticky-cta-bar">
          <button class="btn-primary" data-action="${hasGap ? 'goto-levers' : 'goto-compare'}" type="button">
            ${hasGap ? 'Explore ways to close the gap' : 'Compare & approve plan'}
          </button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 5: GAP CLOSURE LEVERS
  // =========================================================
  function renderLevers() {
    const d = state.draft;
    const plan = ENGINE.evaluateGoalPlan(d);
    const L = plan.levers;
    const sel = d.selectedLever;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Close ${ENGINE.formatINR(plan.gap)} gap</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">Choose how to reach your goal</h1>
            <p class="sub-screen">Lakshya stretches your savings levers before adding market risk.</p>
          </div>

          <article class="lever-card ${sel === 'stepup' ? 'selected' : ''}" data-select-lever="stepup">
            <div class="lever-head">
              <div class="lever-title-row">
                <span style="color:var(--groww-mint);">${iconSvg('piggy', 17)}</span>
                <span>Save more monthly</span>
              </div>
              <span class="badge badge-mint">Recommended</span>
            </div>
            <div class="lever-metrics">
              <div>
                <div class="lever-m-label">Required change</div>
                <div class="lever-m-val num">+${ENGINE.formatINR(L.stepUp)}/mo (${ENGINE.formatINR(L.planASip)} total)</div>
              </div>
              <div>
                <div class="lever-m-label">Projected outcome</div>
                <div class="lever-m-val mint num">${ENGINE.formatINR(L.planACorpus)} (0% equity)</div>
              </div>
            </div>
            <div class="lever-tradeoff">
              <strong>Risk:</strong> Low (debt-only) · <strong>Trade-off:</strong> ${ENGINE.formatINR(L.stepUp)} less monthly discretionary spend.
            </div>
          </article>

          <article class="lever-card ${sel === 'lumpsum' ? 'selected' : ''}" data-select-lever="lumpsum">
            <div class="lever-head">
              <div class="lever-title-row">
                <span style="color:var(--groww-mint);">${iconSvg('wallet', 17)}</span>
                <span>Add a lump sum</span>
              </div>
            </div>
            <div class="lever-metrics">
              <div>
                <div class="lever-m-label">Required change</div>
                <div class="lever-m-val num">${ENGINE.formatINR(L.lumpSum)} one-time top-up</div>
              </div>
              <div>
                <div class="lever-m-label">Projected outcome</div>
                <div class="lever-m-val mint num">${ENGINE.formatINR(L.lumpCorpus)} (0% equity)</div>
              </div>
            </div>
            <div class="lever-tradeoff">
              <strong>Risk:</strong> Low · <strong>Trade-off:</strong> Uses bonus or existing idle cash today; keeps SIP at ${ENGINE.formatINR(plan.monthlySip)}/mo.
            </div>
          </article>

          <article class="lever-card ${sel === 'extend' ? 'selected' : ''}" data-select-lever="extend">
            <div class="lever-head">
              <div class="lever-title-row">
                <span style="color:var(--groww-mint);">${iconSvg('calendar', 17)}</span>
                <span>Extend the deadline</span>
              </div>
              ${!d.flexibleDeadline ? '<span class="badge badge-neutral">Fixed date</span>' : ''}
            </div>
            <div class="lever-metrics">
              <div>
                <div class="lever-m-label">Required change</div>
                <div class="lever-m-val num">+${L.extraMonths} months (${L.extMonthsTotal} mo total)</div>
              </div>
              <div>
                <div class="lever-m-label">Projected outcome</div>
                <div class="lever-m-val mint num">${ENGINE.formatINR(L.extCorpus)} vs ${ENGINE.formatINR(L.extTarget)}</div>
              </div>
            </div>
            <div class="lever-tradeoff">
              <strong>Risk:</strong> Low · <strong>Trade-off:</strong> Delays purchase by ${L.extraMonths} months; keeps SIP at ${ENGINE.formatINR(plan.monthlySip)}/mo.
            </div>
          </article>

          <article class="lever-card ${sel === 'budget' ? 'selected' : ''}" data-select-lever="budget">
            <div class="lever-head">
              <div class="lever-title-row">
                <span style="color:var(--groww-mint);">${iconSvg('sliders', 17)}</span>
                <span>Adjust the purchase budget</span>
              </div>
            </div>
            <div class="lever-metrics">
              <div>
                <div class="lever-m-label">Required change</div>
                <div class="lever-m-val num">-${ENGINE.formatINR(L.budgetReduction)} target budget</div>
              </div>
              <div>
                <div class="lever-m-label">Adjusted goal</div>
                <div class="lever-m-val mint num">${ENGINE.formatINR(L.adjustedBudget)} (0% equity)</div>
              </div>
            </div>
            <div class="lever-tradeoff">
              <strong>Risk:</strong> Low · <strong>Trade-off:</strong> ${ENGINE.formatINR(L.budgetReduction)} lower purchase budget; no extra monthly savings needed.
            </div>
          </article>

          <article class="lever-card ${sel === 'risk' ? 'selected' : ''}" data-select-lever="risk">
            <div class="lever-head">
              <div class="lever-title-row">
                <span style="color:var(--amber);">${iconSvg('shield', 17)}</span>
                <span>Explore risk-based plan</span>
              </div>
              <span class="badge badge-neutral">Optional</span>
            </div>
            <div class="lever-tradeoff" style="margin-top:8px;">
              Equity is considered only after checking affordability, risk capacity, emergency savings, and a -15% stress test. Compare it side-by-side with the lower-risk plan next.
            </div>
            <button class="inline-action-link" data-action="goto-compare" type="button">
              Compare Lower-risk vs Risk-based plan →
            </button>
          </article>
        </div>

        <div class="sticky-cta-bar">
          <button class="btn-primary" data-action="goto-compare" type="button">Compare plans</button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 6: PLAN COMPARISON (PLAN A VS PLAN B)
  // =========================================================
  function renderCompare() {
    const d = state.draft;
    const plan = ENGINE.evaluateGoalPlan(d);
    const selPlan = d.selectedPlan === 'B' && plan.planB.qualified ? 'B' : 'A';
    state.draft.selectedPlan = selPlan;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Plan comparison</div>
          <button class="ask-lakshya-pill" data-action="open-ai" type="button">
            ${iconSvg('spark', 12)}
            <span>Ask Lakshya</span>
          </button>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">Compare your plans</h1>
            <p class="sub-screen">Both plans are calibrated to reach your ${ENGINE.formatINR(plan.futureTarget)} ${escapeHtml(d.title.toLowerCase())} target in ${plan.months} months.</p>
          </div>

          <article class="plan-card ${selPlan === 'A' ? 'selected' : ''}" data-select-plan="A">
            <div class="plan-card-head">
              <div>
                <div class="plan-kicker">PLAN A · RECOMMENDED</div>
                <div class="plan-title">Lower-risk plan</div>
              </div>
              <span class="sip-pill num">${ENGINE.formatINR(plan.planA.sip)}/mo</span>
            </div>

            <div class="alloc-bar-labels num">
              <span>Equity: 0%</span>
              <span>Debt (${plan.planA.debtMonths}m) → Savings (3m): 100%</span>
            </div>
            <div class="alloc-bar">
              <div class="alloc-seg-debt" style="width:100%;"></div>
            </div>

            <div class="plan-divider"></div>

            <div class="kv-grid-2">
              <div>
                <div class="kv-k">Projected corpus</div>
                <div class="kv-v num" style="font-size:17px;">${ENGINE.formatINR(plan.planA.corpus)}</div>
              </div>
              <div>
                <div class="kv-k">Safety cushion</div>
                <div class="kv-v mint num" style="font-size:17px;">+${ENGINE.formatINR(plan.planA.cushion)}</div>
              </div>
            </div>

            <p class="plan-note">
              Debt allocation until month ${plan.planA.debtMonths}, then parked in high-liquidity savings for the final 3 months to protect your payout.
            </p>
          </article>

          <article class="plan-card ${selPlan === 'B' ? 'selected' : ''} ${!plan.planB.qualified ? 'locked-plan' : ''}" data-select-plan="${plan.planB.qualified ? 'B' : 'disabled'}">
            <div class="plan-card-head">
              <div>
                <div class="plan-kicker ${plan.planB.qualified ? '' : 'muted'}" style="${plan.planB.qualified ? 'color:var(--amber);' : ''}">
                  ${plan.planB.qualified ? 'Plan B · Stress-test passed' : 'Plan B · Guardrail Locked'}
                </div>
                <div class="plan-title">Risk-based alternative</div>
              </div>
              <span class="sip-pill num">${ENGINE.formatINR(plan.planB.sip)}/mo</span>
            </div>

            <div class="alloc-bar-labels num">
              <span>Equity (glide path): ${plan.planB.equityStartPct}% → 0%</span>
              <span>Debt: ${100 - plan.planB.equityStartPct}% → 100%</span>
            </div>
            <div class="alloc-bar">
              <div class="alloc-seg-eq" style="width:${plan.planB.equityStartPct}%;"></div>
              <div class="alloc-seg-debt" style="width:${100 - plan.planB.equityStartPct}%;"></div>
            </div>

            <div class="plan-divider"></div>

            ${plan.planB.qualified ? `
              <div class="kv-grid-2">
                <div>
                  <div class="kv-k">Projected corpus</div>
                  <div class="kv-v num" style="font-size:17px;">${ENGINE.formatINR(plan.planB.corpus)}</div>
                </div>
                <div>
                  <div class="kv-k">-15% stress test</div>
                  <div class="kv-v num" style="font-size:17px;">${ENGINE.formatINR(plan.planB.stressTestCorpus)}</div>
                </div>
              </div>
              <p class="plan-note">
                <strong>Engine check:</strong> Qualified (emergency fund ✓, ${plan.months}m horizon ✓). ${plan.planB.sipSaving > 0 ? `Saves ${ENGINE.formatINR(plan.planB.sipSaving)}/mo,` : 'Targets extra upside cushion,'} but a -15% equity dip near month ${Math.round(plan.months * 0.75)} could leave a small ${ENGINE.formatINR(Math.max(880, plan.planB.stressShortfall))} shortfall.
              </p>
            ` : `
              <p class="plan-note" style="color:var(--amber);margin-top:4px;">
                <strong>Safety guardrail triggered:</strong> ${escapeHtml(plan.planB.disqualifyReason)}
              </p>
            `}
          </article>

          <div class="accordion-card">
            <button class="accordion-trigger" data-action="toggle-why-plan" type="button">
              <span>Why this plan?</span>
              ${iconSvg('chevronDown', 16)}
            </button>
            ${state.compareWhyOpen ? `
              <div class="accordion-body">
                For short goals (6–36 months), missing the purchase date hurts more than earning an extra 1–2% return. Plan A avoids equity sequence-of-returns risk altogether, while Plan B caps equity at ${plan.planB.equityStartPct}% and glides smoothly to 0% before the final months.
              </div>
            ` : ''}
          </div>
        </div>

        <div class="sticky-cta-bar">
          <button class="btn-primary" data-action="goto-approve-plan" type="button">
            Review selected plan (Plan ${selPlan})
          </button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 7: REVIEW & APPROVE PLAN (CONSENT & GLIDE PATH)
  // =========================================================
  function renderApprovePlan() {
    const d = state.draft;
    const plan = ENGINE.evaluateGoalPlan(d);
    const isPlanB = d.selectedPlan === 'B' && plan.planB.qualified;
    const chosenSip = isPlanB ? plan.planB.sip : plan.planA.sip;
    const chosenCorpus = isPlanB ? plan.planB.corpus : plan.planA.corpus;
    const parkMonth = Math.max(3, plan.months - 3);
    const eqEndMonth = Math.max(6, Math.round(plan.months * 0.75));
    const returnAssumption = isPlanB ? '7.9%' : '7.0%';

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Review &amp; approve</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div>
            <div class="eyebrow-mint">Selected: ${isPlanB ? 'Risk-based alternative (Plan B)' : 'Lower-risk plan (Plan A)'}</div>
            <h1 class="h1-screen">Approve your ${escapeHtml(d.title)} plan</h1>
          </div>

          <div class="card">
            <div class="kv-grid-2">
              <div>
                <div class="kv-k">Monthly contribution</div>
                <div class="kv-v mint num" style="font-size:17px;">${ENGINE.formatINR(chosenSip)}/mo</div>
              </div>
              <div>
                <div class="kv-k">Goal deadline</div>
                <div class="kv-v num" style="font-size:16px;">${plan.deadlineLabel} (${plan.months}m)</div>
              </div>
              <div>
                <div class="kv-k">Projected corpus</div>
                <div class="kv-v num" style="font-size:16px;">${ENGINE.formatINR(chosenCorpus)}</div>
              </div>
              <div>
                <div class="kv-k">Assumed return / infl.</div>
                <div class="kv-v num" style="font-size:15px;">${returnAssumption} / ${plan.inflationPct}.0% p.a.</div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="section-header-row" style="margin:0;">
              <span class="chart-title">Risk reduction glide path</span>
              <span class="badge ${isPlanB ? 'badge-amber' : 'badge-neutral'} num">
                ${isPlanB ? `${plan.planB.equityStartPct}% → 0% Equity` : '0% Equity'}
              </span>
            </div>

            <div class="glide-bar-row">
              ${isPlanB ? `
                <div class="glide-phase-eq">${plan.planB.equityStartPct}% Equity + Debt (M1–M${eqEndMonth})</div>
                <div class="glide-phase-debt">100% Debt (M${eqEndMonth + 1}–M${parkMonth})</div>
                <div class="glide-phase-sav">Savings</div>
              ` : `
                <div class="glide-phase-debt">100% Short-Term Debt (M1–M${parkMonth})</div>
                <div class="glide-phase-sav">Savings</div>
              `}
            </div>
            <div class="glide-axis num">
              <span>M0</span>
              <span>M${parkMonth} (Auto-park)</span>
              <span>M${plan.months}</span>
            </div>

            <p class="plan-note">
              ${isPlanB
                ? 'Lakshya automatically tapers equity to 0% before your final months and parks your corpus in liquid savings so a market drop cannot delay your purchase.'
                : 'If you ever switch to a risk-based plan, Lakshya automatically reduces equity exposure as the deadline approaches.'}
            </p>
          </div>

          <div class="card">
            <div class="chart-title">Risks &amp; potential shortfalls</div>
            <ul class="bullet-list">
              <li>Projections are illustrative; mutual fund returns are not guaranteed.</li>
              <li>Debt funds are not risk-free and carry interest-rate and credit risk.</li>
              <li>If prices rise faster than ${plan.inflationPct}% p.a., Lakshya will prompt you before making any SIP change.</li>
            </ul>
          </div>

          <label class="consent-box ${d.consentChecked ? 'checked' : ''}" for="planConsentCheckbox">
            <input class="consent-native-input" id="planConsentCheckbox" type="checkbox" ${d.consentChecked ? 'checked' : ''} />
            <span class="consent-check" aria-hidden="true">${d.consentChecked ? iconSvg('check') : ''}</span>
            <span class="consent-text">
              I understand this plan and authorise Groww Lakshya to prepare my <strong class="num" style="color:var(--text-primary);">${ENGINE.formatINR(chosenSip)}/month</strong> SIP order for final UPI/mandate confirmation. No money is debited without my approval.
            </span>
          </label>
        </div>

        <div class="sticky-cta-bar">
          <div class="btn-row-2">
            <button class="btn-secondary" data-action="goto-step-2" type="button">Edit my inputs</button>
            <button class="btn-primary" data-action="confirm-plan-mandate" type="button" ${d.consentChecked ? '' : 'disabled'}>Approve plan</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 8: ACTIVE GOAL DETAIL & TRACKER
  // =========================================================
  function renderGoalDetail() {
    const goal = getActiveGoal();
    const isBikeM6 = goal.id === 'bike' && state.detailTimelineView === 'm6' && goal.m6Preview;
    const viewGoal = isBikeM6 ? {
      ...goal,
      savedAmount: goal.m6Preview.savedAmount,
      monthsLeft: goal.m6Preview.monthsLeft,
      elapsedMonths: goal.m6Preview.elapsedMonths,
      monthlySip: goal.planApproved ? goal.monthlySip : goal.m6Preview.monthlySip,
      status: 'On track'
    } : goal;

    const pct = Math.min(100, Math.round((viewGoal.savedAmount / Math.max(1, viewGoal.targetAmount)) * 100));
    const hasWatch = viewGoal.status === 'Watch';

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="go-home" type="button" aria-label="Back to Lakshya">${iconSvg('back')}</button>
          <div class="sub-topbar-title strong">${escapeHtml(goal.title)}</div>
          <button class="ask-lakshya-pill" data-action="open-ai" type="button">
            ${iconSvg('spark', 12)}
            <span>Ask Lakshya</span>
          </button>
        </header>

        <div class="page-pad">
          ${goal.id === 'bike' ? `
            <div class="seg-switch" style="align-self:flex-start;">
              <button class="seg-btn ${state.detailTimelineView === 'm6' ? 'active' : ''}" data-set-timeline="m6" type="button">Month 6 Tracker</button>
              <button class="seg-btn ${state.detailTimelineView === 'm0' ? 'active' : ''}" data-set-timeline="m0" type="button">Starting State (M0)</button>
            </div>
          ` : ''}

          <section class="hero-savings-card">
            <div class="hero-top-flex">
              <div>
                <div class="hero-label">Current saved amount</div>
                <div class="hero-amount num">${ENGINE.formatINR(viewGoal.savedAmount)}</div>
              </div>
              <span class="badge ${hasWatch ? 'badge-amber' : 'badge-mint'}">${escapeHtml(viewGoal.status)}</span>
            </div>

            <div class="progress-track" style="margin-top:12px;height:7px;">
              <div class="progress-fill" style="width:${pct}%;"></div>
            </div>

            <div class="hero-divider"></div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <div>
                <div class="stat-k">Goal target</div>
                <div class="stat-v num">${ENGINE.formatINR(viewGoal.targetAmount)}</div>
              </div>
              <div>
                <div class="stat-k">Time left</div>
                <div class="stat-v num">${viewGoal.monthsLeft} months</div>
              </div>
              <div>
                <div class="stat-k">Monthly SIP</div>
                <div class="stat-v mint num">${ENGINE.formatINR(viewGoal.monthlySip)}</div>
              </div>
            </div>
          </section>

          <div class="card">
            <div class="chart-card-head">
              <div class="chart-title">Actual vs planned progress</div>
              <div class="chart-legend">
                <span class="legend-item"><span class="legend-line-solid"></span> Actual</span>
                <span class="legend-item"><span class="legend-line-dash"></span> Planned</span>
              </div>
            </div>
            ${CHARTS.renderActualVsPlannedChart(viewGoal)}
            <div class="kv-footer-line">
              <span style="color:var(--text-secondary);">Next contribution date</span>
              <strong class="num">${escapeHtml(goal.nextSipDate || '05 Jan 2027')}</strong>
            </div>
          </div>

          ${hasWatch ? `
            <div class="card card-amber" style="display:flex;gap:10px;align-items:flex-start;">
              <span style="color:var(--amber);margin-top:1px;">${iconSvg('info', 18)}</span>
              <div>
                <div class="checkin-title" style="color:var(--amber);">Funding gap detected: ₹9,622</div>
                <div class="checkin-desc">At ₹3,000/month, projected corpus falls short by Month 24.</div>
                <button class="inline-action-link" data-action="inspect-gap" data-goal-id="${goal.id}" type="button">
                  Fix gap now →
                </button>
              </div>
            </div>
          ` : `
            <div class="card card-mint" style="display:flex;gap:10px;align-items:flex-start;">
              <span style="color:var(--groww-mint);margin-top:1px;">${iconSvg('checkCircle', 18)}</span>
              <div>
                <div class="checkin-title">Monthly check-in: Ahead by ${isBikeM6 ? '₹1,150' : '₹680'}</div>
                <div class="checkin-desc">
                  Your ${isBikeM6 ? '6th' : 'latest'} SIP of ${ENGINE.formatINR(viewGoal.monthlySip)} cleared on 05 Dec. No action needed right now.
                </div>
              </div>
            </div>
          `}

          <div class="action-3-grid">
            <button class="action-tile" data-action="open-view-plan-modal" type="button">
              ${iconSvg('doc', 19)}
              <span>View plan</span>
            </button>
            <button class="action-tile" data-action="edit-current-goal" type="button">
              ${iconSvg('edit', 19)}
              <span>Update goal</span>
            </button>
            <button class="action-tile" data-action="open-simulator" type="button">
              ${iconSvg('zap', 19)}
              <span>Simulate change</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 9: GOAL CHECK-IN / 5 SCENARIOS ("MOMENTS THAT MATTER")
  // =========================================================
  function renderCheckinScenario() {
    const goal = getActiveGoal();
    const sc = ENGINE.evaluateScenario(goal, state.scenarioKey, state.incomeSubMode, state.simPlanMode);
    const alertCls = sc.tone === 'mint' ? 'card-mint' : 'card-amber';
    const alertColor = sc.tone === 'mint' ? 'var(--groww-mint)' : 'var(--amber)';

    const scenarioKeys = [
      { k: 'dip', label: 'Market Dip -15%' },
      { k: 'rally', label: 'Market Rally +25%' },
      { k: 'inflation', label: 'Inflation 10%' },
      { k: 'repocut', label: 'RBI Cut -0.5%' },
      { k: 'income', label: 'Income Change' }
    ];

    const pillsHtml = scenarioKeys.map((item) => `
      <button class="scenario-pill ${state.scenarioKey === item.k ? 'active' : ''}" data-select-scenario="${item.k}" type="button">
        ${item.label}
      </button>
    `).join('');

    const dipPlanSwitch = state.scenarioKey === 'dip' ? `
      <div class="seg-switch" style="align-self:flex-start;">
        <button class="seg-btn ${state.simPlanMode === 'B' ? 'active' : ''}" data-sim-plan-mode="B" type="button">Plan B (20% Equity)</button>
        <button class="seg-btn ${state.simPlanMode === 'A' ? 'active' : ''}" data-sim-plan-mode="A" type="button">Plan A (0% Equity)</button>
      </div>
    ` : '';

    const incomeToggle = state.scenarioKey === 'income' ? `
      <div class="seg-switch" style="align-self:flex-start;">
        <button class="seg-btn ${state.incomeSubMode === 'raise' ? 'active' : ''}" data-income-mode="raise" type="button">+20% Salary Raise</button>
        <button class="seg-btn ${state.incomeSubMode === 'pause' ? 'active' : ''}" data-income-mode="pause" type="button">2-Month Job Pause</button>
      </div>
    ` : '';

    const selOpt = state.scenarioOption;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Goal check-in</div>
          <button class="ask-lakshya-pill" data-action="open-ai" type="button">
            ${iconSvg('spark', 12)}
            <span>Ask Lakshya</span>
          </button>
        </header>

        <div class="page-pad">
          <div class="scenario-pills-scroll">${pillsHtml}</div>
          ${dipPlanSwitch}
          ${incomeToggle}

          <div class="card ${alertCls}">
            <div style="display:flex;align-items:flex-start;gap:9px;">
              <span style="color:${alertColor};margin-top:1px;flex-shrink:0;">${iconSvg(sc.tone === 'mint' ? 'checkCircle' : 'info', 18)}</span>
              <div>
                <div style="font-size:14.5px;font-weight:700;color:${alertColor};">${escapeHtml(sc.alertTitle)}</div>
                <div style="font-size:12px;line-height:1.48;color:var(--text-primary);margin-top:4px;">${escapeHtml(sc.alertBody)}</div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="chart-title">Before &amp; after comparison</div>
            <div class="compare-mini-grid">
              <div class="mini-stat-box">
                <div class="kv-k">${sc.prevLabel || 'Previous projection'}</div>
                <div class="kv-v num" style="font-size:16px;">${ENGINE.formatINR(sc.prevProjection)}</div>
              </div>
              <div class="mini-stat-box ${sc.tone === 'mint' ? 'mint' : 'coral'}">
                <div class="kv-k" style="color:${sc.tone === 'mint' ? 'var(--groww-mint)' : 'var(--coral-light)'};">${sc.revLabel || 'Revised projection'}</div>
                <div class="kv-v num" style="font-size:16px;color:${sc.tone === 'mint' ? 'var(--groww-mint)' : 'var(--coral-light)'};">${ENGINE.formatINR(sc.revisedProjection)}</div>
              </div>
            </div>
            <div class="kv-grid-2" style="margin-top:12px;">
              <div>
                <div class="kv-k">${sc.gapLabel || 'New funding gap'}</div>
                <div class="kv-v num ${sc.tone === 'mint' ? 'mint' : 'amber'}">${sc.gapValueText || ENGINE.formatINR(sc.gap)}</div>
              </div>
              <div>
                <div class="kv-k">Time remaining</div>
                <div class="kv-v num">${escapeHtml(sc.timeRemaining)}</div>
              </div>
            </div>
          </div>

          <div class="section-title" style="font-size:14.5px;">Calm ways to stay on track</div>

          <article class="lever-card ${selOpt === 'suggested' ? 'selected' : ''}" data-select-sc-opt="suggested">
            <div class="lever-head">
              <div style="font-size:13.5px;font-weight:700;">${escapeHtml(sc.suggested.title)}</div>
              <span class="badge badge-mint">${escapeHtml(sc.suggested.badge)}</span>
            </div>
            <div class="lever-tradeoff" style="margin-top:6px;">${escapeHtml(sc.suggested.desc)}</div>
          </article>

          <article class="lever-card ${selOpt === 'alternative' ? 'selected' : ''}" data-select-sc-opt="alternative">
            <div style="font-size:13.5px;font-weight:700;">${escapeHtml(sc.alternative.title)}</div>
            <div class="lever-tradeoff" style="margin-top:6px;">${escapeHtml(sc.alternative.desc)}</div>
          </article>
        </div>

        <div class="sticky-cta-bar">
          <div class="btn-row-2">
            <button class="btn-secondary" data-action="back" type="button">Keep current plan</button>
            <button class="btn-primary" data-action="goto-approve-change" type="button">Review proposed change</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 10: APPROVE PLAN ADJUSTMENT (EXPLICIT CONSENT)
  // =========================================================
  function renderApproveChange() {
    const goal = getActiveGoal();
    const sc = ENGINE.evaluateScenario(goal, state.scenarioKey, state.incomeSubMode, state.simPlanMode);
    const chosen = state.scenarioOption === 'alternative' ? sc.alternative : sc.suggested;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="back" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title">Review change</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div>
            <h1 class="h1-screen">Approve plan adjustment?</h1>
            <p class="sub-screen">Lakshya never modifies your SIP or investments without your explicit approval.</p>
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="kv-k">Current plan</div>
              <div class="kv-v num" style="font-size:17px;margin-top:4px;">${ENGINE.formatINR(chosen.currentSip)}/mo</div>
              <div class="kv-k num" style="margin-top:4px;">Est. ${ENGINE.formatINR(sc.revisedProjection)}</div>
            </div>
            <div class="card card-mint">
              <div class="kv-k" style="color:var(--groww-mint);font-weight:600;">Proposed plan</div>
              <div class="kv-v num" style="font-size:17px;margin-top:4px;">${ENGINE.formatINR(chosen.proposedSip)}/mo</div>
              <div class="kv-k num" style="color:var(--groww-mint);margin-top:4px;">Est. ${ENGINE.formatINR(chosen.proposedEst)}</div>
            </div>
          </div>

          <div class="explain-card-stack">
            <div class="explain-card">
              <div class="explain-title">What changed</div>
              <div class="explain-body">${escapeHtml(chosen.whatChanged)}</div>
            </div>
            <div class="explain-card">
              <div class="explain-title">Why Lakshya suggests this</div>
              <div class="explain-body">${escapeHtml(chosen.whySuggests)}</div>
            </div>
            <div class="explain-card">
              <div class="explain-title">Expected benefit &amp; trade-offs</div>
              <div class="explain-body">${escapeHtml(chosen.benefitTradeoff)}</div>
            </div>
            <div class="explain-card">
              <div class="explain-title">If you do nothing</div>
              <div class="explain-body">${escapeHtml(chosen.ifDoNothing)}</div>
            </div>
          </div>
        </div>

        <div class="sticky-cta-bar">
          <div class="btn-row-2">
            <button class="btn-secondary" data-action="keep-plan-toast" type="button">Keep my plan</button>
            <button class="btn-primary" data-action="apply-plan-adjustment" type="button">Approve change</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SCREEN 11: GOAL-LOCK REVIEW & GOAL COMPLETED
  // =========================================================
  function renderGoalLock() {
    const goal = state.goals.find((g) => g.id === state.activeGoalId) || state.goals[2];
    const isCompleted = state.lockTab === 'completed' || goal.locked;

    return `
      <div class="screen-animate">
        <header class="sub-topbar">
          <button class="back-btn" data-action="go-home" type="button" aria-label="Back">${iconSvg('back')}</button>
          <div class="sub-topbar-title strong">${escapeHtml(goal.title)}</div>
          <div class="topbar-spacer"></div>
        </header>

        <div class="page-pad">
          <div class="lock-seg-bar">
            <button class="lock-seg-tab ${!isCompleted ? 'active' : ''}" data-set-lock-tab="review" type="button">Goal-lock review</button>
            <button class="lock-seg-tab ${isCompleted ? 'active' : ''}" data-set-lock-tab="completed" type="button">Goal completed</button>
          </div>

          ${!isCompleted ? `
            <div class="card card-mint">
              <div style="display:flex;align-items:flex-start;gap:10px;">
                <span style="color:var(--groww-mint);margin-top:2px;">${iconSvg('lock', 18)}</span>
                <div>
                  <div style="font-size:15px;font-weight:700;color:var(--groww-mint);">Ready to lock your goal</div>
                  <div style="font-size:12.5px;line-height:1.45;color:var(--text-primary);margin-top:4px;">
                    Your ${ENGINE.formatINR(goal.targetAmount)} target is already covered without further monthly contributions under lower-risk assumptions.
                  </div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="kv-grid-2">
                <div>
                  <div class="kv-k">Current corpus</div>
                  <div class="kv-v mint num" style="font-size:16px;">${ENGINE.formatINR(goal.savedAmount)}</div>
                </div>
                <div>
                  <div class="kv-k">Goal target</div>
                  <div class="kv-v num" style="font-size:16px;">${ENGINE.formatINR(goal.targetAmount)}</div>
                </div>
                <div>
                  <div class="kv-k">Remaining time</div>
                  <div class="kv-v num" style="font-size:15px;">${goal.monthsLeft} months</div>
                </div>
                <div>
                  <div class="kv-k">Proposed allocation</div>
                  <div class="kv-v" style="font-size:14px;">100% Liquid / Savings</div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="chart-title">Transaction implications</div>
              <p class="plan-note" style="margin-top:6px;">
                Approving goal-lock pauses your ${ENGINE.formatINR(goal.previousSip || 3000)}/month SIP and shifts funds to a low-volatility liquid/savings parking instrument. Short-term capital gains tax may apply on redeemed units.
              </p>
            </div>

            <button class="btn-primary" data-action="approve-goal-lock" type="button" style="margin-top:4px;">
              Approve goal lock
            </button>
          ` : `
            <div class="card card-mint" style="text-align:center;padding:22px 16px;">
              <div style="width:46px;height:46px;border-radius:50%;background:var(--mint-bg-strong);color:var(--groww-mint);display:grid;place-items:center;margin:0 auto 10px;">
                ${iconSvg('checkCircle', 24)}
              </div>
              <div style="font-size:17px;font-weight:800;color:var(--text-primary);">Goal protected &amp; locked!</div>
              <div style="font-size:12.5px;line-height:1.5;color:var(--text-secondary);margin-top:6px;">
                ${ENGINE.formatINR(goal.savedAmount)} is safely parked in <strong>100% Liquid / Savings</strong> and your monthly SIP is paused. Your ${escapeHtml(goal.title.toLowerCase())} is immune to market dips for the remaining ${goal.monthsLeft} months.
              </div>
            </div>

            <div class="card">
              <div class="kv-grid-2">
                <div>
                  <div class="kv-k">Locked corpus</div>
                  <div class="kv-v mint num">${ENGINE.formatINR(goal.savedAmount)}</div>
                </div>
                <div>
                  <div class="kv-k">AutoPay SIP</div>
                  <div class="kv-v">Paused (₹0/mo)</div>
                </div>
                <div>
                  <div class="kv-k">Allocation</div>
                  <div class="kv-v">100% Liquid / Savings</div>
                </div>
                <div>
                  <div class="kv-k">Payout status</div>
                  <div class="kv-v">Instant UPI Ready</div>
                </div>
              </div>
            </div>

            <div class="btn-row-2">
              <button class="btn-secondary" data-action="go-home" type="button">Back to goals</button>
              <button class="btn-primary" data-action="redeem-goal-upi" type="button">Withdraw to Bank</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // =========================================================
  // AUTHENTIC GROWW APP TABS: STOCKS, MUTUAL FUNDS & PAY
  // =========================================================
  function renderGrowwHeader(title) {
    return `
      <header class="groww-topbar">
        <div class="groww-topbar-left">
          ${iconSvg('growwLogo')}
          <div class="groww-topbar-title">${title}</div>
        </div>
        <div class="groww-topbar-actions">
          <button class="icon-btn-plain" data-action="toggle-search" type="button" aria-label="Search">${iconSvg('search', 19)}</button>
          <button class="icon-btn-plain" data-action="open-ai" type="button" aria-label="Ask GR-1 AI" title="Open GR-1 / Ask Lakshya">${iconSvg('swirl', 19)}</button>
          <div class="avatar-circle" data-action="open-profile" title="Aarav Sharma (Indore)">A</div>
        </div>
      </header>
    `;
  }

  function renderStocksTab() {
    const indicesHtml = DATA.stocksTab.indices.map((idx) => `
      <div class="ticker-item num">
        <span class="ticker-name">${idx.name}</span>
        <span class="ticker-val">${idx.value}</span>
        <span class="ticker-delta">${idx.delta} ⌄</span>
      </div>
    `).join('');

    const subTabs = ['Explore', 'Holdings', 'Positions', 'Orders', 'SIPs'].map((t) =>
      `<button class="groww-subtab ${state.stocksSubTab === t ? 'active' : ''}" data-stocks-tab="${t}" type="button">${t}</button>`
    ).join('');

    const recentHtml = DATA.stocksTab.recentlyViewed.map((s) => `
      <div class="recent-tile">
        <div class="brand-sq" style="background:${s.bg};color:${s.fg};">${s.label}</div>
        <div class="recent-sym">${s.sym}</div>
        <div class="recent-pct num ${s.dir}">${s.pct}</div>
      </div>
    `).join('');

    const bondsHtml = DATA.stocksTab.popularBonds.map((b) => `
      <div class="bond-card">
        <div class="bond-logo" style="background:${b.bg};color:${b.fg};">${b.code}</div>
        <div class="bond-name">${escapeHtml(b.name)}</div>
        <div class="bond-foot">
          <div>
            <div class="bond-yield num">${b.yield}</div>
            <div class="bond-tenure">${b.tenure}</div>
          </div>
          <div class="bond-rating">${b.rating} <span class="dot-green"></span></div>
        </div>
      </div>
    `).join('');

    return `
      <div class="screen-animate">
        ${renderGrowwHeader('Stocks')}
        <div class="ticker-strip">${indicesHtml}</div>
        <div class="groww-subtabs">${subTabs}</div>

        <div class="page-pad" style="padding-top:12px;">
          ${state.stocksSubTab === 'Explore' ? `
            <div class="lakshya-cross-banner" data-action="jump-lakshya" role="button" tabindex="0">
              <div>
                <div style="font-size:13px;font-weight:700;color:var(--groww-mint);">New · Groww Lakshya</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">Saving for a bike, laptop or trip in 6–36m? Plan it goal-first →</div>
              </div>
              <span class="badge badge-mint">Open</span>
            </div>

            <div class="section-title" style="font-size:15px;">Recently viewed</div>
            <div class="recent-row">${recentHtml}</div>

            <div class="section-header-row" style="margin-top:4px;">
              <div class="section-title" style="font-size:15px;">Popular Bonds</div>
              <span class="section-link" style="color:var(--text-secondary);">See all ›</span>
            </div>
            <div class="bonds-grid">${bondsHtml}</div>
          ` : `
            <div class="card" style="text-align:center;padding:24px 16px;">
              <div style="font-size:15px;font-weight:700;">${state.stocksSubTab}</div>
              <p class="sub-screen">Aarav's goal savings are tracked inside Groww Lakshya to keep short-term goals separated from stock trading.</p>
              <button class="btn-primary btn-compact" data-action="jump-lakshya" type="button" style="margin-top:14px;">Go to Lakshya Goals</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function renderMFTab() {
    const subTabs = ['Explore', 'Dashboard', 'SIPs', 'Watchlist'].map((t) =>
      `<button class="groww-subtab ${state.mfSubTab === t ? 'active' : ''}" data-mf-tab="${t}" type="button">${t}</button>`
    ).join('');

    const fundsHtml = DATA.mfTab.popularFunds.map((f) => `
      <div class="bond-card">
        <div class="bond-logo" style="background:${f.bg};color:${f.fg};">${f.code}</div>
        <div class="bond-name">${escapeHtml(f.name)}</div>
        <div class="bond-foot">
          <div class="bond-yield num" style="color:var(--groww-mint);">${f.ret}</div>
          <div class="bond-tenure">${f.period}</div>
        </div>
      </div>
    `).join('');

    return `
      <div class="screen-animate">
        ${renderGrowwHeader('Mutual Funds')}
        <div class="groww-subtabs">${subTabs}</div>

        <div class="page-pad" style="padding-top:12px;">
          ${state.mfSubTab === 'Explore' ? `
            <div class="mf-hero-card">
              <div>
                <div class="mf-hero-title">Invest every month and grow your wealth with SIP</div>
                <div class="mf-hero-sub">Start with as low as ₹500</div>
                <button class="btn-primary btn-compact" data-action="new-goal-from-mf" type="button">Start a goal SIP</button>
              </div>
              <div style="width:54px;height:54px;border-radius:14px;background:var(--mint-bg);border:1px solid var(--mint-border);color:var(--groww-mint);display:grid;place-items:center;flex-shrink:0;">
                ${iconSvg('calendar', 26)}
              </div>
            </div>

            <div class="lakshya-cross-banner" data-action="jump-lakshya" role="button" tabindex="0">
              <div>
                <div style="font-size:13px;font-weight:700;color:var(--groww-mint);">Lakshya Goal Engine</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">Unsure between Debt &amp; Equity? Get an inflation-aware split →</div>
              </div>
              <span class="badge badge-mint">Try AI</span>
            </div>

            <div class="section-title" style="font-size:15px;">Recently viewed</div>
            <div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:11px 13px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <div class="bond-logo" style="background:${DATA.mfTab.recentFund.bg};color:${DATA.mfTab.recentFund.fg};">${DATA.mfTab.recentFund.code}</div>
                <div style="font-size:13.5px;font-weight:600;">${DATA.mfTab.recentFund.name}</div>
              </div>
              <span class="num" style="font-size:12px;font-weight:700;color:var(--groww-mint);">${DATA.mfTab.recentFund.ret}</span>
            </div>

            <div class="section-header-row" style="margin-top:2px;">
              <div class="section-title" style="font-size:15px;">Popular Funds</div>
              <span class="section-link">View all ›</span>
            </div>
            <div class="bonds-grid">${fundsHtml}</div>
          ` : `
            <div class="card">
              <div class="section-title">Goal-Linked Mutual Fund SIPs</div>
              <p class="sub-screen">Active SIP mandates managed via Groww Lakshya:</p>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">
                ${state.goals.map((g) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-top:1px solid var(--border-subtle);">
                    <div>
                      <div style="font-size:13px;font-weight:600;">${escapeHtml(g.title)}</div>
                      <div style="font-size:11px;color:var(--text-secondary);">Debt/Savings Glide · ${g.monthsLeft}m left</div>
                    </div>
                    <strong class="num" style="color:var(--groww-mint);">${ENGINE.formatINR(g.monthlySip)}/mo</strong>
                  </div>
                `).join('')}
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function renderPayTab() {
    return `
      <div class="screen-animate">
        ${renderGrowwHeader('Pay')}
        <div class="page-pad">
          <div class="hero-savings-card">
            <div class="hero-label">UPI ID linked for Goal AutoPay</div>
            <div style="font-size:16px;font-weight:700;margin-top:4px;color:var(--groww-mint);">${DATA.persona.upiId}</div>
            <div class="hero-divider"></div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">
              Explicit consent rule: No UPI AutoPay SIP is created or modified by Lakshya without your PIN / mandate approval.
            </div>
          </div>

          <div class="section-title">Goal AutoPay Mandates</div>
          ${state.goals.map((g) => `
            <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div style="font-size:14px;font-weight:700;">${escapeHtml(g.title)}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">Next debit: ${escapeHtml(g.nextSipDate || '05 Jan 2027')}</div>
              </div>
              <div style="text-align:right;">
                <div class="num" style="font-size:14px;font-weight:700;">${ENGINE.formatINR(g.monthlySip)}/mo</div>
                <span class="badge ${g.locked || g.monthlySip === 0 ? 'badge-neutral' : 'badge-mint'}" style="margin-top:4px;">
                  ${g.locked || g.monthlySip === 0 ? 'Paused' : 'Active'}
                </span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // =========================================================
  // ASK LAKSHYA AI COPILOT DRAWER (MULTILINGUAL + CONTEXTUAL)
  // =========================================================
  function getContextualAiAnswer(query) {
    const q = (query || '').toLowerCase();
    const lang = state.aiLang;
    const goal = getActiveGoal();

    if (/equity|plan a|plan b|0%|इक्विटी/.test(q)) {
      if (lang === 'hi') {
        return {
          text: 'आपके 24 महीने के लक्ष्य के लिए 0% इक्विटी (प्लान A) सुरक्षित है क्योंकि बाजार की गिरावट खरीदारी की तारीख टाल सकती है। यदि आपके पास 3 महीने का इमरजेंसी फंड है, तो प्लान B में अधिकतम 20% इक्विटी ग्लाइड-पाथ मिलता है जो लक्ष्य के पास 0% हो जाता है।',
          actionLabel: 'Compare Plan A vs B',
          actionFn: () => { closeAiSheet(); navigateTo('compare'); }
        };
      }
      if (lang === 'hinglish') {
        return {
          text: '24-month goal ke liye Plan A mein 0% equity isliye rakhi hai taaki market crash aapki bike purchase date na bigaade. Agar emergency fund ready hai, toh Plan B mein sirf 20% equity glide-path milta hai jo aakhiri mahino mein 0% ho jaata hai.',
          actionLabel: 'Compare Plan A vs B',
          actionFn: () => { closeAiSheet(); navigateTo('compare'); }
        };
      }
      return {
        text: `For a ${goal.totalMonths || 24}-month goal, Plan A stays at 0% equity because a market dip near your purchase date hurts more than earning +1–2% extra return. Plan B unlocks up to 20% equity only because Aarav has a 3-month emergency fund and automatically tapers to 0% before Month 21.`,
        actionLabel: 'Compare Plan A vs B',
        actionFn: () => { closeAiSheet(); navigateTo('compare'); }
      };
    }

    if (/15%|fall|dip|crash|गिर|gira/.test(q)) {
      if (lang === 'hi') {
        return {
          text: 'अगर बाज़ार 15% गिरता भी है, तो प्लान B में 80% पैसा डेट में सुरक्षित रहता है — कुल असर केवल –₹2,160 होगा। घबराकर निकलने के बजाय ₹150/माह जोड़कर लक्ष्य पूरा किया जा सकता है।',
          actionLabel: 'Simulate -15% Dip',
          actionFn: () => { closeAiSheet(); state.scenarioKey = 'dip'; navigateTo('checkin'); }
        };
      }
      if (lang === 'hinglish') {
        return {
          text: 'Market 15% girne par bhi 80% paisa Debt mein safe rehta hai — portfolio par sirf –₹2,160 ka impact aata hai. Panic exit karne ke bajay sirf ₹150/month badha kar aap Dec 2028 tak goal poora kar sakte hain.',
          actionLabel: 'Open -15% Dip Check-in',
          actionFn: () => { closeAiSheet(); state.scenarioKey = 'dip'; navigateTo('checkin'); }
        };
      }
      return {
        text: 'Even in a -15% equity dip, 80% of your money sits untouched in Debt — limiting portfolio impact to –₹2,160. Instead of panic-selling, adding just +₹150/month closes the gap without extra market risk.',
        actionLabel: 'Simulate -15% Dip',
        actionFn: () => { closeAiSheet(); state.scenarioKey = 'dip'; navigateTo('checkin'); }
      };
    }

    if (/lock|cert|सर्टिफिकेशन|लॉक/.test(q)) {
      return {
        text: lang === 'hinglish'
          ? 'Aapka ₹48,000 Certification goal target poora ho chuka hai! Goal-Lock on karne se SIP pause ho jaati hai aur paisa 100% Liquid/Savings mein safe ho jaata hai.'
          : 'Your ₹48,000 Professional certification goal has already hit 100% of its target with 4 months left. Locking it pauses your SIP and moves funds to 100% Liquid/Savings so late market volatility cannot erode it.',
        actionLabel: 'Open Goal-Lock Review',
        actionFn: () => { closeAiSheet(); state.activeGoalId = 'cert'; state.lockTab = 'review'; navigateTo('lock'); }
      };
    }

    if (/inflation|महंगाई|calculate|कैसे/.test(q)) {
      return {
        text: lang === 'hinglish'
          ? 'Aaj ₹1,20,000 ki bike 5% annual inflation ke saath 2 saal mein ₹1,32,300 ki hogi (1,20,000 × 1.05²). Lakshya is badhti keemat ko pehle din hi target mein add karta hai.'
          : 'Today’s ₹1,20,000 bike rises at 5% p.a. compounding over 2 years (₹1,20,000 × 1.05² = ₹1,32,300). Unlike static SIP calculators, Lakshya adjusts your target for inflation from day one.',
        actionLabel: 'View Estimate Math',
        actionFn: () => { closeAiSheet(); state.estimateHowOpen = true; navigateTo('estimate'); }
      };
    }

    return {
      text: `For ${goal.title}, you currently have ${ENGINE.formatINR(goal.savedAmount)} saved toward ${ENGINE.formatINR(goal.targetAmount)}. All projections are educational guidance only — you explicitly review and approve every rupee before any SIP changes.`,
      actionLabel: 'Run Scenario Simulator',
      actionFn: () => { closeAiSheet(); navigateTo('checkin'); }
    };
  }

  function openAiSheet() {
    state.aiOpen = true;
    const goal = getActiveGoal();
    aiContextLabelEl.textContent = `Context: ${goal.title} · ${state.screen}`;
    if (state.aiMessages.length === 0) {
      state.aiMessages.push({ role: 'bot', text: DATA.aiCopy[state.aiLang].welcome });
    }
    renderAiSheet();
    aiSheetBackdrop.hidden = false;
  }

  function closeAiSheet() {
    state.aiOpen = false;
    aiSheetBackdrop.hidden = true;
  }

  function renderAiSheet() {
    document.querySelectorAll('#aiLangBar .lang-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === state.aiLang);
    });

    aiMessagesEl.innerHTML = state.aiMessages.map((m, idx) => `
      <div class="msg-bubble ${m.role}">
        <div>${escapeHtml(m.text)}</div>
        ${m.actionLabel ? `<button class="msg-action-btn" data-ai-msg-action="${idx}" type="button">${escapeHtml(m.actionLabel)} →</button>` : ''}
      </div>
    `).join('');
    aiMessagesEl.scrollTop = aiMessagesEl.scrollHeight;

    const prompts = DATA.aiCopy[state.aiLang].prompts;
    aiQuickPromptsEl.innerHTML = prompts.map((p) =>
      `<button class="quick-prompt-chip" data-ai-prompt="${escapeHtml(p)}" type="button">${escapeHtml(p)}</button>`
    ).join('');
  }

  function sendAiQuery(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    state.aiMessages.push({ role: 'user', text: clean });
    const reply = getContextualAiAnswer(clean);
    state.aiMessages.push({ role: 'bot', ...reply });
    aiChatInput.value = '';
    renderAiSheet();
  }

  // =========================================================
  // MODAL SHEETS (UPI MANDATE, VIEW PLAN, PROFILE)
  // =========================================================
  function openModal(html) {
    modalSheetContent.innerHTML = `<div class="sheet-handle"></div>${html}`;
    modalSheetBackdrop.hidden = false;
  }

  function closeModal() {
    modalSheetBackdrop.hidden = true;
  }

  function openUpiMandateModal() {
    const d = state.draft;
    const plan = ENGINE.evaluateGoalPlan(d);
    const isPlanB = d.selectedPlan === 'B' && plan.planB.qualified;
    const chosenSip = isPlanB ? plan.planB.sip : plan.planA.sip;

    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div style="font-size:16px;font-weight:700;">Confirm UPI AutoPay Mandate</div>
        <button class="icon-close-btn" data-action="close-modal" type="button">✕</button>
      </div>
      <div class="card card-mint" style="margin-bottom:12px;">
        <div style="font-size:12px;color:var(--text-secondary);">Goal &amp; Selected Plan</div>
        <div style="font-size:15px;font-weight:700;margin-top:2px;">${escapeHtml(d.title)} · ${isPlanB ? 'Plan B (Glide)' : 'Plan A (Lower-risk)'}</div>
        <div class="num" style="font-size:22px;font-weight:800;color:var(--groww-mint);margin-top:6px;">${ENGINE.formatINR(chosenSip)}/month</div>
        <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">UPI ID: ${DATA.persona.upiId} · First debit: 05 Jan 2027</div>
      </div>
      <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.45;margin-bottom:14px;">
        You can pause, edit, or cancel this goal SIP anytime with zero exit penalty from Lakshya.
      </div>
      <button class="btn-primary" data-action="finalize-plan-approval" type="button">Authorise &amp; Activate Plan</button>
    `);
  }

  function openViewPlanModal() {
    const goal = getActiveGoal();
    const isPlanB = goal.selectedPlan === 'B';
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div style="font-size:16px;font-weight:700;">Active Allocation &amp; Glide Rules</div>
        <button class="icon-close-btn" data-action="close-modal" type="button">✕</button>
      </div>
      <div class="card" style="margin-bottom:10px;">
        <div class="kv-grid-2">
          <div><div class="kv-k">Goal</div><div class="kv-v">${escapeHtml(goal.title)}</div></div>
          <div><div class="kv-k">Plan Type</div><div class="kv-v mint">${isPlanB ? 'Risk-based Glide' : 'Lower-risk Debt'}</div></div>
          <div><div class="kv-k">Current Mix</div><div class="kv-v num">${goal.allocation.equity}% Eq · ${goal.allocation.debt}% Debt · ${goal.allocation.savings}% Sav</div></div>
          <div><div class="kv-k">Final 3 Months</div><div class="kv-v">100% Liquid / Savings</div></div>
        </div>
      </div>
      <button class="btn-primary" data-action="close-modal" type="button">Done</button>
    `);
  }

  // =========================================================
  // MASTER RENDER
  // =========================================================
  function render() {
    let html = '';
    if (state.activeTab === 'stocks') {
      html = renderStocksTab();
    } else if (state.activeTab === 'mf') {
      html = renderMFTab();
    } else if (state.activeTab === 'pay') {
      html = renderPayTab();
    } else {
      switch (state.screen) {
        case 'home': html = renderLakshyaHome(); break;
        case 'create-1': html = renderCreateStep1(); break;
        case 'create-2': html = renderCreateStep2(); break;
        case 'estimate': html = renderEstimate(); break;
        case 'levers': html = renderLevers(); break;
        case 'compare': html = renderCompare(); break;
        case 'approve-plan': html = renderApprovePlan(); break;
        case 'detail': html = renderGoalDetail(); break;
        case 'checkin': html = renderCheckinScenario(); break;
        case 'approve-change': html = renderApproveChange(); break;
        case 'lock': html = renderGoalLock(); break;
        default: html = renderLakshyaHome();
      }
    }

    viewport.innerHTML = html;
    renderBottomNav();
    syncDesktopRail();
    bindDynamicInputs();
  }

  function bindDynamicInputs() {
    const nlpInput = document.getElementById('nlpGoalInput');
    if (nlpInput) {
      nlpInput.addEventListener('input', (e) => {
        const val = e.target.value;
        state.draft.nlpText = val;
        const parsed = ENGINE.parseGoalText(val);
        state.draft.category = parsed.category;
        state.draft.title = parsed.title;
        state.draft.totalMonths = parsed.months;
        state.draft.todayPrice = parsed.price;
        const box = document.getElementById('nlpUnderstoodBox');
        if (box) {
          box.querySelector('div').innerHTML = `Understood: <strong>${escapeHtml(parsed.title)}</strong> · Timeline: <strong>${parsed.months} months</strong> · Default estimate: <strong class="num">${ENGINE.formatINR(parsed.price)}</strong>`;
        }
        document.querySelectorAll('[data-select-cat]').forEach((tile) => {
          tile.classList.toggle('selected', tile.getAttribute('data-select-cat') === parsed.category);
        });
      });
    }

    const priceIn = document.getElementById('inputTodayPrice');
    if (priceIn) {
      priceIn.addEventListener('input', (e) => {
        state.draft.todayPrice = Math.max(1000, Number(e.target.value) || 0);
      });
    }

    const savedIn = document.getElementById('inputSavedAmount');
    if (savedIn) {
      savedIn.addEventListener('input', (e) => {
        state.draft.savedAmount = Math.max(0, Number(e.target.value) || 0);
      });
    }

    const sipSlider = document.getElementById('inputSipSlider');
    if (sipSlider) {
      sipSlider.addEventListener('input', (e) => {
        state.draft.monthlySip = Number(e.target.value);
        const lbl = document.getElementById('sipSliderVal');
        if (lbl) lbl.textContent = ENGINE.formatINR(state.draft.monthlySip) + '/mo';
      });
    }

    const selHorizon = document.getElementById('selectHorizon');
    if (selHorizon) {
      selHorizon.addEventListener('change', (e) => {
        state.draft.totalMonths = Number(e.target.value);
        const lbl = document.getElementById('deadlineHintLabel');
        if (lbl) lbl.textContent = `Deadline (${ENGINE.getDeadlineLabel(state.draft.totalMonths)})`;
      });
    }

    const selInfl = document.getElementById('selectInflation');
    if (selInfl) {
      selInfl.addEventListener('change', (e) => {
        state.draft.inflationPct = Number(e.target.value);
      });
    }

    const consentCb = document.getElementById('planConsentCheckbox');
    if (consentCb) {
      consentCb.addEventListener('change', (e) => {
        state.draft.consentChecked = e.target.checked;
        render();
      });
    }
  }

  // =========================================================
  // GLOBAL CLICK & FORM EVENT DELEGATION
  // =========================================================
  document.addEventListener('click', (e) => {
    const target = e.target;

    // Bottom nav tab
    const navBtn = target.closest('[data-nav-tab]');
    if (navBtn) {
      const tab = navBtn.getAttribute('data-nav-tab');
      state.activeTab = tab;
      if (tab === 'lakshya') state.screen = 'home';
      state.history = [];
      render();
      viewport.scrollTop = 0;
      return;
    }

    // Desktop rail jump
    const railJump = target.closest('[data-jump]');
    if (railJump) {
      const sc = railJump.getAttribute('data-jump');
      state.activeTab = 'lakshya';
      if (sc === 'create-1' || sc === 'create-2' || sc === 'estimate' || sc === 'levers' || sc === 'compare' || sc === 'approve-plan') {
        const bike = state.goals.find((g) => g.id === 'bike') || state.goals[0];
        syncDraftFromGoal(bike);
      }
      if (sc === 'lock') {
        state.activeGoalId = 'cert';
        state.lockTab = 'review';
      } else if (sc === 'detail' || sc === 'checkin' || sc === 'approve-change') {
        state.activeGoalId = 'bike';
        if (sc === 'checkin') state.simPlanMode = 'B';
      }
      navigateTo(sc, { tab: 'lakshya' });
      return;
    }

    const railTab = target.closest('[data-tab]');
    if (railTab) {
      state.activeTab = railTab.getAttribute('data-tab');
      render();
      viewport.scrollTop = 0;
      return;
    }

    // Open Goal Card from Home
    const goalCard = target.closest('[data-open-goal]');
    if (goalCard) {
      const gid = goalCard.getAttribute('data-open-goal');
      state.activeGoalId = gid;
      const g = getActiveGoal();
      if (g.id === 'cert' || g.status === 'Funded' || g.status === 'Locked') {
        state.lockTab = g.locked ? 'completed' : 'review';
        navigateTo('lock');
      } else {
        navigateTo('detail');
      }
      return;
    }

    // Category selection (Step 1)
    const catBtn = target.closest('[data-select-cat]');
    if (catBtn) {
      const catId = catBtn.getAttribute('data-select-cat');
      const catObj = DATA.categories.find((c) => c.id === catId);
      if (catObj) {
        state.draft.category = catObj.id;
        state.draft.title = catObj.defaultName;
        state.draft.todayPrice = catObj.defaultPrice;
        state.draft.totalMonths = catObj.defaultMonths;
        state.draft.inflationPct = catObj.defaultInflation;
        render();
      }
      return;
    }

    // NLP quick chip
    const nlpChip = target.closest('[data-nlp-chip]');
    if (nlpChip) {
      const text = nlpChip.getAttribute('data-nlp-chip');
      state.draft.nlpText = text;
      const parsed = ENGINE.parseGoalText(text);
      state.draft.category = parsed.category;
      state.draft.title = parsed.title;
      state.draft.totalMonths = parsed.months;
      state.draft.todayPrice = parsed.price;
      render();
      return;
    }

    // Step 2 segmented toggles
    const emergBtn = target.closest('[data-set-emerg]');
    if (emergBtn) {
      state.draft.hasEmergencyFund = emergBtn.getAttribute('data-set-emerg') === 'yes';
      render();
      return;
    }
    const flexBtn = target.closest('[data-set-flex]');
    if (flexBtn) {
      state.draft.flexibleDeadline = flexBtn.getAttribute('data-set-flex') === 'yes';
      render();
      return;
    }

    // Lever select (Step 4/5)
    const leverBtn = target.closest('[data-select-lever]');
    if (leverBtn && !target.closest('[data-action]')) {
      state.draft.selectedLever = leverBtn.getAttribute('data-select-lever');
      render();
      return;
    }

    // Plan Compare select
    const planCard = target.closest('[data-select-plan]');
    if (planCard) {
      const val = planCard.getAttribute('data-select-plan');
      if (val === 'disabled') {
        showToast('Plan B requires a 3-month emergency fund & ≥18m horizon.');
      } else {
        state.draft.selectedPlan = val;
        render();
      }
      return;
    }

    // Detail Timeline M0 / M6 toggle
    const tlBtn = target.closest('[data-set-timeline]');
    if (tlBtn) {
      state.detailTimelineView = tlBtn.getAttribute('data-set-timeline');
      render();
      return;
    }

    // Scenario switcher
    const scBtn = target.closest('[data-select-scenario]');
    if (scBtn) {
      state.scenarioKey = scBtn.getAttribute('data-select-scenario');
      state.scenarioOption = 'suggested';
      render();
      return;
    }

    const incBtn = target.closest('[data-income-mode]');
    if (incBtn) {
      state.incomeSubMode = incBtn.getAttribute('data-income-mode');
      state.scenarioOption = 'suggested';
      render();
      return;
    }

    const simModeBtn = target.closest('[data-sim-plan-mode]');
    if (simModeBtn) {
      state.simPlanMode = simModeBtn.getAttribute('data-sim-plan-mode');
      state.scenarioOption = 'suggested';
      render();
      return;
    }

    const scOptBtn = target.closest('[data-select-sc-opt]');
    if (scOptBtn) {
      state.scenarioOption = scOptBtn.getAttribute('data-select-sc-opt');
      render();
      return;
    }

    // Goal lock tabs
    const lockTabBtn = target.closest('[data-set-lock-tab]');
    if (lockTabBtn) {
      state.lockTab = lockTabBtn.getAttribute('data-set-lock-tab');
      render();
      return;
    }

    // Stocks / MF subtabs
    const stSub = target.closest('[data-stocks-tab]');
    if (stSub) {
      state.stocksSubTab = stSub.getAttribute('data-stocks-tab');
      render();
      return;
    }
    const mfSub = target.closest('[data-mf-tab]');
    if (mfSub) {
      state.mfSubTab = mfSub.getAttribute('data-mf-tab');
      render();
      return;
    }

    // AI Language Pill & Quick Prompt
    const langBtn = target.closest('[data-lang]');
    if (langBtn) {
      state.aiLang = langBtn.getAttribute('data-lang');
      state.aiMessages = [{ role: 'bot', text: DATA.aiCopy[state.aiLang].welcome }];
      renderAiSheet();
      return;
    }

    const promptBtn = target.closest('[data-ai-prompt]');
    if (promptBtn) {
      sendAiQuery(promptBtn.getAttribute('data-ai-prompt'));
      return;
    }

    const msgActionBtn = target.closest('[data-ai-msg-action]');
    if (msgActionBtn) {
      const idx = Number(msgActionBtn.getAttribute('data-ai-msg-action'));
      const msg = state.aiMessages[idx];
      if (msg && msg.actionFn) msg.actionFn();
      return;
    }

    // Generic data-action buttons
    const actEl = target.closest('[data-action]');
    if (!actEl) return;
    const action = actEl.getAttribute('data-action');

    switch (action) {
      case 'back':
        goBack();
        break;
      case 'go-home':
        state.history = [];
        navigateTo('home', { tab: 'lakshya', replace: true });
        break;
      case 'jump-lakshya':
        navigateTo('home', { tab: 'lakshya' });
        break;
      case 'new-goal':
      case 'new-goal-from-mf':
        startNewGoalDraft();
        navigateTo('create-1', { tab: 'lakshya' });
        break;
      case 'inspect-gap': {
        const gid = actEl.getAttribute('data-goal-id') || 'bike';
        state.activeGoalId = gid;
        const g = getActiveGoal();
        syncDraftFromGoal(g);
        navigateTo('estimate', { tab: 'lakshya' });
        break;
      }
      case 'voice-goal': {
        const sample = '2 saal mein bike leni hai 1.2 lakh ki';
        state.draft.nlpText = sample;
        const p = ENGINE.parseGoalText(sample);
        state.draft.category = p.category;
        state.draft.title = p.title;
        state.draft.totalMonths = p.months;
        state.draft.todayPrice = p.price;
        render();
        showToast('Voice captured (Hinglish): "2 saal mein bike leni hai"');
        break;
      }
      case 'goto-step-2':
        navigateTo('create-2');
        break;
      case 'goto-estimate':
        navigateTo('estimate');
        break;
      case 'goto-levers':
        navigateTo('levers');
        break;
      case 'goto-compare':
        if (state.draft.selectedLever === 'risk') {
          const plan = ENGINE.evaluateGoalPlan(state.draft);
          if (plan.planB.qualified) state.draft.selectedPlan = 'B';
        }
        navigateTo('compare');
        break;
      case 'goto-approve-plan':
        state.draft.consentChecked = false;
        navigateTo('approve-plan');
        break;
      case 'toggle-how-calc':
        state.estimateHowOpen = !state.estimateHowOpen;
        render();
        break;
      case 'toggle-why-plan':
        state.compareWhyOpen = !state.compareWhyOpen;
        render();
        break;
      case 'toggle-consent':
        state.draft.consentChecked = !state.draft.consentChecked;
        render();
        break;
      case 'confirm-plan-mandate':
        if (state.draft.consentChecked) openUpiMandateModal();
        break;
      case 'finalize-plan-approval': {
        const d = state.draft;
        const plan = ENGINE.evaluateGoalPlan(d);
        const isPlanB = d.selectedPlan === 'B' && plan.planB.qualified;
        const chosenSip = isPlanB ? plan.planB.sip : plan.planA.sip;
        const eqPct = isPlanB ? plan.planB.equityStartPct : 0;

        if (d.editingGoalId) {
          const g = state.goals.find((x) => x.id === d.editingGoalId);
          if (g) {
            g.title = d.title;
            g.todayPrice = d.todayPrice;
            g.targetAmount = plan.futureTarget;
            g.savedAmount = d.savedAmount;
            g.monthlySip = chosenSip;
            g.totalMonths = d.totalMonths;
            g.monthsLeft = d.totalMonths;
            g.inflationPct = d.inflationPct;
            g.hasEmergencyFund = d.hasEmergencyFund;
            g.flexibleDeadline = d.flexibleDeadline;
            g.selectedPlan = isPlanB ? 'B' : 'A';
            g.planApproved = true;
            g.status = 'On track';
            g.allocation = { equity: eqPct, debt: 100 - eqPct, savings: 0 };
            state.activeGoalId = g.id;
          }
        } else {
          const newId = 'goal_' + Date.now();
          state.goals.unshift({
            id: newId,
            title: d.title,
            category: d.category,
            status: 'On track',
            todayPrice: d.todayPrice,
            targetAmount: plan.futureTarget,
            savedAmount: d.savedAmount,
            monthlySip: chosenSip,
            totalMonths: d.totalMonths,
            monthsLeft: d.totalMonths,
            elapsedMonths: 0,
            inflationPct: d.inflationPct,
            hasEmergencyFund: d.hasEmergencyFund,
            flexibleDeadline: d.flexibleDeadline,
            selectedPlan: isPlanB ? 'B' : 'A',
            planApproved: true,
            locked: false,
            allocation: { equity: eqPct, debt: 100 - eqPct, savings: 0 },
            nextSipDate: '05 Jan 2027'
          });
          state.activeGoalId = newId;
        }
        state.detailTimelineView = 'm0';
        closeModal();
        showToast('UPI AutoPay authorised! Goal plan is now On track.');
        navigateTo('detail', { tab: 'lakshya', replace: true });
        break;
      }
      case 'edit-current-goal': {
        const g = getActiveGoal();
        syncDraftFromGoal(g);
        navigateTo('create-2');
        break;
      }
      case 'open-simulator': {
        const g = getActiveGoal();
        state.simPlanMode = g && g.selectedPlan === 'A' ? 'A' : 'B';
        state.activeGoalId = g ? g.id : 'bike';
        navigateTo('checkin', { tab: 'lakshya' });
        break;
      }
      case 'goto-approve-change': {
        const g = getActiveGoal();
        const sc = ENGINE.evaluateScenario(g, state.scenarioKey, state.incomeSubMode, state.simPlanMode);
        const chosen = state.scenarioOption === 'alternative' ? sc.alternative : sc.suggested;
        if (chosen.switchSimModeTo) {
          state.simPlanMode = chosen.switchSimModeTo;
          state.scenarioOption = 'suggested';
          render();
        } else {
          navigateTo('approve-change');
        }
        break;
      }
      case 'keep-plan-toast':
        showToast('Current SIP kept unchanged. Lakshya will keep monitoring.');
        navigateTo('detail', { replace: true });
        break;
      case 'apply-plan-adjustment': {
        const g = getActiveGoal();
        const sc = ENGINE.evaluateScenario(g, state.scenarioKey, state.incomeSubMode, state.simPlanMode);
        const chosen = state.scenarioOption === 'alternative' ? sc.alternative : sc.suggested;
        g.monthlySip = chosen.proposedSip;
        if (chosen.newTarget) g.targetAmount = chosen.newTarget;
        if (chosen.extendMonths) g.monthsLeft = Math.max(1, g.monthsLeft + chosen.extendMonths);
        if (chosen.lockEquity) g.allocation = { equity: 0, debt: 100, savings: 0 };
        g.status = 'On track';
        g.planApproved = true;
        showToast(`Approved! SIP updated to ${ENGINE.formatINR(chosen.proposedSip)}/mo.`);
        navigateTo('detail', { replace: true });
        break;
      }
      case 'approve-goal-lock': {
        const g = getActiveGoal();
        g.locked = true;
        g.status = 'Locked';
        g.monthlySip = 0;
        g.allocation = { equity: 0, debt: 0, savings: 100 };
        g.nextSipDate = 'Paused (Goal Locked)';
        state.lockTab = 'completed';
        render();
        showToast('Goal locked in 100% Liquid/Savings. SIP paused safely.');
        break;
      }
      case 'redeem-goal-upi':
        showToast(`Redemption request initiated to ${DATA.persona.upiId} (T+1 settlement).`);
        break;
      case 'open-view-plan-modal':
        openViewPlanModal();
        break;
      case 'open-ai':
        openAiSheet();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'open-profile':
        showToast(`${DATA.persona.name}, ${DATA.persona.age} (${DATA.persona.city}) · Income ₹35,000/mo`);
        break;
      case 'toggle-search':
        showToast('Search Stocks, Mutual Funds, or ask Lakshya for a goal');
        break;
      default:
        break;
    }
  });

  // Backdrop dismiss & AI events
  document.getElementById('closeAiSheet').addEventListener('click', closeAiSheet);
  aiSheetBackdrop.addEventListener('click', (e) => {
    if (e.target === aiSheetBackdrop) closeAiSheet();
  });
  modalSheetBackdrop.addEventListener('click', (e) => {
    if (e.target === modalSheetBackdrop) closeModal();
  });

  document.getElementById('aiChatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    sendAiQuery(aiChatInput.value);
  });

  aiVoiceBtn.addEventListener('click', () => {
    aiVoiceBtn.classList.add('listening');
    setTimeout(() => {
      aiVoiceBtn.classList.remove('listening');
      const voiceSample = state.aiLang === 'hi'
        ? 'बाज़ार 15% गिरा तो क्या होगा?'
        : 'Market 15% gira toh kya hoga?';
      if (state.aiLang === 'en') state.aiLang = 'hinglish';
      sendAiQuery(voiceSample);
    }, 450);
  });

  document.getElementById('openAiFromRail').addEventListener('click', openAiSheet);
  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    state = createInitialState();
    closeAiSheet();
    closeModal();
    render();
    showToast("Prototype reset to Aarav's starting profile.");
  });

  // Initial Boot
  render();
})();
