/* ==========================================================================
   Acharya Mandeville Group — Sovereign Editorial SPA & Interactions
   Supports Dual Theme (Obsidian / Ivory), Split Hero, Bento Grid, ⌘K Search
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.AM_DATA;
  const app = document.getElementById("app");
  const header = document.getElementById("site-header");
  const megaWrap = document.getElementById("expertise-mega-wrap");
  const megaMenu = document.getElementById("expertise-mega-menu");
  const megaTrigger = document.getElementById("expertise-trigger");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const mobileIconOpen = document.getElementById("mobile-menu-icon-open");
  const mobileIconClose = document.getElementById("mobile-menu-icon-close");
  const scrollTopBtn = document.getElementById("scroll-top-btn");
  const cookieBanner = document.getElementById("cookie-banner");
  const toastEl = document.getElementById("toast");

  let heroTimer = null;
  let nextPreloadTimer = null;
  let clockTimer = null;
  let toastTimer = null;
  let megaCloseTimer = null;

  function icon(name, cls = "") {
    return (DATA.icons[name] || "").replace("{cls}", cls);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 4200);
  }

  function clearHeroTimer() {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
    if (nextPreloadTimer) {
      clearTimeout(nextPreloadTimer);
      nextPreloadTimer = null;
    }
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  // Executive 3-Palette Theme Switcher (Obsidian / Midnight Royal / Ivory Linen)
  function initThemeToggle() {
    const storageKey = "amg_theme";
    const themes = ["obsidian", "royal", "ivory"];
    const themeLabels = {
      obsidian: "Obsidian Forest",
      royal: "Midnight Royal",
      ivory: "Ivory Linen"
    };
    const themeColors = {
      obsidian: "#0b1210",
      royal: "#081224",
      ivory: "#f6f3ed"
    };

    function applyTheme(theme, notify = false) {
      const valid = themes.includes(theme) ? theme : "obsidian";
      document.documentElement.setAttribute("data-theme", valid);
      localStorage.setItem(storageKey, valid);
      const meta = document.getElementById("theme-color-meta");
      if (meta) meta.setAttribute("content", themeColors[valid]);
      document.querySelectorAll(".theme-swatch").forEach((sw) => {
        const isActive = sw.dataset.setTheme === valid;
        sw.classList.toggle("active", isActive);
        sw.setAttribute("aria-pressed", String(isActive));
      });
      if (notify) showToast(`Theme switched to ${themeLabels[valid]}.`);
    }

    applyTheme(localStorage.getItem(storageKey) || "obsidian", false);

    document.querySelectorAll(".theme-swatch").forEach((sw) => {
      sw.addEventListener("click", () => applyTheme(sw.dataset.setTheme, true));
    });

    const mobileBtn = document.getElementById("theme-toggle-mobile");
    if (mobileBtn) {
      mobileBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "obsidian";
        const next = themes[(themes.indexOf(current) + 1) % themes.length];
        applyTheme(next, true);
      });
    }
  }

  // Menus & Global Chrome
  function initMenus() {
    const megaItems = document.getElementById("mega-menu-items");
    megaItems.innerHTML = DATA.expertise
      .map(
        (item) => `
      <a href="#/expertise/${item.slug}" class="mega-item" role="menuitem">
        ${icon(item.icon, "mega-item-icon")}
        <div>
          <div class="mega-item-title">${escapeHtml(item.title)}</div>
          <div class="mega-item-desc">${escapeHtml(item.menuDesc)}</div>
        </div>
      </a>`
      )
      .join("");

    const mobileSub = document.getElementById("mobile-expertise-submenu");
    mobileSub.innerHTML =
      `<a href="#/expertise">All Expertise</a>` +
      DATA.expertise
        .map((item) => `<a href="#/expertise/${item.slug}">${escapeHtml(item.title)}</a>`)
        .join("");

    function openMega() {
      clearTimeout(megaCloseTimer);
      header.classList.add("mega-open");
      megaTrigger.setAttribute("aria-expanded", "true");
    }

    function scheduleCloseMega() {
      megaCloseTimer = setTimeout(() => {
        header.classList.remove("mega-open");
        megaTrigger.setAttribute("aria-expanded", "false");
      }, 150);
    }

    megaWrap.addEventListener("mouseenter", openMega);
    megaWrap.addEventListener("mouseleave", scheduleCloseMega);
    megaMenu.addEventListener("mouseenter", openMega);
    megaMenu.addEventListener("mouseleave", scheduleCloseMega);
    megaMenu.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        header.classList.remove("mega-open");
        megaTrigger.setAttribute("aria-expanded", "false");
      }
    });

    function setMobileMenu(open) {
      mobileDrawer.classList.toggle("open", open);
      mobileDrawer.setAttribute("aria-hidden", String(!open));
      mobileMenuBtn.setAttribute("aria-expanded", String(open));
      mobileIconOpen.classList.toggle("hidden", open);
      mobileIconClose.classList.toggle("hidden", !open);
      document.body.style.overflow = open ? "hidden" : "";
    }

    mobileMenuBtn.addEventListener("click", () => {
      setMobileMenu(!mobileDrawer.classList.contains("open"));
    });

    document.getElementById("mobile-expertise-toggle").addEventListener("click", function () {
      const expanded = this.getAttribute("aria-expanded") === "true";
      this.setAttribute("aria-expanded", String(!expanded));
      mobileSub.classList.toggle("open", !expanded);
    });

    mobileDrawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMobileMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1180 && mobileDrawer.classList.contains("open")) {
        setMobileMenu(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileDrawer.classList.contains("open")) {
        setMobileMenu(false);
      }
    });

    // GPU-composited rAF-throttled scroll progress & header state
    const scrollProgress = document.getElementById("scroll-progress");
    let scrollTicking = false;
    function updateScrollUI() {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 24);
      scrollTopBtn.classList.toggle("visible", y > 360);
      if (scrollProgress) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        scrollProgress.style.transform = `scaleX(${ratio})`;
      }
      scrollTicking = false;
    }
    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          requestAnimationFrame(updateScrollUI);
        }
      },
      { passive: true }
    );
    updateScrollUI();

    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Cookie consent card
    const consentKey = "amgroup_cookie_consent";
    if (!localStorage.getItem(consentKey)) {
      cookieBanner.classList.add("visible");
    }

    document.getElementById("cookie-accept").addEventListener("click", () => {
      localStorage.setItem(consentKey, "accepted");
      cookieBanner.classList.remove("visible");
    });

    document.getElementById("cookie-decline").addEventListener("click", () => {
      localStorage.setItem(consentKey, "declined");
      cookieBanner.classList.remove("visible");
    });
  }

  // Reusable Components
  function renderCtaBand() {
    return `
      <section class="cta-band">
        <img src="${DATA.lowerBackgrounds.cta}" alt="" class="section-bg-photo" loading="lazy" decoding="async" />
        <div class="section-bg-overlay"></div>
        <div class="container reveal">
          <span class="eyebrow">BEGIN A CONVERSATION</span>
          <h2>Ready to Explore an Energy or Infrastructure Opportunity in India?</h2>
          <p>Whether you are an international investor seeking Indian market access, or an Indian developer seeking global capital — Acharya Mandeville Group is your partner.</p>
          <div class="cta-actions">
            <a href="#/contact" class="btn btn-brass">Schedule a Conversation ${icon("arrowRight", "arrow-shift")}</a>
            <a href="#/expertise" class="btn btn-outline-brass">Learn About Our Expertise</a>
          </div>
          <div class="direct-strip">
            <div class="direct-strip-item">
              ${icon("phone")}
              <div>
                <small>Direct Line</small>
                <a href="${DATA.company.phoneHref}">${escapeHtml(DATA.company.phone)}</a>
              </div>
            </div>
            <div class="direct-strip-item">
              ${icon("mail")}
              <div>
                <small>Advisory Desk</small>
                <a href="mailto:${DATA.company.email}">${escapeHtml(DATA.company.email)}</a>
              </div>
            </div>
            <div class="direct-strip-item">
              ${icon("mapPin")}
              <div>
                <small>Mumbai HQ</small>
                <span>NESCO IT Park, Goregaon East</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderPageHero(eyebrow, title, lead, breadcrumbs = null, bgImage = "assets/bg-finance.jpg") {
    const bcHtml = breadcrumbs
      ? `<nav class="breadcrumbs" aria-label="Breadcrumb">${breadcrumbs
          .map((b, i) =>
            i === breadcrumbs.length - 1
              ? `<span class="current">${escapeHtml(b.label)}</span>`
              : `<a href="${b.href}">${escapeHtml(b.label)}</a><span aria-hidden="true">/</span>`
          )
          .join("")}</nav>`
      : "";

    return `
      <section class="page-hero">
        <img src="${bgImage}" alt="" class="page-hero-bg" loading="eager" decoding="async" />
        <div class="page-hero-overlay" aria-hidden="true"></div>
        <div class="container">
          ${bcHtml}
          ${eyebrow ? `<span class="eyebrow">${escapeHtml(eyebrow)}</span>` : ""}
          <h1>${escapeHtml(title)}</h1>
          ${lead ? `<p class="lead">${escapeHtml(lead)}</p>` : ""}
        </div>
      </section>
    `;
  }

  function renderTicker() {
    const groupHtml = DATA.tickerInstitutions
      .map(
        (bank) =>
          `<span class="ticker-item">${escapeHtml(bank)}</span><span class="ticker-diamond" aria-hidden="true">&#9670;</span>`
      )
      .join("");

    return `
      <section id="institutional-ticker" class="ticker-band" aria-label="Partners' institutional background">
        <div class="container ticker-inner">
          <div class="ticker-label">PARTNERS' INSTITUTIONAL BACKGROUND</div>
          <div class="ticker-viewport">
            <div class="ticker-track">
              <div class="ticker-group">${groupHtml}</div>
              <div class="ticker-group" aria-hidden="true">${groupHtml}</div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderFounderCards() {
    return DATA.founders
      .map(
        (f) => `
      <article class="partner-card reveal">
        <span class="partner-watermark" aria-hidden="true">${escapeHtml(f.initials)}</span>
        <div class="partner-header">
          <div class="partner-monogram" aria-hidden="true">${escapeHtml(f.initials)}</div>
          <div>
            <div class="partner-role">${escapeHtml(f.role)}</div>
            <h3>${escapeHtml(f.name)}</h3>
          </div>
        </div>
        <p>${escapeHtml(f.bio)}</p>
        ${
          f.tags
            ? `<div class="partner-tags">${f.tags
                .map((tag) => `<span class="partner-tag">${escapeHtml(tag)}</span>`)
                .join("")}</div>`
            : ""
        }
        <div class="partner-footer">
          <a href="#/contact?topic=General%20Enquiry" class="link-brass">Connect regarding a mandate ${icon("arrowRight")}</a>
        </div>
      </article>`
      )
      .join("");
  }

  function renderExecutionPanel(idx) {
    const step = DATA.executionSteps[idx] || DATA.executionSteps[0];
    return `
      <div>
        <span class="stepper-panel-num">STAGE ${escapeHtml(step.num)} OF 0${DATA.executionSteps.length}</span>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.desc)}</p>
      </div>
      <div>
        <div class="eyebrow" style="margin-bottom: 10px;">KEY DELIVERABLES</div>
        <ul class="stepper-deliverables">
          ${step.deliverables
            .map((d) => `<li>${icon("check")}<span>${escapeHtml(d)}</span></li>`)
            .join("")}
        </ul>
      </div>
    `;
  }

  function renderExecutionSection() {
    return `
      <section class="sec-alt">
        <div class="container">
          <div class="section-header-row reveal">
            <div>
              <span class="eyebrow">MANDATE DISCIPLINE</span>
              <h2 class="section-heading" style="max-width: 680px;">How We Deliver <em>From Origination</em> to Close</h2>
            </div>
            <p class="bento-intro-copy" style="color: var(--ink-muted);">Every mandate is led directly by named senior leadership with transparent milestones across structuring, capital outreach, and execution.</p>
          </div>
          <div class="stepper-grid reveal">
            <div class="stepper-tabs" role="tablist" aria-label="Mandate execution stages">
              ${DATA.executionSteps
                .map(
                  (s, idx) => `
                <button type="button" class="stepper-tab ${idx === 0 ? "active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-step-idx="${idx}">
                  <span class="stepper-tab-num">${escapeHtml(s.num)}</span>
                  <div>
                    <div class="stepper-tab-title">${escapeHtml(s.title)}</div>
                    <div class="stepper-tab-sub">${escapeHtml(s.subtitle)}</div>
                  </div>
                </button>`
                )
                .join("")}
            </div>
            <div class="stepper-panel" id="stepper-panel" role="tabpanel">
              ${renderExecutionPanel(0)}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderNexusDiagram(flowKey) {
    const flow = DATA.nexusFlows[flowKey] || DATA.nexusFlows.inbound;
    const renderNode = (node, extraClass = "") => `
      <div class="nexus-node ${extraClass}">
        <div class="nexus-node-eyebrow">${escapeHtml(node.eyebrow)}</div>
        <h3>${escapeHtml(node.title)}</h3>
        <ul class="nexus-list">
          ${node.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>
    `;
    return `
      ${renderNode(flow.leftNode)}
      <div class="nexus-connector" aria-hidden="true">${icon("arrowRight")}</div>
      ${renderNode(flow.centerNode, "center")}
      <div class="nexus-connector" aria-hidden="true">${icon("arrowRight")}</div>
      ${renderNode(flow.rightNode)}
    `;
  }

  function renderNexusSection() {
    const initial = DATA.nexusFlows.inbound;
    return `
      <section class="sec-base">
        <div class="container">
          <div class="nexus-header reveal">
            <div>
              <span class="eyebrow">THE INDIA NEXUS</span>
              <h2 class="section-heading" style="max-width: 720px;">How We Connect <em>Capital, Projects</em> &amp; Commodities</h2>
            </div>
            <div class="segmented-toggle" role="tablist" aria-label="Capital flow direction">
              <button type="button" class="segmented-btn active" role="tab" aria-selected="true" data-nexus-mode="inbound">Global &rarr; India</button>
              <button type="button" class="segmented-btn" role="tab" aria-selected="false" data-nexus-mode="outbound">India &harr; Global</button>
            </div>
          </div>

          <div class="nexus-diagram reveal" id="nexus-diagram">
            ${renderNexusDiagram("inbound")}
          </div>

          <div class="nexus-meta reveal">
            <p id="nexus-subtitle">${escapeHtml(initial.subtitle)}</p>
            <a href="#/contact" class="btn btn-brass btn-sm">Discuss a Mandate ${icon("arrowRight", "arrow-shift")}</a>
          </div>
        </div>
      </section>
    `;
  }

  // Homepage
  function renderHome() {
    document.title = "Acharya Mandeville Group | Global Energy & Infrastructure Advisory with an India Nexus";

    const slidesHtml = DATA.heroSlides
      .map((s, idx) => {
        if (idx === 0) {
          return `
      <div class="hero-slide active" data-slide="0">
        <img src="${s.url}" alt="${escapeHtml(s.alt)}" loading="eager" fetchpriority="high" decoding="async" />
      </div>`;
        }
        return `
      <div class="hero-slide" data-slide="${idx}">
        <img data-src="${s.url}" alt="${escapeHtml(s.alt)}" decoding="async" />
      </div>`;
      })
      .join("");

    const progressTabsHtml = DATA.heroSlides
      .map(
        (s, idx) => `
      <button type="button" class="hero-progress-tab ${idx === 0 ? "active" : ""}" data-dot="${idx}" aria-label="Go to slide ${idx + 1}: ${escapeHtml(s.caption)}">
        <span class="hero-progress-track"><span class="hero-progress-fill"></span></span>
      </button>`
      )
      .join("");

    const statsHtml = DATA.heroStats
      .map(
        (st) => `
      <div class="hero-stat">
        <div class="hero-stat-value" data-count-to="${st.countTo}" data-prefix="${escapeHtml(st.prefix)}" data-suffix="${escapeHtml(st.suffix)}">${escapeHtml(st.value)}</div>
        <div class="hero-stat-label">${escapeHtml(st.label)}</div>
      </div>`
      )
      .join("");

    // Asymmetric Bento: 2 featured + 4 compact + wide spotlight banner for 07 Physical Commodities
    const bentoCardsHtml = DATA.expertise
      .map((item, idx) => {
        if (idx === 6) {
          return `
      <a href="#/expertise/${item.slug}" class="bento-card wide-banner reveal" style="--reveal-delay: 240ms;">
        <img src="${item.image}" alt="" class="bento-bg-img" loading="lazy" />
        <div class="bento-overlay"></div>
        <div class="bento-body">
          <div class="bento-top">
            <span class="bento-icon">${icon(item.icon)}</span>
            <span class="bento-num">07</span>
          </div>
          <div class="bento-wide-text">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.cardDesc)}</p>
          </div>
          <span class="link-brass" style="flex-shrink:0;">Explore Practice ${icon("arrowRight")}</span>
        </div>
      </a>`;
        }
        const featured = idx < 2;
        return `
      <a href="#/expertise/${item.slug}" class="bento-card ${featured ? "featured" : "compact"} reveal" style="--reveal-delay: ${idx * 55}ms;">
        ${
          featured
            ? `<img src="${item.image}" alt="" class="bento-bg-img" loading="lazy" /><div class="bento-overlay"></div>`
            : ""
        }
        <div class="bento-body">
          <div class="bento-top">
            <span class="bento-icon">${icon(item.icon)}</span>
            <span class="bento-num">0${idx + 1}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.cardDesc)}</p>
          <span class="link-brass">Explore Practice ${icon("arrowRight")}</span>
        </div>
      </a>`;
      })
      .join("");

    const ledgerHtml = DATA.whyIndiaStats
      .map(
        (st, idx) => `
      <div class="ledger-cell reveal" style="--reveal-delay: ${idx * 65}ms;">
        <div class="ledger-num">${escapeHtml(st.value)}</div>
        <div class="ledger-label">${escapeHtml(st.label)}</div>
      </div>`
      )
      .join("");

    return `
      <div class="page-view">
        <!-- Split-Editorial Hero -->
        <section class="hero" aria-roledescription="carousel" aria-label="Acharya Mandeville Group highlights">
          <img src="assets/bg-energy.jpg" alt="" class="hero-ambient-bg" aria-hidden="true" decoding="async" />
          <div class="hero-grid-bg" aria-hidden="true"></div>
          <div class="container">
            <div class="hero-layout">
              <div>
                <div class="status-pill">
                  <span class="live-dot" aria-hidden="true"></span>
                  <span>Mumbai &middot; Global Energy &amp; Infrastructure</span>
                </div>
                <h1 class="hero-title">Bridging Global Capital with India's <em>Energy &amp; Infrastructure</em> Opportunity</h1>
                <p class="hero-subtitle">Acharya Mandeville Group is a boutique advisory firm connecting international investors and energy companies with India's fastest-growing infrastructure ecosystem — and taking Indian capital to global markets.</p>
                <div class="hero-actions">
                  <a href="#/expertise" class="btn btn-brass">
                    <span>Explore Our Expertise</span>
                    ${icon("arrowRight", "arrow-shift")}
                  </a>
                  <a href="#/contact" class="btn btn-outline-brass">Schedule a Conversation</a>
                </div>
                <div class="hero-stats">${statsHtml}</div>
              </div>

              <!-- Framed Architectural Visual Showcase -->
              <div class="hero-showcase">
                <div class="hero-frame">
                  ${slidesHtml}
                  <div class="hero-frame-overlay-top">
                    <span class="tabular" id="hero-slide-counter">01 / 0${DATA.heroSlides.length}</span>
                    <span>&middot;</span>
                    <span id="hero-slide-label">${escapeHtml(DATA.heroSlides[0].label)}</span>
                  </div>
                  <div class="hero-frame-caption">
                    <div>
                      <div class="hero-frame-caption-title" id="hero-slide-caption">${escapeHtml(DATA.heroSlides[0].caption)}</div>
                      <div class="hero-frame-caption-sub">India Nexus Advisory Mandates</div>
                    </div>
                  </div>
                </div>
                <div class="hero-frame-controls">
                  <button type="button" class="hero-round-btn" id="hero-prev" aria-label="Previous slide">${icon("chevronLeft")}</button>
                  <div class="hero-progress-tabs" id="hero-dots">${progressTabsHtml}</div>
                  <button type="button" class="hero-round-btn" id="hero-next" aria-label="Next slide">${icon("chevronRight")}</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Institutional Background Ticker -->
        ${renderTicker()}

        <!-- Contrast Section: Asymmetric Editorial Bento Grid -->
        <section class="sec-contrast">
          <div class="container">
            <div class="section-header-row reveal">
              <div>
                <span class="eyebrow">OUR FOCUS</span>
                <h2 class="section-heading" style="max-width: 680px;">Advisory at the Intersection of <em>Global Finance</em> and India's Energy Future</h2>
              </div>
              <p class="bento-intro-copy">India stands at the centre of the global energy transition — with 500GW of renewable energy targeted by 2030 and USD 1.4 trillion in planned infrastructure investment. Acharya Mandeville Group bridges global investors and Indian developers with execution-grade advisory.</p>
            </div>

            <div class="bento-grid">${bentoCardsHtml}</div>

            <div class="macro-ribbon reveal">
              <div class="macro-ribbon-item">
                <strong>500 GW</strong>
                <span>Renewable energy target by 2030 (MNRE)</span>
              </div>
              <div class="macro-ribbon-item">
                <strong>USD 1.4T</strong>
                <span>National Infrastructure Pipeline 2025–30</span>
              </div>
              <div class="macro-ribbon-item">
                <strong>2070</strong>
                <span>India's sovereign Net Zero commitment</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Signature Interactive India Nexus Capital Bridge -->
        ${renderNexusSection()}

        <!-- Interactive Mandate Readiness Check Widget -->
        <section class="sec-base">
          <div class="container">
            <div class="section-header-row reveal">
              <div>
                <span class="eyebrow">MANDATE FINDER</span>
                <h2 class="section-heading" style="max-width: 680px;">Find the Right <em>Advisory Path</em> in 10 Seconds</h2>
              </div>
              <p class="bento-intro-copy" style="color: var(--ink-muted);">Select your objective, sector, and target size — we will pre-fill your enquiry directly for our Mumbai desk.</p>
            </div>
            <div class="readiness-card reveal" id="readiness-widget">
              <div class="readiness-steps">
                <div>
                  <div class="readiness-step-label">1. Mandate Objective</div>
                  <div class="filter-pills" data-r-group="mandate">
                    ${DATA.readinessOptions.mandates
                      .map((m, i) => `<button type="button" class="filter-pill ${i === 0 ? "active" : ""}" data-r-val="${escapeHtml(m.value)}">${escapeHtml(m.label)}</button>`)
                      .join("")}
                  </div>
                </div>
                <div>
                  <div class="readiness-step-label">2. Primary Sector</div>
                  <div class="filter-pills" data-r-group="sector">
                    ${DATA.readinessOptions.sectors
                      .map((s, i) => `<button type="button" class="filter-pill ${i === 0 ? "active" : ""}" data-r-val="${escapeHtml(s)}">${escapeHtml(s)}</button>`)
                      .join("")}
                  </div>
                </div>
                <div>
                  <div class="readiness-step-label">3. Estimated Target Size</div>
                  <div class="filter-pills" data-r-group="size">
                    ${DATA.readinessOptions.sizes
                      .map((sz, i) => `<button type="button" class="filter-pill ${i === 1 ? "active" : ""}" data-r-val="${escapeHtml(sz)}">${escapeHtml(sz)}</button>`)
                      .join("")}
                  </div>
                </div>
              </div>
              <div class="readiness-result" id="readiness-result">
                <span class="eyebrow" style="margin-bottom:2px;">RECOMMENDED PATH</span>
                <h3 id="r-title">Debt Advisory</h3>
                <p id="r-summary">Tailored for <strong>Renewable Energy</strong> mandates sized <strong>USD 50M – 200M</strong>. Connect directly with senior leadership for structuring and lender outreach.</p>
                <a id="r-cta" href="#/contact?topic=Debt%20Advisory&size=USD%2050M%20%E2%80%93%20200M" class="btn btn-brass btn-sm" style="margin-top:6px;">Start This Enquiry ${icon("arrowRight", "arrow-shift")}</a>
              </div>
            </div>
          </div>
        </section>

        <!-- Interactive Execution Process Stepper -->
        ${renderExecutionSection()}

        <!-- Our Team: Magazine-Spread Leadership Cards -->
        <section class="sec-base">
          <div class="container">
            <div class="section-header-row reveal">
              <div>
                <span class="eyebrow">LEADERSHIP</span>
                <h2 class="section-heading" style="max-width: 680px;">Senior Advisory Partners with <em>Institutional</em> Pedigree</h2>
              </div>
              <a href="#/team" class="link-brass">View Full Team Profile ${icon("arrowRight")}</a>
            </div>
            <div class="card-grid-2">${renderFounderCards()}</div>
          </div>
        </section>

        <!-- Market Outlook & Briefings (Zero Empty States) -->
        <section class="sec-alt">
          <div class="container">
            <div class="section-header-row reveal">
              <div>
                <span class="eyebrow">MARKET OUTLOOK</span>
                <h2 class="section-heading" style="max-width: 680px;">Perspectives on India's Energy &amp; <em>Infrastructure</em> Markets</h2>
              </div>
              <a href="#/insights" class="btn btn-outline-brass btn-sm">Insights &amp; Newsletter ${icon("arrowRight", "arrow-shift")}</a>
            </div>
            <div class="card-grid-3">
              ${DATA.marketBriefings
                .map(
                  (b, idx) => `
                <article class="briefing-card reveal" style="--reveal-delay:${idx * 65}ms;">
                  <div class="briefing-top">
                    <span class="briefing-tag">${escapeHtml(b.tag)}</span>
                    <span class="briefing-metric">${escapeHtml(b.metric)}</span>
                  </div>
                  <h3>${escapeHtml(b.title)}</h3>
                  <p>${escapeHtml(b.summary)}</p>
                  <a href="${b.href}" class="link-brass">${escapeHtml(b.cta)} ${icon("arrowRight")}</a>
                </article>`
                )
                .join("")}
            </div>
          </div>
        </section>

        <!-- Why India: Hairline Stat Ledger -->
        <section class="why-india">
          <img src="${DATA.lowerBackgrounds.whyIndia}" alt="" class="section-bg-photo" loading="lazy" />
          <div class="section-bg-overlay"></div>
          <div class="container">
            <div class="reveal">
              <span class="eyebrow">WHY INDIA</span>
              <h2 class="section-heading" style="max-width: 780px;">The World's Most Compelling Energy &amp; <em>Infrastructure</em> Destination</h2>
            </div>
            <div class="ledger-grid">${ledgerHtml}</div>
            <div class="why-narratives reveal">
              <p>India's energy transition is not aspirational — it is underway. With the world's largest renewable energy expansion program, a government committed to net zero by 2070, and an infrastructure deficit that demands trillions in private capital, India represents the defining infrastructure investment opportunity of the next decade.</p>
              <p>Acharya Mandeville Group's India Nexus means our clients — whether international investors seeking returns or Indian developers seeking global capital — benefit from relationships, on-the-ground expertise, and execution capability that only comes from being deeply embedded in both worlds.</p>
            </div>
            <div class="center-cta reveal">
              <a href="#/india-market" class="btn btn-brass">
                <span>Explore India Market Overview</span>
                ${icon("arrowRight", "arrow-shift")}
              </a>
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderAbout() {
    document.title = "About | Acharya Mandeville Group LLP";
    return `
      <div class="page-view">
        ${renderPageHero(
          "ABOUT US",
          "About Acharya Mandeville Group",
          "Built at the intersection of global finance and India's energy future — by practitioners who have spent careers doing exactly this.",
          null,
          "assets/bg-boardroom.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="detail-layout">
              <div>
                <span class="eyebrow">OUR STORY</span>
                <h2 class="section-heading" style="margin-bottom: 24px;">Built Specifically Around the <em>India Nexus</em></h2>
                ${DATA.about.story
                  .map(
                    (p) =>
                      `<p style="font-size: 16px; line-height: 1.85; color: var(--ink-secondary); margin-bottom: 18px;">${escapeHtml(p)}</p>`
                  )
                  .join("")}
              </div>
              <div>
                <span class="eyebrow">MILESTONES</span>
                <div class="timeline" style="margin-top: 16px;">
                  ${DATA.about.timeline
                    .map(
                      (t) => `
                    <div class="timeline-item">
                      <div class="timeline-year">${escapeHtml(t.year)}</div>
                      <div class="timeline-text">${escapeHtml(t.text)}</div>
                    </div>`
                    )
                    .join("")}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="sec-alt">
          <div class="container">
            <span class="eyebrow">OUR VALUES</span>
            <h2 class="section-heading" style="margin-bottom: 36px;">What <em>Guides</em> Us</h2>
            <div class="card-grid-4">
              ${DATA.about.values
                .map(
                  (v) => `
                <article class="surface-card reveal">
                  <h3 class="font-serif" style="color: var(--brass); font-size: 26px; margin-bottom: 10px;">${escapeHtml(v.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-secondary); line-height: 1.7;">${escapeHtml(v.desc)}</p>
                </article>`
                )
                .join("")}
            </div>
          </div>
        </section>

        <section class="sec-base">
          <div class="container">
            <span class="eyebrow">OUR MANDATE</span>
            <h2 class="section-heading" style="margin-bottom: 36px;">Who We <em>Work With</em></h2>
            <div class="card-grid-3">
              ${DATA.about.mandates
                .map(
                  (m) => `
                <article class="surface-card reveal">
                  <h3 class="font-serif" style="color: var(--ink); font-size: 25px; margin-bottom: 8px;">${escapeHtml(m.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-muted); line-height: 1.65;">${escapeHtml(m.desc)}</p>
                </article>`
                )
                .join("")}
            </div>

            <div style="margin-top: 76px; max-width: 780px;">
              <span class="eyebrow">REGULATORY INFORMATION</span>
              <h2 class="section-heading" style="margin-bottom: 22px;">Corporate Registration Details</h2>
              <table class="reg-table">
                <tbody>
                  <tr><th>LLP Name</th><td>${escapeHtml(DATA.company.legalName)}</td></tr>
                  <tr><th>LLPIN</th><td>${escapeHtml(DATA.company.llpin)}</td></tr>
                  <tr><th>ROC</th><td>${escapeHtml(DATA.company.roc)}</td></tr>
                  <tr><th>Registration Date</th><td>${escapeHtml(DATA.company.registrationYear)}</td></tr>
                  <tr><th>Business Activity</th><td>${escapeHtml(DATA.company.activity)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderExpertiseIndex() {
    document.title = "Expertise | Acharya Mandeville Group Advisory Services";
    return `
      <div class="page-view">
        ${renderPageHero(
          "OUR EXPERTISE",
          "Advisory Across the Full Energy & Infrastructure Lifecycle",
          "From bankability to financial close, and from market entry to capital mobilisation — deep, specialised advisory capability.",
          null,
          "assets/bg-finance.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="card-grid-3">
              ${DATA.expertise
                .map(
                  (item, idx) => `
                <a href="#/expertise/${item.slug}" class="surface-card reveal" style="display:flex; flex-direction:column; gap:14px; --reveal-delay:${idx * 50}ms;">
                  <div class="bento-top" style="margin-bottom: 8px;">
                    <span class="bento-icon">${icon(item.icon)}</span>
                    <span class="bento-num">0${idx + 1}</span>
                  </div>
                  <h3 class="font-serif" style="font-size: 27px; line-height:1.15; color: var(--ink);">${escapeHtml(item.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-muted); flex:1;">${escapeHtml(item.menuDesc)}</p>
                  <span class="link-brass">Explore Practice ${icon("arrowRight")}</span>
                </a>`
                )
                .join("")}
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderExpertiseDetail(slug) {
    const item = DATA.expertise.find((e) => e.slug === slug);
    if (!item) return renderExpertiseIndex();

    document.title = `${item.pageTitle} | Acharya Mandeville Group`;

    return `
      <div class="page-view">
        ${renderPageHero(
          "ADVISORY SERVICE",
          item.pageTitle,
          item.lead,
          [
            { label: "Home", href: "#/" },
            { label: "Expertise", href: "#/expertise" },
            { label: item.title, href: `#/expertise/${item.slug}` }
          ],
          item.image
        )}

        <section class="sec-base">
          <div class="container">
            <div class="detail-layout">
              <div>
                <p style="font-size: 16.5px; line-height: 1.85; color: var(--ink-secondary); margin-bottom: 42px;">${escapeHtml(item.intro)}</p>

                <span class="eyebrow">CAPABILITIES</span>
                <h2 class="section-heading" style="margin-bottom: 24px;">What We Do</h2>
                <div class="card-grid-2" style="margin-bottom: 52px;">
                  ${item.whatWeDo
                    .map(
                      (w) => `
                    <article class="surface-card reveal">
                      <h3 class="font-serif" style="font-size: 23px; color: var(--ink); margin-bottom: 8px;">${escapeHtml(w.title)}</h3>
                      <p style="font-size: 14px; line-height: 1.65; color: var(--ink-muted);">${escapeHtml(w.desc)}</p>
                    </article>`
                    )
                    .join("")}
                </div>

                <span class="eyebrow">EXECUTION</span>
                <h2 class="section-heading" style="margin-bottom: 10px;">Our Approach</h2>
                <div class="approach-grid" style="margin-bottom: 44px;">
                  ${item.approach
                    .map(
                      (step) => `
                    <div class="approach-step">
                      <div class="approach-num">${escapeHtml(step.num)}</div>
                      <h4>${escapeHtml(step.title)}</h4>
                    </div>`
                    )
                    .join("")}
                </div>

                <div class="surface-card-featured" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:18px;">
                  <div>
                    <h3 class="font-serif" style="font-size: 26px; margin-bottom: 4px;">Discuss ${escapeHtml(item.ctaPhrase)} Mandate</h3>
                    <p style="font-size: 14px; color: var(--ink-secondary);">Speak directly with our senior advisors in Mumbai.</p>
                  </div>
                  <a href="#/contact?topic=${encodeURIComponent(item.title)}" class="btn btn-brass">Schedule a Conversation</a>
                </div>
              </div>

              <aside class="sidebar-stack">
                <div class="sidebar-card">
                  <h3>Key Contacts</h3>
                  <div style="display:flex; flex-direction:column; gap:14px; font-size:14px;">
                    ${DATA.founders
                      .map(
                        (f) => `
                    <div>
                      <strong style="color:var(--ink);">${escapeHtml(f.name)}</strong>
                      <div style="color:var(--ink-muted); font-size:12.5px;">${escapeHtml(f.role)}</div>
                    </div>`
                      )
                      .join("")}
                    <a href="mailto:${DATA.company.email}" class="link-brass" style="margin-top:4px;">${icon("mail")} ${DATA.company.email}</a>
                  </div>
                </div>

                <div class="sidebar-card">
                  <h3>Related Sectors</h3>
                  <div class="tag-list">
                    ${item.relatedSectors
                      .map((sec) => `<a href="#/sectors" class="tag-pill">${escapeHtml(sec)}</a>`)
                      .join("")}
                  </div>
                </div>

                <div class="sidebar-card">
                  <h3>Subscribe to Insights</h3>
                  <p style="font-size:13px; color:var(--ink-muted); margin-bottom:14px;">Market commentary on India's energy transition and infrastructure finance.</p>
                  <form class="sidebar-subscribe-form" style="display:flex; flex-direction:column; gap:10px;">
                    <input type="email" name="sidebar-email" autocomplete="email" required placeholder="Email address" style="padding:11px 14px; border-radius:9999px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--ink);" />
                    <button type="submit" class="btn btn-brass btn-sm">Subscribe</button>
                  </form>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderSectors() {
    document.title = "Sectors We Serve | Acharya Mandeville Group Energy & Infrastructure";
    return `
      <div class="page-view">
        ${renderPageHero(
          "SECTORS",
          "Sectors We Serve",
          "Acharya Mandeville Group operates across the full spectrum of India's energy and infrastructure sectors.",
          null,
          "assets/bg-infrastructure.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="filter-pills" id="sector-filters" style="margin-bottom: 32px;">
              ${DATA.sectorCategories
                .map(
                  (cat, idx) =>
                    `<button type="button" class="filter-pill ${idx === 0 ? "active" : ""}" data-sector-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
                )
                .join("")}
            </div>
            <div class="card-grid-3" id="sectors-grid">
              ${DATA.sectors
                .map(
                  (s, idx) => `
                <article class="surface-card reveal" data-category="${escapeHtml(s.category)}" style="--reveal-delay: ${Math.min(idx, 5) * 45}ms;">
                  <span class="sector-cat-badge">${escapeHtml(s.category)}</span>
                  <div style="color: var(--brass); width: 26px; height: 26px; margin-bottom: 14px;">
                    ${icon(s.icon)}
                  </div>
                  <h3 class="font-serif" style="color: var(--ink); font-size: 25px; margin-bottom: 8px;">${escapeHtml(s.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-muted); line-height: 1.65;">${escapeHtml(s.desc)}</p>
                </article>`
                )
                .join("")}
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderIndiaMarket() {
    document.title = "India Market Overview | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero(
          "INDIA MARKET OVERVIEW",
          "India: The World's Defining Energy & Infrastructure Investment Opportunity",
          "Policy momentum, capital scale, and long-term structural demand shaping India's energy transition through 2030 and beyond.",
          null,
          "assets/bg-mumbai.jpg"
        )}

        <section class="sec-alt" style="padding: 48px 0;">
          <div class="container">
            <div class="ledger-grid" style="margin-top:0; border-color: var(--border-strong);">
              ${DATA.indiaMarket.stats
                .map(
                  (st) => `
                <div class="ledger-cell" style="border-color: var(--border-subtle);">
                  <div class="ledger-num" style="color: var(--brass);">${escapeHtml(st.value)}</div>
                  <div class="ledger-label" style="color: var(--ink-muted);">${escapeHtml(st.label)}</div>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </section>

        <section class="sec-base">
          <div class="container">
            <span class="eyebrow">KEY CORRIDORS</span>
            <h2 class="section-heading" style="margin-bottom: 24px;">India Energy &amp; Infrastructure <em>Corridors</em></h2>
            <div class="corridor-layout reveal" style="margin-bottom: 76px;">
              <div class="corridor-map-card">
                <svg class="corridor-map-svg" viewBox="0 0 110 100" role="img" aria-label="Interactive map of India's key energy and infrastructure corridors">
                  <!-- Stylized India outline silhouette -->
                  <path d="M44 8 L53 12 L56 20 L62 25 L70 34 L81 35 L86 40 L78 47 L71 49 L66 59 L59 69 L55 82 L51 92 L45 82 L41 70 L36 58 L28 52 L23 46 L30 40 L30 30 L38 21 Z"
                        fill="rgba(200,162,88,0.08)" stroke="rgba(200,162,88,0.42)" stroke-width="0.9" stroke-linejoin="round" />
                  <!-- Subtle corridor connection arcs from Mumbai HQ -->
                  <g stroke="rgba(200,162,88,0.34)" stroke-width="0.55" stroke-dasharray="1.8 1.8" fill="none">
                    <path d="M38 62 Q31 55 28 47" />
                    <path d="M38 62 Q32 46 35 33" />
                    <path d="M38 62 Q47 44 49 26" />
                    <path d="M38 62 Q49 71 53 78" />
                  </g>
                  ${DATA.indiaCorridors
                    .map((c, idx) => {
                      const cx = c.x + 4;
                      const cy = c.y;
                      const labelMap = {
                        maharashtra: { label: "Mumbai HQ", dx: 4.5, dy: 1.1, anchor: "start" },
                        gujarat: { label: "Gujarat", dx: -4.2, dy: 1.1, anchor: "end" },
                        rajasthan: { label: "Rajasthan", dx: -4.2, dy: 0.9, anchor: "end" },
                        north: { label: "Delhi NCR", dx: 4.5, dy: 0.9, anchor: "start" },
                        south: { label: "Tamil Nadu & AP", dx: 4.5, dy: 1.1, anchor: "start" }
                      };
                      const meta = labelMap[c.id] || { label: c.name, dx: 4.5, dy: 1, anchor: "start" };
                      return `
                    <g class="corridor-pin ${idx === 0 ? "active" : ""}" data-corridor-id="${c.id}" tabindex="0" role="button" aria-label="${escapeHtml(c.name)}">
                      <circle class="pulse-ring" cx="${cx}" cy="${cy}" r="${idx === 0 ? 5.2 : 3.8}"></circle>
                      <circle class="dot" cx="${cx}" cy="${cy}" r="1.9"></circle>
                      <text x="${cx + meta.dx}" y="${cy + meta.dy}" text-anchor="${meta.anchor}">${escapeHtml(meta.label)}</text>
                    </g>`;
                    })
                    .join("")}
                </svg>
                <div class="filter-pills" id="corridor-pills" style="margin-top: 12px; justify-content: center;">
                  ${DATA.indiaCorridors
                    .map(
                      (c, idx) =>
                        `<button type="button" class="filter-pill ${idx === 0 ? "active" : ""}" data-corridor-pill="${c.id}" style="padding:6px 12px; font-size:11.5px;">${escapeHtml(c.id === "south" ? "TN & AP" : c.name.split(" ")[0])}</button>`
                    )
                    .join("")}
                </div>
              </div>
              <div class="corridor-detail-card" id="corridor-detail-card">
                <div>
                  <span class="eyebrow">${escapeHtml(DATA.indiaCorridors[0].badge)}</span>
                  <h3>${escapeHtml(DATA.indiaCorridors[0].name)}</h3>
                  <p style="font-size:15px; line-height:1.75; color:var(--ink-secondary); margin-bottom:18px;">${escapeHtml(DATA.indiaCorridors[0].focus)}</p>
                  <div class="tag-list" style="margin-bottom:20px;">
                    ${DATA.indiaCorridors[0].sectors.map((s) => `<span class="tag-pill">${escapeHtml(s)}</span>`).join("")}
                  </div>
                  <div class="corridor-highlight">${escapeHtml(DATA.indiaCorridors[0].highlight)}</div>
                </div>
                <a href="#/contact?topic=India%20Market%20Entry" class="btn btn-brass btn-sm" style="align-self:flex-start;">Discuss This Corridor ${icon("arrowRight", "arrow-shift")}</a>
              </div>
            </div>

            <span class="eyebrow">POLICY MOMENTUM</span>
            <h2 class="section-heading" style="margin-bottom: 32px;">Key Government <em>Programs</em></h2>
            <div class="card-grid-3" style="margin-bottom: 76px;">
              ${DATA.indiaMarket.programs
                .map(
                  (p) => `
                <article class="surface-card reveal">
                  <h3 class="font-serif" style="font-size: 23px; color: var(--ink); margin-bottom: 8px;">${escapeHtml(p.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-muted); line-height: 1.65;">${escapeHtml(p.desc)}</p>
                </article>`
                )
                .join("")}
            </div>

            <span class="eyebrow">REGULATORY LANDSCAPE</span>
            <h2 class="section-heading" style="margin-bottom: 24px;">Regulatory <em>Framework</em></h2>
            <div class="accordion" id="india-accordion" style="margin-bottom: 76px;">
              ${DATA.indiaMarket.regulatory
                .map(
                  (item, idx) => `
                <div class="accordion-item ${idx === 0 ? "open" : ""}">
                  <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? "true" : "false"}">
                    <span>${escapeHtml(item.title)}</span>
                    ${icon("chevronDown")}
                  </button>
                  <div class="accordion-content">${escapeHtml(item.content)}</div>
                </div>`
                )
                .join("")}
            </div>

            <span class="eyebrow">WHY ACHARYA MANDEVILLE GROUP</span>
            <h2 class="section-heading" style="margin-bottom: 32px;">Our India <em>Advantage</em></h2>
            <div class="card-grid-3">
              ${DATA.indiaMarket.advantages
                .map(
                  (a) => `
                <article class="surface-card-featured reveal">
                  <h3 class="font-serif" style="color: var(--brass); font-size: 25px; margin-bottom: 10px;">${escapeHtml(a.title)}</h3>
                  <p style="font-size: 14px; color: var(--ink-secondary); line-height: 1.7;">${escapeHtml(a.desc)}</p>
                </article>`
                )
                .join("")}
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderTeam() {
    document.title = "Our Advisory Partners | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero(
          "OUR TEAM",
          "Leadership & Advisory Partners",
          "Senior professionals with careers built at the world's leading financial institutions — focused on India's energy, infrastructure, and commodities opportunity.",
          null,
          "assets/bg-boardroom.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="card-grid-2" style="margin-bottom: 72px;">
              ${renderFounderCards()}
            </div>

            <span class="eyebrow">OUR MODEL</span>
            <h2 class="section-heading" style="margin-bottom: 32px;">Why Work With <em>Our Team</em></h2>
            <div class="card-grid-3">
              <article class="surface-card-featured reveal">
                <h3 class="font-serif" style="color: var(--brass); font-size: 25px; margin-bottom: 10px;">Institutional Depth</h3>
                <p style="font-size: 14px; color: var(--ink-secondary); line-height: 1.7;">Over three decades of combined transaction execution experience across leading global financial institutions and DFIs.</p>
              </article>
              <article class="surface-card-featured reveal">
                <h3 class="font-serif" style="color: var(--brass); font-size: 25px; margin-bottom: 10px;">India Nexus</h3>
                <p style="font-size: 14px; color: var(--ink-secondary); line-height: 1.7;">Embedded in both global capital markets and India's on-the-ground regulatory, developer, and lender ecosystem.</p>
              </article>
              <article class="surface-card-featured reveal">
                <h3 class="font-serif" style="color: var(--brass); font-size: 25px; margin-bottom: 10px;">Senior Attention</h3>
                <p style="font-size: 14px; color: var(--ink-secondary); line-height: 1.7;">Every mandate is led and executed directly by named senior leadership rather than generalist consultants.</p>
              </article>
            </div>
          </div>
        </section>

        ${renderTicker()}
      </div>
    `;
  }

  function renderInsights() {
    document.title = "Insights & Perspectives | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero(
          "INSIGHTS",
          "Insights & Perspectives",
          "Analysis and commentary across energy transition, project finance, debt advisory, and India's regulatory landscape.",
          null,
          "assets/bg-energy.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="filter-pills" id="insights-filters" style="margin-bottom: 32px;">
              ${DATA.insightCategories
                .map(
                  (cat, idx) =>
                    `<button type="button" class="filter-pill ${idx === 0 ? "active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
                )
                .join("")}
            </div>

            <div class="empty-state-panel" style="margin-bottom: 48px;">
              <h3 id="insights-heading">All Perspectives</h3>
              <p>Published research notes and articles appear here when the live editorial feed is connected. Subscribe below to receive Acharya Mandeville Group briefings directly in your inbox.</p>
            </div>

            <div class="newsletter-box">
              <div>
                <h3 class="font-serif" style="font-size: 28px; margin-bottom: 6px; color: var(--ink);">Stay ahead of India's Energy &amp; Infrastructure Markets</h3>
                <p style="font-size: 14px; color: var(--ink-muted);">Periodic briefings from Acharya Mandeville Group.</p>
              </div>
              <form class="newsletter-form" id="insights-newsletter-form">
                <input id="newsletter-email" name="newsletter-email" type="email" autocomplete="email" required placeholder="Email address" aria-label="Email address" />
                <button type="submit" class="btn btn-brass">Subscribe</button>
              </form>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderEvents() {
    document.title = "Events & Speaking | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero(
          "EVENTS",
          "Events & Speaking Engagements",
          "Conferences, roundtables, and industry forums featuring Acharya Mandeville Group.",
          null,
          "assets/bg-boardroom.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div style="margin-bottom: 52px;">
              <span class="eyebrow">UPCOMING</span>
              <h2 class="section-heading" style="margin-bottom: 20px;">Where to Find Us Next</h2>
              <div class="empty-state-panel">
                <h3>Upcoming Schedule</h3>
                <p>No upcoming public speaking engagements are currently listed. Reach out to schedule a private meeting with our team.</p>
              </div>
            </div>

            <div>
              <span class="eyebrow">PAST ENGAGEMENTS</span>
              <h2 class="section-heading" style="margin-bottom: 20px;">Where We've Spoken</h2>
              <div class="empty-state-panel">
                <h3>Event Archive</h3>
                <p>Past conference appearances and panel records are updated dynamically.</p>
              </div>
            </div>
          </div>
        </section>

        ${renderCtaBand()}
      </div>
    `;
  }

  function renderMedia() {
    document.title = "Media & Press | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero(
          "MEDIA & PRESS",
          "Media & Press",
          "Press coverage, brand resources, and media enquiries for Acharya Mandeville Group LLP.",
          null,
          "assets/bg-boardroom.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <span class="eyebrow">PRESS COVERAGE</span>
            <h2 class="section-heading" style="margin-bottom: 32px;">In the <em>News</em></h2>
            <div class="card-grid-3" style="margin-bottom: 56px;">
              ${DATA.pressMentions
                .map(
                  (p) => `
                <article class="surface-card reveal" style="display:flex; flex-direction:column; justify-content:space-between; gap:18px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; gap:10px; font-size:10.5px; font-weight:700; letter-spacing:0.14em; color:var(--brass); margin-bottom:10px;">
                      <span>${escapeHtml(p.publication)}</span>
                      <span style="color:var(--ink-muted);">${escapeHtml(p.date)}</span>
                    </div>
                    <h3 class="font-serif" style="font-size:24px; color:var(--ink); line-height:1.25;">${escapeHtml(p.title)}</h3>
                  </div>
                  <a href="#/contact" class="link-brass">Request Article ${icon("arrowRight")}</a>
                </article>`
                )
                .join("")}
            </div>

            <div class="surface-card-featured" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:24px;">
              <div>
                <h3 class="font-serif" style="font-size:28px; margin-bottom:8px;">Acharya Mandeville Group Media Kit</h3>
                <p style="font-size:14.5px; color:var(--ink-secondary); margin-bottom:8px;">Download our company profile, partner bios, and brand assets.</p>
                <p style="font-size:13.5px; color:var(--ink-muted);">For media enquiries, contact <a href="mailto:${DATA.company.email}" style="color:var(--brass); text-decoration:underline;">${DATA.company.email}</a>.</p>
              </div>
              <button type="button" id="media-kit-btn" class="btn btn-brass">
                ${icon("download")}
                <span>Download Media Kit</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderContact() {
    document.title = "Contact | Acharya Mandeville Group Energy & Infrastructure Advisory";
    return `
      <div class="page-view">
        ${renderPageHero(
          "CONTACT",
          "Let's Discuss Your Mandate",
          "Reach our Mumbai advisory team to discuss debt advisory, project finance, India market entry, capital mobilisation, or physical commodities sourcing.",
          null,
          "assets/bg-mumbai.jpg"
        )}

        <section class="sec-base">
          <div class="container">
            <div class="contact-layout">
              <div>
                <span class="eyebrow">OFFICE &amp; DETAILS</span>
                <h2 class="section-heading" style="margin-bottom: 28px;">Mumbai <em>Headquarters</em></h2>

                <div class="contact-detail-row">
                  ${icon("mapPin")}
                  <div>
                    <strong>Address</strong>
                    <span>${escapeHtml(DATA.company.address)}</span>
                  </div>
                </div>

                <div class="contact-detail-row">
                  ${icon("phone")}
                  <div>
                    <strong>Phone</strong>
                    <a href="${DATA.company.phoneHref}" style="color:var(--ink); font-weight:600;">${escapeHtml(DATA.company.phone)}</a>
                    <button type="button" class="copy-pill" data-copy="${escapeHtml(DATA.company.phone)}">${icon("copy")} Copy</button>
                  </div>
                </div>

                <div class="contact-detail-row">
                  ${icon("mail")}
                  <div>
                    <strong>Email</strong>
                    <a href="mailto:${DATA.company.email}" style="color:var(--ink); font-weight:600;">${escapeHtml(DATA.company.email)}</a>
                    <button type="button" class="copy-pill" data-copy="${escapeHtml(DATA.company.email)}">${icon("copy")} Copy</button>
                  </div>
                </div>

                <div class="contact-detail-row">
                  ${icon("clock")}
                  <div>
                    <strong>Business Hours</strong>
                    <div>${escapeHtml(DATA.company.hours)}</div>
                    <div style="font-size:13px; color:var(--ink-muted);">${escapeHtml(DATA.company.hoursNote)}</div>
                  </div>
                </div>

                <div class="contact-detail-row">
                  ${icon("earth")}
                  <div>
                    <strong>LinkedIn</strong>
                    <a href="${DATA.company.linkedin}" target="_blank" rel="noopener noreferrer" style="color:var(--brass); text-decoration:underline;">linkedin.com/company/amgroup-world</a>
                  </div>
                </div>

                <!-- Live Global Desk Time Zone Clocks -->
                <div class="world-clock-strip" id="world-clock-strip" aria-label="Global advisory desk clocks">
                  <div class="clock-card" data-tz="Asia/Kolkata">
                    <div class="clock-city"><span>Mumbai</span><span class="clock-dot"></span></div>
                    <div class="clock-time">--:--</div>
                    <div class="clock-zone">IST (UTC+5:30)</div>
                  </div>
                  <div class="clock-card" data-tz="Europe/London">
                    <div class="clock-city"><span>London</span><span class="clock-dot"></span></div>
                    <div class="clock-time">--:--</div>
                    <div class="clock-zone">UK Time</div>
                  </div>
                  <div class="clock-card" data-tz="America/New_York">
                    <div class="clock-city"><span>New York</span><span class="clock-dot"></span></div>
                    <div class="clock-time">--:--</div>
                    <div class="clock-zone">US Eastern</div>
                  </div>
                </div>

                <div style="margin-top: 20px; display:flex; flex-wrap:wrap; gap:10px;">
                  <a href="${escapeHtml(DATA.company.bookingUrl || `mailto:${DATA.company.email}?subject=Request%3A%2020-Min%20Intro%20Call%20with%20Acharya%20Mandeville%20Group`)}" ${DATA.company.bookingUrl ? 'target="_blank" rel="noopener noreferrer"' : ""} class="btn btn-outline-brass btn-sm">
                    ${icon("clock")} Book a 20-Min Intro Call
                  </a>
                  <button type="button" class="btn btn-ghost btn-sm" id="contact-profile-btn">
                    ${icon("download")} Firm Profile
                  </button>
                </div>

                <iframe
                  title="Acharya Mandeville Group Mumbai office location"
                  class="map-frame"
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=72.845%2C19.146%2C72.866%2C19.162&amp;layer=mapnik&amp;marker=19.1538%2C72.8556"
                ></iframe>
              </div>

              <div class="form-card">
                <h2 class="font-serif" style="font-size: 32px; color: var(--ink); margin-bottom: 6px;">Send Us a Message</h2>
                <p style="font-size: 13.5px; color: var(--ink-muted); margin-bottom: 24px;">All fields marked with * are required.</p>

                <form id="contact-form" class="form-grid">
                  <div class="form-grid form-grid-2">
                    <div class="field">
                      <label for="c-name">Full Name *</label>
                      <input id="c-name" name="fullName" type="text" autocomplete="name" required />
                    </div>
                    <div class="field">
                      <label for="c-org">Organisation *</label>
                      <input id="c-org" name="organisation" type="text" autocomplete="organization" required />
                    </div>
                  </div>

                  <div class="form-grid form-grid-2">
                    <div class="field">
                      <label for="c-desig">Designation</label>
                      <input id="c-desig" name="designation" type="text" autocomplete="organization-title" />
                    </div>
                    <div class="field">
                      <label for="c-email">Email Address *</label>
                      <input id="c-email" name="email" type="email" autocomplete="email" required />
                    </div>
                  </div>

                  <div class="form-grid form-grid-2">
                    <div class="field">
                      <label for="c-phone">Phone Number</label>
                      <input id="c-phone" name="phone" type="tel" autocomplete="tel" placeholder="+91" />
                    </div>
                    <div class="field">
                      <label for="c-type">Enquiry Type *</label>
                      <select id="c-type" name="enquiryType" required>
                        <option value="">Select enquiry type</option>
                        <option>Debt Advisory</option>
                        <option>Project Finance</option>
                        <option>India Market Entry</option>
                        <option>Capital Mobilisation</option>
                        <option>Energy Transition Advisory</option>
                        <option>Infrastructure Finance</option>
                        <option>Physical Commodities</option>
                        <option>General Enquiry</option>
                      </select>
                    </div>
                  </div>

                  <div class="field">
                    <label for="c-desc">Brief Project Description *</label>
                    <textarea id="c-desc" name="description" required placeholder="Please describe your project, requirement, or the conversation you would like to have with Acharya Mandeville Group..."></textarea>
                  </div>

                  <div class="field">
                    <label for="c-size">Estimated Project Size</label>
                    <select id="c-size" name="projectSize">
                      <option value="">Select estimated size</option>
                      <option>Below USD 50M</option>
                      <option>USD 50M – 200M</option>
                      <option>USD 200M – 500M</option>
                      <option>USD 500M – 1B</option>
                      <option>Above USD 1B</option>
                      <option>Not Applicable</option>
                    </select>
                  </div>

                  <div class="field">
                    <label>Preferred Contact Method</label>
                    <div class="radio-row">
                      <label class="radio-option"><input type="radio" name="contactMethod" value="Email" checked /> Email</label>
                      <label class="radio-option"><input type="radio" name="contactMethod" value="Phone" /> Phone</label>
                      <label class="radio-option"><input type="radio" name="contactMethod" value="Either" /> Either</label>
                    </div>
                  </div>

                  <label class="consent-row">
                    <input type="checkbox" required />
                    <span>I consent to Acharya Mandeville Group storing my details to respond to this enquiry, in accordance with our <a href="#/privacy">Privacy Policy</a>.</span>
                  </label>

                  <div>
                    <button type="submit" class="btn btn-brass" style="width: 100%;">Send Message</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderPrivacy() {
    document.title = "Privacy Policy | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero("PRIVACY POLICY", "Privacy Policy", "Acharya Mandeville Group LLP is committed to protecting personal data in compliance with the Digital Personal Data Protection (DPDP) Act, 2023.", null, "assets/bg-finance.jpg")}
        <section class="sec-base">
          <div class="container prose">
            <section><h2>Data We Collect</h2><p>When you submit an enquiry, subscribe to insights, or communicate with Acharya Mandeville Group, we may collect your name, organisation, designation, email address, phone number, project description, and contact preferences.</p></section>
            <section><h2>How We Use Your Data</h2><p>We use your personal data strictly to respond to your enquiries, deliver requested briefings or updates, manage advisory relationships, and comply with applicable Indian legal and regulatory obligations.</p></section>
            <section><h2>Data Retention</h2><p>Personal data collected through website enquiries is retained for up to 24 months or until deletion is requested by the data principal, whichever occurs earlier, unless longer retention is required by law.</p></section>
            <section>
              <h2>Your Rights</h2>
              <ul>
                <li>Right to access information about your personal data processed by Acharya Mandeville Group.</li>
                <li>Right to request correction of inaccurate or incomplete personal data.</li>
                <li>Right to request completion or updating of stored contact details.</li>
                <li>Right to request erasure of your personal data where no longer required.</li>
                <li>Right to withdraw consent previously provided for communications.</li>
                <li>Right to grievance redressal regarding how your personal data is handled.</li>
              </ul>
            </section>
            <section><h2>Contact for Data Requests</h2><p>To exercise any of these rights or submit a privacy enquiry, contact <a href="mailto:${DATA.company.email}" style="color:var(--brass); text-decoration:underline;">${DATA.company.email}</a>.</p></section>
          </div>
        </section>
      </div>
    `;
  }

  function renderLegal() {
    document.title = "Legal Disclaimer | Acharya Mandeville Group";
    return `
      <div class="page-view">
        ${renderPageHero("LEGAL", "Legal Disclaimer", "Regulatory status and important notices for visitors to amgroup.world.", null, "assets/bg-finance.jpg")}
        <section class="sec-base">
          <div class="container prose">
            <section><h2>Entity Registration</h2><p>Acharya Mandeville Group LLP is registered under the Limited Liability Partnership Act, 2008, with LLPIN: ACZ-0003 under the Registrar of Companies (ROC), Mumbai.</p></section>
            <section><h2>Informational Notice</h2><p>This website is provided for informational purposes only and does not constitute an offer, solicitation, recommendation, or financial, investment, legal, or tax advice. Acharya Mandeville Group LLP is not a SEBI-registered investment adviser or merchant banker.</p></section>
            <section><h2>Prior Institutional Experience</h2><p>Transaction experience referenced across Acharya Mandeville Group materials includes mandates led by Acharya Mandeville Group partners both at Acharya Mandeville Group and in prior institutional roles. Select details may be anonymized to preserve client confidentiality.</p></section>
            <section><h2>Contact</h2><p>For legal or compliance enquiries, please contact <a href="mailto:${DATA.company.email}" style="color:var(--brass); text-decoration:underline;">${DATA.company.email}</a>.</p></section>
          </div>
        </section>
      </div>
    `;
  }

  // Interactive Widgets
  function bindHomeCarousel() {
    const slides = Array.from(document.querySelectorAll(".hero-slide"));
    const dots = Array.from(document.querySelectorAll(".hero-progress-tab"));
    const counterEl = document.getElementById("hero-slide-counter");
    const labelEl = document.getElementById("hero-slide-label");
    const captionEl = document.getElementById("hero-slide-caption");
    if (!slides.length) return;

    let current = 0;

    function syncProgressTabs(index) {
      dots.forEach((dot, i) => {
        dot.classList.remove("active", "completed");
        if (i < index) dot.classList.add("completed");
        else if (i === index) {
          void dot.offsetWidth;
          dot.classList.add("active");
        }
      });
    }

    function hydrateSlide(index) {
      const img = slides[index] && slides[index].querySelector("img[data-src]");
      if (img) {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      }
    }

    // Just-in-time preload: only fetch the SINGLE next slide ~2s before auto-rotate
    function scheduleNextSlidePreload() {
      clearTimeout(nextPreloadTimer);
      nextPreloadTimer = setTimeout(() => {
        hydrateSlide((current + 1) % slides.length);
      }, 4500);
    }

    function goTo(index) {
      const target = (index + slides.length) % slides.length;
      hydrateSlide(target);
      slides[current].classList.remove("active");
      current = target;
      slides[current].classList.add("active");
      syncProgressTabs(current);
      if (counterEl) counterEl.textContent = `0${current + 1} / 0${slides.length}`;
      if (labelEl && DATA.heroSlides[current]) labelEl.textContent = DATA.heroSlides[current].label;
      if (captionEl && DATA.heroSlides[current]) captionEl.textContent = DATA.heroSlides[current].caption;
      scheduleNextSlidePreload();
    }

    function startAuto() {
      clearHeroTimer();
      heroTimer = setInterval(() => goTo(current + 1), 6500);
    }

    document.getElementById("hero-prev").addEventListener("click", () => { goTo(current - 1); startAuto(); });
    document.getElementById("hero-next").addEventListener("click", () => { goTo(current + 1); startAuto(); });
    dots.forEach((dot) => dot.addEventListener("click", () => { goTo(Number(dot.dataset.dot)); startAuto(); }));

    syncProgressTabs(0);
    scheduleNextSlidePreload();
    startAuto();
  }

  function animateHeroCounters() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll("[data-count-to]").forEach((el) => {
      const target = Number(el.dataset.countTo);
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      if (prefersReduced || !target) {
        el.textContent = `${prefix}${target}${suffix}`;
        return;
      }
      const start = performance.now();
      const duration = 1050;
      function step(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${prefix}${Math.max(1, Math.round(eased * target))}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = `${prefix}${target}${suffix}`;
      }
      requestAnimationFrame(step);
    });
  }

  function bindScrollReveals() {
    const els = Array.from(document.querySelectorAll(".reveal"));
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in-view"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    els.forEach((el) => observer.observe(el));
  }

  function bindSpotlightCards() {
    // Only attach cursor spotlight tracking on desktop hover-capable pointers
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll(".bento-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  function bindNexusToggle() {
    const toggleBtns = document.querySelectorAll("[data-nexus-mode]");
    const diagram = document.getElementById("nexus-diagram");
    const subtitle = document.getElementById("nexus-subtitle");
    if (!toggleBtns.length || !diagram) return;

    toggleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.nexusMode;
        if (btn.classList.contains("active")) return;
        toggleBtns.forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        diagram.classList.add("switching");
        setTimeout(() => {
          diagram.innerHTML = renderNexusDiagram(mode);
          if (subtitle && DATA.nexusFlows[mode]) subtitle.textContent = DATA.nexusFlows[mode].subtitle;
          diagram.classList.remove("switching");
        }, 160);
      });
    });
  }

  function bindCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.copy;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
          const original = btn.innerHTML;
          btn.innerHTML = `${icon("check")} Copied`;
          showToast(`Copied to clipboard: ${text}`);
          setTimeout(() => { btn.innerHTML = original; }, 1800);
        } catch {
          showToast(text);
        }
      });
    });
  }

  function buildSearchIndex() {
    const items = [
      { title: "Home", sub: "Overview & India Nexus", kind: "Page", href: "#/" },
      { title: "About Us", sub: "Story, milestones, values & corporate registration", kind: "Page", href: "#/about" },
      { title: "Expertise", sub: "All six core advisory practices", kind: "Page", href: "#/expertise" },
      { title: "Sectors", sub: "10 energy & infrastructure sectors", kind: "Page", href: "#/sectors" },
      { title: "India Market Overview", sub: "Targets, policy programs & regulatory framework", kind: "Page", href: "#/india-market" },
      { title: "Leadership & Team", sub: "Abhishek Acharya & Paul Mandeville", kind: "Page", href: "#/team" },
      { title: "Insights & Perspectives", sub: "Market commentary & newsletter", kind: "Page", href: "#/insights" },
      { title: "Events & Speaking", sub: "Conferences & speaking enquiries", kind: "Page", href: "#/events" },
      { title: "Media & Press", sub: "Press mentions & media kit", kind: "Page", href: "#/media" },
      { title: "Contact", sub: "Mumbai headquarters & enquiry form", kind: "Page", href: "#/contact" },
      { title: "Privacy Policy", sub: "DPDP Act, 2023 compliance", kind: "Legal", href: "#/privacy" },
      { title: "Legal Disclaimer", sub: "Registration & informational notices", kind: "Legal", href: "#/legal" }
    ];
    DATA.expertise.forEach((e) => items.push({ title: e.pageTitle, sub: e.menuDesc, kind: "Expertise", href: `#/expertise/${e.slug}` }));
    DATA.sectors.forEach((s) => items.push({ title: s.title, sub: s.category, kind: "Sector", href: "#/sectors" }));
    DATA.founders.forEach((f) => items.push({ title: f.name, sub: f.role, kind: "Team", href: "#/team" }));
    DATA.indiaMarket.programs.forEach((p) => items.push({ title: p.title, sub: p.desc, kind: "Program", href: "#/india-market" }));
    return items;
  }

  function initSearchModal() {
    const modal = document.getElementById("search-modal");
    const openBtn = document.getElementById("search-open-btn");
    const input = document.getElementById("search-input");
    const resultsEl = document.getElementById("search-results");
    if (!modal || !input || !resultsEl) return;

    const index = buildSearchIndex();
    let filtered = index.slice(0, 8);
    let activeIdx = 0;

    function renderResults() {
      if (!filtered.length) {
        resultsEl.innerHTML = `<div class="search-empty">No matching pages, services, or sectors found.</div>`;
        return;
      }
      resultsEl.innerHTML = filtered
        .map(
          (item, i) => `
        <button type="button" class="search-result-item ${i === activeIdx ? "active" : ""}" data-href="${item.href}" role="option" aria-selected="${i === activeIdx}">
          <div>
            <div class="search-result-title">${escapeHtml(item.title)}</div>
            <div class="search-result-sub">${escapeHtml(item.sub)}</div>
          </div>
          <span class="search-result-kind">${escapeHtml(item.kind)}</span>
        </button>`
        )
        .join("");
    }

    function openModal() {
      modal.hidden = false;
      input.value = "";
      filtered = index.slice(0, 8);
      activeIdx = 0;
      renderResults();
      setTimeout(() => input.focus(), 10);
    }

    function closeModal() { modal.hidden = true; }
    function go(href) { closeModal(); window.location.hash = href; }

    if (openBtn) openBtn.addEventListener("click", openModal);
    const mobileSearchBtn = document.getElementById("search-open-mobile");
    if (mobileSearchBtn) mobileSearchBtn.addEventListener("click", openModal);
    modal.querySelectorAll("[data-close-search]").forEach((el) => el.addEventListener("click", closeModal));

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? index.filter((item) => item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q) || item.kind.toLowerCase().includes(q))
        : index.slice(0, 8);
      activeIdx = 0;
      renderResults();
    });

    resultsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-href]");
      if (btn) go(btn.dataset.href);
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = Math.min(filtered.length - 1, activeIdx + 1); renderResults(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); renderResults(); }
      else if (e.key === "Enter" && filtered[activeIdx]) { e.preventDefault(); go(filtered[activeIdx].href); }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.hidden) openModal();
        else closeModal();
      } else if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  function bindExecutionStepper() {
    const tabs = document.querySelectorAll("[data-step-idx]");
    const panel = document.getElementById("stepper-panel");
    if (!tabs.length || !panel) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const idx = Number(tab.dataset.stepIdx);
        if (tab.classList.contains("active")) return;
        tabs.forEach((t) => {
          t.classList.toggle("active", t === tab);
          t.setAttribute("aria-selected", String(t === tab));
        });
        panel.classList.add("switching");
        setTimeout(() => {
          panel.innerHTML = renderExecutionPanel(idx);
          panel.classList.remove("switching");
        }, 150);
      });
    });
  }

  function generateFirmProfile() {
    const profileHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Acharya Mandeville Group — Firm Profile</title><style>
      body{font-family:Georgia,serif;color:#12201b;margin:0;padding:42px;max-width:820px;margin:auto;line-height:1.55;}
      h1{font-size:34px;margin:0 0 6px;} h2{font-size:20px;border-bottom:1.5px solid #c8a258;padding-bottom:6px;margin-top:28px;}
      .meta{font-family:Arial,sans-serif;font-size:12px;color:#5c6e67;text-transform:uppercase;letter-spacing:1.5px;}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;font-family:Arial,sans-serif;font-size:13px;}
      .card{border:1px solid #e3ddd2;border-radius:8px;padding:12px 14px;}
      .btn-print{font-family:Arial,sans-serif;background:#c8a258;color:#0b1210;border:none;padding:10px 18px;border-radius:999px;font-weight:700;cursor:pointer;float:right;}
      @media print{.btn-print{display:none;}}
    </style></head><body>
      <button class="btn-print" onclick="window.print()">Print / Save as PDF</button>
      <div class="meta">AM GROUP &middot; LLPIN: ${DATA.company.llpin} &middot; ROC Mumbai</div>
      <h1>${DATA.company.legalName}</h1>
      <p style="font-family:Arial,sans-serif;color:#34443e;">Global Energy, Infrastructure &amp; Physical Commodities Advisory with an India Nexus</p>
      <h2>Advisory Practices (7)</h2>
      <div class="grid">${DATA.expertise.map((e) => `<div class="card"><strong>${escapeHtml(e.pageTitle)}</strong><br/>${escapeHtml(e.menuDesc)}</div>`).join("")}</div>
      <h2>Leadership</h2>
      ${DATA.founders.map((f) => `<div class="card" style="margin-bottom:10px;font-family:Arial,sans-serif;font-size:13px;"><strong>${escapeHtml(f.name)}</strong> &mdash; <em>${escapeHtml(f.role)}</em><p style="margin:6px 0 0;">${escapeHtml(f.bio)}</p></div>`).join("")}
      <h2>Sectors Covered</h2>
      <p style="font-family:Arial,sans-serif;font-size:13px;">${DATA.sectors.map((s) => escapeHtml(s.title)).join(" &bull; ")}</p>
      <h2>Headquarters &amp; Contact</h2>
      <p style="font-family:Arial,sans-serif;font-size:13px;">${escapeHtml(DATA.company.address)}<br/>Phone: ${escapeHtml(DATA.company.phone)} &nbsp;|&nbsp; Email: ${escapeHtml(DATA.company.email)} &nbsp;|&nbsp; Web: https://amgroup.world/</p>
    </body></html>`;

    const blob = new Blob([profileHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Acharya-Mandeville-Group-Firm-Profile.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Downloaded Firm Profile (open & Print → Save as PDF).");
  }

  function bindWorldClocks() {
    const strip = document.getElementById("world-clock-strip");
    if (!strip) return;
    function tick() {
      const now = new Date();
      strip.querySelectorAll("[data-tz]").forEach((card) => {
        const tz = card.dataset.tz;
        const timeStr = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
        const hourNum = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false }).format(now));
        const dayStr = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" }).format(now);
        const isWeekday = !["Sat", "Sun"].includes(dayStr);
        const isOpen = isWeekday && hourNum >= 9 && hourNum < 19;
        card.querySelector(".clock-time").textContent = timeStr;
        card.querySelector(".clock-dot").classList.toggle("open", isOpen);
      });
    }
    tick();
    clockTimer = setInterval(tick, 15000);
  }

  function bindReadinessWidget() {
    const widget = document.getElementById("readiness-widget");
    if (!widget) return;
    const state = {
      mandate: DATA.readinessOptions.mandates[0].value,
      sector: DATA.readinessOptions.sectors[0],
      size: DATA.readinessOptions.sizes[1]
    };
    const titleEl = document.getElementById("r-title");
    const summaryEl = document.getElementById("r-summary");
    const ctaEl = document.getElementById("r-cta");

    function update() {
      titleEl.textContent = state.mandate;
      summaryEl.innerHTML = `Tailored for <strong>${escapeHtml(state.sector)}</strong> mandates sized <strong>${escapeHtml(state.size)}</strong>. Connect directly with senior leadership for structuring and execution.`;
      ctaEl.href = `#/contact?topic=${encodeURIComponent(state.mandate)}&size=${encodeURIComponent(state.size)}`;
    }

    widget.querySelectorAll("[data-r-group]").forEach((group) => {
      const key = group.dataset.rGroup;
      group.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-r-val]");
        if (!btn) return;
        group.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state[key] = btn.dataset.rVal;
        update();
      });
    });
  }

  function bindCorridorMap() {
    const pins = document.querySelectorAll("[data-corridor-id]");
    const pills = document.querySelectorAll("[data-corridor-pill]");
    const detail = document.getElementById("corridor-detail-card");
    if (!pins.length || !detail) return;

    function select(id) {
      const c = DATA.indiaCorridors.find((x) => x.id === id);
      if (!c) return;
      pins.forEach((p) => {
        const active = p.dataset.corridorId === id;
        p.classList.toggle("active", active);
        p.querySelector(".pulse-ring").setAttribute("r", active ? "5.2" : "3.8");
      });
      pills.forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.corridorPill === id);
      });
      detail.innerHTML = `
        <div>
          <span class="eyebrow">${escapeHtml(c.badge)}</span>
          <h3>${escapeHtml(c.name)}</h3>
          <p style="font-size:15px; line-height:1.75; color:var(--ink-secondary); margin-bottom:18px;">${escapeHtml(c.focus)}</p>
          <div class="tag-list" style="margin-bottom:20px;">
            ${c.sectors.map((s) => `<span class="tag-pill">${escapeHtml(s)}</span>`).join("")}
          </div>
          <div class="corridor-highlight">${escapeHtml(c.highlight)}</div>
        </div>
        <a href="#/contact?topic=India%20Market%20Entry" class="btn btn-brass btn-sm" style="align-self:flex-start;">Discuss This Corridor ${icon("arrowRight", "arrow-shift")}</a>`;
    }

    pins.forEach((p) => {
      p.addEventListener("click", () => select(p.dataset.corridorId));
      p.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p.dataset.corridorId); }
      });
    });

    pills.forEach((pill) => {
      pill.addEventListener("click", () => select(pill.dataset.corridorPill));
    });
  }

  function bindViewEvents(path, queryString = "") {
    if (path === "/") {
      bindHomeCarousel();
      animateHeroCounters();
      bindNexusToggle();
      bindReadinessWidget();
      bindExecutionStepper();
    }
    if (path === "/india-market") {
      bindCorridorMap();
    }
    if (path === "/contact") {
      bindWorldClocks();
      const contactProfileBtn = document.getElementById("contact-profile-btn");
      if (contactProfileBtn) contactProfileBtn.addEventListener("click", generateFirmProfile);
    }

    bindScrollReveals();
    bindSpotlightCards();
    bindCopyButtons();

    if (path === "/sectors") {
      const filterBar = document.getElementById("sector-filters");
      const cards = Array.from(document.querySelectorAll("#sectors-grid [data-category]"));
      if (filterBar) {
        filterBar.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-sector-cat]");
          if (!btn) return;
          const cat = btn.dataset.sectorCat;
          filterBar.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          cards.forEach((card) => card.classList.toggle("hidden", !(cat === "All Sectors" || card.dataset.category === cat)));
        });
      }
    }

    const accordion = document.getElementById("india-accordion");
    if (accordion) {
      accordion.addEventListener("click", (e) => {
        const trigger = e.target.closest(".accordion-trigger");
        if (!trigger) return;
        const item = trigger.closest(".accordion-item");
        const isOpen = item.classList.contains("open");
        accordion.querySelectorAll(".accordion-item").forEach((el) => {
          el.classList.remove("open");
          el.querySelector(".accordion-trigger").setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("open");
          trigger.setAttribute("aria-expanded", "true");
        }
      });
    }

    if (path === "/insights") {
      const filterBar = document.getElementById("insights-filters");
      const heading = document.getElementById("insights-heading");
      filterBar.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-pill");
        if (!btn) return;
        filterBar.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        heading.textContent = btn.dataset.cat === "All" ? "All Perspectives" : btn.dataset.cat;
      });
      document.getElementById("insights-newsletter-form").addEventListener("submit", (e) => {
        e.preventDefault();
        e.target.reset();
        showToast("Thank you for subscribing to Acharya Mandeville Group Insights.");
      });
    }

    document.querySelectorAll(".sidebar-subscribe-form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        form.reset();
        showToast("Subscribed to Acharya Mandeville Group Insights updates.");
      });
    });

    const mediaBtn = document.getElementById("media-kit-btn");
    if (mediaBtn) {
      mediaBtn.addEventListener("click", generateFirmProfile);
    }

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
      if (queryString) {
        const params = new URLSearchParams(queryString);
        const topic = params.get("topic");
        const size = params.get("size");
        const selectEl = document.getElementById("c-type");
        if (topic && selectEl) {
          const match = Array.from(selectEl.options).find(
            (opt) => opt.text.toLowerCase() === topic.toLowerCase() || opt.text.toLowerCase().includes(topic.toLowerCase())
          );
          if (match) selectEl.value = match.value || match.text;
        }
        const sizeEl = document.getElementById("c-size");
        if (size && sizeEl) {
          const matchSize = Array.from(sizeEl.options).find((opt) => opt.text === size);
          if (matchSize) sizeEl.value = matchSize.text;
        }
      }
      contactForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!contactForm.checkValidity()) { contactForm.reportValidity(); return; }
        const name = document.getElementById("c-name").value.trim();
        const org = document.getElementById("c-org").value.trim();
        const email = document.getElementById("c-email").value.trim();
        const phone = document.getElementById("c-phone").value.trim();
        const type = document.getElementById("c-type").value || "Advisory Enquiry";
        const size = document.getElementById("c-size").value || "Not specified";
        const desc = document.getElementById("c-desc").value.trim();
        const refId = `AMG-${Math.floor(100000 + Math.random() * 900000)}`;

        // If user configures DATA.company.formEndpoint (e.g. Formspree / Web3Forms), post live!
        if (DATA.company.formEndpoint) {
          try {
            await fetch(DATA.company.formEndpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ refId, name, org, email, phone, type, size, description: desc })
            });
          } catch {
            // Keep graceful confirmation + direct mailto fallback below
          }
        }

        const mailBody = encodeURIComponent(
          `Reference: ${refId}\nName: ${name}\nOrganisation: ${org}\nEmail: ${email}\nPhone: ${phone}\nEnquiry Type: ${type}\nEstimated Size: ${size}\n\n${desc}`
        );
        const mailHref = `mailto:${DATA.company.email}?subject=${encodeURIComponent(`[${refId}] ${type} Enquiry — ${org}`)}&body=${mailBody}`;

        const formCard = contactForm.closest(".form-card");
        if (formCard) {
          formCard.innerHTML = `
            <div class="confirmation-card">
              <div class="confirmation-icon">${icon("check")}</div>
              <span class="confirmation-ref">REF: ${refId}</span>
              <h2 class="font-serif" style="font-size: 32px; color: var(--ink);">Enquiry Ready</h2>
              <p style="font-size: 14.5px; color: var(--ink-muted); max-width: 460px;">
                Thank you, <strong>${escapeHtml(name)}</strong>. Your <strong>${escapeHtml(type)}</strong> enquiry has been prepared. ${DATA.company.formEndpoint ? "It has been transmitted to our advisory desk." : "Click below to send it directly via your email client."}
              </p>
              <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top: 8px;">
                <a href="${mailHref}" class="btn btn-brass btn-sm">${icon("mail")} Send via Email App</a>
                <button type="button" class="btn btn-outline-brass btn-sm" id="contact-new-btn">Send Another Message</button>
              </div>
            </div>`;
          document.getElementById("contact-new-btn").addEventListener("click", resolveRoute);
        }
        showToast(`Reference ID: ${refId} — ready for our Mumbai desk.`);
      });
    }
  }

  function resolveRoute() {
    const rawHash = window.location.hash.replace(/^#/, "") || "/";
    const [rawPath, queryString = ""] = rawHash.split("?");
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

    clearHeroTimer();

    let html = "";
    if (path === "/") html = renderHome();
    else if (path === "/about") html = renderAbout();
    else if (path === "/expertise") html = renderExpertiseIndex();
    else if (path.startsWith("/expertise/")) html = renderExpertiseDetail(path.replace("/expertise/", "").split("/")[0]);
    else if (path === "/sectors") html = renderSectors();
    else if (path === "/india-market") html = renderIndiaMarket();
    else if (path === "/team") html = renderTeam();
    else if (path === "/insights") html = renderInsights();
    else if (path === "/events") html = renderEvents();
    else if (path === "/media") html = renderMedia();
    else if (path === "/contact") html = renderContact();
    else if (path === "/privacy") html = renderPrivacy();
    else if (path === "/legal") html = renderLegal();
    else html = renderHome();

    app.innerHTML = html;
    header.classList.toggle("solid", path !== "/");
    header.classList.toggle("scrolled", window.scrollY > 24);

    document.querySelectorAll("#desktop-nav .nav-link").forEach((link) => {
      const route = link.dataset.route;
      link.classList.toggle("active", route === path || (route === "/expertise" && path.startsWith("/expertise/")));
    });

    bindViewEvents(path, queryString);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  document.addEventListener("error", (e) => {
    if (e.target && e.target.tagName === "IMG") e.target.style.display = "none";
  }, true);

  initThemeToggle();
  initMenus();
  initSearchModal();
  window.addEventListener("hashchange", resolveRoute);
  resolveRoute();
})();
