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
    skillsAnimated: false,
    isManualPrintPreview: false,
    bootTimerIds: [],
    typeTimerId: null,
    bgmVolume: 0.18,
    userMutedAudio: false,
    audioFadeRaf: null
  };

  const els = {
    bootOverlay: document.getElementById("boot-overlay"),
    bootLines: document.getElementById("boot-lines"),
    bootProgressBar: document.getElementById("boot-progress-bar"),
    skipBootBtn: document.getElementById("skip-boot-btn"),
    enterMutedBtn: document.getElementById("enter-muted-btn"),
    replayBootBtn: document.getElementById("replay-boot-btn"),
    toggleCrtBtn: document.getElementById("toggle-crt-btn"),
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
    timelineParticles: document.getElementById("timeline-particles"),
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
    if (!els.bootOverlay || !els.bootLines || !els.bootProgressBar) {
      triggerStampAndSummary();
      return;
    }

    document.body.classList.add("boot-locked");
    els.bootOverlay.classList.remove("is-hidden");
    els.bootLines.innerHTML = "";
    els.bootProgressBar.style.width = "0%";

    const scriptLines = [
      { text: "> KHỞI TẠO THIẾT BỊ TEMPAD v4.05...", cls: "" },
      { text: `> TRUY XUẤT HỒ SƠ: ${data.profile.fullName.toUpperCase()} (${data.meta.variantCode})`, cls: "is-accent" },
      { text: "> ĐỒNG BỘ DỮ LIỆU AZUMI COSPLAY & 03 SHOW GUITAR ĐIỆN...", cls: "" },
      { text: `> TRẠNG THÁI: ${data.meta.statusText} — CHỜ XÁC NHẬN TRUY CẬP`, cls: "is-ok" }
    ];

    state.bootTimerIds.push(
      setTimeout(() => {
        els.bootProgressBar.style.width = "100%";
      }, 60)
    );

    scriptLines.forEach((line, idx) => {
      state.bootTimerIds.push(
        setTimeout(() => {
          const row = document.createElement("div");
          row.className = `boot-line ${line.cls}`;
          row.textContent = line.text;
          els.bootLines.appendChild(row);
        }, idx * 280)
      );
    });
  }

  /* ---------------- HERO & TYPEWRITER & TILT ---------------- */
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
    }

    const metaItems = [
      { label: "Nhiệm vụ tiếp theo", value: data.profile.targetRole },
      { label: "Trạng thái", value: data.profile.availability },
      { label: "Ngày sinh", value: `${data.profile.dob} (${data.profile.age})` },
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

    if (prefersReducedMotion) {
      els.heroSummary.textContent = text;
      els.heroSummary.classList.remove("typing-cursor");
      return;
    }

    els.heroSummary.textContent = "";
    els.heroSummary.classList.add("typing-cursor");
    let i = 0;
    state.typeTimerId = setInterval(() => {
      i += 2;
      els.heroSummary.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(state.typeTimerId);
        state.typeTimerId = null;
        els.heroSummary.classList.remove("typing-cursor");
      }
    }, 18);
  }

  function setupCardTilt() {
    if (!els.variantCard || prefersReducedMotion) return;
    els.variantCard.addEventListener("pointermove", (e) => {
      if (document.body.classList.contains("print-preview")) return;
      const rect = els.variantCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateY = (x - 0.5) * 14;
      const rotateX = (0.5 - y) * 12;
      els.variantCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      els.variantCard.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      els.variantCard.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    });

    els.variantCard.addEventListener("pointerleave", () => {
      els.variantCard.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  /* ---------------- SACRED TIMELINE ---------------- */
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
        if (window.matchMedia("(max-width: 960px)").matches) scrollToDetail();
      });
    });
    els.timelineDetail.addEventListener("click", (e) => {
      const next = e.target.closest("[data-next-idx]");
      if (!next) return;
      selectTimelineItem(Number(next.dataset.nextIdx));
      els.timelineSelector.children[state.activeTimelineIndex].focus({ preventScroll: true });
      scrollToDetail();
    });

    renderTimelineDetail(state.activeTimelineIndex);
    renderTimelinePrintAll();
  }

  function scrollToDetail() {
    els.timelineDetail.scrollIntoView({ block: "start" });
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

    renderTimelineDetail(idx);
  }

  function renderTimelineDetail(idx) {
    const item = data.timeline[idx];
    if (!item || !els.timelineDetail) return;

    const subEventsHtml = item.subEvents
      ? `<div class="sub-events-grid">
          ${item.subEvents
            .map(
              (sub) => `
            <div class="sub-event-card">
              ${sub.image ? `<img src="${escapeHtml(sub.image)}" alt="${escapeHtml(sub.alt)}" loading="lazy" />` : ""}
              <strong>${escapeHtml(sub.label)}</strong>
              <span>${escapeHtml(sub.detail)}</span>
            </div>`
            )
            .join("")}
        </div>`
      : "";

    const noteHtml = item.editableNote
      ? `<p class="detail-note">${escapeHtml(item.editableNote)}</p>`
      : "";

    const nextIdx = (idx + 1) % data.timeline.length;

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
    const particles = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: 0.42 + (Math.random() - 0.5) * 0.28,
      speed: 0.0012 + Math.random() * 0.0022,
      size: 1.4 + Math.random() * 2.1,
      mint: Math.random() > 0.68
    }));

    function resize() {
      const box = canvas.parentElement;
      if (!box) return;
      width = canvas.width = box.clientWidth;
      height = canvas.height = box.clientHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    function tick() {
      if (!document.body.classList.contains("print-preview") && width > 0 && height > 0) {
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
          ctx.fillStyle = p.mint ? "rgba(73, 223, 175, 0.72)" : "rgba(255, 146, 46, 0.75)";
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* ---------------- KỸ NĂNG & BỘ LỌC ---------------- */
  function renderSkills(filter) {
    if (!els.skillsGrid) return;
    const list =
      filter === "all" ? data.skills : data.skills.filter((s) => s.category === filter);

    els.skillsGrid.innerHTML = list
      .map((skill) => {
        const cells = Array.from({ length: 5 }, (_, idx) => {
          const lit = idx < skill.level;
          return `<span class="signal-cell" data-lit="${lit ? "1" : "0"}" style="transition-delay:${idx * 70}ms"></span>`;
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
        els.skillFilters.querySelectorAll(".filter-chip").forEach((c) => {
          c.classList.toggle("is-active", c === chip);
        });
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

  /* ---------------- QUAN SÁT CUỘN & ĐIỀU KHIỂN ---------------- */
  function setupScrollReveal() {
    const panels = document.querySelectorAll(".tva-panel");
    const navLinks = document.querySelectorAll(".nav-link");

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
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { threshold: 0.16 }
    );

    panels.forEach((p) => observer.observe(p));
  }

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
  }

  function setupControls() {
    if (els.skipBootBtn) {
      els.skipBootBtn.addEventListener("click", () => finishBoot(true));
    }
    if (els.enterMutedBtn) {
      els.enterMutedBtn.addEventListener("click", () => finishBoot(false));
    }
    document.addEventListener("keydown", (e) => {
      if (els.bootOverlay && !els.bootOverlay.classList.contains("is-hidden")) {
        if (e.key === "Enter") {
          finishBoot(true);
        } else if (e.key === "Escape") {
          finishBoot(false);
        }
        return;
      }
      if (e.key === "Escape" && els.mascotBubble && !els.mascotBubble.hidden) {
        els.mascotBubble.hidden = true;
      }
    });

    if (els.replayBootBtn) {
      els.replayBootBtn.addEventListener("click", () => runBootSequence());
    }

    if (els.toggleCrtBtn) {
      els.toggleCrtBtn.addEventListener("click", () => {
        const enabled = document.body.classList.toggle("crt-enabled");
        els.toggleCrtBtn.textContent = enabled ? "CRT: BẬT" : "CRT: TẮT";
        showToast(enabled ? "ĐÃ BẬT HIỆU ỨNG MÀN HÌNH CRT" : "ĐÃ TẮT HIỆU ỨNG CRT");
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
        showToast("ĐÃ BẬT NHẠC NỀN TEMPAD (ÂM LƯỢNG VỪA NGHE)");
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
  setupCardTilt();
  setupScrollReveal();
  setupControls();
  setupAudio();
  initTimelineParticles();
  runBootSequence();
})();
