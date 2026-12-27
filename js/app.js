/**
 * MAIN PORTFOLIO CONTROLLER (app.js)
 * - Procedural Web Audio Synth SFX (inspired by Gabriel's GRAudioSynth.cpp!)
 * - Filterable Game Concept Vault Cards
 * - Interactive Concept Blueprint Modal
 * - Live "New Concept Builder" with localStorage preview & GitHub code snippet generator
 */
(function () {
  // =========================================================================
  // 1. PROCEDURAL SYNTH AUDIO ENGINE (Off by default; 1-click navbar toggle)
  // =========================================================================
  let audioCtx = null;
  let sfxEnabled = false;
  const sfxBtn = document.getElementById("sfxToggleBtn");
  const sfxLabel = document.getElementById("sfxLabel");

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  window.GabrielSFX = {
    click() {
      if (!sfxEnabled) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    },
    nitro() {
      if (!sfxEnabled) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.35);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    },
    blast() {
      if (!sfxEnabled) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    }
  };

  if (sfxBtn) {
    sfxBtn.addEventListener("click", () => {
      sfxEnabled = !sfxEnabled;
      sfxBtn.setAttribute("aria-pressed", sfxEnabled ? "true" : "false");
      if (sfxLabel) sfxLabel.textContent = `SYNTH SFX: ${sfxEnabled ? "ON" : "OFF"}`;
      if (sfxEnabled) window.GabrielSFX.click();
    });
  }

  // =========================================================================
  // 2. GAME CONCEPT VAULT & FILTERING
  // =========================================================================
  const STORAGE_KEY = "gabriel_custom_concepts_v1";
  const gridEl = document.getElementById("projectsGrid");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const conceptCountEl = document.getElementById("heroConceptCount");
  let activeFilter = "all";

  function loadCustomConcepts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomConcepts(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function getAllProjects() {
    const base = Array.isArray(window.GABRIEL_PROJECTS) ? window.GABRIEL_PROJECTS : [];
    return [...base, ...loadCustomConcepts()];
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderProjects() {
    if (!gridEl) return;
    const all = getAllProjects();
    if (conceptCountEl) {
      conceptCountEl.textContent = `${all.length} Playable Ideas`;
    }

    const visible =
      activeFilter === "all" ? all : all.filter((p) => p.category === activeFilter);

    gridEl.innerHTML = visible
      .map((p) => {
        const tagsHtml = (p.tags || [])
          .map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`)
          .join("");

        const mediaHtml = p.image
          ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)} Concept Art" loading="lazy" onerror="if(this.dataset.fb && this.src!==this.dataset.fb){this.src=this.dataset.fb;}else{this.parentElement.innerHTML='<div class=\\'card-media-fallback\\'>${escapeHtml(p.title)}</div><span class=\\'card-status-badge\\'>${escapeHtml(p.status)}</span>';}" data-fb="${escapeHtml(p.fallbackImage || "")}" />`
          : `<div class="card-media-fallback">${escapeHtml(p.title)}</div>`;

        return `
          <article class="project-card" data-id="${escapeHtml(p.id)}">
            <div class="card-media">
              ${mediaHtml}
              <span class="card-status-badge">${escapeHtml(p.status)}</span>
            </div>
            <div class="card-body">
              <span class="card-codename">${escapeHtml(p.codename || "NEW GAME CONCEPT")}</span>
              <h3 class="card-title">${escapeHtml(p.title)}</h3>
              <p class="card-summary">${escapeHtml(p.summary)}</p>
              <div class="tag-list">${tagsHtml}</div>
              <div class="card-actions">
                <button type="button" class="btn btn-primary js-open-blueprint" data-id="${escapeHtml(p.id)}">
                  Inspect Blueprint
                </button>
                ${
                  p.repoUrl
                    ? `<a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">GitHub ↗</a>`
                    : ""
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    gridEl.querySelectorAll(".js-open-blueprint").forEach((btn) => {
      btn.addEventListener("click", () => {
        openBlueprintModal(btn.dataset.id);
        window.GabrielSFX.click();
      });
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter || "all";
      renderProjects();
      window.GabrielSFX.click();
    });
  });

  // =========================================================================
  // 3. CONCEPT BLUEPRINT DETAIL MODAL
  // =========================================================================
  const modalEl = document.getElementById("blueprintModal");
  const modalBody = document.getElementById("modalBody");
  const modalCloseBtn = document.getElementById("modalCloseBtn");

  function openBlueprintModal(projectId) {
    const proj = getAllProjects().find((p) => p.id === projectId);
    if (!proj || !modalEl || !modalBody) return;

    const systemsList = (proj.coreSystems && proj.coreSystems.length
      ? proj.coreSystems
      : ["Core gameplay prototype & AI visualization loop in design"]
    )
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join("");

    const milestonesList = (proj.nextMilestones && proj.nextMilestones.length
      ? proj.nextMilestones
      : ["Build playable Unreal Engine 5 prototype & upload demo to GitHub"]
    )
      .map((m) => `<li>${escapeHtml(m)}</li>`)
      .join("");

    const bannerSrc = proj.image || proj.fallbackImage || "";

    modalBody.innerHTML = `
      ${
        bannerSrc
          ? `<img class="blueprint-banner" src="${escapeHtml(bannerSrc)}" alt="${escapeHtml(proj.title)}" onerror="if(this.dataset.fb && this.src!==this.dataset.fb){this.src=this.dataset.fb;}else{this.style.display='none';}" data-fb="${escapeHtml(proj.fallbackImage || "")}" />`
          : ""
      }
      <span class="eyebrow">${escapeHtml(proj.codename || "GAME CONCEPT BLUEPRINT")} • ${escapeHtml(proj.status)}</span>
      <h2 id="modalTitle" class="section-title" style="margin-bottom: 0.65rem;">${escapeHtml(proj.title)}</h2>
      <p style="color: #cbd5e1; margin-top: 0;">${escapeHtml(proj.summary)}</p>

      <div class="tag-list">
        ${(proj.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join("")}
      </div>

      <div class="blueprint-grid">
        <div class="bp-box">
          <h4>⚙️ Core Systems &amp; AI Mechanics</h4>
          <ul>${systemsList}</ul>
        </div>
        <div class="bp-box">
          <h4>🚀 Next Build Milestones</h4>
          <ul>${milestonesList}</ul>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:0.75rem; margin-top:1.25rem;">
        ${
          proj.labMode
            ? `<button type="button" class="btn btn-primary" id="modalLaunchSimBtn">▶ Try Matching Sim in AI Lab</button>`
            : ""
        }
        ${
          proj.repoUrl
            ? `<a href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">View on GitHub ↗</a>`
            : ""
        }
      </div>
    `;

    modalEl.hidden = false;
    modalEl.setAttribute("aria-hidden", "false");

    const launchBtn = document.getElementById("modalLaunchSimBtn");
    if (launchBtn && proj.labMode) {
      launchBtn.addEventListener("click", () => {
        closeModal();
        if (window.switchGabrielLabMode) window.switchGabrielLabMode(proj.labMode);
      });
    }
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalEl.setAttribute("aria-hidden", "true");
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalEl) {
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeModal();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  // =========================================================================
  // 4. NEW CONCEPT BUILDER STUDIO
  // =========================================================================
  const form = document.getElementById("conceptBuilderForm");
  const copyJsonBtn = document.getElementById("copyJsonBtn");
  const clearCustomBtn = document.getElementById("clearCustomBtn");
  const codeOutput = document.getElementById("cbCodeOutput");
  let lastDraftObject = null;

  function buildDraftFromForm() {
    const title = document.getElementById("cbTitle").value.trim() || "Untitled AI Game Concept";
    const category = document.getElementById("cbCategory").value;
    const status = document.getElementById("cbStatus").value;
    const tagsRaw = document.getElementById("cbTags").value;
    const summary = document.getElementById("cbSummary").value.trim() || "Next-gen AI & visualization game concept.";
    const repoUrl = document.getElementById("cbRepo").value.trim() || "https://github.com/daoudgabriel3-maker";

    const tags = tagsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const labMap = { "open-world": "chase", "ai-sim": "f1", "physics": "physics", "parkour": "chase" };

    return {
      id: `${slug}-${Date.now().toString().slice(-4)}`,
      codename: `CUSTOM CONCEPT // ${category.toUpperCase()}`,
      title,
      category,
      status,
      image: "",
      repoUrl,
      labMode: labMap[category] || "f1",
      summary,
      tags: tags.length ? tags : ["UE5", "Game Concept"],
      coreSystems: [summary],
      nextMilestones: ["Build playable prototype & push source to GitHub"]
    };
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const draft = buildDraftFromForm();
      lastDraftObject = draft;

      const existing = loadCustomConcepts();
      existing.push(draft);
      saveCustomConcepts(existing);

      activeFilter = "all";
      filterBtns.forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
      renderProjects();

      if (codeOutput) {
        codeOutput.hidden = false;
        codeOutput.textContent = JSON.stringify(draft, null, 2);
      }
      window.GabrielSFX.click();
      document.getElementById("projects").scrollIntoView({ behavior: "smooth" });
    });
  }

  if (copyJsonBtn) {
    copyJsonBtn.addEventListener("click", async () => {
      const obj = lastDraftObject || buildDraftFromForm();
      const snippet = JSON.stringify(obj, null, 2);
      if (codeOutput) {
        codeOutput.hidden = false;
        codeOutput.textContent = snippet;
      }
      try {
        await navigator.clipboard.writeText(snippet);
        copyJsonBtn.textContent = "✓ Copied Snippet!";
        setTimeout(() => {
          copyJsonBtn.textContent = "Copy Code for GitHub";
        }, 2000);
      } catch (_) {}
      window.GabrielSFX.click();
    });
  }

  if (clearCustomBtn) {
    clearCustomBtn.addEventListener("click", () => {
      saveCustomConcepts([]);
      if (codeOutput) codeOutput.hidden = true;
      renderProjects();
      window.GabrielSFX.click();
    });
  }

  renderProjects();
})();
