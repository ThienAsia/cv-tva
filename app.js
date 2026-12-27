(function () {
  "use strict";

  const data = window.CV_DATA;
  if (!data) {
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = {
    activeTimelineIndex: 0,
    activeSkillFilter: "all",
    savedSkillFilter: null,
    skillsAnimated: false,
    isManualPrintPreview: false,
    bootTimerIds: [],
    typeTimerId: null,
    bgmVolume: 0.18,
    userMutedAudio: false,
    audioFadeRaf: null,
    lightboxItems: [],
    lightboxIndex: 0,
    lastFocusedEl: null
  };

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
    return age > 0 ? `${age} tuổi` : fallbackLabel || "";
  }

  function showToast(message) {
    if (!els.toastContainer) return;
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

  /* ---------------- BOOT SEQUENCE ---------------- */
  function clearBootTimers() {
    state.bootTimerIds.forEach((id) => clearTimeout(id));
    state.bootTimerIds = [];
  }

  function finishBoot(withAudio) {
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
    triggerStampAndSummary();
  }

  function runBootSequence() {
    clearBootTimers();
    closeMobileMenu();
    if (!els.bootOverlay || !els.bootLines || !els.bootProgressBar) {
      triggerStampAndSummary();
      return;
    }

    document.body.classList.add("boot-locked");
    els.bootOverlay.classList.remove("is-hidden");
    els.bootLines.innerHTML = "";
    els.bootProgressBar.style.width = "0%";

    const scriptLines = [
      { text: "> KHỞI TẠO THIẾT BỊ TEMPAD MK-IV...", cls: "" },
      { text: `> TRUY XUẤT HỒ SƠ: ${data.profile.fullName.toUpperCase()} (${data.meta.variantCode})`, cls: "is-accent" },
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
          row.className = `boot-line ${line.cls}`;
          row.textContent = line.text;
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
      els.heroSummary.textContent = data.profile.summary;
      els.heroSummary.classList.remove("typing-cursor");
    }
  }

  function renderHero() {
    document.getElementById("nav-variant-code").textContent = data.meta.variantCode;
    document.getElementById("nav-status-text").textContent = data.meta.statusText;
    document.getElementById("card-variant-id").textContent = data.meta.variantCode.replace("TVA-", "");
    document.getElementById("hero-division").textContent = data.meta.division;
    document.getElementById("hero-branch").textContent = data.meta.timelineBranch;
    document.getElementById("hero-name").textContent = data.profile.fullName.toUpperCase();
    document.getElementById("hero-role").textContent = data.profile.roleHeadline;

    if (els.portraitImg) {
      els.portraitImg.src = data.profile.tvaPortrait;
      if (data.profile.tvaPortraitFallback) {
        els.portraitImg.addEventListener("error", function handlePortraitFallback() {
          if (els.portraitImg.dataset.fallbackUsed) return;
          els.portraitImg.dataset.fallbackUsed = "1";
          els.portraitImg.src = data.profile.tvaPortraitFallback;
        });
      }
    }

    const ageLabel = computeAgeLabel(data.profile.dobIso, data.profile.age);
    const dobDisplay = ageLabel ? `${data.profile.dob} (${ageLabel})` : data.profile.dob;

    const metaItems = [
      { label: "Nhiệm vụ tiếp theo", value: data.profile.targetRole },
      { label: "Trạng thái", value: data.profile.availability },
      { label: "Ngày sinh", value: dobDisplay },
      { label: "Trường học", value: data.profile.school },
      { label: "Chuyên ngành", value: data.profile.major },
      { label: "Khu vực", value: data.profile.location }
    ];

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

  function triggerStampAndSummary() {
    if (els.tvaStamp) {
      els.tvaStamp.classList.remove("is-stamped");
      void els.tvaStamp.offsetWidth;
      els.tvaStamp.classList.add("is-stamped");
    }

    const text = data.profile.summary;
    if (!els.heroSummary) return;
    if (state.typeTimerId) clearInterval(state.typeTimerId);

    if (prefersReducedMotion || document.body.classList.contains("print-preview")) {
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
  function renderTimeline() {
    if (!els.timelineSelector || !els.timelineDetail) return;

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
          <span class="tab-cta" aria-hidden="true"></span>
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

    // Bấm trực tiếp trên các điểm nút SVG của Chronomonitor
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

    els.timelineDetail.addEventListener("click", (e) => {
      const photoBtn = e.target.closest("[data-lightbox-idx]");
      if (photoBtn) {
        const item = data.timeline[state.activeTimelineIndex];
        const gallery = (item && item.subEvents ? item.subEvents : []).filter((s) => s.image);
        const startIdx = Number(photoBtn.getAttribute("data-lightbox-idx")) || 0;
        openLightbox(gallery, startIdx, photoBtn);
        return;
      }

      const next = e.target.closest("[data-next-idx]");
      if (!next) return;
      selectTimelineItem(Number(next.dataset.nextIdx));
      const nextBtn = els.timelineSelector.children[state.activeTimelineIndex];
      if (nextBtn) nextBtn.focus({ preventScroll: true });
      scrollToDetail();
    });

    updateChronoHud(state.activeTimelineIndex);
    renderTimelineDetail(state.activeTimelineIndex);
    renderTimelinePrintAll();
  }

  function scrollToDetail() {
    els.timelineDetail.scrollIntoView({ block: "start", behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  function updateChronoHud(idx) {
    const item = data.timeline[idx];
    if (!item || !els.chronoVarianceReadout) return;
    els.chronoVarianceReadout.textContent = item.variance || item.code;
  }

  function selectTimelineItem(idx) {
    state.activeTimelineIndex = idx;
    els.timelineSelector.querySelectorAll(".timeline-tab-btn").forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    data.timeline.forEach((_, i) => {
      const branch = document.getElementById(`branch-path-${i}`);
      const dot = document.getElementById(`branch-dot-${i}`);
      if (branch) {
        branch.classList.remove("is-active");
        if (i === idx) {
          void branch.getBoundingClientRect();
          branch.classList.add("is-active");
        }
      }
      if (dot) {
        dot.classList.toggle("is-active", i === idx);
      }
    });

    updateChronoHud(idx);
    renderTimelineDetail(idx);
  }

  function renderTimelineDetail(idx) {
    const item = data.timeline[idx];
    if (!item || !els.timelineDetail) return;

    let photoCounter = 0;
    const subEventsHtml = item.subEvents
      ? `<div class="sub-events-grid">
          ${item.subEvents
            .map((sub) => {
              const imgHtml = sub.image
                ? `<button type="button" class="sub-event-photo-btn" data-lightbox-idx="${photoCounter++}" aria-label="Phóng to ảnh: ${escapeHtml(sub.label)}">
                    <img src="${escapeHtml(sub.image)}" alt="${escapeHtml(sub.alt)}" loading="lazy" decoding="async" />
                    <span class="sub-event-zoom-pill">Phóng to ⤢</span>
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
        Xem tiếp: ${escapeHtml(data.timeline[nextIdx].title)} ▸
      </button>
    `;
    void els.timelineDetail.offsetWidth;
    els.timelineDetail.classList.add("is-switching");
  }

  function renderTimelinePrintAll() {
    if (!els.timelinePrintAll) return;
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

  function closeLightbox() {
    if (!els.lightbox || els.lightbox.hidden) return;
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
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length;
    renderLightboxFrame();
  }

  function setupLightbox() {
    if (!els.lightbox) return;
    els.lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
      el.addEventListener("click", closeLightbox);
    });
    if (els.lightboxCloseBtn) els.lightboxCloseBtn.addEventListener("click", closeLightbox);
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
    const list =
      filter === "all" ? data.skills : data.skills.filter((s) => s.category === filter);

    els.skillsGrid.innerHTML = list
      .map((skill) => {
        const cells = Array.from({ length: 5 }, (_, idx) => {
          const lit = idx < skill.level;
          return `<span class="signal-cell" data-lit="${lit ? "1" : "0"}" style="transition-delay:${idx * 55}ms"></span>`;
        }).join("");

        return `
          <article class="skill-card">
            <div class="skill-top">
              <h3 class="skill-name">${escapeHtml(skill.name)}</h3>
              <span class="skill-rank">${escapeHtml(skill.rank)}</span>
            </div>
            <span class="skill-cat">${escapeHtml(skill.categoryLabel)}</span>
            <div class="signal-meter" aria-label="Mức độ ${skill.level} trên 5">
              ${cells}
            </div>
            <p class="skill-desc">${escapeHtml(skill.description)}</p>
          </article>`;
      })
      .join("");

    if (state.skillsAnimated || prefersReducedMotion) {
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
    els.contactsGrid.innerHTML = data.contacts
      .map((c) => {
        const valueHtml = c.href
          ? `<a class="contact-value" href="${escapeHtml(c.href)}" target="${c.href.startsWith("http") ? "_blank" : "_self"}" rel="noopener noreferrer">${escapeHtml(c.value)}</a>`
          : `<span class="contact-value">${escapeHtml(c.value)}</span>`;

        const copyBtn = c.copyable
          ? `<button type="button" class="tva-btn tva-btn-ghost tva-btn-mini" data-copy="${escapeHtml(c.value)}">Sao chép</button>`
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
        const val = btn.getAttribute("data-copy") || "";
        copyText(val)
          .then(() => showToast(`ĐÃ SAO CHÉP VÀO TEMPAD: ${val}`))
          .catch(() => showToast("KHÔNG THỂ TỰ SAO CHÉP — HÃY BÔI ĐEN THỦ CÔNG"));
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
    const opening = els.mobileNavDrawer.hidden;
    els.mobileNavDrawer.hidden = !opening;
    els.mobileMenuBtn.setAttribute("aria-expanded", opening ? "true" : "false");
  }

  function syncCrtLabels(enabled) {
    const label = enabled ? "CRT: BẬT" : "CRT: TẮT";
    if (els.toggleCrtBtn) els.toggleCrtBtn.textContent = label;
    if (els.mobileToggleCrtBtn) els.mobileToggleCrtBtn.textContent = label;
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
    if (document.body.classList.contains("print-preview")) {
      const useTva = els.printUseTvaPhoto && els.printUseTvaPhoto.checked;
      els.portraitImg.src = useTva ? data.profile.tvaPortrait : data.profile.formalPortrait;
    } else {
      els.portraitImg.src = data.profile.tvaPortrait;
    }
  }

  function enterPrintPreview(manual) {
    state.isManualPrintPreview = manual;
    closeMobileMenu();
    closeLightbox();

    // Đảm bảo đoạn tóm tắt đã hiện đủ 100%, không bị cắt giữa chừng khi đang gõ
    finishSummaryImmediately();

    // Đảm bảo hiển thị đầy đủ toàn bộ kỹ năng khi In/Xuất PDF dù trước đó đang lọc
    if (state.savedSkillFilter === null) {
      state.savedSkillFilter = state.activeSkillFilter;
    }
    if (state.activeSkillFilter !== "all") {
      state.activeSkillFilter = "all";
      syncSkillFilterChips("all");
      renderSkills("all");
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
  }

  function setupControls() {
    if (els.skipBootBtn) {
      els.skipBootBtn.addEventListener("click", () => finishBoot(true));
    }
    if (els.enterMutedBtn) {
      els.enterMutedBtn.addEventListener("click", () => finishBoot(false));
    }
    document.addEventListener("keydown", (e) => {
      if (els.lightbox && !els.lightbox.hidden) {
        if (e.key === "Escape") closeLightbox();
        else if (e.key === "ArrowLeft") stepLightbox(-1);
        else if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }
      if (els.bootOverlay && !els.bootOverlay.classList.contains("is-hidden")) {
        if (e.key === "Enter") {
          finishBoot(true);
        } else if (e.key === "Escape") {
          finishBoot(false);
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

    if (els.replayBootBtn) {
      els.replayBootBtn.addEventListener("click", () => runBootSequence());
    }
    if (els.mobileReplayBootBtn) {
      els.mobileReplayBootBtn.addEventListener("click", () => runBootSequence());
    }

    const handleCrtToggle = () => {
      const enabled = document.body.classList.toggle("crt-enabled");
      syncCrtLabels(enabled);
      showToast(enabled ? "ĐÃ BẬT HIỆU ỨNG MÀN HÌNH CRT" : "ĐÃ TẮT HIỆU ỨNG CRT");
    };
    if (els.toggleCrtBtn) els.toggleCrtBtn.addEventListener("click", handleCrtToggle);
    if (els.mobileToggleCrtBtn) els.mobileToggleCrtBtn.addEventListener("click", handleCrtToggle);

    if (els.mobileMenuBtn) {
      els.mobileMenuBtn.addEventListener("click", toggleMobileMenu);
    }
    if (els.mobileNavDrawer) {
      els.mobileNavDrawer.querySelectorAll(".mobile-nav-link").forEach((link) => {
        link.addEventListener("click", closeMobileMenu);
      });
    }

    if (els.openPrintBtn) {
      els.openPrintBtn.addEventListener("click", () => enterPrintPreview(true));
    }
    if (els.heroPrintBtn) {
      els.heroPrintBtn.addEventListener("click", () => enterPrintPreview(true));
    }
    if (els.exitPrintBtn) {
      els.exitPrintBtn.addEventListener("click", exitPrintPreview);
    }
    if (els.printUseTvaPhoto) {
      els.printUseTvaPhoto.addEventListener("change", updatePrintPortrait);
    }
    if (els.triggerPrintBtn) {
      els.triggerPrintBtn.addEventListener("click", () => window.print());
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
        els.mascotBubble.hidden = !els.mascotBubble.hidden;
      });
    }
    if (els.mascotCloseBtn && els.mascotBubble) {
      els.mascotCloseBtn.addEventListener("click", () => {
        els.mascotBubble.hidden = true;
      });
    }
    if (els.mascotPrintBtn) {
      els.mascotPrintBtn.addEventListener("click", () => enterPrintPreview(true));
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
      toggleBtn.classList.remove("is-playing", "is-waiting");
      if (mode === "playing") {
        toggleBtn.classList.add("is-playing");
        label.textContent = "Nhạc: BẬT";
      } else if (mode === "waiting") {
        toggleBtn.classList.add("is-waiting");
        label.textContent = "Nhạc: CHẠM BẬT";
      } else {
        label.textContent = "Nhạc: TẮT";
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
    updateAudioUI("off");

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (audio.paused) {
        startBgm();
        showToast("ĐÃ BẬT NHẠC NỀN TEMPAD");
      } else {
        muteBgm();
        showToast("ĐÃ TẠM DỪNG NHẠC NỀN");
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
  renderHero();
  renderTimeline();
  renderSkills("all");
  renderAdvantages();
  renderContacts();
  setupSkillFilters();
  setupLightbox();
  setupCardTilt();
  setupScrollReveal();
  setupControls();
  setupAudio();
  initTimelineParticles();
  runBootSequence();
})();
