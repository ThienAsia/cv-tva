(function () {
  "use strict";

  const i18nBundle = window.CV_DATA_I18N || (window.CV_DATA ? { vi: window.CV_DATA } : null);
  if (!i18nBundle || (!i18nBundle.vi && !i18nBundle.en)) {
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const urlParams = new URLSearchParams(window.location.search);

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors in private/restricted browsers
    }
  }

  function resolveInitialLang() {
    const paramLang = (urlParams.get("lang") || "").toLowerCase().trim();
    if ((paramLang === "en" || paramLang === "vi") && i18nBundle[paramLang]) {
      return paramLang;
    }
    const storedLang = (safeGetStorage("cv_tva_lang") || "").toLowerCase().trim();
    if ((storedLang === "en" || storedLang === "vi") && i18nBundle[storedLang]) {
      return storedLang;
    }
    return i18nBundle.vi ? "vi" : Object.keys(i18nBundle)[0];
  }

  function resolveInitialSfx() {
    const stored = safeGetStorage("cv_tva_sfx");
    if (stored === "0" || stored === "false") return false;
    return true;
  }

  const state = {
    lang: resolveInitialLang(),
    sfxEnabled: resolveInitialSfx(),
    audioCtx: null,
    sfxNoiseBuffer: null,
    activeTimelineIndex: 0,
    activeSkillFilter: "all",
    savedSkillFilter: null,
    skillsAnimated: false,
    isManualPrintPreview: false,
    bootTimerIds: [],
    stampSfxTimerId: null,
    typeTimerId: null,
    bgmVolume: 0.18,
    userMutedAudio: false,
    audioMode: "off",
    audioFadeRaf: null,
    lightboxItems: [],
    lightboxIndex: 0,
    lastFocusedEl: null,
    startBgm: null,
    muteBgm: null,
    syncAudioLabel: null,
    resumeParticles: null
  };

  function getData() {
    return i18nBundle[state.lang] || i18nBundle.vi || i18nBundle.en;
  }

  function getUi(key, fallback) {
    const bundle = getData();
    if (bundle && bundle.ui && Object.prototype.hasOwnProperty.call(bundle.ui, key)) {
      const val = bundle.ui[key];
      if (val !== undefined && val !== null) return val;
    }
    return fallback !== undefined ? fallback : "";
  }

  const els = {
    bootOverlay: document.getElementById("boot-overlay"),
    bootLines: document.getElementById("boot-lines"),
    bootProgressBar: document.getElementById("boot-progress-bar"),
    skipBootBtn: document.getElementById("skip-boot-btn"),
    enterMutedBtn: document.getElementById("enter-muted-btn"),
    replayBootBtn: document.getElementById("replay-boot-btn"),
    mobileReplayBootBtn: document.getElementById("mobile-replay-boot-btn"),
    toggleCrtBtn: document.getElementById("toggle-crt-btn"),
    mobileToggleCrtBtn: document.getElementById("mobile-toggle-crt-btn"),
    sfxToggleBtn: document.getElementById("sfx-toggle-btn"),
    mobileSfxToggleBtn: document.getElementById("mobile-sfx-toggle-btn"),
    langToggleBtn: document.getElementById("lang-toggle-btn"),
    mobileLangToggleBtn: document.getElementById("mobile-lang-toggle-btn"),
    mobileMenuBtn: document.getElementById("mobile-menu-btn"),
    mobileNavDrawer: document.getElementById("mobile-nav-drawer"),
    bgmAudio: document.getElementById("bgm-audio"),
    audioToggleBtn: document.getElementById("audio-toggle-btn"),
    audioBtnLabel: document.getElementById("audio-btn-label"),
    bgmVolume: document.getElementById("bgm-volume"),
    openPrintBtn: document.getElementById("open-print-btn"),
    heroPrintBtn: document.getElementById("hero-print-btn"),
    printToolbar: document.getElementById("print-toolbar"),
    printUseTvaPhoto: document.getElementById("print-use-tva-photo"),
    triggerPrintBtn: document.getElementById("trigger-print-btn"),
    exitPrintBtn: document.getElementById("exit-print-btn"),
    portraitImg: document.getElementById("portrait-img"),
    variantCard: document.getElementById("variant-card"),
    tvaStamp: document.getElementById("tva-stamp"),
    heroMetaGrid: document.getElementById("hero-meta-grid"),
    heroSummary: document.getElementById("hero-summary"),
    timelineSection: document.getElementById("timeline-section"),
    timelineParticles: document.getElementById("timeline-particles"),
    chronoVarianceReadout: document.getElementById("chrono-variance-readout"),
    timelineSelector: document.getElementById("timeline-selector"),
    timelineDetail: document.getElementById("timeline-detail"),
    timelinePrintAll: document.getElementById("timeline-print-all"),
    skillFilters: document.getElementById("skill-filters"),
    skillsGrid: document.getElementById("skills-grid"),
    advantagesGrid: document.getElementById("advantages-grid"),
    contactsGrid: document.getElementById("contacts-grid"),
    mascotTrigger: document.getElementById("mascot-trigger"),
    mascotBubble: document.getElementById("mascot-bubble"),
    mascotCloseBtn: document.getElementById("mascot-close-btn"),
    mascotPrintBtn: document.getElementById("mascot-print-btn"),
    lightbox: document.getElementById("image-lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxTitle: document.getElementById("lightbox-title"),
    lightboxDetail: document.getElementById("lightbox-detail"),
    lightboxCloseBtn: document.getElementById("lightbox-close-btn"),
    lightboxPrevBtn: document.getElementById("lightbox-prev-btn"),
    lightboxNextBtn: document.getElementById("lightbox-next-btn"),
    toastContainer: document.getElementById("toast-container")
  };

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function computeAgeLabel(dobIso, fallbackLabel) {
    if (!dobIso) return fallbackLabel || "";
    const parts = String(dobIso).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return fallbackLabel || "";
    const [year, month, day] = parts;
    const now = new Date();
    let age = now.getFullYear() - year;
    const mDiff = now.getMonth() + 1 - month;
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < day)) {
      age -= 1;
    }
    const suffix = String(getUi("ageSuffix", state.lang === "en" ? "y/o" : "tuổi")).trim();
    return age > 0 ? `${age} ${suffix}` : fallbackLabel || "";
  }

  function formatCopiedToast(val) {
    const tpl = getUi(
      "toastCopied",
      state.lang === "en" ? "COPIED TO TEMPAD:" : "ĐÃ SAO CHÉP VÀO TEMPAD:"
    );
    if (tpl.includes("{value}")) return tpl.replace("{value}", val);
    return `${tpl.replace(/\s*:?\s*$/, "")}: ${val}`;
  }

  function showToast(message) {
    if (!els.toastContainer || !message) return;
    const toast = document.createElement("div");
    toast.className = "tva-toast";
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2200);
  }

  function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).catch(() => fallbackCopy(value));
    }
    return fallbackCopy(value);
  }

  function fallbackCopy(value) {
    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve();
        else reject(new Error("Copy failed"));
      } catch (err) {
        document.body.removeChild(area);
        reject(err);
      }
    });
  }

  /* ---------------- MECHANICAL TEMPAD SFX (WEB AUDIO API) ---------------- */
  function ensureAudioContext() {
    if (state.audioCtx) {
      if (state.audioCtx.state === "suspended") {
        try {
          state.audioCtx.resume().catch(() => {});
        } catch (_) {}
      }
      return state.audioCtx;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      state.audioCtx = ctx;

      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.1));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        channel[i] = Math.random() * 2 - 1;
      }
      state.sfxNoiseBuffer = buffer;

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function playSfx(type) {
    if (!state.sfxEnabled) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || ctx.state === "closed") return;
      const now = ctx.currentTime;

      if (type === "click") {
        if (state.sfxNoiseBuffer) {
          const noise = ctx.createBufferSource();
          noise.buffer = state.sfxNoiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.frequency.setValueAtTime(1900, now);
          filter.Q.setValueAtTime(2.0, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.055, now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.02);
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.022);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.026);
        return;
      }

      if (type === "switch") {
        if (state.sfxNoiseBuffer) {
          const noise = ctx.createBufferSource();
          noise.buffer = state.sfxNoiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.frequency.setValueAtTime(1400, now);
          filter.Q.setValueAtTime(1.8, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.04, now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.016);
        }

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, now);

        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(340, now);
        osc1.frequency.setValueAtTime(520, now + 0.02);

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(340, now);
        osc2.frequency.exponentialRampToValueAtTime(520, now + 0.042);

        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.048);
        osc2.stop(now + 0.048);
        return;
      }

      if (type === "stamp") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.088);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.092);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.096);

        if (state.sfxNoiseBuffer) {
          const noise = ctx.createBufferSource();
          noise.buffer = state.sfxNoiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(520, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.048, now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.042);
        }
        return;
      }

      if (type === "toggle") {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(2200, now);
        osc.type = "triangle";
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.026);
        gain.gain.setValueAtTime(0.048, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);

        if (state.sfxNoiseBuffer) {
          const noise = ctx.createBufferSource();
          noise.buffer = state.sfxNoiseBuffer;
          const nFilter = ctx.createBiquadFilter();
          nFilter.type = "bandpass";
          nFilter.frequency.setValueAtTime(2400, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.032, now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
          noise.connect(nFilter);
          nFilter.connect(nGain);
          nGain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.014);
        }
      }
    } catch (_) {
      // Zero errors in headless or locked browsers
    }
  }

  /* ---------------- BILINGUAL I18N ENGINE ---------------- */
  const RICH_I18N_KEYS = new Set(["footerRights", "footerMusic", "mascotBody"]);

  function syncLangLabels(lang) {
    const label = lang === "en" ? "EN ▸ VI" : "VI ▸ EN";
    const aria =
      lang === "en"
        ? "Switch language to Vietnamese"
        : "Chuyển ngôn ngữ sang tiếng Anh";
    [els.langToggleBtn, els.mobileLangToggleBtn].forEach((btn) => {
      if (!btn) return;
      btn.textContent = label;
      btn.setAttribute("aria-label", aria);
      btn.setAttribute("title", aria);
    });
  }

  function syncCrtLabels(enabled) {
    const label = enabled
      ? getUi("crtOn", state.lang === "en" ? "CRT: ON" : "CRT: BẬT")
      : getUi("crtOff", state.lang === "en" ? "CRT: OFF" : "CRT: TẮT");
    if (els.toggleCrtBtn) {
      els.toggleCrtBtn.textContent = label;
      els.toggleCrtBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
    if (els.mobileToggleCrtBtn) {
      els.mobileToggleCrtBtn.textContent = label;
      els.mobileToggleCrtBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
  }

  function syncSfxLabels(enabled) {
    const label = enabled
      ? getUi("sfxOn", state.lang === "en" ? "SFX: ON" : "SFX: BẬT")
      : getUi("sfxOff", state.lang === "en" ? "SFX: OFF" : "SFX: TẮT");
    if (els.sfxToggleBtn) {
      els.sfxToggleBtn.textContent = label;
      els.sfxToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
    if (els.mobileSfxToggleBtn) {
      els.mobileSfxToggleBtn.textContent = label;
      els.mobileSfxToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
  }

  function applyStaticI18n() {
    const pageTitle = getUi("pageTitle", "");
    if (pageTitle) {
      document.title = pageTitle;
    }

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (!key) return;
      const val = getUi(key, null);
      if (val === null || val === "") return;
      if (RICH_I18N_KEYS.has(key) && /<(strong|em|b|i|br)\b/i.test(val)) {
        node.innerHTML = val;
      } else {
        node.textContent = val;
      }
    });
  }

  function setLanguage(lang, announce) {
    const nextLang =
      lang === "en" && i18nBundle.en
        ? "en"
        : i18nBundle.vi
          ? "vi"
          : Object.keys(i18nBundle)[0];

    state.lang = nextLang;
    safeSetStorage("cv_tva_lang", nextLang);
    document.documentElement.lang = nextLang;

    applyStaticI18n();
    syncLangLabels(nextLang);
    renderHero();
    renderTimeline();
    renderSkills(state.activeSkillFilter);
    renderAdvantages();
    renderContacts();

    if (!els.bootOverlay || els.bootOverlay.classList.contains("is-hidden")) {
      finishSummaryImmediately();
    }

    if (els.lightbox && !els.lightbox.hidden) {
      const activeItem = getData().timeline[state.activeTimelineIndex];
      const gallery = (activeItem && activeItem.subEvents ? activeItem.subEvents : []).filter(
        (s) => s.image
      );
      if (gallery.length) {
        state.lightboxItems = gallery;
        state.lightboxIndex = Math.min(state.lightboxIndex, gallery.length - 1);
        renderLightboxFrame();
      }
    }

    if (typeof state.syncAudioLabel === "function") {
      state.syncAudioLabel();
    }
    syncCrtLabels(document.body.classList.contains("crt-enabled"));
    syncSfxLabels(state.sfxEnabled);

    if (announce) {
      const msg = getUi(
        "toastLangSwitched",
        nextLang === "en" ? "LANGUAGE SWITCHED: ENGLISH" : "ĐÃ CHUYỂN NGÔN NGỮ: TIẾNG VIỆT"
      );
      showToast(msg);
    }
  }

  /* ---------------- BOOT SEQUENCE ---------------- */
  function clearBootTimers() {
    state.bootTimerIds.forEach((id) => clearTimeout(id));
    state.bootTimerIds = [];
    if (state.stampSfxTimerId) {
      clearTimeout(state.stampSfxTimerId);
      state.stampSfxTimerId = null;
    }
  }

  function finishBoot(withAudio, immediate) {
    clearBootTimers();
    if (els.bootOverlay) {
      els.bootOverlay.classList.add("is-hidden");
    }
    document.body.classList.remove("boot-locked");
    if (withAudio && typeof state.startBgm === "function") {
      state.startBgm();
    } else if (withAudio === false && typeof state.muteBgm === "function") {
      state.muteBgm();
    }
    triggerStampAndSummary(Boolean(immediate));
  }

  function runBootSequence() {
    clearBootTimers();
    closeMobileMenu();
    if (!els.bootOverlay || !els.bootLines || !els.bootProgressBar) {
      triggerStampAndSummary(false);
      return;
    }

    const data = getData();
    document.body.classList.add("boot-locked");
    els.bootOverlay.classList.remove("is-hidden");
    els.bootLines.innerHTML = "";
    els.bootProgressBar.style.width = "0%";

    const localizedLines = getUi("bootLines", null);
    const scriptLines =
      Array.isArray(localizedLines) && localizedLines.length > 0
        ? localizedLines
        : [
            { text: "> KHỞI TẠO THIẾT BỊ TEMPAD MK-IV...", cls: "" },
            {
              text: `> TRUY XUẤT HỒ SƠ: ${data.profile.fullName.toUpperCase()} (${data.meta.variantCode})`,
              cls: "is-accent"
            },
            { text: "> ĐỒNG BỘ CHRONOMONITOR: AZUMI COSPLAY & 03 SHOW GUITAR ĐIỆN...", cls: "" },
            { text: `> TRẠNG THÁI: ${data.meta.statusText} — CHỜ XÁC NHẬN TRUY CẬP`, cls: "is-ok" }
          ];

    state.bootTimerIds.push(
      setTimeout(() => {
        els.bootProgressBar.style.width = "100%";
      }, 50)
    );

    scriptLines.forEach((line, idx) => {
      state.bootTimerIds.push(
        setTimeout(() => {
          const row = document.createElement("div");
          row.className = `boot-line ${line.cls || ""}`.trim();
          row.textContent = line.text || "";
          els.bootLines.appendChild(row);
        }, idx * 240)
      );
    });
  }

  /* ---------------- HERO & TYPEWRITER & TILT ---------------- */
  function finishSummaryImmediately() {
    if (state.typeTimerId) {
      clearInterval(state.typeTimerId);
      state.typeTimerId = null;
    }
    if (els.heroSummary) {
      els.heroSummary.textContent = getData().profile.summary;
      els.heroSummary.classList.remove("typing-cursor");
    }
  }

  function setupPortraitFallback() {
    if (!els.portraitImg) return;
    els.portraitImg.addEventListener("error", () => {
      const profile = getData().profile;
      if (!profile || !profile.tvaPortraitFallback) return;
      if (els.portraitImg.dataset.fallbackUsed) return;
      const currentSrc = els.portraitImg.getAttribute("src") || "";
      if (profile.formalPortrait && currentSrc.includes(profile.formalPortrait)) return;
      els.portraitImg.dataset.fallbackUsed = "1";
      els.portraitImg.src = profile.tvaPortraitFallback;
    });
  }

  function renderHero() {
    const data = getData();
    setText("nav-variant-code", data.meta.variantCode);
    setText("nav-status-text", data.meta.statusText);
    setText("card-variant-id", data.meta.variantCode.replace("TVA-", ""));
    setText("hero-division", data.meta.division);
    setText("hero-branch", data.meta.timelineBranch);
    setText("hero-name", data.profile.fullName.toUpperCase());
    setText("hero-role", data.profile.roleHeadline);

    updatePrintPortrait();

    const ageLabel = computeAgeLabel(data.profile.dobIso, data.profile.age);
    const dobDisplay = ageLabel ? `${data.profile.dob} (${ageLabel})` : data.profile.dob;

    const metaItems = [
      {
        label: getUi("metaTarget", state.lang === "en" ? "Target Role" : "Nhiệm vụ tiếp theo"),
        value: data.profile.targetRole
      },
      {
        label: getUi("metaStatus", state.lang === "en" ? "Status" : "Trạng thái"),
        value: data.profile.availability
      },
      {
        label: getUi("metaDob", state.lang === "en" ? "Date of Birth" : "Ngày sinh"),
        value: dobDisplay
      },
      {
        label: getUi("metaSchool", state.lang === "en" ? "University" : "Trường học"),
        value: data.profile.school
      },
      {
        label: getUi("metaMajor", state.lang === "en" ? "Major" : "Chuyên ngành"),
        value: data.profile.major
      },
      {
        label: getUi("metaLocation", state.lang === "en" ? "Location" : "Khu vực"),
        value: data.profile.location
      }
    ];

    if (els.heroMetaGrid) {
      els.heroMetaGrid.innerHTML = metaItems
        .map(
          (item) => `
        <div class="meta-chip">
          <span class="meta-chip-label">${escapeHtml(item.label)}</span>
          <span class="meta-chip-value">${escapeHtml(item.value)}</span>
        </div>`
        )
        .join("");
    }
  }

  function triggerStampAndSummary(immediate) {
    if (els.tvaStamp) {
      els.tvaStamp.classList.remove("is-stamped");
      void els.tvaStamp.offsetWidth;
      els.tvaStamp.classList.add("is-stamped");
    }

    if (!immediate && !document.body.classList.contains("print-preview")) {
      if (state.stampSfxTimerId) clearTimeout(state.stampSfxTimerId);
      const delay = prefersReducedMotion ? 0 : 220;
      state.stampSfxTimerId = setTimeout(() => {
        state.stampSfxTimerId = null;
        playSfx("stamp");
      }, delay);
    }

    const text = getData().profile.summary;
    if (!els.heroSummary) return;
    if (state.typeTimerId) clearInterval(state.typeTimerId);

    if (immediate || prefersReducedMotion || document.body.classList.contains("print-preview")) {
      finishSummaryImmediately();
      return;
    }

    els.heroSummary.textContent = "";
    els.heroSummary.classList.add("typing-cursor");
    let i = 0;
    state.typeTimerId = setInterval(() => {
      i += 3;
      els.heroSummary.textContent = text.slice(0, i);
      if (i >= text.length) {
        finishSummaryImmediately();
      }
    }, 16);
  }

  function setupCardTilt() {
    if (!els.variantCard || prefersReducedMotion) return;
    let rafId = null;
    let latestEvent = null;

    els.variantCard.addEventListener("pointermove", (e) => {
      if (document.body.classList.contains("print-preview")) return;
      latestEvent = e;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!latestEvent) return;
        const rect = els.variantCard.getBoundingClientRect();
        const x = (latestEvent.clientX - rect.left) / rect.width;
        const y = (latestEvent.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 13;
        const rotateX = (0.5 - y) * 11;
        els.variantCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
        els.variantCard.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        els.variantCard.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      });
    });

    els.variantCard.addEventListener("pointerleave", () => {
      latestEvent = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      els.variantCard.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  /* ---------------- CHRONOMONITOR & SACRED TIMELINE ---------------- */
  function setupTimelineEvents() {
    // Bấm trực tiếp trên các điểm nút SVG của Chronomonitor (gắn 1 lần duy nhất)
    document.querySelectorAll(".nexus-node-hit[data-timeline-idx]").forEach((node) => {
      const activate = () => {
        const idx = Number(node.getAttribute("data-timeline-idx"));
        selectTimelineItem(idx);
      };
      node.addEventListener("click", activate);
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    if (els.timelineDetail) {
      els.timelineDetail.addEventListener("click", (e) => {
        const photoBtn = e.target.closest("[data-lightbox-idx]");
        if (photoBtn) {
          const item = getData().timeline[state.activeTimelineIndex];
          const gallery = (item && item.subEvents ? item.subEvents : []).filter((s) => s.image);
          const startIdx = Number(photoBtn.getAttribute("data-lightbox-idx")) || 0;
          playSfx("click");
          openLightbox(gallery, startIdx, photoBtn);
          return;
        }

        const next = e.target.closest("[data-next-idx]");
        if (!next) return;
        selectTimelineItem(Number(next.dataset.nextIdx));
        const nextBtn = els.timelineSelector && els.timelineSelector.children[state.activeTimelineIndex];
        if (nextBtn) nextBtn.focus({ preventScroll: true });
        scrollToDetail();
      });
    }
  }

  function renderTimeline() {
    if (!els.timelineSelector || !els.timelineDetail) return;
    const data = getData();
    const tabOpen = getUi("tabOpenLabel", state.lang === "en" ? "View details ▸" : "Xem chi tiết ▸");
    const tabActive = getUi("tabActiveLabel", state.lang === "en" ? "Viewing" : "Đang xem");

    if (state.activeTimelineIndex >= data.timeline.length) {
      state.activeTimelineIndex = 0;
    }

    els.timelineSelector.innerHTML = data.timeline
      .map(
        (item, idx) => `
        <button
          type="button"
          class="timeline-tab-btn ${idx === state.activeTimelineIndex ? "is-active" : ""}"
          data-timeline-idx="${idx}"
          role="tab"
          aria-selected="${idx === state.activeTimelineIndex ? "true" : "false"}"
        >
          <span class="tab-code">${escapeHtml(item.code)}</span>
          <span class="tab-title">${escapeHtml(item.title)}</span>
          <span class="tab-role">${escapeHtml(item.role)}</span>
          <span class="tab-teaser">${escapeHtml(item.teaser)}</span>
          <span
            class="tab-cta"
            data-cta-open="${escapeHtml(tabOpen)}"
            data-cta-active="${escapeHtml(tabActive)}"
            aria-hidden="true"
          ></span>
        </button>`
      )
      .join("");

    els.timelineSelector.querySelectorAll(".timeline-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-timeline-idx"));
        selectTimelineItem(idx);
        if (window.matchMedia("(max-width: 980px)").matches) scrollToDetail();
      });
    });

    document.querySelectorAll(".nexus-node-hit[data-timeline-idx]").forEach((node) => {
      const idx = Number(node.getAttribute("data-timeline-idx"));
      const item = data.timeline[idx];
      if (item) {
        node.setAttribute("aria-label", item.title);
      }
    });

    syncTimelineSvgState(state.activeTimelineIndex, false);
    updateChronoHud(state.activeTimelineIndex);
    renderTimelineDetail(state.activeTimelineIndex);
    renderTimelinePrintAll();
  }

  function scrollToDetail() {
    if (!els.timelineDetail) return;
    els.timelineDetail.scrollIntoView({
      block: "start",
      behavior: prefersReducedMotion ? "auto" : "smooth"
    });
  }

  function updateChronoHud(idx) {
    const item = getData().timeline[idx];
    if (!item || !els.chronoVarianceReadout) return;
    els.chronoVarianceReadout.textContent = item.variance || item.code;
  }

  function syncTimelineSvgState(idx, restartAnim) {
    const timeline = getData().timeline;
    timeline.forEach((_, i) => {
      const branch = document.getElementById(`branch-path-${i}`);
      const dot = document.getElementById(`branch-dot-${i}`);
      if (branch) {
        if (restartAnim) {
          branch.classList.remove("is-active");
          if (i === idx) {
            void branch.getBoundingClientRect();
            branch.classList.add("is-active");
          }
        } else {
          branch.classList.toggle("is-active", i === idx);
        }
      }
      if (dot) {
        dot.classList.toggle("is-active", i === idx);
      }
    });
  }

  function selectTimelineItem(idx, options) {
    const silent = Boolean(options && options.silent);
    state.activeTimelineIndex = idx;

    if (!silent) {
      playSfx("switch");
    }

    if (els.timelineSelector) {
      els.timelineSelector.querySelectorAll(".timeline-tab-btn").forEach((btn, i) => {
        const active = i === idx;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    syncTimelineSvgState(idx, true);
    updateChronoHud(idx);
    renderTimelineDetail(idx);
  }

  function renderTimelineDetail(idx) {
    const data = getData();
    const item = data.timeline[idx];
    if (!item || !els.timelineDetail) return;

    const zoomLabel = getUi("zoomBtn", state.lang === "en" ? "Zoom ⤢" : "Phóng to ⤢");
    const zoomAriaPrefix = zoomLabel.replace(/[⤢↗]/g, "").trim();
    const nextPrefix = getUi("nextPrefix", state.lang === "en" ? "Next:" : "Xem tiếp:").replace(
      /\s*:?\s*$/,
      ""
    );

    let photoCounter = 0;
    const subEventsHtml = item.subEvents
      ? `<div class="sub-events-grid">
          ${item.subEvents
            .map((sub) => {
              const fallbackAttr = sub.fallbackImage
                ? ` data-fallback="${escapeHtml(sub.fallbackImage)}"`
                : "";
              const imgHtml = sub.image
                ? `<button type="button" class="sub-event-photo-btn" data-lightbox-idx="${photoCounter++}" aria-label="${escapeHtml(zoomAriaPrefix)}: ${escapeHtml(sub.label)}">
                    <img src="${escapeHtml(sub.image)}"${fallbackAttr} alt="${escapeHtml(sub.alt || sub.label)}" loading="lazy" decoding="async" />
                    <span class="sub-event-zoom-pill">${escapeHtml(zoomLabel)}</span>
                  </button>`
                : "";
              return `
            <div class="sub-event-card">
              ${imgHtml}
              <strong>${escapeHtml(sub.label)}</strong>
              <span>${escapeHtml(sub.detail)}</span>
            </div>`;
            })
            .join("")}
        </div>`
      : "";

    const noteHtml = item.editableNote
      ? `<p class="detail-note">${escapeHtml(item.editableNote)}</p>`
      : "";

    const nextIdx = (idx + 1) % data.timeline.length;

    els.timelineDetail.classList.remove("is-switching");
    els.timelineDetail.innerHTML = `
      <div class="detail-top">
        <div>
          <span class="tab-code">${escapeHtml(item.code)} • ${escapeHtml(item.period)}</span>
          <h3 class="detail-title">${escapeHtml(item.title)}</h3>
          <p class="detail-sub">${escapeHtml(item.role)} — ${escapeHtml(item.location)}</p>
        </div>
        <span class="detail-badge">${escapeHtml(item.badge)}</span>
      </div>
      <p class="detail-summary">${escapeHtml(item.summary)}</p>
      <ul class="detail-list">
        ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
      </ul>
      ${subEventsHtml}
      ${noteHtml}
      <div class="tag-row">
        ${item.tags.map((t) => `<span class="tva-tag">${escapeHtml(t)}</span>`).join("")}
      </div>
      <button type="button" class="tva-btn tva-btn-primary detail-next" data-next-idx="${nextIdx}">
        ${escapeHtml(nextPrefix)}: ${escapeHtml(data.timeline[nextIdx].title)} ▸
      </button>
    `;

    // Safe one-time WebP -> JPG fallback for sub-event images
    els.timelineDetail.querySelectorAll(".sub-event-photo-btn img[data-fallback]").forEach((img) => {
      const fallback = img.getAttribute("data-fallback");
      if (!fallback) return;
      img.addEventListener("error", () => {
        if (img.dataset.fallbackUsed) return;
        img.dataset.fallbackUsed = "1";
        img.src = fallback;
      });
    });

    void els.timelineDetail.offsetWidth;
    els.timelineDetail.classList.add("is-switching");
  }

  function renderTimelinePrintAll() {
    if (!els.timelinePrintAll) return;
    const data = getData();
    els.timelinePrintAll.innerHTML = data.timeline
      .map(
        (item) => `
        <div class="print-exp-item">
          <div class="print-exp-head">
            <span>${escapeHtml(item.title)}</span>
            <span>${escapeHtml(item.period)}</span>
          </div>
          <div class="print-exp-role">${escapeHtml(item.role)} • ${escapeHtml(item.location)}</div>
          <ul class="print-exp-bullets">
            ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>`
      )
      .join("");
  }

  function initTimelineParticles() {
    const canvas = els.timelineParticles;
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let isVisible = true;
    let rafId = null;

    const particles = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: 0.5 + (Math.random() - 0.5) * 0.34,
      speed: 0.001 + Math.random() * 0.0018,
      size: 1.2 + Math.random() * 1.9,
      warmGold: Math.random() > 0.35
    }));

    function resize() {
      const box = canvas.parentElement;
      if (!box) return;
      width = canvas.width = box.clientWidth;
      height = canvas.height = box.clientHeight;
    }

    function tick() {
      rafId = null;
      if (!isVisible || document.hidden || document.body.classList.contains("print-preview")) {
        return;
      }
      if (width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          p.x += p.speed;
          if (p.x > 1.03) {
            p.x = -0.03;
            p.y = 0.5 + (Math.random() - 0.5) * 0.34;
          }
          const px = p.x * width;
          const py = p.y * height;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.warmGold ? "rgba(255, 203, 125, 0.72)" : "rgba(240, 140, 43, 0.7)";
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && isVisible && !document.hidden && !document.body.classList.contains("print-preview")) {
        rafId = requestAnimationFrame(tick);
      }
    }

    state.resumeParticles = startLoop;

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", startLoop);

    if ("IntersectionObserver" in window && els.timelineSection) {
      const visObserver = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          if (isVisible) startLoop();
        },
        { threshold: 0.05 }
      );
      visObserver.observe(els.timelineSection);
    }

    startLoop();
  }

  /* ---------------- LIGHTBOX XEM ẢNH ---------------- */
  function renderLightboxFrame() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item || !els.lightboxImg) return;
    delete els.lightboxImg.dataset.fallbackUsed;
    els.lightboxImg.src = item.image;
    els.lightboxImg.alt = item.alt || item.label || "";
    if (els.lightboxTitle) els.lightboxTitle.textContent = item.label || "";
    if (els.lightboxDetail) els.lightboxDetail.textContent = item.detail || "";

    const multi = state.lightboxItems.length > 1;
    if (els.lightboxPrevBtn) els.lightboxPrevBtn.hidden = !multi;
    if (els.lightboxNextBtn) els.lightboxNextBtn.hidden = !multi;
  }

  function openLightbox(items, startIdx, triggerEl) {
    if (!els.lightbox || !items.length) return;
    state.lightboxItems = items;
    state.lightboxIndex = Math.max(0, Math.min(startIdx, items.length - 1));
    state.lastFocusedEl = triggerEl || document.activeElement;
    renderLightboxFrame();
    els.lightbox.hidden = false;
    document.body.classList.add("boot-locked");
    if (els.lightboxCloseBtn) els.lightboxCloseBtn.focus();
  }

  function closeLightbox(silent) {
    if (!els.lightbox || els.lightbox.hidden) return;
    if (!silent) playSfx("click");
    els.lightbox.hidden = true;
    if (els.bootOverlay && els.bootOverlay.classList.contains("is-hidden")) {
      document.body.classList.remove("boot-locked");
    }
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
      state.lastFocusedEl.focus();
    }
    state.lastFocusedEl = null;
  }

  function stepLightbox(delta) {
    if (state.lightboxItems.length < 2) return;
    playSfx("click");
    state.lightboxIndex =
      (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length;
    renderLightboxFrame();
  }

  function setupLightbox() {
    if (!els.lightbox) return;
    if (els.lightboxImg) {
      els.lightboxImg.addEventListener("error", () => {
        const item = state.lightboxItems[state.lightboxIndex];
        if (!item || !item.fallbackImage) return;
        if (els.lightboxImg.dataset.fallbackUsed === item.fallbackImage) return;
        els.lightboxImg.dataset.fallbackUsed = item.fallbackImage;
        els.lightboxImg.src = item.fallbackImage;
      });
    }
    els.lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
      el.addEventListener("click", () => closeLightbox(false));
    });
    if (els.lightboxCloseBtn) {
      els.lightboxCloseBtn.addEventListener("click", () => closeLightbox(false));
    }
    if (els.lightboxPrevBtn) els.lightboxPrevBtn.addEventListener("click", () => stepLightbox(-1));
    if (els.lightboxNextBtn) els.lightboxNextBtn.addEventListener("click", () => stepLightbox(1));
  }

  /* ---------------- KỸ NĂNG & BỘ LỌC ---------------- */
  function syncSkillFilterChips(activeFilter) {
    if (!els.skillFilters) return;
    els.skillFilters.querySelectorAll(".filter-chip").forEach((c) => {
      c.classList.toggle("is-active", (c.getAttribute("data-filter") || "all") === activeFilter);
    });
  }

  function renderSkills(filter) {
    if (!els.skillsGrid) return;
    const data = getData();
    const list =
      filter === "all" ? data.skills : data.skills.filter((s) => s.category === filter);

    els.skillsGrid.innerHTML = list
      .map((skill) => {
        const cells = Array.from({ length: 5 }, (_, idx) => {
          const lit = idx < skill.level;
          return `<span class="signal-cell" data-lit="${lit ? "1" : "0"}" style="transition-delay:${idx * 55}ms"></span>`;
        }).join("");

        const meterLabel =
          state.lang === "en"
            ? `Level ${skill.level} out of 5`
            : `Mức độ ${skill.level} trên 5`;

        return `
          <article class="skill-card">
            <div class="skill-top">
              <h3 class="skill-name">${escapeHtml(skill.name)}</h3>
              <span class="skill-rank">${escapeHtml(skill.rank)}</span>
            </div>
            <span class="skill-cat">${escapeHtml(skill.categoryLabel)}</span>
            <div class="signal-meter" aria-label="${escapeHtml(meterLabel)}">
              ${cells}
            </div>
            <p class="skill-desc">${escapeHtml(skill.description)}</p>
          </article>`;
      })
      .join("");

    if (state.skillsAnimated || prefersReducedMotion || document.body.classList.contains("print-preview")) {
      lightSkillMeters();
    }
  }

  function lightSkillMeters() {
    if (!els.skillsGrid) return;
    requestAnimationFrame(() => {
      els.skillsGrid.querySelectorAll('.signal-cell[data-lit="1"]').forEach((cell) => {
        cell.classList.add("is-lit");
      });
    });
  }

  function setupSkillFilters() {
    if (!els.skillFilters) return;
    els.skillFilters.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        playSfx("click");
        const filter = chip.getAttribute("data-filter") || "all";
        state.activeSkillFilter = filter;
        state.skillsAnimated = true;
        syncSkillFilterChips(filter);
        renderSkills(filter);
      });
    });
  }

  /* ---------------- LỢI THẾ & LIÊN HỆ ---------------- */
  function renderAdvantages() {
    if (!els.advantagesGrid) return;
    const data = getData();
    els.advantagesGrid.innerHTML = data.advantages
      .map(
        (adv) => `
        <article class="adv-card">
          <span class="adv-code">${escapeHtml(adv.code)}</span>
          <h3>${escapeHtml(adv.title)}</h3>
          <p>${escapeHtml(adv.description)}</p>
        </article>`
      )
      .join("");
  }

  function renderContacts() {
    if (!els.contactsGrid) return;
    const data = getData();
    const copyLabel = getUi("copyBtn", state.lang === "en" ? "Copy" : "Sao chép");
    const copyFailMsg = getUi(
      "toastCopyFail",
      state.lang === "en"
        ? "COPY FAILED — PLEASE COPY MANUALLY"
        : "KHÔNG THỂ TỰ SAO CHÉP — HÃY BÔI ĐEN THỦ CÔNG"
    );

    els.contactsGrid.innerHTML = data.contacts
      .map((c) => {
        const valueHtml = c.href
          ? `<a class="contact-value" href="${escapeHtml(c.href)}" target="${c.href.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${escapeHtml(c.value)}</a>`
          : `<span class="contact-value">${escapeHtml(c.value)}</span>`;

        const copyBtn = c.copyable
          ? `<button type="button" class="tva-btn tva-btn-ghost tva-btn-mini" data-copy="${escapeHtml(c.value)}">${escapeHtml(copyLabel)}</button>`
          : "";

        return `
          <div class="contact-card">
            <div>
              <span class="contact-label">${escapeHtml(c.label)}</span>
              ${valueHtml}
            </div>
            <div class="contact-actions">
              ${copyBtn}
            </div>
          </div>`;
      })
      .join("");

    els.contactsGrid.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("click");
        const val = btn.getAttribute("data-copy") || "";
        copyText(val)
          .then(() => showToast(formatCopiedToast(val)))
          .catch(() => showToast(copyFailMsg));
      });
    });
  }

  /* ---------------- MENU DI ĐỘNG & QUAN SÁT CUỘN ---------------- */
  function closeMobileMenu() {
    if (!els.mobileNavDrawer || !els.mobileMenuBtn) return;
    els.mobileNavDrawer.hidden = true;
    els.mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  function toggleMobileMenu() {
    if (!els.mobileNavDrawer || !els.mobileMenuBtn) return;
    playSfx("click");
    const opening = els.mobileNavDrawer.hidden;
    els.mobileNavDrawer.hidden = !opening;
    els.mobileMenuBtn.setAttribute("aria-expanded", opening ? "true" : "false");
  }

  function setupScrollReveal() {
    const panels = document.querySelectorAll(".tva-panel");
    const allNavLinks = document.querySelectorAll(".nav-link, .mobile-nav-link");

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      panels.forEach((p) => p.classList.add("is-visible"));
      state.skillsAnimated = true;
      lightSkillMeters();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            if (entry.target.id === "skills-section" && !state.skillsAnimated) {
              state.skillsAnimated = true;
              lightSkillMeters();
            }
            const id = entry.target.id;
            allNavLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { threshold: 0.16 }
    );

    panels.forEach((p) => observer.observe(p));
  }

  /* ---------------- CHẾ ĐỘ BẢN IN A4 / PDF ---------------- */
  function updatePrintPortrait() {
    if (!els.portraitImg) return;
    const profile = getData().profile;
    delete els.portraitImg.dataset.fallbackUsed;
    if (document.body.classList.contains("print-preview")) {
      const useTva = els.printUseTvaPhoto && els.printUseTvaPhoto.checked;
      els.portraitImg.src = useTva ? profile.tvaPortrait : profile.formalPortrait;
    } else {
      els.portraitImg.src = profile.tvaPortrait;
    }
  }

  function enterPrintPreview(manual) {
    state.isManualPrintPreview = manual;
    closeMobileMenu();
    closeLightbox(true);

    // Đảm bảo đoạn tóm tắt đã hiện đủ 100%, không bị cắt giữa chừng khi đang gõ
    finishSummaryImmediately();

    // Đảm bảo hiển thị đầy đủ toàn bộ kỹ năng khi In/Xuất PDF dù trước đó đang lọc
    if (state.savedSkillFilter === null) {
      state.savedSkillFilter = state.activeSkillFilter;
    }
    state.skillsAnimated = true;
    if (state.activeSkillFilter !== "all") {
      state.activeSkillFilter = "all";
      syncSkillFilterChips("all");
      renderSkills("all");
    } else {
      lightSkillMeters();
    }

    document.body.classList.add("print-preview");
    if (els.printToolbar) els.printToolbar.hidden = false;
    if (els.mascotBubble) els.mascotBubble.hidden = true;
    updatePrintPortrait();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function exitPrintPreview() {
    state.isManualPrintPreview = false;
    document.body.classList.remove("print-preview");
    if (els.printToolbar) els.printToolbar.hidden = true;
    updatePrintPortrait();

    if (state.savedSkillFilter !== null) {
      const restoreFilter = state.savedSkillFilter;
      state.savedSkillFilter = null;
      if (restoreFilter !== state.activeSkillFilter) {
        state.activeSkillFilter = restoreFilter;
        syncSkillFilterChips(restoreFilter);
        renderSkills(restoreFilter);
      }
    }

    if (typeof state.resumeParticles === "function") {
      state.resumeParticles();
    }
  }

  function setupControls() {
    if (els.skipBootBtn) {
      els.skipBootBtn.addEventListener("click", () => {
        playSfx("click");
        finishBoot(true, false);
      });
    }
    if (els.enterMutedBtn) {
      els.enterMutedBtn.addEventListener("click", () => {
        playSfx("click");
        finishBoot(false, false);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (els.lightbox && !els.lightbox.hidden) {
        if (e.key === "Escape") closeLightbox(false);
        else if (e.key === "ArrowLeft") stepLightbox(-1);
        else if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }
      if (els.bootOverlay && !els.bootOverlay.classList.contains("is-hidden")) {
        if (e.key === "Enter") {
          playSfx("click");
          finishBoot(true, false);
        } else if (e.key === "Escape") {
          playSfx("click");
          finishBoot(false, false);
        }
        return;
      }
      if (e.key === "Escape") {
        if (els.mascotBubble && !els.mascotBubble.hidden) {
          els.mascotBubble.hidden = true;
        }
        closeMobileMenu();
      }
    });

    const handleReplayBoot = () => {
      playSfx("click");
      runBootSequence();
    };
    if (els.replayBootBtn) els.replayBootBtn.addEventListener("click", handleReplayBoot);
    if (els.mobileReplayBootBtn) els.mobileReplayBootBtn.addEventListener("click", handleReplayBoot);

    const handleCrtToggle = () => {
      playSfx("toggle");
      const enabled = document.body.classList.toggle("crt-enabled");
      syncCrtLabels(enabled);
      showToast(
        enabled
          ? getUi("toastCrtOn", state.lang === "en" ? "CRT EFFECT ENABLED" : "ĐÃ BẬT HIỆU ỨNG MÀN HÌNH CRT")
          : getUi("toastCrtOff", state.lang === "en" ? "CRT EFFECT DISABLED" : "ĐÃ TẮT HIỆU ỨNG CRT")
      );
    };
    if (els.toggleCrtBtn) els.toggleCrtBtn.addEventListener("click", handleCrtToggle);
    if (els.mobileToggleCrtBtn) els.mobileToggleCrtBtn.addEventListener("click", handleCrtToggle);

    const handleSfxToggle = () => {
      state.sfxEnabled = !state.sfxEnabled;
      safeSetStorage("cv_tva_sfx", state.sfxEnabled ? "1" : "0");
      syncSfxLabels(state.sfxEnabled);
      if (state.sfxEnabled) {
        playSfx("toggle");
      }
      showToast(
        state.sfxEnabled
          ? getUi("toastSfxOn", state.lang === "en" ? "TEMPAD SFX ENABLED" : "ĐÃ BẬT ÂM THANH TEMPAD")
          : getUi("toastSfxOff", state.lang === "en" ? "TEMPAD SFX MUTED" : "ĐÃ TẮT ÂM THANH TEMPAD")
      );
    };
    if (els.sfxToggleBtn) els.sfxToggleBtn.addEventListener("click", handleSfxToggle);
    if (els.mobileSfxToggleBtn) els.mobileSfxToggleBtn.addEventListener("click", handleSfxToggle);

    const handleLangToggle = () => {
      playSfx("toggle");
      const nextLang = state.lang === "vi" ? "en" : "vi";
      setLanguage(nextLang, true);
    };
    if (els.langToggleBtn) els.langToggleBtn.addEventListener("click", handleLangToggle);
    if (els.mobileLangToggleBtn) els.mobileLangToggleBtn.addEventListener("click", handleLangToggle);

    if (els.mobileMenuBtn) {
      els.mobileMenuBtn.addEventListener("click", toggleMobileMenu);
    }

    document.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => playSfx("click"));
    });
    if (els.mobileNavDrawer) {
      els.mobileNavDrawer.querySelectorAll(".mobile-nav-link").forEach((link) => {
        link.addEventListener("click", () => {
          playSfx("click");
          closeMobileMenu();
        });
      });
    }

    const handleOpenPrint = () => {
      playSfx("click");
      enterPrintPreview(true);
    };
    if (els.openPrintBtn) els.openPrintBtn.addEventListener("click", handleOpenPrint);
    if (els.heroPrintBtn) els.heroPrintBtn.addEventListener("click", handleOpenPrint);
    if (els.exitPrintBtn) {
      els.exitPrintBtn.addEventListener("click", () => {
        playSfx("click");
        exitPrintPreview();
      });
    }
    if (els.printUseTvaPhoto) {
      els.printUseTvaPhoto.addEventListener("change", () => {
        playSfx("toggle");
        updatePrintPortrait();
      });
    }
    if (els.triggerPrintBtn) {
      els.triggerPrintBtn.addEventListener("click", () => {
        playSfx("click");
        window.print();
      });
    }

    window.addEventListener("beforeprint", () => {
      if (!document.body.classList.contains("print-preview")) {
        enterPrintPreview(false);
      }
    });
    window.addEventListener("afterprint", () => {
      if (!state.isManualPrintPreview) {
        exitPrintPreview();
      }
    });

    if (els.mascotTrigger && els.mascotBubble) {
      els.mascotTrigger.addEventListener("click", () => {
        playSfx("click");
        els.mascotBubble.hidden = !els.mascotBubble.hidden;
      });
    }
    if (els.mascotCloseBtn && els.mascotBubble) {
      els.mascotCloseBtn.addEventListener("click", () => {
        playSfx("click");
        els.mascotBubble.hidden = true;
      });
    }
    if (els.mascotPrintBtn) {
      els.mascotPrintBtn.addEventListener("click", handleOpenPrint);
    }
  }

  function setupAudio() {
    const audio = els.bgmAudio;
    const toggleBtn = els.audioToggleBtn;
    const label = els.audioBtnLabel;
    const slider = els.bgmVolume;
    if (!audio || !toggleBtn || !label) return;

    audio.volume = state.bgmVolume;

    function updateAudioUI(mode) {
      state.audioMode = mode;
      toggleBtn.classList.remove("is-playing", "is-waiting");
      if (mode === "playing") {
        toggleBtn.classList.add("is-playing");
        label.textContent = getUi("audioOn", state.lang === "en" ? "BGM: ON" : "Nhạc: BẬT");
      } else if (mode === "waiting") {
        toggleBtn.classList.add("is-waiting");
        label.textContent = getUi("audioWait", state.lang === "en" ? "BGM: TAP" : "Nhạc: CHẠM BẬT");
      } else {
        label.textContent = getUi("audioOff", state.lang === "en" ? "BGM: OFF" : "Nhạc: TẮT");
      }
    }

    function fadeVolumeTo(target) {
      if (state.audioFadeRaf) cancelAnimationFrame(state.audioFadeRaf);
      const startVol = audio.volume;
      const startTime = performance.now();
      const duration = 1100;

      function step(now) {
        const t = Math.min(1, (now - startTime) / duration);
        audio.volume = Math.max(0, Math.min(0.5, startVol + (target - startVol) * t));
        if (t < 1 && !audio.paused) {
          state.audioFadeRaf = requestAnimationFrame(step);
        } else {
          state.audioFadeRaf = null;
        }
      }

      state.audioFadeRaf = requestAnimationFrame(step);
    }

    function startBgm() {
      state.userMutedAudio = false;
      if (state.bgmVolume <= 0.01) {
        state.bgmVolume = 0.18;
        if (slider) slider.value = "0.18";
      }
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            updateAudioUI("playing");
            fadeVolumeTo(state.bgmVolume);
          })
          .catch(() => {
            updateAudioUI("waiting");
          });
      }
    }

    function muteBgm() {
      state.userMutedAudio = true;
      if (state.audioFadeRaf) cancelAnimationFrame(state.audioFadeRaf);
      audio.pause();
      updateAudioUI("off");
    }

    state.startBgm = startBgm;
    state.muteBgm = muteBgm;
    state.syncAudioLabel = () => updateAudioUI(state.audioMode);
    updateAudioUI("off");

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playSfx("toggle");
      if (audio.paused) {
        startBgm();
        showToast(
          getUi(
            "toastAudioOn",
            state.lang === "en" ? "TEMPAD BGM ENABLED" : "ĐÃ BẬT NHẠC NỀN TEMPAD"
          )
        );
      } else {
        muteBgm();
        showToast(
          getUi(
            "toastAudioOff",
            state.lang === "en" ? "TEMPAD BGM PAUSED" : "ĐÃ TẠM DỪNG NHẠC NỀN"
          )
        );
      }
    });

    if (slider) {
      slider.addEventListener("input", () => {
        state.bgmVolume = Number(slider.value);
        if (state.audioFadeRaf) cancelAnimationFrame(state.audioFadeRaf);
        audio.volume = state.bgmVolume;
        if (state.bgmVolume > 0 && audio.paused && !state.userMutedAudio) {
          startBgm();
        } else if (state.bgmVolume === 0 && !audio.paused) {
          updateAudioUI("off");
        } else if (!audio.paused) {
          updateAudioUI("playing");
        }
      });
    }
  }

  /* ---------------- KHỞI CHẠY ---------------- */
  setupPortraitFallback();
  setupTimelineEvents();
  setupSkillFilters();
  setupLightbox();
  setupCardTilt();
  setupScrollReveal();
  setupControls();
  setupAudio();
  setLanguage(state.lang, false);
  initTimelineParticles();

  const isPrintMode = urlParams.get("print") === "1";
  const isDirectMode = urlParams.get("direct") === "1";

  if (isPrintMode) {
    finishBoot(false, true);
    enterPrintPreview(true);
  } else if (isDirectMode) {
    finishBoot(false, true);
  } else {
    runBootSequence();
  }
})();
